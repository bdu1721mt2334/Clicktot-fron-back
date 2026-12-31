// Start file for hosting everything as ONE app (Hostinger): the website, the admin panel (/admin) and the API (/api).
// (No "type": "module" in this folder's package.json on purpose: some hosts can only open a start file of the older kind.)
process.env.NODE_ENV = process.env.NODE_ENV || 'production';
process.env.PORT = process.env.PORT || '3000';

// A new app starts before you have typed its settings. Instead of stopping, it then shows which names are missing.
const need = ['MONGODB_URI', 'CSRF_SECRET', 'IP_HASH_SALT', 'FILE_ENCRYPTION_KEY', 'TURNSTILE_SECRET_KEY', 'FIREBASE_SERVICE_ACCOUNT_JSON', 'ALLOWED_ORIGINS', 'SITE_URL'];
const missing = need.filter((k) => !process.env[k]);
if (missing.length) {
  const text = `The app is running, but these settings are missing:\n\n${missing.join('\n')}\n\nAdd them in the hosting panel (Environment variables) and restart the app. See HOSTINGER.md.\n`;
  console.error(`[start] settings missing: ${missing.join(', ')}`);
  require('node:http').createServer((_req, res) => { res.writeHead(503, { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }); res.end(text); }).listen(process.env.PORT);
} else {
  import('./backend/src/server.js').catch((e) => {
    console.error('[start] the app could not start:', e);
    process.exit(1);
  });
}
