import mongoose from 'mongoose';
const T = mongoose.trusted; // server-built operators (inputs are zod-validated / regex-escaped): allowed through sanitizeFilter
import { z } from 'zod';
import multer from 'multer';
import { Enquiry, Application, AdminUser, EmailLog, AuditLog, SiteSettings, Job, JobImage } from '../models/index.js';
import { JOB_THEMES, MAX_JOB_IMAGE, imageType, tidyJobImages } from '../services/jobs.js';
import { ENQUIRY_STATUSES, APPLICATION_STATUSES, ROLES, SITE_SERVICES, SITE_SERVICE_GROUPS, OLD_SERVICE_SLUGS, HOME_SERVICES_MAX, DEFAULT_HOME_SERVICES } from '../config/env.js';
import { firebaseAuth } from '../config/firebase.js';
import { requireAuth, requirePerm, requireRole, can } from '../middleware/auth.js';
import { idParam, text } from '../middleware/validate.js';
import { audit } from '../utils/audit.js';
import { safeRouter } from '../utils/safeRouter.js';
import { toCsv, toXlsx } from '../utils/export.js';
import { sendNow, decideHeld } from '../services/mailQueue.js';
import { readDecrypted, deleteStored } from '../services/files.js';

const r = safeRouter();
r.use(requireAuth);

r.get('/me', (req, res) => res.json({ email: req.admin.email, name: req.admin.name, role: req.admin.role }));

const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const listQ = z.object({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().max(80).optional(), status: z.string().max(30).optional(),
  from: z.coerce.date().optional(), to: z.coerce.date().optional(),
  sort: z.enum(['newest', 'oldest']).default('newest'),
  format: z.enum(['csv', 'xlsx']).optional(),
}).passthrough();

function resource({ path, Model, perm, statuses, searchFields, cols, extraFilter, hidden = '' }) {
  const filterOf = (q) => {
    const f = {};
    if (q.status && statuses.includes(q.status)) f.status = q.status;
    if (q.q) f.$or = searchFields.map((k) => ({ [k]: T({ $regex: esc(q.q), $options: 'i' }) }));
    if (q.from || q.to) f.createdAt = T({ ...(q.from && { $gte: q.from }), ...(q.to && { $lte: q.to }) });
    for (const k of extraFilter || []) if (typeof q[k] === 'string' && /^[\w-]{1,60}$/.test(q[k])) f[k] = q[k];
    return f;
  };
  r.get(`/${path}`, requirePerm(`${path}:read`), async (req, res) => {
    const q = listQ.safeParse(req.query);
    if (!q.success) return res.status(400).json({ error: 'Invalid query' });
    const { page, limit, sort } = q.data, f = filterOf(q.data);
    const [items, total] = await Promise.all([
      Model.find(f).select(hidden).sort({ createdAt: sort === 'oldest' ? 1 : -1 }).skip((page - 1) * limit).limit(limit).lean(),
      Model.countDocuments(f)]);
    res.json({ items, total, page, pages: Math.ceil(total / limit) });
  });
  r.get(`/${path}/export`, requirePerm(`${path}:export`), async (req, res) => {
    const q = listQ.safeParse(req.query);
    if (!q.success || !q.data.format) return res.status(400).json({ error: 'Invalid query' });
    const rows = await Model.find(filterOf(q.data)).sort({ createdAt: -1 }).limit(10000).lean();
    await audit(req, `${path}.export`, path, null, { count: rows.length, format: q.data.format });
    const name = `${path}-${new Date().toISOString().slice(0, 10)}.${q.data.format}`;
    res.setHeader('Content-Disposition', `attachment; filename="${name}"`);
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (q.data.format === 'csv') return res.type('text/csv').send(toCsv(cols, rows));
    res.type('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet').send(Buffer.from(await toXlsx(cols, rows, path)));
  });
  r.get(`/${path}/:id`, requirePerm(`${path}:read`), idParam, async (req, res) => {
    const doc = await Model.findById(req.params.id).select(hidden).lean();
    doc ? res.json(doc) : res.status(404).json({ error: 'Not found' });
  });
  const patch = z.object({ status: z.enum(statuses) }).strict();
  r.patch(`/${path}/:id`, requirePerm(`${path}:write`), idParam, async (req, res) => {
    const p = patch.safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: 'Invalid status' });
    const doc = await Model.findByIdAndUpdate(req.params.id, { status: p.data.status }, { returnDocument: 'after' }).select(hidden).lean();
    if (!doc) return res.status(404).json({ error: 'Not found' });
    await audit(req, `${path}.status`, path, doc._id, { status: p.data.status });
    res.json(doc);
  });
  const noteSchema = z.object({ text: text(1000, 1) }).strict();
  r.post(`/${path}/:id/notes`, requirePerm(`${path}:write`), idParam, async (req, res) => {
    const p = noteSchema.safeParse(req.body);
    if (!p.success) return res.status(400).json({ error: 'Invalid note' });
    const doc = await Model.findByIdAndUpdate(req.params.id, { $push: { notes: { by: req.admin.email, text: p.data.text } } }, { returnDocument: 'after' }).select(hidden).lean();
    if (!doc) return res.status(404).json({ error: 'Not found' });
    await audit(req, `${path}.note`, path, doc._id);
    res.json(doc);
  });
  // Permanent delete (super_admin only: only '*' grants `${path}:delete`). Frees MongoDB space: record + resume file + its email logs.
  r.post(`/${path}/:id/delete`, requirePerm(`${path}:delete`), idParam, async (req, res) => {
    try {
      const doc = await Model.findByIdAndDelete(req.params.id).lean();
      if (!doc) return res.status(404).json({ error: 'Not found' });
      if (doc.resume?.fileId) await deleteStored(doc.resume.fileId);
      await EmailLog.deleteMany({ refId: doc._id });
      await audit(req, `${path}.delete`, path, doc._id); // id only: no personal data kept in the audit log
      res.json({ ok: true });
    } catch (e) {
      console.error(`[${path}] delete failed:`, e.message);
      res.status(500).json({ error: 'Could not delete. Please try again.' });
    }
  });
}
resource({ path: 'enquiries', Model: Enquiry, perm: 'enquiries', statuses: ENQUIRY_STATUSES, searchFields: ['name', 'email', 'phone', 'service', 'message'], extraFilter: ['service', 'source'],
  cols: ['name', 'email', 'phone', 'service', 'message', 'source', 'status', 'createdAt'].map((key) => ({ key, header: key })) });
