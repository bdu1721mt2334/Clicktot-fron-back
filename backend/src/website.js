// Purpose: Serve the built website and admin panel from this server, when it hosts everything as one app (HOSTINGER.md).
//   On Render + Cloudflare the website is not built here, so website() is simply not used.
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { oldLink } from './oldLinks.js';

/** Send the ready-made smaller copy (file.js.br / file.js.gz, see build-all.mjs) when the browser accepts it. */
export function compressed(dist) {
  const has = new Set(fs.readdirSync(dist, { recursive: true }).map((f) => `/${String(f).replaceAll('\\', '/')}`).filter((f) => /\.(br|gz)$/.test(f)));
  return (req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    if (!has.has(`${req.path}.br`)) return next();
    res.vary('Accept-Encoding');
    const enc = req.acceptsEncodings('br', 'gzip', 'identity');
    if (enc !== 'br' && enc !== 'gzip') return next();
    res.type(path.extname(req.path));
    res.set('Content-Encoding', enc);
    req.url = `${req.path}${enc === 'br' ? '.br' : '.gz'}`;
    next();
  };
}

/** dist/_headers (written by frontend/scripts/security-headers.ts) → [{ test, headers }] */
export function readHeaders(file) {
  const rules = [];
  if (!fs.existsSync(file)) return rules;
  for (const line of fs.readFileSync(file, 'utf8').split('\n')) {
    if (!line.trim()) continue;
    if (!/^\s/.test(line)) {
      const re = line.trim().split('*').map((s) => s.replace(/[.+?^${}()|[\]\\]/g, '\\$&')).join('.*');
      rules.push({ test: new RegExp(`^${re}$`), headers: {} });
    } else {
      const i = line.indexOf(':');
      rules.at(-1).headers[line.slice(0, i).trim()] = line.slice(i + 1).trim();
    }
  }
  return rules;
}

const HASHED = /^\/assets\/.+-[\w-]{8}\.(js|css|woff2?|webp|png|svg|glb|wasm)(\.br|\.gz)?$/; // the name changes with the content
const FILE = /\.(js|css|map|json|webp|avif|png|jpe?g|gif|svg|ico|woff2?|glb|wasm|mp4|webm|txt|xml|php|br|gz)$/i;

export function website(dist) {
  const r = express.Router();
  const small = compressed(dist);
  const rules = readHeaders(path.join(dist, '_headers'));
  r.use((req, res, next) => {
    const to = oldLink(req.path);
    if (to === 'gone') return res.status(410).type('txt').send('This page was removed.');
    if (to) return res.redirect(301, to);
    for (const { test, headers } of rules) if (test.test(req.path)) res.set(headers);
    if (HASHED.test(req.path)) res.set('Cache-Control', 'public, max-age=31536000, immutable');
    if (req.path === '/_headers') return res.status(404).end();
    if (req.path === '/') req.url = '/index.html';
    next();
  });
  r.use(small);
  r.use(express.static(dist, { index: false, redirect: false, cacheControl: false, setHeaders: (res) => { if (!res.getHeader('Cache-Control')) res.set('Cache-Control', 'public, max-age=0, must-revalidate'); } }));
  // every page address (/service, /contact …) opens the same app; a file that does not exist is a real "not found"
  r.use((req, res, next) => {
    if (req.method !== 'GET' && req.method !== 'HEAD') return next();
    res.removeHeader('Content-Encoding');
    if (FILE.test(req.path)) { res.removeHeader('Cache-Control'); return res.status(404).type('txt').send('Not found'); }
    res.set('Cache-Control', 'public, max-age=0, must-revalidate');
    req.url = '/index.html';
    small(req, res, () => res.type('html') && res.sendFile(path.join(dist, req.url), { cacheControl: false }));
  });
  return r;
}
