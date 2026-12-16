// Offline: Firebase and the database are replaced by in-memory stand-ins.
import './setup.js'; // must be first: ES imports are hoisted
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import { initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { AdminUser, AuditLog } from '../src/models/index.js';
import { createApp } from '../src/app.js';

initializeApp({ projectId: 'demo-test' });
const fb = getAuth();
const app = createApp();
const PASS = 'Chosen-Pass-1';
let role, users, logins, audits, failWith;

beforeEach(() => { role = 'super_admin'; users = []; logins = new Map(); audits = []; failWith = null; });
fb.verifySessionCookie = async () => ({ email: 'boss@example.com', email_verified: true, uid: 'boss', role });
fb.createUser = async (u) => {
  if (failWith) throw Object.assign(new Error('firebase'), { code: failWith });
  if (logins.has(u.email)) throw Object.assign(new Error('exists'), { code: 'auth/email-already-exists' });
  logins.set(u.email, { uid: `uid-${u.email}`, ...u });
};
fb.getUserByEmail = async (email) => logins.get(email);
fb.updateUser = async (uid, patch) => { for (const l of logins.values()) if (l.uid === uid) Object.assign(l, patch); };
AdminUser.findOne = () => ({ lean: async () => ({ _id: 'boss', uid: 'boss', email: 'boss@example.com', role, status: 'active' }) });
AdminUser.exists = async ({ email }) => users.find((u) => u.email === email) || null;
AdminUser.create = async (d) => { const doc = new AdminUser(d); users.push(doc); return doc; };
AdminUser.deleteOne = async ({ _id }) => { users = users.filter((u) => u._id !== _id); };
AuditLog.create = async (d) => { audits.push(d); };

async function create(body) {
  const agent = request.agent(app);
  const { body: { token }, headers } = await agent.get('/api/admin/csrf');
  const cookie = [headers['set-cookie'][0].split(';')[0], 'ct_admin_session=x'].join('; ');
  return request(app).post('/api/admin/users').set('Cookie', cookie).set('X-CSRF-Token', token).send(body);
}

test('the password set by the Super Admin becomes the login password and is stored nowhere else', async () => {
  const r = await create({ email: 'New@Example.com', role: 'hr', password: PASS });
  assert.equal(r.status, 201);
  assert.equal(r.body.firebase, 'created');
  assert.equal(logins.get('new@example.com').password, PASS);
  assert.equal(logins.get('new@example.com').emailVerified, true);
  assert.equal(users[0].role, 'hr');
  for (const x of [r.body, users, audits]) assert.ok(!JSON.stringify(x).includes(PASS));
  assert.equal(audits[0].action, 'users.create');
});

test('an email that already has a Firebase login gets the new password', async () => {
  logins.set('old@example.com', { uid: 'old', email: 'old@example.com', emailVerified: false, password: 'previous' });
  const r = await create({ email: 'old@example.com', role: 'sales', password: PASS });
  assert.equal(r.body.firebase, 'existing');
  assert.equal(logins.get('old@example.com').password, PASS);
  assert.equal(logins.get('old@example.com').emailVerified, true);
});

test('missing or short passwords are refused and nothing is created', async () => {
  assert.equal((await create({ email: 'a@example.com', role: 'hr' })).status, 400);
  const r = await create({ email: 'a@example.com', role: 'hr', password: 'short' });
  assert.equal(r.status, 400);
  assert.match(r.body.error, /at least 8/);
  assert.equal(users.length + logins.size, 0);
});

test('a user who is already approved is refused and keeps their password', async () => {
  await create({ email: 'a@example.com', role: 'hr', password: PASS });
  assert.equal((await create({ email: 'a@example.com', role: 'hr', password: 'Another-Pass-2' })).status, 409);
  assert.equal(logins.get('a@example.com').password, PASS);
});

test('if Firebase fails, no half-created user is left behind', async () => {
  failWith = 'auth/internal-error';
  assert.equal((await create({ email: 'a@example.com', role: 'hr', password: PASS })).status, 502);
  assert.equal(users.length, 0);
  assert.equal(audits.length, 0);
});

test('HR and Sales cannot create users', async () => {
  for (role of ['hr', 'sales']) assert.equal((await create({ email: 'a@example.com', role: 'super_admin', password: PASS })).status, 403);
  assert.equal(users.length + logins.size, 0);
});