resource({ path: 'applications', Model: Application, perm: 'applications', statuses: APPLICATION_STATUSES, searchFields: ['fullName', 'email', 'phone', 'roleTitle', 'location'], extraFilter: ['roleSlug'],
  hidden: '-resume.iv -resume.tag',
  cols: ['roleTitle', 'fullName', 'email', 'phone', 'location', 'experience', 'portfolioUrl', 'coverNote', 'status', 'createdAt'].map((key) => ({ key, header: key })) });

r.get('/applications/:id/resume', requirePerm('applications:resume'), idParam, async (req, res) => {
  const a = await Application.findById(req.params.id).select('+resume.iv +resume.tag').lean();
  if (!a?.resume?.fileId) return res.status(404).json({ error: 'Not found' });
  try {
    const buf = await readDecrypted(a.resume.fileId, a.resume.iv, a.resume.tag);
    await audit(req, 'applications.resume.download', 'applications', a._id);
    res.set({ 'Content-Type': a.resume.mime, 'Content-Disposition': `attachment; filename="${a.resume.originalName.replace(/"/g, '')}"`, 'X-Content-Type-Options': 'nosniff', 'Cache-Control': 'no-store' });
    res.send(buf);
  } catch { res.status(500).json({ error: 'File could not be read (integrity check failed).' }); }
});

// ---- Enquiries over the daily limit: they wait here until an admin allows or refuses the emails ----
r.get('/held-enquiries', requirePerm('enquiries:read'), async (_req, res) => {
  const items = await Enquiry.find({ held: true }).select('name email phone service message tryNo createdAt').sort({ createdAt: -1 }).limit(50).lean();
  res.json({ items });
});
r.post('/held-enquiries/:id', requirePerm('enquiries:write'), idParam, async (req, res) => {
  const p = z.object({ allow: z.boolean() }).strict().safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid input' });
  const result = await decideHeld(req.params.id, p.data.allow);
  if (result.error) return res.status(422).json({ error: result.error });
  await audit(req, p.data.allow ? 'enquiries.allow' : 'enquiries.refuse', 'enquiries', req.params.id);
  res.json({ ok: true });
});

