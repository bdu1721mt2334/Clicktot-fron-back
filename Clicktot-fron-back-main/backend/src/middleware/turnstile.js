import { env, isProd } from '../config/env.js';

export async function verifyTurnstile(req, res, next) {
  const token = req.body?.turnstileToken;
  delete req.body?.turnstileToken;
  if (!env.TURNSTILE_SECRET_KEY) {
    if (isProd) return res.status(503).json({ error: 'Verification unavailable' });
    return next(); // dev/test only: no secret configured
  }
  if (!token || typeof token !== 'string' || token.length > 2048) return res.status(400).json({ error: 'Verification failed. Please retry.' });
  try {
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret: env.TURNSTILE_SECRET_KEY, response: token, remoteip: req.ip || '' }),
      signal: AbortSignal.timeout(5000),
    });
    const data = await r.json();
    if (!data.success) return res.status(400).json({ error: 'Verification failed. Please retry.' });
    next();
  } catch {
    res.status(503).json({ error: 'Verification unavailable. Please retry.' }); // fail closed
  }
}
