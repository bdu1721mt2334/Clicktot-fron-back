import mongoose from 'mongoose';
import { ROLES, ENQUIRY_STATUSES, APPLICATION_STATUSES } from '../config/env.js';
const { Schema, model } = mongoose;
const note = new Schema({ by: String, text: { type: String, maxlength: 1000 }, at: { type: Date, default: Date.now } }, { _id: false });

const enquirySchema = new Schema({
  name: { type: String, required: true, maxlength: 80 },
  email: { type: String, lowercase: true, maxlength: 254, index: true },
  phone: { type: String, required: true, maxlength: 20 },
  service: { type: String, maxlength: 120, index: true },
  message: { type: String, maxlength: 2000 },
  source: { type: String, enum: ['contact-page', 'expert-modal'], default: 'contact-page' },
  status: { type: String, enum: ENQUIRY_STATUSES, default: 'new', index: true },
  notes: [note],
  tryNo: { type: Number, default: 1 }, // 4 = the person's 4th message that day
  held: { type: Boolean, default: false, index: true }, // over the daily limit: no email goes out until an admin allows it
  phoneKey: { type: String, index: true, select: false }, // last 10 digits, so +91 98765 43210 and 9876543210 count as one person
  dedupeKey: { type: String, unique: true, select: false },
  ipHash: { type: String, select: false },
  userAgent: { type: String, maxlength: 200, select: false },
}, { timestamps: true });
enquirySchema.index({ createdAt: -1 });

const applicationSchema = new Schema({
  roleSlug: { type: String, required: true, index: true },
  roleTitle: { type: String, required: true },
  fullName: { type: String, required: true, maxlength: 80 },
  email: { type: String, required: true, lowercase: true, maxlength: 254, index: true },
  phone: { type: String, required: true, maxlength: 20 },
  location: { type: String, maxlength: 80 },
  experience: { type: String, maxlength: 40 },
  portfolioUrl: { type: String, maxlength: 300 },
  coverNote: { type: String, maxlength: 2000 },
  resume: {
    fileId: Schema.Types.ObjectId, originalName: String, mime: String, size: Number, sha256: String,
    iv: { type: String, select: false }, tag: { type: String, select: false },
    scan: { type: String, enum: ['clean', 'skipped'] },
  },
  status: { type: String, enum: APPLICATION_STATUSES, default: 'new', index: true },
  notes: [note],
  phoneKey: { type: String, select: false },
  dedupeKey: { type: String, unique: true, select: false },
  ipHash: { type: String, select: false },
}, { timestamps: true });
applicationSchema.index({ roleSlug: 1, createdAt: -1 });
applicationSchema.index({ createdAt: -1 });

const adminUserSchema = new Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: String,
  role: { type: String, enum: ROLES, required: true },
  status: { type: String, enum: ['active', 'disabled'], default: 'active' },
  uid: { type: String, index: true },
  lastLoginAt: Date,
  createdBy: String,
}, { timestamps: true });

const emailLogSchema = new Schema({
  to: { type: String, required: true, index: true },
  template: { type: String, required: true },
  kind: { type: String, enum: ['enquiry', 'application'], required: true },
  subject: String,
  context: Schema.Types.Mixed,
  refId: Schema.Types.ObjectId,
  status: { type: String, enum: ['queued', 'sending', 'sent', 'failed', 'suppressed', 'held'], default: 'queued', index: true },
  attempts: { type: Number, default: 0 },
  nextAttemptAt: { type: Date, default: Date.now, index: true },
  lockedAt: Date,
  sentAt: Date,
  lastError: String,
}, { timestamps: true });

const auditSchema = new Schema({
  actorEmail: String, actorRole: String, action: { type: String, index: true },
  targetType: String, targetId: String, meta: Schema.Types.Mixed, ip: String,
  at: { type: Date, default: Date.now, index: true },
}, { versionKey: false });
// Append-only: block updates/deletes through Mongoose.
for (const op of ['updateOne', 'updateMany', 'findOneAndUpdate', 'findOneAndDelete', 'deleteOne', 'deleteMany', 'replaceOne'])
  auditSchema.pre(op, () => { throw new Error('Audit logs are append-only'); });

// Website controls set in the admin panel (one document, _id "site"):
//  - homeServices: the services (max 10) shown in the home page service orbit; empty = the default 10
//  - jobsVersion: which job list (config/seedJobs.js) was copied in (so deleted jobs never come back after a restart)
const siteSettingsSchema = new Schema({
  _id: { type: String, default: 'site' },
  homeServices: { type: [String], default: [] },
  jobsVersion: { type: Number, default: 0 },
  updatedBy: String,
}, { timestamps: true, versionKey: false });

export const Enquiry = model('Enquiry', enquirySchema);
export const Application = model('Application', applicationSchema);
export const AdminUser = model('AdminUser', adminUserSchema);
export const EmailLog = model('EmailLog', emailLogSchema);
export const AuditLog = model('AuditLog', auditSchema);
export const SiteSettings = model('SiteSettings', siteSettingsSchema);

// ---- Job openings (Career page). Created and edited in the admin panel → Jobs. ----
// theme: one of the card colour sets (see JOB_THEMES); image: a website path (/images/…) or an uploaded
// picture (/api/jobs/image/<id>).
const jobSchema = new Schema({
  slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
  title: { type: String, required: true },
  cardName: String,
  cardType: String,
  department: String,
  location: String,
  type: String,
  experience: String,
  rarity: { type: Number, min: 1, max: 5, default: 4 },
  rarityLabel: String,
  theme: { type: String, default: 'midnight' },
  image: String,
  frontBlurb: String,
  cardSkills: [String], // short words on the card
  keySkills: [String],  // the full list on the job page
  shortSummary: String,
  responsibilities: [String],
  eligibility: [String],
  perks: [String],
  active: { type: Boolean, default: true, index: true },
  order: { type: Number, default: 100 },
  updatedBy: String,
}, { timestamps: true, versionKey: false });
export const Job = model('Job', jobSchema);

// pictures uploaded for job cards (small images, kept in the database)
const jobImageSchema = new Schema({
  data: { type: Buffer, required: true },
  mime: { type: String, required: true },
  size: Number,
}, { timestamps: true, versionKey: false });
export const JobImage = model('JobImage', jobImageSchema);
