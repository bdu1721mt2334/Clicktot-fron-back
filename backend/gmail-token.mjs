// One-time setup: gets GMAIL_REFRESH_TOKEN. Run it on your own computer: npm run gmail-token
// Needs GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET (a "Desktop app" client) in backend/.env.
import 'dotenv/config';
import crypto from 'node:crypto';
import http from 'node:http';

const { GMAIL_CLIENT_ID: id, GMAIL_CLIENT_SECRET: secret } = process.env;
if (!id || !secret) { console.error('First put GMAIL_CLIENT_ID and GMAIL_CLIENT_SECRET in backend/.env, then run this again.'); process.exit(1); }

const state = crypto.randomBytes(16).toString('hex');
const verifier = crypto.randomBytes(32).toString('base64url');
const finish = (res, text, code) => { res.setHeader('Content-Type', 'text/plain; charset=utf-8'); res.end(text, () => process.exit(code)); };

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://127.0.0.1');
  if (url.pathname !== '/' || url.searchParams.get('state') !== state) { res.statusCode = 404; return res.end(); }
  const code = url.searchParams.get('code');
  if (!code) { console.error('\nGoogle did not give access:', url.searchParams.get('error')); return finish(res, 'Access was not given. You can close this page.', 1); }
  try {
    const r = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      body: new URLSearchParams({ client_id: id, client_secret: secret, code, code_verifier: verifier, grant_type: 'authorization_code', redirect_uri: redirect }),
    });
    const j = await r.json();
    if (!j.refresh_token) throw new Error(j.error_description || j.error || 'no refresh token returned');
    console.log(`\nDone. Copy this line into backend/.env and keep it secret:\n\nGMAIL_REFRESH_TOKEN=${j.refresh_token}\n`);
    finish(res, 'Done. Go back to the terminal and copy the line shown there. You can close this page.', 0);
  } catch (e) { console.error('\nCould not get the token:', e.message); finish(res, 'Something went wrong. See the terminal.', 1); }
});
let redirect;
server.listen(0, '127.0.0.1', () => {
  redirect = `http://127.0.0.1:${server.address().port}`;
  const q = new URLSearchParams({
    client_id: id, redirect_uri: redirect, response_type: 'code', scope: 'https://www.googleapis.com/auth/gmail.send',
    access_type: 'offline', prompt: 'consent', state,
    code_challenge: crypto.createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256',
  });
  console.log(`Open this link in your browser and sign in with the Gmail account that will send the emails:\n\nhttps://accounts.google.com/o/oauth2/v2/auth?${q}\n\nWaiting...`);
});
