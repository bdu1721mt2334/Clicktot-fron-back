import { AuditLog } from '../models/index.js';
export async function audit(req, action, targetType, targetId, meta) {
  try {
    await AuditLog.create({ actorEmail: req.admin?.email, actorRole: req.admin?.role, action, targetType, targetId: targetId && String(targetId), meta, ip: req.ip });
  } catch (e) { console.error('audit failed', e.message); }
}
