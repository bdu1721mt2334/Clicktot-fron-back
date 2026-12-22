import './setup.js'; // must be first
process.env.MAIL_PROVIDER = 'gmail-api';
process.env.GMAIL_CLIENT_ID = 'id'; process.env.GMAIL_CLIENT_SECRET = 'secret'; process.env.GMAIL_REFRESH_TOKEN = 'refresh';
process.env.REPLY_TO = 'team@example.com';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
const { EmailLog } = await import('../src/models/index.js');
const { processQueue } = await import('../src/services/mailQueue.js');

const realFetch = globalThis.fetch;
after(() => { globalThis.fetch = realFetch; });
const json = (status, body) => new Response(JSON.stringify(body), { status });
async function run(jobs, onToken, onSend) {
  const updates = [], calls = { token: 0, sent: [] };
  EmailLog.updateMany = async () => {}; EmailLog.countDocuments = async () => 0;
  EmailLog.findOneAndUpdate = async () => jobs.shift() || null;
  EmailLog.updateOne = async (_q, u) => { updates.push(u); };
  globalThis.fetch = async (url, o) => {
    if (url === 'https://oauth2.googleapis.com/token') return onToken(++calls.token);
    assert.equal(url, 'https://gmail.googleapis.com/gmail/v1/users/me/messages/send');
    calls.sent.push({ auth: o.headers.Authorization, mime: Buffer.from(JSON.parse(o.body).raw, 'base64url').toString() });
    return onSend(calls.sent.length);
  };
  await processQueue();
  return { updates, calls };
}
const ack = (i) => ({ _id: i, attempts: 1, to: 'cust@example.com', template: 'enquiryAck', context: { name: 'Arjun', email: 'cust@example.com' } });
const sales = { _id: 9, attempts: 1, to: 'sales@example.com', template: 'enquirySales', context: { name: 'Arjun', phone: '1', email: 'cust@example.com' } };

test('Gmail API: an expired refresh token keeps the job and explains the fix', async () => {
  const { updates, calls } = await run([ack(1)], () => json(400, { error: 'invalid_grant' }), () => json(200, {}));
  assert.equal(calls.sent.length, 0);
  assert.equal(updates[0].status, 'queued');
  assert.match(updates[0].lastError, /gmail-token/);
});
test('Gmail API: sends both emails with logo and reply address, reusing one access token', async () => {
  const { updates, calls } = await run([ack(1), sales], () => json(200, { access_token: 'A', expires_in: 3600 }), () => json(200, { id: 'x' }));
  assert.deepEqual(updates.map((u) => u.status), ['sent', 'sent']);
  assert.equal(calls.token, 1);
  assert.equal(calls.sent[0].auth, 'Bearer A');
  assert.match(calls.sent[0].mime, /^To: cust@example\.com/m);
  assert.match(calls.sent[0].mime, /^Reply-To: team@example\.com/m);
  assert.match(calls.sent[0].mime, /^Content-Id: <clicktots-logo>/im);
  assert.match(calls.sent[1].mime, /^Reply-To: cust@example\.com/m);
});
test('Gmail API: a rejected access token is refreshed once and the email still goes out', async () => {
  const { updates, calls } = await run([ack(1)], () => json(200, { access_token: 'B', expires_in: 3600 }), (n) => (n === 1 ? json(401, {}) : json(200, {})));
  assert.equal(updates[0].status, 'sent');
  assert.equal(calls.sent[1].auth, 'Bearer B');
});
test('Gmail API: a send error is recorded and the job is retried later', async () => {
  const { updates } = await run([ack(1)], () => json(200, { access_token: 'C' }), () => json(403, { error: { message: 'Gmail API has not been used in project' } }));
  assert.equal(updates[0].status, 'queued');
  assert.match(updates[0].lastError, /has not been used/);
});
