import crypto from 'node:crypto';
import helmet from 'helmet';
import cors from 'cors';
import { rateLimit } from 'express-rate-limit';
import { env, isProd } from '../config/env.js';

const deny = (msg) => (req, res) => res.status(429).json({ error: msg });
export const limiter = (windowMs, max, msg = 'Too many requests, please try again later.') =>
  rateLimit({ windowMs, max, standardHeaders: true, legacyHeaders: false, handler: deny(msg) });
// NOTE: in-memory store = per instance. Use a shared store (e.g. Redis) if you run several instances.
export const globalLimiter = limiter(15 * 60e3, 600);
export const enquiryLimiter = limiter(60 * 60e3, 8, 'Too many submissions from your network. Please try later.');
export const applicationLimiter = limiter(60 * 60e3, 4, 'Too many applications from your network. Please try later.');
export const authLimiter = limiter(15 * 60e3, 30);
export const adminLimiter = limiter(60e3, 240);

export const apiHelmet = helmet({
  contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
  crossOriginResourcePolicy: { policy: 'same-site' },
  hsts: isProd ? { maxAge: 31536000, includeSubDomains: false } : false,
  referrerPolicy: { policy: 'no-referrer' },
});

// CSP for the built admin SPA (Firebase Google popup sign-in needs these hosts).
export const adminHelmet = helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", 'https://apis.google.com'],
      styleSrc: ["'self'"],
      styleSrcAttr: ["'unsafe-inline'"],
      imgSrc: ["'self'", 'data:', 'https://*.googleusercontent.com'],
      connectSrc: ["'self'", 'https://identitytoolkit.googleapis.com', 'https://securetoken.googleapis.com', 'https://www.googleapis.com'],
      frameSrc: ["'self'", 'https://*.firebaseapp.com', 'https://accounts.google.com'],
      objectSrc: ["'none'"], baseUri: ["'self'"], formAction: ["'self'"], frameAncestors: ["'none'"],
    },
  },
  crossOriginOpenerPolicy: { policy: 'same-origin-allow-popups' }, // required by signInWithPopup
  hsts: isProd ? { maxAge: 31536000, includeSubDomains: false } : false,
});

export const corsMiddleware = cors({
  origin(origin, cb) {
    if (!origin || env.ALLOWED_ORIGINS.includes(origin)) return cb(null, true); // no Origin = non-browser / same-origin GET
    cb(null, false);
  },
  credentials: true,
  methods: ['GET', 'POST', 'PATCH'],
  allowedHeaders: ['Content-Type', 'X-CSRF-Token'],
  maxAge: 600,
});

// Reject browser requests from origins that are not allowed (CORS alone does not stop simple POSTs).
// A page of this same website is always fine (its address is the address the request was sent to), so the forms also work
// right after a change of domain, before ALLOWED_ORIGINS is updated.
const sameSite = (origin, req) => {
  const own = [req.get('host'), req.get('x-forwarded-host')]; // the 2nd: hosts that pass requests on to the app (Hostinger)
  try { const u = new URL(origin); return own.includes(u.host) && (!isProd || u.protocol === 'https:'); } catch { return false; }
};
export function originGuard(req, res, next) {
  const origin = req.get('origin');
  if (origin && !env.ALLOWED_ORIGINS.includes(origin) && !sameSite(origin, req)) {
    console.error(`[security] blocked a request from ${String(origin).slice(0, 100)} (host ${String(req.get('host')).slice(0, 100)}). ALLOWED_ORIGINS is: ${env.ALLOWED_ORIGINS.join(', ')}`);
    return res.status(403).json({ error: 'Origin not allowed' });
  }
  next();
}

/** Remove Mongo operators ($...) and dotted keys, strip control chars; mutates in place (Express 4). */
export function sanitizeInput(req, _res, next) {
  const clean = (v, depth = 0) => {
    if (depth > 6) return undefined;
    if (Array.isArray(v)) return v.slice(0, 50).map((x) => clean(x, depth + 1));
    if (v && typeof v === 'object') {
      for (const k of Object.keys(v)) {
        if (k.startsWith('$') || k.includes('.') || k === '__proto__' || k === 'constructor') delete v[k];
        else v[k] = clean(v[k], depth + 1);
      }
      return v;
    }
    return typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '') : v;
  };
  for (const part of ['body', 'query', 'params']) if (req[part]) clean(req[part]);
  next();
}

// ---- CSRF: HMAC-signed double-submit cookie + Origin check (admin, cookie-authenticated routes) ----
const sign = (r) => crypto.createHmac('sha256', env.CSRF_SECRET).update(r).digest('hex');
const eq = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
export function issueCsrf(req, res) {
  const r = crypto.randomBytes(24).toString('hex');
  const token = `${r}.${sign(r)}`;
  res.cookie('ct_csrf', token, { httpOnly: true, sameSite: 'strict', secure: isProd, path: '/api/admin' });
  res.json({ token });
}
export function csrfGuard(req, res, next) {
  if (['GET', 'HEAD', 'OPTIONS'].includes(req.method)) return next();
  const header = req.get('x-csrf-token') || '';
  const cookie = req.cookies?.ct_csrf || '';
  const [r, sig] = header.split('.');
  if (!header || !cookie || !r || !sig || !eq(header, cookie) || !eq(sig, sign(r))) return res.status(403).json({ error: 'csrf' });
  next();
}

export const stripTags = (s) => String(s).replace(/<[^>]*>/g, '').replace(/[<>]/g, '').trim();
export const hashIp = (ip) => crypto.createHash('sha256').update(env.IP_HASH_SALT + (ip || '')).digest('hex').slice(0, 32);
