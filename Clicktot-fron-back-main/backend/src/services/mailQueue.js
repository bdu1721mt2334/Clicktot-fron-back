import nodemailer from 'nodemailer';
import { env } from '../config/env.js';
import { EmailLog } from '../models/index.js';
import { TEMPLATES, LOGO_CID } from './templates.js';
import { sendWithGmailApi } from './gmailApi.js';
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
export async function enqueue({ to, template, kind, context, refId }) {
  try {
    if (!to) return null;
    // The per-recipient daily cap protects customers/candidates from spam. Internal notifications
    // (to your own inbox) are exempt, otherwise they would be suppressed after a few enquiries a day.
    let suppressed = false;
    if (template.endsWith('Ack')) {
      const since = new Date(Date.now() - 24 * 3600e3);
      const n = await EmailLog.countDocuments({ to, createdAt: T({ $gt: since }), status: T({ $in: ['queued', 'sending', 'sent'] }) });
      suppressed = n >= env.EMAIL_MAX_PER_RECIPIENT_DAY;
    }
    return await EmailLog.create({
      to, template, kind, refId, context, subject: TEMPLATES[template](context).subject,
      status: suppressed ? 'suppressed' : 'queued', lastError: suppressed ? 'Per-recipient daily limit reached' : undefined,
    });
  } catch (e) { console.error('[mail] enqueue failed:', e.message); return null; }
}

const backoffMs = (attempt) => Math.min(60 * 60e3, 30e3 * 2 ** (attempt - 1));

export async function processQueue() {
  if (!mailReady()) return; // jobs stay queued (persisted) until email is configured
  await EmailLog.updateMany({ status: 'sending', lockedAt: T({ $lt: new Date(Date.now() - 5 * 60e3) }) }, { status: 'queued' });
  let sentLastHour = await EmailLog.countDocuments({ status: 'sent', sentAt: T({ $gt: new Date(Date.now() - 3600e3) }) });
  while (sentLastHour < env.EMAIL_MAX_PER_HOUR) {
    const job = await EmailLog.findOneAndUpdate(
      { status: 'queued', nextAttemptAt: T({ $lte: new Date() }) },
      { status: 'sending', lockedAt: new Date(), $inc: { attempts: 1 } },
      { sort: { nextAttemptAt: 1 }, new: true });
    if (!job) break;
    try {
      const m = TEMPLATES[job.template](job.context);
      await deliver({
        from: env.MAIL_FROM, to: job.to, subject: m.subject, html: m.html, text: m.text,
        attachments: [{ filename: 'clicktots-logo.png', path: LOGO_PATH, cid: LOGO_CID, contentDisposition: 'inline' }],
        // internal notifications: pressing Reply in your inbox answers the customer/candidate directly
        replyTo: job.template.endsWith('Ack') ? env.REPLY_TO : job.context?.email,
      });
      await EmailLog.updateOne({ _id: job._id }, { status: 'sent', sentAt: new Date(), lastError: null });
      sentLastHour++;
    } catch (e) {
      const dead = job.attempts >= env.EMAIL_MAX_ATTEMPTS;
      await EmailLog.updateOne({ _id: job._id }, {
        status: dead ? 'failed' : 'queued', lastError: String(e.message).slice(0, 300),
        nextAttemptAt: new Date(Date.now() + backoffMs(job.attempts)),
      });
    }
  }
}

let timer;
export function startMailWorker() {
  if (!mailReady()) console.warn(`[mail] not configured: emails are queued and will send once ${useGmailApi ? 'GMAIL_*' : 'SMTP_*'} is set.`);
  let busy = false;
  timer = setInterval(async () => {
    if (busy) return; busy = true;
    try { await processQueue(); } catch (e) { console.error('[mail] worker', e.message); } finally { busy = false; }
  }, 15000);
  timer.unref();
}
export const retryJob = (id) =>
  EmailLog.findOneAndUpdate({ _id: id, status: T({ $in: ['failed', 'suppressed'] }) }, { status: 'queued', attempts: 0, nextAttemptAt: new Date(), lastError: null }, { new: true });