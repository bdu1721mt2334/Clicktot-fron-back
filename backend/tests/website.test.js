import './setup.js'; // must be first: ES imports are hoisted
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import express from 'express';
import request from 'supertest';
import { website } from '../src/website.js';
import { oldLink } from '../src/oldLinks.js';

test('one-app hosting: pages, files, headers and compressed copies', async () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'ct-'));
  fs.mkdirSync(path.join(d, 'assets'));
  const js = 'console.log("hello");'.repeat(100);
  fs.writeFileSync(path.join(d, 'index.html'), '<p>home</p>');
  fs.writeFileSync(path.join(d, 'assets/app-AbCd1234.js'), js);
  fs.writeFileSync(path.join(d, 'assets/app-AbCd1234.js.br'), zlib.brotliCompressSync(js));
  fs.writeFileSync(path.join(d, 'assets/app-AbCd1234.js.gz'), zlib.gzipSync(js));
  fs.writeFileSync(path.join(d, 'pic.webp'), 'x');
  fs.writeFileSync(path.join(d, '_headers'), "/*\n  X-Test: a: b\n/*.webp\n  Cache-Control: public, max-age=3600\n");
  const app = express().use(website(d));
  for (const u of ['/', '/service/seo', '/contact/', '/index.html']) {
    const r = await request(app).get(u);
    assert.equal(r.status, 200, u); assert.match(r.text, /home/); assert.match(r.headers['content-type'], /html/);
    assert.equal(r.headers['x-test'], 'a: b'); assert.match(r.headers['cache-control'], /max-age=0/);
  }
  for (const enc of ['br', 'gzip']) {
    const r = await request(app).get('/assets/app-AbCd1234.js').set('Accept-Encoding', enc);
    assert.equal(r.headers['content-encoding'], enc); assert.match(r.headers['content-type'], /javascript/);
    assert.match(r.headers['cache-control'], /immutable/); assert.equal(r.text, js);
  }
  const plain = await request(app).get('/assets/app-AbCd1234.js').set('Accept-Encoding', 'identity');
  assert.equal(plain.headers['content-encoding'], undefined); assert.equal(plain.text, js);
  assert.equal((await request(app).get('/pic.webp')).headers['cache-control'], 'public, max-age=3600');
  for (const u of ['/assets/old-XXXXXXXX.js', '/_headers', '/../package.json', '/%2e%2e/package.json']) assert.equal((await request(app).get(u)).status, 404, u);
  fs.rmSync(d, { recursive: true });
});

test('the one-app package list is the same as the backend list', () => {
  const read = (f) => JSON.parse(fs.readFileSync(new URL(f, import.meta.url)));
  const [root, api] = [read('../../package.json'), read('../package.json')];
  assert.deepEqual(root.dependencies, api.dependencies);
  assert.deepEqual(root.overrides, api.overrides);
});

test('old WordPress addresses open the matching new page', () => {
  for (const [a, b] of Object.entries({
    '/web-design-company-in-chennai/': '/service/website-development', '/web-development-in-uae': '/service/website-development',
    '/digital-analytics-and-tracking-in-trichy/': '/service/data-analytics', '/branding-agency-united-states/': '/service/branding',
    '/email-automatisation-in-salem/': '/service/email-marketing', '/ott-marketing-in-usa/': '/service/performance-marketing',
    '/best-digital-marketing-agency-in-chennai-2/': '/service/digital-marketing', '/blogs/google-ads-vs-seo/': '/blog/ppc-vs-seo',
    '/blogs/anything-else/': '/blog', '/blogs/': '/blog', '/thank-you/': '/', '/terms-and-conditions/': '/', '/privacy-policy/': '/',
    '/blogs/give-the-piano-tuner-a-slot-of-its-own/': 'gone', '/sitemap_index.xml': '/sitemap.xml',
    '/': '', '/service/seo': '', '/service-branding': '', '/blog/ppc-vs-seo': '', '/admin': '', '/contact': '', '/sitemap.xml': '', '/assets/a.js': '',
  })) assert.equal(oldLink(a), b, a);
});
