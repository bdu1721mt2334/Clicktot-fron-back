// Purpose: A Router whose routes can fail safely.
// Express 4 does not catch errors thrown inside async routes: a short database problem would leave the visitor
// waiting forever, or stop the whole server. Here every error goes to the error handler in app.js instead.
import { Router } from 'express';

const wrap = (fn) => (typeof fn !== 'function' ? fn : function handler(req, res, next) {
  try {
    const out = fn(req, res, next);
    if (typeof out?.catch === 'function') out.catch(next);
  } catch (e) { next(e); }
});

export function safeRouter() {
  const r = Router();
  for (const method of ['use', 'get', 'post', 'put', 'patch', 'delete']) {
    const add = r[method].bind(r);
    r[method] = (...args) => add(...args.map(wrap));
  }
  return r;
}
