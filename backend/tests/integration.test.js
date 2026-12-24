// Runs only when TEST_MONGODB_URI points at a THROWAWAY database (never production).
import './setup.js';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
const URI = process.env.TEST_MONGODB_URI;
const skip = !URI && 'set TEST_MONGODB_URI to run DB integration tests';
let request, mongoose, Enquiry, EmailLog, Application, Job, app;
before(async () => {
  if (skip) return;
  process.env.MONGODB_URI = URI;
  Object.assign(process.env, { MAIL_PROVIDER: 'gmail-api', GMAIL_CLIENT_ID: 'id', GMAIL_CLIENT_SECRET: 's', GMAIL_REFRESH_TOKEN: 'r' });
  const real = globalThis.fetch; // no real email leaves the tests
  globalThis.fetch = async (u, o) => (String(u).includes('googleapis.com') ? new Response(JSON.stringify({ access_token: 'T', expires_in: 3600 })) : real(u, o));
  process.env.SALES_NOTIFY_TO = 'sales@example.com';
  request = (await import('supertest')).default;
  mongoose = (await import('mongoose')).default;
  ({ Enquiry, EmailLog, Application, Job } = await import('../src/models/index.js'));
  await mongoose.connect(URI);
  await Enquiry.deleteMany({}); await EmailLog.deleteMany({}); await Application.deleteMany({}); await Job.deleteMany({});
  app = (await import('../src/app.js')).createApp();
});
after(async () => { if (!skip) await mongoose.disconnect(); });

test('enquiry is stored, emails are queued, duplicates are not stored twice', { skip }, async () => {
  const body = { name: 'Test User', phone: '9876543210', email: 'u@example.com', service: 'SEO', message: 'hi' };
  assert.equal((await request(app).post('/api/enquiries').send(body)).status, 201);
  assert.equal((await request(app).post('/api/enquiries').send(body)).status, 200);
  assert.equal(await Enquiry.countDocuments(), 1);
  assert.equal(await EmailLog.countDocuments({ status: 'queued' }), 2); // sales notification + client ack, saved even with no SMTP
});

test('the 4th and 5th enquiry of a day wait for the admin: no email until it is allowed', { skip }, async () => {
  const { decideHeld } = await import('../src/services/mailQueue.js');
  await Enquiry.deleteMany({}); await EmailLog.deleteMany({});
  const send = (o) => request(app).post('/api/enquiries').send({ name: 'Test User', phone: '9876543210', email: 'u@example.com', ...o });
  for (const m of ['one', 'two', 'three']) assert.equal((await send({ message: m })).status, 201);
  const no = await send({ message: 'four' });
  assert.equal(no.status, 429); assert.match(no.body.error, /3 times today.*tomorrow/);
  assert.equal((await send({ message: 'four' })).status, 429, 'double click on the 4th: still the same answer');
  assert.equal(await Enquiry.countDocuments(), 4);
  assert.equal(await (await import('../src/utils/limits.js')).enquiriesToday({ phone: '+91 98765-43210' }), 4, 'same person, number typed another way');
  assert.equal(await EmailLog.countDocuments({ status: 'queued' }), 6);
  assert.equal(await EmailLog.countDocuments({ status: 'held' }), 2);
  const four = await Enquiry.findOne({ message: 'four' }); assert.equal(four.tryNo, 4); assert.equal(four.held, true);
  // allowed: both emails go out, once
  assert.deepEqual(await decideHeld(four._id, true), { ok: true });
  assert.equal(await EmailLog.countDocuments({ refId: four._id, status: 'sent' }), 2);
  assert.match((await decideHeld(four._id, true)).error, /already decided/);
  // the 5th waits again, also with another phone number; refused: never sent
  assert.equal((await send({ message: 'five', phone: '9000000001' })).status, 429);
  const five = await Enquiry.findOne({ message: 'five' }); assert.equal(five.tryNo, 5); assert.equal(five.held, true);
  assert.deepEqual(await decideHeld(five._id, false), { ok: true });
  assert.equal(await EmailLog.countDocuments({ refId: five._id, status: 'suppressed' }), 2);
  // yesterday's messages do not count
  await Enquiry.collection.updateMany({}, { $set: { createdAt: new Date(Date.now() - 864e5) } });
  const { enquiriesToday } = await import('../src/utils/limits.js');
  assert.equal(await enquiriesToday({ email: 'u@example.com', phone: '+91 98765-43210' }), 0);
});

test('the same job can be applied for again only after 30 days', { skip }, async () => {
  const { appliedRecently, phoneKey } = await import('../src/utils/limits.js');
  const make = (days, o = {}) => Application.create({ roleSlug: 'hr-manager', roleTitle: 'HR', fullName: 'A B', email: 'a@b.com', phone: '9876543210', phoneKey: phoneKey('9876543210'), dedupeKey: String(Math.random()), ...o })
    .then((d) => Application.collection.updateOne({ _id: d._id }, { $set: { createdAt: new Date(Date.now() - days * 864e5) } }));
  const me = { roleSlug: 'hr-manager', email: 'a@b.com', phone: '9876543210' };
  await make(31); assert.equal(await appliedRecently(me), null);
  await make(29); assert.ok(await appliedRecently(me));
  assert.ok(await appliedRecently({ ...me, email: 'new@b.com', phone: '+91 98765 43210' }), 'same phone');
  assert.equal(await appliedRecently({ ...me, roleSlug: 'videographer' }), null, 'another job is fine');
  await Job.create({ slug: 'hr-manager', title: 'HR Manager', active: true }).catch(() => Job.collection.insertOne({ slug: 'hr-manager', title: 'HR Manager', active: true }));
  const r = await request(app).post('/api/applications').field({ roleSlug: 'hr-manager', fullName: 'Test Person', email: 'a@b.com', phone: '9876543210', location: 'Chennai', experience: '2', portfolioUrl: 'https://x.com/a' }).attach('resume', Buffer.from('%PDF-1.4'), 'cv.pdf');
  assert.equal(r.status, 409); assert.match(r.body.error, /30 days/);
});
