import './setup.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';

const M = await import('../src/models/index.js');
const { createApp } = await import('../src/app.js');
const { jobTitleFor, seedJobs, tidyJobImages } = await import('../src/services/jobs.js');
const { toXlsx } = await import('../src/utils/export.js');
const app = createApp();
const q = (v) => ({ select: () => q(v), sort: () => q(v), lean: async () => v });
const failing = () => { const e = () => { throw new Error('database is away'); }; return { select: failing, sort: failing, lean: async () => e() }; };

test('a database problem answers with an error instead of hanging or crashing', { timeout: 5000 }, async () => {
  M.JobImage.findById = failing;
  const pic = await request(app).get('/api/jobs/image/' + 'a'.repeat(24));
  assert.equal(pic.status, 500); assert.doesNotMatch(JSON.stringify(pic.body), /database is away/);
  M.Job.find = failing;
  assert.equal((await request(app).get('/api/jobs')).status, 503);
  M.Job.findOne = failing;
  const a = await request(app).post('/api/applications').field({ roleSlug: 'web-developer', fullName: 'Test Person', email: 'a@b.com', phone: '9876543210', consent: 'true' }).attach('resume', Buffer.from('%PDF-1.4'), 'cv.pdf');
  assert.ok([400, 500].includes(a.status));
});

test('hidden, deleted and unknown jobs take no applications', async () => {
  let asked;
  M.Job.findOne = (f) => { asked = f; return q(null); };
  assert.equal(await jobTitleFor('web-developer'), null);
  assert.equal(asked.active, true);
  M.Job.findOne = () => q({ title: 'Accountant' });
  assert.equal(await jobTitleFor('accountant'), 'Accountant');
});

test('the starting jobs are added once only', async () => {
  let added = 0; let site = null;
  M.SiteSettings.findById = () => q(site);
  M.SiteSettings.findByIdAndUpdate = async (_id, d) => { site = d; };
  M.Job.estimatedDocumentCount = async () => 0;
  M.Job.insertMany = async (l) => { added += l.length; };
  await seedJobs(); await seedJobs();
  assert.equal(added, 5);
});

test('a job picture is removed only when no job uses it', async () => {
  const id = 'b'.repeat(24); const gone = []; let filter;
  M.JobImage.findByIdAndDelete = async (i) => gone.push(i);
  M.JobImage.deleteMany = async (f) => { filter = f; };
  M.Job.find = () => q([{ image: `/api/jobs/image/${id}` }]);
  await tidyJobImages(`/api/jobs/image/${id}`); assert.deepEqual(gone, []);
  assert.deepEqual(filter._id.$nin, [id]);
  M.Job.find = () => q([{ image: '/images/career-brand.webp' }]);
  await tidyJobImages(`/api/jobs/image/${id}`); assert.deepEqual(gone, [id]);
  await tidyJobImages('/images/career-brand.webp'); assert.equal(gone.length, 1);
});

test('Excel export still works with the updated packages', async () => {
  const buf = Buffer.from(await toXlsx([{ key: 'name', header: 'name' }], [{ name: 'Asha' }, { name: '=1+1' }], 'enquiries'));
  assert.equal(buf.subarray(0, 2).toString(), 'PK');
  const { default: ExcelJS } = await import('exceljs');
  const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf);
  assert.equal(wb.worksheets[0].getRow(2).getCell(1).value, 'Asha');
  assert.notEqual(wb.worksheets[0].getRow(3).getCell(1).type, ExcelJS.ValueType.Formula);
});
test.after?.(() => mongoose.disconnect());
