import crypto from 'node:crypto';
import { Router } from 'express';
import multer from 'multer';
import { Enquiry, Application, SiteSettings } from '../models/index.js';
import { CAREER_ROLES } from '../config/env.js';
import { enquiryLimiter, applicationLimiter, hashIp } from '../middleware/security.js';
import { verifyTurnstile } from '../middleware/turnstile.js';
import { validate, enquirySchema, applicationSchema } from '../middleware/validate.js';
import { enqueue } from '../services/mailQueue.js';
import { env } from '../config/env.js';
import { validateResume, scanResume, storeEncrypted, deleteStored, safeFileName, MAX_RESUME_BYTES } from '../services/files.js';

const r = Router();
const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: MAX_RESUME_BYTES, files: 1, fields: 12, fieldSize: 8 * 1024 } });

// What the website should hide (set in the admin panel → Website). Read by every visitor, so it is tiny and cached briefly.
r.get('/site-settings', async (_req, res) => {
  try {
    const s = await SiteSettings.findById('site').lean();
    res.set('Cache-Control', 'public, max-age=30');
    res.json({ hiddenRoles: s?.hiddenRoles || [], homeServices: s?.homeServices || [] });
  } catch (e) {
    console.error('site-settings read failed', e.message);
    res.json({ hiddenRoles: [], homeServices: [] }); // never break the website: the default cards show
  }
});

r.post('/enquiries', enquiryLimiter, verifyTurnstile, validate(enquirySchema), async (req, res) => {
  const d = req.body;
  const day = new Date().toISOString().slice(0, 10);
  const dedupeKey = sha([d.email, d.phone, d.service, d.message, day].join('|').toLowerCase());
  try {
    const doc = await Enquiry.create({ ...d, dedupeKey, ipHash: hashIp(req.ip), userAgent: (req.get('user-agent') || '').slice(0, 200) });
    const ctx = { name: d.name, phone: d.phone, email: d.email, service: d.service, message: d.message, source: d.source };
    await enqueue({ to: env.SALES_NOTIFY_TO, template: 'enquirySales', kind: 'enquiry', context: ctx, refId: doc._id });
    if (d.email) await enqueue({ to: d.email, template: 'enquiryAck', kind: 'enquiry', context: ctx, refId: doc._id });
    res.status(201).json({ ok: true });
  } catch (e) {
    if (e.code === 11000) return res.status(200).json({ ok: true }); // identical enquiry today: treated as already received
    console.error('enquiry failed', e.message);
    res.status(500).json({ error: 'Could not save your enquiry. Please try again.' });
  }
});

r.post('/applications', applicationLimiter, (req, res, next) =>
  upload.single('resume')(req, res, (err) => (err ? res.status(400).json({ error: err.code === 'LIMIT_FILE_SIZE' ? 'Resume must be smaller than 10 MB.' : 'Invalid upload.' }) : next())),
  verifyTurnstile, validate(applicationSchema), async (req, res) => {
    const d = req.body;
    if (!CAREER_ROLES[d.roleSlug]) return res.status(400).json({ error: 'Unknown role' });
    if (!req.file) return res.status(400).json({ error: 'Please attach your resume.' });
    const month = new Date().toISOString().slice(0, 7);
    const dedupeKey = sha(`${d.email}|${d.roleSlug}|${month}`);
    if (await Application.exists({ dedupeKey })) return res.status(409).json({ error: 'You have already applied for this role recently.' });
    let stored;
    try {
      const { mime } = validateResume(req.file.buffer, req.file.originalname);
      const scan = await scanResume(req.file.buffer);
      const name = safeFileName(req.file.originalname);
      stored = await storeEncrypted(req.file.buffer, name);
      const doc = await Application.create({
        ...d, roleTitle: CAREER_ROLES[d.roleSlug], dedupeKey, ipHash: hashIp(req.ip),
        resume: { fileId: stored.fileId, originalName: name, mime, size: req.file.size, sha256: stored.sha256, iv: stored.iv, tag: stored.tag, scan },
      });
      const ctx = { fullName: d.fullName, email: d.email, phone: d.phone, location: d.location, experience: d.experience, portfolioUrl: d.portfolioUrl, roleTitle: doc.roleTitle };
      await enqueue({ to: env.HR_NOTIFY_TO, template: 'applicationHr', kind: 'application', context: ctx, refId: doc._id });
      await enqueue({ to: d.email, template: 'applicationAck', kind: 'application', context: ctx, refId: doc._id });
      res.status(201).json({ ok: true });
    } catch (e) {
      if (stored) deleteStored(stored.fileId);
      if (e.code === 11000) return res.status(409).json({ error: 'You have already applied for this role recently.' });
      const known = /Resume|File|PDF|DOC|Macro|scan|security/i.test(e.message);
      if (!known) console.error('application failed', e.message);
      res.status(e.status || (known ? 400 : 500)).json({ error: known ? e.message : 'Could not submit your application. Please try again.' });
    }
  });

export default r;
