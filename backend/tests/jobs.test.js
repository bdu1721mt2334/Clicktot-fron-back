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

test('the 21 jobs are copied in once, other jobs are hidden, and admin changes survive a restart', async () => {
  const db = new Map([['web-developer', { active: true }], ['hr-manager', { active: false, title: 'old' }]]); let site = { jobsSeeded: true };
  M.SiteSettings.findById = () => q(site);
  M.SiteSettings.findByIdAndUpdate = async (_id, d) => { site = { ...site, ...d }; };
  M.Job.findOneAndUpdate = async ({ slug }, d) => { db.set(slug, { ...db.get(slug), ...d }); };
  M.Job.updateMany = async (f, d) => { for (const [k, v] of db) if (!f.slug.$nin.includes(k)) Object.assign(v, d); };
  await seedJobs();
  assert.equal([...db.values()].filter((j) => j.active).length, 21);
  assert.equal(db.get('web-developer').active, false);
  assert.equal(db.get('hr-manager').title, 'HR Manager');
  db.delete('videographer'); db.get('hr-manager').title = 'Edited in admin';
  await seedJobs();
  assert.equal(db.has('videographer'), false); assert.equal(db.get('hr-manager').title, 'Edited in admin');
});

test('when the list is already in, only the new job is added and the dropped one hidden', async () => {
  let site = { jobsVersion: 3 }; const made = []; let hidden; let there = null;
  M.SiteSettings.findById = () => q(site);
  M.SiteSettings.findByIdAndUpdate = async (_id, d) => { site = d; };
  M.Job.findOneAndUpdate = async () => { throw new Error('must not overwrite'); };
  M.Job.exists = async () => there;
  M.Job.create = async (d) => { await new M.Job(d).validate(); made.push(d.slug); };
  M.Job.updateMany = async (f, d) => { hidden = [f.slug.$in, d]; };
  await seedJobs();
  assert.deepEqual(made, ['website-mobile-application-developer']);
  assert.deepEqual(hidden, [['full-stack-web-developer'], { active: false }]); assert.equal(site.jobsVersion, 4);
  site = { jobsVersion: 3 }; there = { _id: 1 }; await seedJobs();
  assert.equal(made.length, 1); assert.equal(site.jobsVersion, 4);
  await seedJobs(); assert.equal(made.length, 1);
});

test('a failed copy is tried again at the next start', async () => {
  let site = null; let n = 0;
  M.SiteSettings.findById = () => q(site);
  M.SiteSettings.findByIdAndUpdate = async (_id, d) => { site = d; };
  M.Job.findOneAndUpdate = async () => { if (++n === 3) throw new Error('database is away'); };
  M.Job.updateMany = async () => {};
  await seedJobs(); assert.equal(site, null);
  await seedJobs(); assert.equal(site.jobsVersion, 4);
});

test('every job in the list can be saved in the admin panel and has its own picture', async () => {
  const { SEED_JOBS } = await import('../src/config/seedJobs.js');
  const { jobSchema } = await import('../src/routes/admin.js');
  const { existsSync } = await import('node:fs');
  assert.equal(new Set(SEED_JOBS.map((j) => j.slug)).size, 21);
  assert.equal(new Set(SEED_JOBS.map((j) => j.image)).size, 21);
  for (const { slug, ...job } of SEED_JOBS) {
    const p = jobSchema.safeParse(job);
    assert.ok(p.success, `${slug}: ${JSON.stringify(p.error?.issues)}`);
    assert.deepEqual(p.data, job, slug);
    assert.ok(existsSync(new URL(`../../frontend/public${job.image}`, import.meta.url)), job.image);
    await new M.Job({ slug, ...job }).validate();
  }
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
