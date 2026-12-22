import { firebaseAuth } from '../config/firebase.js';
import { AdminUser } from '../models/index.js';

export const COOKIE = 'ct_admin_session';
export const PERMS = {
  super_admin: ['*'],
  sales: ['enquiries:read', 'enquiries:write', 'enquiries:export', 'emails:enquiry'],
  hr: ['applications:read', 'applications:write', 'applications:export', 'applications:resume', 'emails:application', 'jobs:write'],
};
export const can = (role, perm) => PERMS[role]?.includes('*') || PERMS[role]?.includes(perm) || false;

export async function requireAuth(req, res, next) {
  const cookie = req.cookies?.[COOKIE];
  if (!cookie) return res.status(401).json({ error: 'Unauthenticated' });
  try {
    const claims = await firebaseAuth().verifySessionCookie(cookie, true); // true = check revocation
    if (!claims.email_verified) return res.status(401).json({ error: 'Unauthenticated' });
    const user = await AdminUser.findOne({ email: String(claims.email).toLowerCase(), status: 'active' }).lean();
    // DB is the source of truth; claim must agree, otherwise the session predates a role change.
    if (!user || user.uid !== claims.uid || claims.role !== user.role) return res.status(401).json({ error: 'Unauthenticated' });
    req.admin = { id: String(user._id), uid: user.uid, email: user.email, name: user.name, role: user.role };
    next();
  } catch {
    res.status(401).json({ error: 'Unauthenticated' });
  }
}
export const requirePerm = (perm) => (req, res, next) =>
  can(req.admin?.role, perm) ? next() : res.status(403).json({ error: 'Forbidden' });
export const requireRole = (...roles) => (req, res, next) =>
  roles.includes(req.admin?.role) ? next() : res.status(403).json({ error: 'Forbidden' });