// ---- Email management ----
const emailKinds = (role) => (can(role, '*') || PERM_ALL(role) ? undefined : can(role, 'emails:enquiry') ? 'enquiry' : can(role, 'emails:application') ? 'application' : null);
const PERM_ALL = (role) => role === 'super_admin';
r.get('/emails', async (req, res) => {
  const kind = emailKinds(req.admin.role);
  if (kind === null) return res.status(403).json({ error: 'Forbidden' });
  const q = listQ.safeParse(req.query);
  if (!q.success) return res.status(400).json({ error: 'Invalid query' });
  const f = {};
  if (kind) f.kind = kind;
  if (q.data.status === 'unsent') f.status = T({ $in: ['queued', 'sending', 'failed'] });
  else if (['sent', 'suppressed', 'held'].includes(q.data.status)) f.status = q.data.status;
  if (q.data.q) f.to = T({ $regex: esc(q.data.q), $options: 'i' });
  const { page, limit } = q.data;
  const [items, total] = await Promise.all([
    EmailLog.find(f).select('-context').sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), EmailLog.countDocuments(f)]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});
r.post('/emails/:id/send', idParam, async (req, res) => {
  const kind = emailKinds(req.admin.role);
  const job = await EmailLog.findOne({ _id: req.params.id, ...(kind && { kind }) }).select('status refId');
  if (!job) return res.status(404).json({ error: 'Not found' });
  const held = job.status === 'held' && await decideHeld(job.refId, true); // allows the whole enquiry (both emails)
  const result = held ? { sent: held.ok, error: held.error } : await sendNow(job._id);
  await audit(req, 'emails.retry', 'emails', job._id);
  if (!result.sent) return res.status(422).json({ error: result.error });
  res.json({ ok: true });
});

// ---- Analytics ----
r.get('/analytics', async (req, res) => {
  const role = req.admin.role, since = new Date(Date.now() - 30 * 864e5);
  const daily = (M) => M.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } }, n: { $sum: 1 } } }, { $sort: { _id: 1 } }]);
  const byStatus = (M) => M.aggregate([{ $group: { _id: '$status', n: { $sum: 1 } } }]);
  const out = {};
  if (can(role, 'enquiries:read')) {
    const [held, total, last30, status, perDay, services] = await Promise.all([
      Enquiry.countDocuments({ held: true }),
      Enquiry.countDocuments(), Enquiry.countDocuments({ createdAt: T({ $gte: since }) }), byStatus(Enquiry), daily(Enquiry),
      Enquiry.aggregate([{ $match: { service: { $nin: [null, ''] } } }, { $group: { _id: '$service', n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 6 }])]);
    const won = status.find((s) => s._id === 'won')?.n || 0;
    out.enquiries = { held, total, last30, status, perDay, services, winRate: total ? +(won / total * 100).toFixed(1) : 0 };
  }
  if (can(role, 'applications:read')) {
    const [total, last30, status, perDay, roles] = await Promise.all([
      Application.countDocuments(), Application.countDocuments({ createdAt: T({ $gte: since }) }), byStatus(Application), daily(Application),
      Application.aggregate([{ $group: { _id: '$roleTitle', n: { $sum: 1 } } }, { $sort: { n: -1 } }])]);
    out.applications = { total, last30, status, perDay, roles };
  }
  const kind = emailKinds(role);
  if (kind !== null) out.emails = await EmailLog.aggregate([...(kind ? [{ $match: { kind } }] : []), { $group: { _id: '$status', n: { $sum: 1 } } }]);
  res.json(out);
});

