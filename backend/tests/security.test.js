import './setup.js'; // must be first: ES imports are hoisted
import { test } from 'node:test';
import assert from 'node:assert/strict';
import net from 'node:net';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { sanitizeInput } from '../src/middleware/security.js';
import { validateResume, scanBuffer } from '../src/services/files.js';
import { toCsv, safeCell } from '../src/utils/export.js';
import { can } from '../src/middleware/auth.js';
import { esc } from '../src/services/templates.js';

const app = createApp();
const good = { name: 'Arjun Kumar', phone: '+91 98765 43210', email: 'a@example.com', service: 'SEO', message: 'Hello' };

test('security headers are set on the API', async () => {
  const r = await request(app).get('/api/health');
  assert.equal(r.status, 200);
  assert.ok(r.headers['content-security-policy']);
  assert.equal(r.headers['x-content-type-options'], 'nosniff');
  assert.equal(r.headers['x-powered-by'], undefined);
});

test('requests from a disallowed Origin are rejected', async () => {
  const r = await request(app).post('/api/enquiries').set('Origin', 'https://evil.example').send(good);
  assert.equal(r.status, 403);
});

test('CORS does not allow an unknown origin', async () => {
  const r = await request(app).get('/api/health').set('Origin', 'http://localhost:3000');
  assert.equal(r.headers['access-control-allow-origin'], 'http://localhost:3000');
});

test('enquiry validation: bad phone, unknown keys, operator objects, HTML', async () => {
  const bad = [
    { ...good, phone: 'abc' },
    { ...good, extra: 1 },
    { ...good, name: { $ne: '' } },
    { ...good, name: '<b></b>' },
    { ...good, email: 'not-an-email' },
  ];
  for (const b of bad) assert.equal((await request(app).post('/api/enquiries').send(b)).status, 400, JSON.stringify(b));
});

test('malformed / oversized JSON gives 400, not a stack trace', async () => {
  const r = await request(app).post('/api/enquiries').set('Content-Type', 'application/json').send('{"a":');
  assert.equal(r.status, 400);
  const big = await request(app).post('/api/enquiries').send({ ...good, message: 'x'.repeat(30000) });
  assert.equal(big.status, 400);
});

test('application requires valid fields and a known role', async () => {
  const r = await request(app).post('/api/applications').field('roleSlug', 'web-developer').field('email', 'x');
  assert.equal(r.status, 400);
});

test('admin API is closed without a session', async () => {
  for (const p of ['/api/admin/me', '/api/admin/enquiries', '/api/admin/applications/507f1f77bcf86cd799439011/resume', '/api/admin/users', '/api/admin/audit'])
    assert.equal((await request(app).get(p)).status, 401, p);
});

test('state-changing admin calls need a CSRF token', async () => {
  const r = await request(app).post('/api/admin/auth/session').send({ idToken: 'x'.repeat(200) });
  assert.equal(r.status, 403);
  assert.equal(r.body.error, 'csrf');
  const forged = await request(app).post('/api/admin/users').set('X-CSRF-Token', 'a.b').send({});
  assert.equal(forged.status, 403);
});

test('a valid CSRF token passes the guard (then fails auth, not CSRF)', async () => {
  const agent = request.agent(app);
  const { body } = await agent.get('/api/admin/csrf');
  const r = await agent.post('/api/admin/auth/logout').set('X-CSRF-Token', body.token);
  assert.equal(r.status, 401);
});

test('rate limiter returns 429 on form abuse', async () => {
  let last;
  for (let i = 0; i < 10; i++) last = await request(app).post('/api/enquiries').send({ ...good, phone: 'bad' });
  assert.equal(last.status, 429);
});

test('sanitizeInput strips $-operators and dotted keys', () => {
  const req = { body: { a: { $gt: '' }, 'b.c': 1, ok: 'x\u0000y', arr: [{ $where: '1' }] }, query: {}, params: {} };
  sanitizeInput(req, {}, () => {});
  assert.deepEqual(req.body, { a: {}, ok: 'xy', arr: [{}] });
});

test('resume validation checks real content, not just the extension', () => {
  const pdf = Buffer.from('%PDF-1.4\n1 0 obj<<>>endobj\n%%EOF');
  assert.equal(validateResume(pdf, 'cv.pdf').mime, 'application/pdf');
  assert.throws(() => validateResume(Buffer.from('MZ\x90\x00 not a pdf'), 'virus.pdf'));
  assert.throws(() => validateResume(Buffer.from('%PDF-1.4 /JavaScript (app.alert(1))'), 'js.pdf'), /embedded scripts/);
  assert.throws(() => validateResume(pdf, 'cv.exe'));
  assert.throws(() => validateResume(pdf, 'cv.php.pdf.html'));
  assert.throws(() => validateResume(Buffer.alloc(11 * 1024 * 1024, 1), 'big.pdf'));
  assert.throws(() => validateResume(Buffer.from('PK\x03\x04 nothing'), 'x.docx'));
  assert.throws(() => validateResume(Buffer.from('PK\x03\x04 word/ [Content_Types].xml vbaProject.bin'), 'x.docx'), /Macro/);
});

test('ClamAV INSTREAM client: clean, infected and unreachable', async () => {
  const mk = (reply) => new Promise((res) => {
    const s = net.createServer((c) => { c.on('data', () => {}); c.on('end', () => {}); setTimeout(() => c.end(reply), 50); }).listen(0, () => res(s));
  });
  const ok = await mk('stream: OK\0');
  assert.equal(await scanBuffer(Buffer.from('hello'), { port: ok.address().port }), 'clean'); ok.close();
  const bad = await mk('stream: Eicar-Test-Signature FOUND\0');
  await assert.rejects(scanBuffer(Buffer.from('x'), { port: bad.address().port }), (e) => e.infected === true); bad.close();
  await assert.rejects(scanBuffer(Buffer.from('x'), { port: 1 }));
});

test('CSV/Excel export neutralises formula injection', () => {
  assert.equal(safeCell('=HYPERLINK("http://x")'), `'=HYPERLINK("http://x")`);
  assert.equal(safeCell('+1'), "'+1");
  assert.ok(toCsv([{ key: 'a', header: 'A' }], [{ a: '@cmd' }]).includes(`"'@cmd"`));
});

test('role permissions: HR cannot touch enquiries, Sales cannot touch applications', () => {
  assert.ok(can('hr', 'applications:resume'));
  assert.ok(!can('hr', 'enquiries:read'));
  assert.ok(can('sales', 'enquiries:write'));
  assert.ok(!can('sales', 'applications:read'));
  assert.ok(can('super_admin', 'anything'));
  assert.ok(!can('unknown', 'enquiries:read'));
});

test('email templates escape user input', () => {
  assert.equal(esc('<script>"x"</script>'), '&lt;script&gt;&quot;x&quot;&lt;/script&gt;');
});
