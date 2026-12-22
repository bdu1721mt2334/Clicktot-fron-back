import { z } from 'zod';
import { stripTags } from './security.js';

export const text = (max, min = 0) => z.string().transform(stripTags).pipe(z.string().min(min).max(max));
const phone = z.string().trim().regex(/^[+()\-.\s\d]{7,20}$/, 'Invalid phone number');
const optionalEmail = z.preprocess((v) => (v === '' ? undefined : v), z.string().trim().toLowerCase().email().max(254).optional());

export const enquirySchema = z.object({
  name: text(80, 2), phone, email: optionalEmail,
  service: text(120).optional(), message: text(2000).optional(),
  source: z.enum(['contact-page', 'expert-modal']).default('contact-page'),
}).strict();

export const applicationSchema = z.object({
  roleSlug: z.string().regex(/^[a-z0-9-]{2,60}$/),
  fullName: text(80, 2), phone,
  email: z.string().trim().toLowerCase().email().max(254),
  location: text(80, 2), experience: text(40, 1),
  portfolioUrl: z.string().trim().max(300).url().refine((u) => /^https?:\/\//i.test(u), 'http(s) only'),
  coverNote: text(2000).optional(),
}).strict();

export const validate = (schema, part = 'body') => (req, res, next) => {
  const r = schema.safeParse(req[part]);
  if (!r.success) return res.status(400).json({ error: 'Invalid input', fields: r.error.issues.map((i) => i.path.join('.')) });
  req[part] = r.data;
  next();
};

export const idParam = (req, res, next) =>
  /^[a-f\d]{24}$/i.test(req.params.id) ? next() : res.status(400).json({ error: 'Invalid id' });
