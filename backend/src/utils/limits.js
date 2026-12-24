// How often one person may write to us. A person = the same email OR the same phone number.
import mongoose from 'mongoose';
import { Enquiry, Application } from '../models/index.js';
const T = mongoose.trusted;

export const ENQUIRIES_PER_DAY = 3; // after this, a message is kept for the admin and no email goes out until it is allowed
export const KEPT_PER_DAY = 10; // after this, nothing more is kept that day (stops someone filling the database)
export const REAPPLY_DAYS = 30;
export const ENQUIRY_LIMIT_MESSAGE = `You have already contacted us ${ENQUIRIES_PER_DAY} times today. Please come back tomorrow.`;
export const REAPPLY_MESSAGE = `You have already applied for this job. You can apply for it again ${REAPPLY_DAYS} days after your last application.`;

const IST = 5.5 * 3600e3;
/** 12 midnight today in India, so "tomorrow" is the visitor's tomorrow. */
export const startOfToday = (now = Date.now()) => new Date(Math.floor((now + IST) / 864e5) * 864e5 - IST);
export const phoneKey = (p) => String(p || '').replace(/\D/g, '').slice(-10);
const samePerson = ({ email, phone }) => [...(email ? [{ email }] : []), { phoneKey: phoneKey(phone) }];

/** the very same message again within 10 seconds is a double click */
export const doubleClick = (d) => Enquiry.findOne({
  email: d.email ?? null, phone: d.phone, service: d.service ?? null, message: d.message ?? null, createdAt: T({ $gt: new Date(Date.now() - 10e3) }),
}).select('held').lean();
export const enquiriesToday = (d) => Enquiry.countDocuments({ $or: samePerson(d), createdAt: T({ $gte: startOfToday() }) });
export const appliedRecently = (d) => Application.exists({
  roleSlug: d.roleSlug, $or: samePerson(d), createdAt: T({ $gt: new Date(Date.now() - REAPPLY_DAYS * 864e5) }),
});
