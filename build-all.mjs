// Purpose: Build the website and the admin panel for one-app hosting (Hostinger runs this as "npm run build").
import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const root = import.meta.dirname;
const need = ['VITE_TURNSTILE_SITE_KEY', 'VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_APP_ID'];
const missing = need.filter((k) => !process.env[k]);
if (missing.length) console.warn(`\n[build] NOT SET: ${missing.join(', ')}\n[build] The forms or the admin login will not work until you add them and redeploy.\n`);

// Website and API share one address here, so the website must not call another server.
const env = { ...process.env, VITE_API_URL: '', VITE_ONE_SERVER: '1' };
const run = (cmd, dir) => { console.log(`[build] ${dir}: ${cmd}`); execSync(cmd, { cwd: path.join(root, dir), stdio: 'inherit', env }); };
const onServer = !fs.existsSync(path.join(root, 'backend/node_modules')); // on your own computer the installed packages stay

for (const dir of ['frontend', 'admin']) {
  run('npm ci --include=dev --no-audit --no-fund', dir);
  run('npm run build', dir);
  if (onServer) fs.rmSync(path.join(root, dir, 'node_modules'), { recursive: true, force: true }); // only needed to build
}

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
