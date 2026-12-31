import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { apiHelmet, adminHelmet, corsMiddleware, originGuard, sanitizeInput, globalLimiter, authLimiter, adminLimiter, csrfGuard, issueCsrf } from './middleware/security.js';
import publicRoutes from './routes/public.js';
import authRoutes from './routes/auth.js';
import adminRoutes from './routes/admin.js';
import { compressed, website } from './website.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', env.TRUST_PROXY);

  // Built admin SPA (optional: only if `admin/dist` exists) with its own CSP
  const dist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../admin/dist');
  if (fs.existsSync(dist)) {
    app.use('/admin', adminHelmet, compressed(dist), express.static(dist, { index: false, maxAge: '1h' }));
    app.get(/^\/admin(\/.*)?$/, adminHelmet, (_req, res) => res.sendFile(path.join(dist, 'index.html')));
  }

  app.use('/api', apiHelmet, corsMiddleware, globalLimiter, originGuard);
  app.use('/api', express.json({ limit: '20kb' }), cookieParser(), sanitizeInput);
  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  // Keys the browser needs (public by design, never secrets). Read when the app starts, so changing one needs no new build.
  app.get('/api/public-config', (_req, res) => res.json({
    turnstileSiteKey: process.env.VITE_TURNSTILE_SITE_KEY || '',
    firebase: {
      apiKey: process.env.VITE_FIREBASE_API_KEY || '', authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN || '',
      projectId: process.env.VITE_FIREBASE_PROJECT_ID || '', appId: process.env.VITE_FIREBASE_APP_ID || '',
    },
  }));
  app.use('/api', publicRoutes);
  app.get('/api/admin/csrf', adminLimiter, issueCsrf);
  app.use('/api/admin/auth', authLimiter, csrfGuard, authRoutes);
  app.use('/api/admin', adminLimiter, csrfGuard, adminRoutes);

  app.use('/api', (_req, res) => res.status(404).json({ error: 'Not found' }));

  // The website itself (only when it was built here: one-app hosting, see HOSTINGER.md)
  const site = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../frontend/dist');
  if (env.NODE_ENV === 'production' && fs.existsSync(path.join(site, 'index.html'))) app.use(website(site));
  app.use((err, _req, res, next) => {
    if (res.headersSent) return next(err); // the answer already started: Express closes the connection
    if (err?.type === 'entity.parse.failed' || err?.type === 'entity.too.large') return res.status(400).json({ error: 'Invalid request body' });
    console.error(err);
    res.status(500).json({ error: 'Server error' });
  });
  return app;
}
