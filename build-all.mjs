// Purpose: Build the website and the admin panel for one-app hosting (Hostinger runs this as "npm run build").
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import zlib from 'node:zlib';

const root = import.meta.dirname;
// The upload zip (see HOSTINGER.md) already holds the finished website and admin: nothing to build then.
if (['READY-BUILT.txt', 'frontend/dist/index.html', 'admin/dist/index.html'].every((f) => fs.existsSync(path.join(root, f)))) { console.log('[build] website and admin are already built'); process.exit(0); }

// Website and API share one address here, so the website must not call another server.
const env = { ...process.env, VITE_API_URL: '', VITE_ONE_SERVER: '1' };
const run = (cmd, dir) => { console.log(`[build] ${dir}: ${cmd}`); execSync(cmd, { cwd: path.join(root, dir), stdio: 'inherit', env }); };
const onServer = !fs.existsSync(path.join(root, 'backend/node_modules')); // on your own computer the installed packages stay

for (const dir of ['frontend', 'admin']) {
  run('npm ci --include=dev --no-audit --no-fund', dir);
  run('npm run build', dir);
  if (onServer) fs.rmSync(path.join(root, dir, 'node_modules'), { recursive: true, force: true }); // only needed to build
}

// sitemap.xml for Google: every page of the new website
const SITE = (process.env.SITE_URL || 'https://www.clicktots.com').replace(/\/+$/, '');
const read = (f) => fs.readFileSync(path.join(root, 'frontend/src', f), 'utf8');
const { HUB_CATEGORIES } = await import(pathToFileURL(path.join(root, 'frontend/src/pages/ServicesHub/servicesHubData.js')));
const pages = ['/', '/about', '/service', '/clients', '/blog', '/career', '/contact',
  ...HUB_CATEGORIES.flatMap((c) => [c.slug, ...c.services.map((s) => s.slug)]).map((s) => `/service/${s}`),
  ...[...read('pages/Blog/blogData.js').matchAll(/^\s*slug:\s*"([^"]+)"/gm)].map((m) => `/blog/${m[1]}`)];
fs.writeFileSync(path.join(root, 'frontend/dist/sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...new Set(pages)].map((p) => `<url><loc>${SITE}${p}</loc></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(root, 'frontend/dist/robots.txt'), `User-agent: *\nAllow: /\nDisallow: /admin\n\nSitemap: ${SITE}/sitemap.xml\n`);
console.log(`[build] sitemap: ${new Set(pages).size} pages`);

// Smaller copies of the text files (.br and .gz), made once here, so the server does no extra work per visitor.
let n = 0;
for (const dist of ['frontend/dist', 'admin/dist'].map((d) => path.join(root, d)))
  for (const f of fs.readdirSync(dist, { recursive: true, withFileTypes: true })) {
    if (!f.isFile() || !/\.(js|css|html|svg|json|glb)$/.test(f.name)) continue;
    const file = path.join(f.parentPath, f.name); const raw = fs.readFileSync(file);
    if (raw.length < 1024) continue;
    const br = zlib.brotliCompressSync(raw, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 11 } });
    if (br.length > raw.length * 0.92) continue;
    fs.writeFileSync(`${file}.br`, br); fs.writeFileSync(`${file}.gz`, zlib.gzipSync(raw, { level: 9 })); n++;
  }
console.log(`[build] done, ${n} files compressed`);
