// Runs only when TEST_MONGODB_URI points at a THROWAWAY database (never production).
import './setup.js';
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
const URI = process.env.TEST_MONGODB_URI;
const skip = !URI && 'set TEST_MONGODB_URI to run DB integration tests';
let request, mongoose, Enquiry, EmailLog, app;
before(async () => {
  if (skip) return;
  process.env.MONGODB_URI = URI;
  process.env.SALES_NOTIFY_TO = 'sales@example.com';
  request = (await import('supertest')).default;
  mongoose = (await import('mongoose')).default;
  ({ Enquiry, EmailLog } = await import('../src/models/index.js'));
  await mongoose.connect(URI);
  await Enquiry.deleteMany({}); await EmailLog.deleteMany({});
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
