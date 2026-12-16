// Sends email through the Gmail API (HTTPS, port 443), for hosts that block SMTP ports (e.g. Render's free plan).
// Nodemailer still builds the message (same designs, same inline logo); only the delivery is different.
import nodemailer from 'nodemailer';
import { env } from '../config/env.js';

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const SEND_URL = 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send';
const builder = nodemailer.createTransport({ streamTransport: true, buffer: true, newline: 'windows' });

let token; // { value, expiresAt }: access tokens last about an hour, so one is reused until it is nearly expired
async function accessToken() {
  if (token && token.expiresAt > Date.now()) return token.value;
  const r = await fetch(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({
      client_id: env.GMAIL_CLIENT_ID, client_secret: env.GMAIL_CLIENT_SECRET,
      refresh_token: env.GMAIL_REFRESH_TOKEN, grant_type: 'refresh_token',
    }),
    signal: AbortSignal.timeout(15000),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) {
    if (j.error === 'invalid_grant') throw new Error('Gmail access expired or was removed. Run "npm run gmail-token" again and update GMAIL_REFRESH_TOKEN.');
    throw new Error(`Gmail sign-in failed (${j.error || r.status}). Check GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET.`);
  }
  token = { value: j.access_token, expiresAt: Date.now() + (Number(j.expires_in) || 3600) * 1000 - 60e3 };
  return token.value;
}

export async function sendWithGmailApi(mail) {
  const { message } = await builder.sendMail(mail);
  const body = JSON.stringify({ raw: message.toString('base64url') });
  const post = async () => fetch(SEND_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${await accessToken()}`, 'Content-Type': 'application/json' },
    body, signal: AbortSignal.timeout(30000),
  });
  let r = await post();
  if (r.status === 401) { token = undefined; r = await post(); } // token revoked early: get a new one, once
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    throw new Error(`Gmail API: ${j.error?.message || r.status}`);
  }
}