// ---- Job openings (Career page): Super Admin and HR ----
const jw = requirePerm('jobs:write');
const lines = (max, each) => z.array(text(each, 1)).max(max);
export const jobSchema = z.object({
  title: text(90, 3),
  cardName: text(40).optional(),
  cardType: text(60).optional(),
  department: text(60).optional(),
  location: text(60).optional(),
  type: text(40).optional(),
  experience: text(40).optional(),
  rarity: z.coerce.number().int().min(1).max(5),
  rarityLabel: text(30).optional(),
  theme: z.enum(Object.keys(JOB_THEMES)),
  image: z.string().trim().max(200).regex(/^(\/images\/[\w.-]+|\/api\/jobs\/image\/[a-f0-9]{24})?$/, 'Invalid picture').optional(),
  frontBlurb: text(160).optional(),
  cardSkills: lines(5, 24).default([]),
  keySkills: lines(8, 60),
  shortSummary: text(400).optional(),
  responsibilities: lines(12, 300),
  eligibility: lines(12, 300),
  perks: lines(10, 200),
  active: z.boolean(),
  order: z.coerce.number().int().min(0).max(999),
}).strict();
const slugify = (t) => t.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'job';
const jobErr = (p) => p.error.issues[0] ? `${p.error.issues[0].path.join(' ') || 'Form'}: ${p.error.issues[0].message}` : 'Please check the form.';

