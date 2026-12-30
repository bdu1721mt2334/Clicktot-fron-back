// Purpose: Write dist/_headers at build time: the browser protection rules Cloudflare sends with every page.
//   - Content-Security-Policy: only the site's own code and the services listed below may run or load. If a hacker
//     ever manages to put a script tag or a hidden form on a page, the browser refuses to run it.
//   - The small inline script in index.html is allowed by its fingerprint (hash), worked out again on each build.
//   Using a new outside service (analytics, chat, video host …)? Add its address to the matching list here, or the
//   browser will block it. The browser console (F12) says which address was blocked.
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';

const API = 'https://clicktot-fron-back.onrender.com';
const TURNSTILE = 'https://challenges.cloudflare.com'; // the invisible "are you human" check on the forms
const VIDEOS = ['https://pub-86dc5b5484314368ac5436a674b0d919.r2.dev', 'https://d8j0ntlcm91z4.cloudfront.net'];
const CF_ANALYTICS = 'https://static.cloudflareinsights.com'; // only used if Web Analytics is switched on in Cloudflare

const sha = (text: string) => `'sha256-${createHash('sha256').update(text).digest('base64')}'`;

export function securityHeaders(): Plugin {
  let outDir = 'dist';
  let api = API;
  let oneServer = false; // website and API on one address (HOSTINGER.md): no other server to allow
  return {
    name: 'security-headers',
    apply: 'build',
    configResolved(c) {
      outDir = path.resolve(c.root, c.build.outDir);
      oneServer = Boolean(c.env.VITE_ONE_SERVER);
      try { api = new URL(c.env.VITE_API_URL).origin; } catch { /* not set: the default address above */ }
    },
    closeBundle() {
      let html = '';
      try { html = readFileSync(path.join(outDir, 'index.html'), 'utf8'); } catch { return; } // the build failed earlier
      const inline = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => sha(m[1]));
      const handlers = [...html.matchAll(/\sonload="([^"]*)"/g)].map((m) => sha(m[1]));
      const apis = oneServer ? [] : [...new Set([api, API])];
      const csp = [
        `default-src 'self'`,
        `script-src 'self' 'wasm-unsafe-eval' ${inline.join(' ')} 'unsafe-hashes' ${handlers.join(' ')} ${TURNSTILE} ${CF_ANALYTICS}`,
        `style-src 'self' 'unsafe-inline'`,
        `font-src 'self' data:`,
        `img-src 'self' data: blob: ${apis.join(' ')} https://images.unsplash.com https://www.gstatic.com`,
        `media-src 'self' blob: ${VIDEOS.join(' ')}`,
        `connect-src 'self' blob: data: ${apis.join(' ')} ${TURNSTILE} https://cloudflareinsights.com`,
        `frame-src ${TURNSTILE} https://www.google.com`,
        `worker-src 'self' blob:`,
        `object-src 'none'`,
        `base-uri 'self'`,
        `form-action 'self'`,
        `frame-ancestors 'self'`,
        `upgrade-insecure-requests`,
      ].join('; ');
      const kinds = ['woff2', 'glb'];
      const lines = [
        '/*',
        `  Content-Security-Policy: ${csp}`,
        '  X-Content-Type-Options: nosniff',
        '  X-Frame-Options: SAMEORIGIN',
        '  Referrer-Policy: strict-origin-when-cross-origin',
        '  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()',
        '  Strict-Transport-Security: max-age=15552000',
        // fonts and the 3D model rarely change: kept on the visitor's device for an hour. Pictures are not in this list on
        // purpose: the browser asks each time if there is a newer one, so a replaced picture shows right after an update
        // (by file type: page addresses such as /blog/… must never be kept, or an update would show late)
        ...kinds.flatMap((k) => [`/*.${k}`, '  Cache-Control: public, max-age=3600']),
      ];
      const long = lines.find((l) => l.length > 2000);
      if (long) this.error('A line in _headers is over 2,000 characters, which Cloudflare does not accept.');
      writeFileSync(path.join(outDir, '_headers'), lines.join('\n') + '\n');
    },
  };
}
