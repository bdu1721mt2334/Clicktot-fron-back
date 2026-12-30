// Start file for hosting everything as ONE app (Hostinger): the website, the admin panel (/admin) and the API (/api).
// (No "type": "module" in this folder's package.json on purpose: some hosts can only open a start file of the older kind.)
process.env.NODE_ENV = process.env.NODE_ENV || 'production';
process.env.PORT = process.env.PORT || '3000';
import('./backend/src/server.js').catch((e) => {
  console.error('[start] the app could not start:', e);
  process.exit(1);
});
