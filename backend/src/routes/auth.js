import { Router } from 'express';
import { z } from 'zod';
import { firebaseAuth } from '../config/firebase.js';
import { env, isProd } from '../config/env.js';
import { AdminUser } from '../models/index.js';
import { COOKIE, requireAuth } from '../middleware/auth.js';
import { audit } from '../utils/audit.js';

const r = Router();
const body = z.object({ idToken: z.string().min(100).max(4096) }).strict();
const opts = (maxAge) => ({ httpOnly: true, secure: isProd, sameSite: 'strict', path: '/', maxAge });

// Express 4 does not catch errors thrown in async routes (the server would crash and the browser only sees "Sign-in failed").
const safe = (fn) => (req, res) => fn(req, res).catch((e) => {
  console.error('[auth/session] failed:', e?.code || e?.name, '-', e?.message);
  if (!res.headersSent) res.status(500).json({ error: 'Server error. Check the backend terminal for the reason.' });
});

r.post('/session', safe(async (req, res) => {
  const p = body.safeParse(req.body);
  if (!p.success) return res.status(400).json({ error: 'Invalid input' });
  const auth = firebaseAuth();
  let decoded;
  try { decoded = await auth.verifyIdToken(p.data.idToken, true); }
  catch { return res.status(401).json({ error: 'Invalid sign-in' }); }
  const email = String(decoded.email || '').toLowerCase();
  const deny = async (why) => { console.warn('[auth/session] denied, reason:', why, '| email:', email); await audit({ admin: { email }, ip: req.ip }, 'login.denied', 'auth', null, { why }); return res.status(403).json({ error: 'This account is not authorised.' }); };

  if (
    decoded.firebase?.sign_in_provider !== 'password' ||
    !decoded.email_verified
  ) {
    return deny('unverified');
  }
  if (env.REQUIRE_MFA && !decoded.firebase?.sign_in_second_factor) return deny('mfa');
  if (Date.now() / 1000 - decoded.auth_time > 300) return res.status(401).json({ error: 'Please sign in again.' });

  let user = await AdminUser.findOne({ email });
  if (!user && env.SUPER_ADMIN_EMAILS.includes(email))
    user = await AdminUser.create({ email, name: decoded.name, role: 'super_admin', createdBy: 'bootstrap' });
  if (!user || user.status !== 'active') return deny('not-approved');
  if (user.uid && user.uid !== decoded.uid) return deny('uid-mismatch');

  if (decoded.role !== user.role || !user.uid) {
    user.uid = decoded.uid; user.name = user.name || decoded.name;
    await user.save();
    await auth.setCustomUserClaims(decoded.uid, { role: user.role });
    return res.status(202).json({ refresh: true }); // client must fetch a fresh ID token carrying the claim, then retry
  }
  const ttl = env.SESSION_MAX_HOURS * 3600e3;
  const cookie = await auth.createSessionCookie(p.data.idToken, { expiresIn: Math.max(ttl, 300e3) });
  user.lastLoginAt = new Date(); await user.save();
  res.cookie(COOKIE, cookie, opts(ttl));
  await audit({ admin: user, ip: req.ip }, 'login', 'auth');
  res.json({ ok: true });
}));

r.post('/logout', requireAuth, async (req, res) => {
  try { await firebaseAuth().revokeRefreshTokens(req.admin.uid); } catch { }
  await audit(req, 'logout', 'auth');
  res.clearCookie(COOKIE, opts(0));
  res.json({ ok: true });
});

export default r;