import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { EmailLog, Enquiry } from '../models/index.js';
import { TEMPLATES, LOGO_CID } from './templates.js';
import { sendWithGmailApi } from './gmailApi.js';
import { startOfToday } from '../utils/limits.js';
import mongoose from 'mongoose';
import { fileURLToPath } from 'node:url';
const T = mongoose.trusted;
const LOGO_PATH = fileURLToPath(new URL('../assets/clicktots-logo.png', import.meta.url));

let transport;
const useGmailApi = env.MAIL_PROVIDER === 'gmail-api';
const mailReady = () => Boolean(useGmailApi
  ? env.GMAIL_CLIENT_ID && env.GMAIL_CLIENT_SECRET && env.GMAIL_REFRESH_TOKEN
  : env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASS);
const deliver = (mail) => (useGmailApi ? sendWithGmailApi(mail) : getTransport().sendMail(mail));
const getTransport = () =>
  (transport ??= nodemailer.createTransport({
    host: env.SMTP_HOST, port: env.SMTP_PORT, secure: env.SMTP_SECURE,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASS },
    pool: true, maxConnections: 2, maxMessages: 50, connectionTimeout: 10000, socketTimeout: 20000,
  }));

/** Persist an email job. Never throws: a mail problem must not lose or fail a submission. */
export async function enqueue({ to, template, kind, context, refId, held = false }) {
  try {
    if (!to) return null;
    // The per-recipient daily cap protects customers/candidates from spam. Internal notifications
    // (to your own inbox) are exempt, otherwise they would be suppressed after a few enquiries a day.
    let suppressed = false;
    if (!held && template.endsWith('Ack')) {
      const n = await EmailLog.countDocuments({ to, template: T({ $regex: /Ack$/ }), createdAt: T({ $gte: startOfToday() }), status: T({ $nin: ['suppressed', 'held'] }) });
      suppressed = n >= env.EMAIL_MAX_PER_RECIPIENT_DAY;
    }
    const job = await EmailLog.create({
      to, template, kind, refId, context, subject: TEMPLATES[template](context).subject,
      status: held ? 'held' : suppressed ? 'suppressed' : 'queued',
      lastError: held ? 'More than 3 messages in one day. Waiting for your permission' : suppressed ? 'This person already got the most emails allowed for one day' : undefined,
    });
    if (!suppressed && !held) kick();
    return job;
  } catch (e) { console.error('[mail] enqueue failed:', e.message); return null; }
}

const backoffMs = (attempt) => Math.min(60 * 60e3, 30e3 * 2 ** (attempt - 1));

/** Sends one email that is already marked "sending". Returns null when it went out, or the reason it did not. */
async function sendOne(job) {
  try {
    const m = TEMPLATES[job.template](job.context);
    await deliver({
      from: env.MAIL_FROM, to: job.to, subject: m.subject, html: m.html, text: m.text,
      attachments: [{ filename: 'clicktots-logo.png', path: LOGO_PATH, cid: LOGO_CID, contentDisposition: 'inline' }],
      // internal notifications: pressing Reply in your inbox answers the customer/candidate directly
      replyTo: job.template.endsWith('Ack') ? env.REPLY_TO : job.context?.email,
    });
  } catch (e) {
    const reason = String(e.message).slice(0, 300);
    // "failed" at once, so the admin panel shows the truth; it is still tried again by itself until the last attempt
    await EmailLog.updateOne({ _id: job._id }, { status: 'failed', lastError: reason, nextAttemptAt: new Date(Date.now() + backoffMs(job.attempts)) });
    return reason;
  }
  await EmailLog.updateOne({ _id: job._id }, { status: 'sent', sentAt: new Date(), lastError: null });
  return null;
}

export async function processQueue() {
  if (!mailReady()) return; // emails wait (saved) until email is configured
  await EmailLog.updateMany({ status: 'sending', lockedAt: T({ $lt: new Date(Date.now() - 5 * 60e3) }) }, { status: 'queued' });
  let sentLastHour = await EmailLog.countDocuments({ status: 'sent', sentAt: T({ $gt: new Date(Date.now() - 3600e3) }) });
  while (sentLastHour < env.EMAIL_MAX_PER_HOUR) {
    const job = await EmailLog.findOneAndUpdate(
      { status: T({ $in: ['queued', 'failed'] }), attempts: T({ $lt: env.EMAIL_MAX_ATTEMPTS }), nextAttemptAt: T({ $lte: new Date() }) },
      { status: 'sending', lockedAt: new Date(), $inc: { attempts: 1 } },
      { sort: { nextAttemptAt: 1 }, new: true });
    if (!job) break;
    if (!(await sendOne(job))) sentLastHour++;
  }
}

// One sender at a time. A new email starts it at once (no waiting for the timer); an email that arrives while it is
// sending is picked up by one more round straight after.
let timer; let busy = false; let again = false;
async function work() {
  if (busy) { again = true; return; }
  busy = true;
  try { do { again = false; await processQueue(); } while (again); }
  catch (e) { console.error('[mail] worker', e.message); } finally { busy = false; }
}
const kick = () => { if (timer) setImmediate(work); }; // only once the server has started its mail worker

export function startMailWorker() {
  if (!mailReady()) console.warn(`[mail] not configured: emails are queued and will send once ${useGmailApi ? 'GMAIL_*' : 'SMTP_*'} is set.`);
  timer = setInterval(work, 15000); // safety net: tries failed emails again
  timer.unref();
  kick(); // anything left from before a restart goes out now
}
/** "Send now" in the admin panel: sends this email while the button waits. Returns { sent } or { error } with the reason. */
export async function sendNow(id) {
  if (!mailReady()) return { error: 'Email is not set up on the server yet. Check the mail settings on Render.' };
  const job = await EmailLog.findOneAndUpdate(
    { _id: id, status: T({ $in: ['queued', 'failed', 'suppressed', 'held'] }) },
    { status: 'sending', lockedAt: new Date(), $inc: { attempts: 1 } }, { new: true });
  if (!job) return { error: 'This email is already sent, or is being sent right now.' };
  const reason = await sendOne(job);
  return reason ? { error: `Not sent. ${reason}` } : { sent: true };
}

/** The admin decides about an enquiry over the daily limit. allow: its emails go out now; otherwise they never do. */
export async function decideHeld(enquiryId, allow) {
  if (allow && !mailReady()) return { error: 'Email is not set up on the server yet. Check the mail settings on Render.' };
  const enquiry = await Enquiry.findOneAndUpdate({ _id: enquiryId, held: true }, { held: false }); // only one click can win
  if (!enquiry) return { error: 'This one is already decided.' };
  if (!allow) {
    await EmailLog.updateMany({ refId: enquiryId, status: 'held' }, { status: 'suppressed', lastError: 'You chose not to send this' });
    return { ok: true };
  }
  const jobs = await EmailLog.find({ refId: enquiryId, status: 'held' }).select('_id').lean();
  const results = [];
  for (const j of jobs) results.push(await sendNow(j._id));
  return results.find((x) => x.error) || { ok: true };
}