r.get('/jobs', jw, async (_req, res) => {
  const jobs = await Job.find().sort({ order: 1, createdAt: 1 }).lean();
  const counts = await Application.aggregate([{ $group: { _id: '$roleSlug', n: { $sum: 1 } } }]);
  const n = Object.fromEntries(counts.map((c) => [c._id, c.n]));
  res.json({ jobs: jobs.map((j) => ({ ...j, applications: n[j.slug] || 0 })), themes: Object.entries(JOB_THEMES).map(([id, t]) => ({ id, ...t })) });
});
r.post('/jobs', jw, async (req, res) => {
  const p = jobSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: jobErr(p) });
  // a unique web address from the title: web-developer, web-developer-2, …
  const base = slugify(p.data.title);
  let slug = base;
  for (let i = 2; await Job.exists({ slug }); i++) slug = `${base}-${i}`;
  const job = await Job.create({ ...p.data, slug, updatedBy: req.admin.email });
  await audit(req, 'job.create', 'job', job._id, { slug, title: job.title });
  res.status(201).json(job);
});
r.patch('/jobs/:id', jw, idParam, async (req, res) => {
  const p = jobSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: jobErr(p) });
  const before = await Job.findById(req.params.id).select('image').lean();
  const job = before && await Job.findByIdAndUpdate(req.params.id, { ...p.data, updatedBy: req.admin.email }, { new: true }).lean();
  if (!job) return res.status(404).json({ error: 'Not found' });
  if (before.image !== job.image) await tidyJobImages(before.image);
  await audit(req, 'job.update', 'job', job._id, { slug: job.slug, active: job.active });
  res.json(job);
});
r.post('/jobs/:id/delete', jw, idParam, async (req, res) => {
  const job = await Job.findByIdAndDelete(req.params.id).lean();
  if (!job) return res.status(404).json({ error: 'Not found' });
  await tidyJobImages(job.image);
  await audit(req, 'job.delete', 'job', job._id, { slug: job.slug, title: job.title });
  res.json({ ok: true });
});
// upload a picture for a job card → returns its address, saved with the job when the form is saved
const jobUpload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_JOB_IMAGE, files: 1, fields: 0 } });
r.post('/jobs/image', jw, (req, res, next) =>
  jobUpload.single('image')(req, res, (err) => (err ? res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Picture must be smaller than 2 MB.' : 'Invalid upload.' }) : next())),
  async (req, res) => {
    const mime = imageType(req.file?.buffer);
    if (!mime) return res.status(400).json({ error: 'Please choose a JPG, PNG or WebP picture.' });
    await tidyJobImages(); // pictures that were uploaded earlier but never saved with a job
    const img = await JobImage.create({ data: req.file.buffer, mime, size: req.file.size });
    await audit(req, 'job.image', 'jobImage', img._id, { size: req.file.size });
    res.status(201).json({ image: `/api/jobs/image/${img._id}` });
  });

// ---- Users & audit (Super Admin only) ----
const sa = requireRole('super_admin');

// ---- Website controls: which services (max 10) the home page orbit shows (Super Admin only) ----
const catalog = () => ({
  // each category, then its own services
  services: SITE_SERVICE_GROUPS.flatMap((g) => [
    { id: g.id, title: `${g.title} (category page)`, group: g.title },
    ...Object.entries(g.services).map(([id, title]) => ({ id, title, group: g.title })),
  ]),
  maxHomeServices: HOME_SERVICES_MAX,
});
// a list saved earlier may still use an old service name: show the service that replaced it
const liveServices = (s) => [...new Set((s?.homeServices || []).map((id) => (SITE_SERVICES[id] ? id : OLD_SERVICE_SLUGS[id])))].filter((id) => SITE_SERVICES[id]);
const settingsOut = (s) => ({
  homeServices: liveServices(s).length ? liveServices(s) : DEFAULT_HOME_SERVICES,
  updatedAt: s?.updatedAt, updatedBy: s?.updatedBy,
});
r.get('/site-settings', sa, async (_req, res) => {
  const s = await SiteSettings.findById('site').lean();
  res.json({ ...catalog(), ...settingsOut(s) });
});
const siteSchema = z.object({
  homeServices: z.array(z.enum(Object.keys(SITE_SERVICES))).min(1, 'Pick at least one service for the home page.').max(HOME_SERVICES_MAX, `Pick at most ${HOME_SERVICES_MAX} services for the home page.`),
});
r.put('/site-settings', sa, async (req, res) => {
  const p = siteSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: p.error.issues[0]?.message?.startsWith('Pick') ? p.error.issues[0].message : 'Invalid selection' });
  const homeServices = [...new Set(p.data.homeServices)];
  const doc = await SiteSettings.findByIdAndUpdate('site', { homeServices, updatedBy: req.admin.email }, { upsert: true, new: true, setDefaultsOnInsert: true }).lean();
  await audit(req, 'site.update', 'site', 'site', { homeServices });
  res.json({ ok: true, ...settingsOut(doc) });
});
r.get('/users', sa, async (_req, res) => res.json({ items: await AdminUser.find().sort({ createdAt: 1 }).lean() }));
const createUserSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(254), role: z.enum(ROLES), name: text(80).optional(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128, 'Password must be at most 128 characters'),
}).strict();
// The Super Admin chooses the password; no email is sent. The password goes to Firebase only: never to MongoDB, the audit log or the console.
r.post('/users', sa, async (req, res) => {
  const p = createUserSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: p.error.issues.find((i) => i.path[0] === 'password')?.message || 'Invalid input' });
  const { password, ...data } = p.data;
  let u;
  try {
    if (await AdminUser.exists({ email: data.email })) return res.status(409).json({ error: 'User already exists' });
    u = await AdminUser.create({ ...data, createdBy: req.admin.email });
    const fb = firebaseAuth();
    let firebase = 'created';
    try { await fb.createUser({ email: u.email, emailVerified: true, password }); }
    catch (e) {
      if (e.code !== 'auth/email-already-exists') throw e;
      // A login with this email is already in Firebase: replace its password, so only the one set here works.
      const existing = await fb.getUserByEmail(u.email);
      await fb.updateUser(existing.uid, { emailVerified: true, password });
      firebase = 'existing';
    }
    await audit(req, 'users.create', 'users', u._id, { email: u.email, role: u.role });
    res.status(201).json({ ...u.toObject(), firebase });
  } catch (e) {
    if (e.code === 11000) return res.status(409).json({ error: 'User already exists' });
    console.error('[users] create failed:', e.code || e.message);
    // No half-created users: without a working login, remove the record so the Super Admin can simply try again.
    if (u) await AdminUser.deleteOne({ _id: u._id }).catch((err) => console.error('[users] cleanup failed:', err.message));
    if (['auth/invalid-password', 'auth/password-does-not-meet-requirements'].includes(e.code)) return res.status(400).json({ error: 'Firebase did not accept this password. Choose a stronger one.' });
    res.status(502).json({ error: 'The login could not be created, so the user was not added. Check the backend terminal, then try again.' });
  }
});
const userPatch = z.object({ role: z.enum(ROLES).optional(), status: z.enum(['active', 'disabled']).optional() }).strict().refine((v) => v.role || v.status);
async function activeSuperAdmins() { return AdminUser.countDocuments({ role: 'super_admin', status: 'active' }); }
r.patch('/users/:id', sa, idParam, async (req, res) => {
  const p = userPatch.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid input' });
  const u = await AdminUser.findById(req.params.id);
  if (!u) return res.status(404).json({ error: 'Not found' });
  const losesSuper = u.role === 'super_admin' && u.status === 'active' && ((p.data.role && p.data.role !== 'super_admin') || p.data.status === 'disabled');
  if (losesSuper && (await activeSuperAdmins()) <= 1) return res.status(409).json({ error: 'At least one active Super Admin is required' });
  Object.assign(u, p.data); await u.save();
  if (u.uid) {
    try { const a = firebaseAuth(); await a.setCustomUserClaims(u.uid, { role: u.role }); await a.revokeRefreshTokens(u.uid); } catch (e) { console.error('revoke failed', e.message); }
  }
  await audit(req, 'users.update', 'users', u._id, p.data);
  res.json(u);
});
r.post('/users/:id/revoke', sa, idParam, async (req, res) => {
  const u = await AdminUser.findById(req.params.id);
  if (!u?.uid) return res.status(404).json({ error: 'User has not signed in yet' });
  await firebaseAuth().revokeRefreshTokens(u.uid);
  await audit(req, 'users.revoke', 'users', u._id);
  res.json({ ok: true });
});
r.get('/audit', sa, async (req, res) => {
  const q = listQ.safeParse(req.query);
  if (!q.success) return res.status(400).json({ error: 'Invalid query' });
  const f = q.data.q ? { $or: [{ actorEmail: T({ $regex: esc(q.data.q), $options: 'i' }) }, { action: T({ $regex: esc(q.data.q), $options: 'i' }) }] } : {};
  const { page, limit } = q.data;
  const [items, total] = await Promise.all([AuditLog.find(f).sort({ at: -1 }).skip((page - 1) * limit).limit(limit).lean(), AuditLog.countDocuments(f)]);
  // Human-readable "who/what was it about": looked up now (nothing personal is stored in the log itself).
  const ids = {};
  for (const a of items) if (/^[a-f\d]{24}$/i.test(a.targetId || '')) (ids[a.targetType] ||= new Set()).add(a.targetId);
  const labels = {};
  const look = async (type, Model, select, fmt) => {
    const list = [...(ids[type] || [])];
    if (!list.length) return;
    const found = new Map((await Model.find({ _id: T({ $in: list }) }).select(select).lean()).map((d) => [String(d._id), fmt(d)]));
    for (const id of list) labels[`${type}:${id}`] = found.get(id) || '(deleted)';
  };
  await Promise.all([
    look('enquiries', Enquiry, 'name', (d) => d.name),
    look('applications', Application, 'fullName roleTitle', (d) => `${d.fullName} (${d.roleTitle})`),
    look('users', AdminUser, 'email', (d) => d.email),
    look('emails', EmailLog, 'to', (d) => d.to),
  ]);
  for (const a of items) a.targetLabel = labels[`${a.targetType}:${a.targetId}`];
  res.json({ items, total, page, pages: Math.ceil(total / limit) });
});

// Delete OLD audit entries to free space (Super Admin only). Minimum age 30 days; the purge itself is logged and cannot be removed.
const purgeSchema = z.object({ days: z.union([z.literal(30), z.literal(90), z.literal(180), z.literal(365)]) }).strict();
r.post('/audit/purge', sa, async (req, res) => {
  const p = purgeSchema.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Choose 30, 90, 180 or 365 days' });
  try {
    const cutoff = new Date(Date.now() - p.data.days * 864e5);
    // Native driver on purpose: the model's append-only guard stays active for every other code path.
    const { deletedCount } = await AuditLog.collection.deleteMany({ at: { $lt: cutoff } });
    await audit(req, 'audit.purge', 'audit', null, { olderThanDays: p.data.days, deleted: deletedCount });
    res.json({ deleted: deletedCount });
  } catch (e) {
    console.error('[audit] purge failed:', e.message);
    res.status(500).json({ error: 'Could not delete logs. Please try again.' });
  }
});

export default r;