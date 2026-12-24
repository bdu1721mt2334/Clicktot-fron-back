import crypto from 'node:crypto';
import multer from 'multer';
import { Enquiry, Application, SiteSettings, Job } from '../models/index.js';
import { publicJob, jobTitleFor, JobImage } from '../services/jobs.js';
import { safeRouter } from '../utils/safeRouter.js';
import { enquiryLimiter, applicationLimiter, hashIp } from '../middleware/security.js';
import { verifyTurnstile } from '../middleware/turnstile.js';
import { validate, enquirySchema, applicationSchema } from '../middleware/validate.js';
import { enqueue } from '../services/mailQueue.js';
import { ENQUIRY_LIMIT_MESSAGE, ENQUIRIES_PER_DAY, KEPT_PER_DAY, REAPPLY_MESSAGE, appliedRecently, doubleClick, enquiriesToday, phoneKey } from '../utils/limits.js';
import { env } from '../config/env.js';
import { validateResume, scanResume, storeEncrypted, deleteStored, safeFileName, MAX_RESUME_BYTES } from '../services/files.js';

const r = safeRouter();
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_RESUME_BYTES, files: 1, fields: 12, fieldSize: 8 * 1024 } });

// Job openings shown on the Career page (admin panel → Jobs). Only the ones switched on, in their order.
r.get('/jobs', async (_req, res) => {
  try {
    const jobs = await Job.find({ active: true }).sort({ order: 1, createdAt: 1 }).lean();
    res.set('Cache-Control', 'public, max-age=30');
    res.json({ jobs: jobs.map(publicJob) });
  } catch (e) {
    console.error('jobs read failed', e.message);
    res.status(503).json({ error: 'Jobs are not available right now.' }); // the website then shows its built-in list
  }
});
// a picture uploaded for a job card (never changes: a new upload gets a new address)
r.get('/jobs/image/:id', async (req, res) => {
  if (!/^[a-f0-9]{24}$/.test(req.params.id)) return res.status(404).end();
  const img = await JobImage.findById(req.params.id).lean();
  if (!img) return res.status(404).end();
  res.set({ 'Content-Type': img.mime, 'Cache-Control': 'public, max-age=31536000, immutable', 'Cross-Origin-Resource-Policy': 'cross-origin', 'X-Content-Type-Options': 'nosniff' });
  res.send(Buffer.from(img.data.buffer || img.data));
});

// The services the home page shows (set in the admin panel → Website). Read by every visitor, so it is tiny and cached briefly.
r.get('/site-settings', async (_req, res) => {
  try {
    const s = await SiteSettings.findById('site').lean();
    res.set('Cache-Control', 'public, max-age=30');
    res.json({ homeServices: s?.homeServices || [] });
  } catch (e) {
    console.error('site-settings read failed', e.message);
    res.json({ homeServices: [] }); // never break the website: the default services show
  }
});

r.post('/enquiries', enquiryLimiter, verifyTurnstile, validate(enquirySchema), async (req, res) => {
  const d = req.body;
  const dedupeKey = sha([d.email, d.phone, d.service, d.message, Math.floor(Date.now() / 10e3)].join('|').toLowerCase());
  const limited = () => res.status(429).json({ error: ENQUIRY_LIMIT_MESSAGE, code: 'daily-limit' });
  try {
    const again = await doubleClick(d);
    if (again) return again.held ? limited() : res.status(200).json({ ok: true });
    const tryNo = await enquiriesToday(d) + 1;
    if (tryNo > KEPT_PER_DAY) return limited();
    const held = tryNo > ENQUIRIES_PER_DAY; // the admin sees it and decides; its emails wait
    const doc = await Enquiry.create({ ...d, tryNo, held, phoneKey: phoneKey(d.phone), dedupeKey, ipHash: hashIp(req.ip), userAgent: (req.get('user-agent') || '').slice(0, 200) });
    const ctx = { name: d.name, phone: d.phone, email: d.email, service: d.service, message: d.message, source: d.source };
    await enqueue({ to: env.SALES_NOTIFY_TO, template: 'enquirySales', kind: 'enquiry', context: ctx, refId: doc._id, held });
    if (d.email) await enqueue({ to: d.email, template: 'enquiryAck', kind: 'enquiry', context: ctx, refId: doc._id, held });
    if (held) return limited();
    res.status(201).json({ ok: true });
  } catch (e) {
    if (e.code === 11000) return res.status(200).json({ ok: true }); // the same click arrived twice: already received
    console.error('enquiry failed', e.message);
    res.status(500).json({ error: 'Could not save your enquiry. Please try again.' });
  }
});

r.post('/applications', applicationLimiter, (req, res, next) =>
  upload.single('resume')(req, res, (err) => (err ? res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Resume must be smaller than 10 MB.' : 'Invalid upload.' }) : next())),
  verifyTurnstile, validate(applicationSchema), async (req, res) => {
    const d = req.body;
    const roleTitle = await jobTitleFor(d.roleSlug);
    if (!roleTitle) return res.status(400).json({ error: 'This job is no longer open. Please choose another role.' });
    if (!req.file) return res.status(400).json({ error: 'Please attach your resume.' });
    if (await appliedRecently(d)) return res.status(409).json({ error: REAPPLY_MESSAGE, code: 'already-applied' });
    const dedupeKey = sha(`${d.email}|${d.roleSlug}|${new Date().toISOString().slice(0, 10)}`); // two clicks at the same moment: stored once
    let stored;
    try {
      const { mime } = validateResume(req.file.buffer, req.file.originalname);
      const scan = await scanResume(req.file.buffer);
      const name = safeFileName(req.file.originalname);
      stored = await storeEncrypted(req.file.buffer, name);
      const doc = await Application.create({
        ...d, roleTitle, phoneKey: phoneKey(d.phone), dedupeKey, ipHash: hashIp(req.ip),
        resume: { fileId: stored.fileId, originalName: name, mime, size: req.file.size, sha256: stored.sha256, iv: stored.iv, tag: stored.tag, scan },
      });
      const ctx = { fullName: d.fullName, email: d.email, phone: d.phone, location: d.location, experience: d.experience, portfolioUrl: d.portfolioUrl, roleTitle: doc.roleTitle };
      await enqueue({ to: env.HR_NOTIFY_TO, template: 'applicationHr', kind: 'application', context: ctx, refId: doc._id });
      await enqueue({ to: d.email, template: 'applicationAck', kind: 'application', context: ctx, refId: doc._id });
      res.status(201).json({ ok: true });
    } catch (e) {
      if (stored) deleteStored(stored.fileId);
      if (e.code === 11000) return res.status(409).json({ error: REAPPLY_MESSAGE, code: 'already-applied' });
      const known = /Resume|File|PDF|DOC|Macro|scan|security/i.test(e.message);
      if (!known) console.error('application failed', e.message);
      res.status(e.status || (known ? 400 : 500)).json({ error: known ? e.message : 'Could not submit your application. Please try again.' });
    }
  });

export default r;
