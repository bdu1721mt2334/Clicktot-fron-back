import { ok, fail, info } from './toast.js';
let csrf;
async function csrfToken(force) {
  if (!csrf || force) csrf = (await (await fetch('/api/admin/csrf', { credentials: 'include' })).json()).token;
  return csrf;
}
// `toast`: message shown when the change succeeds. Failed changes always show their reason (quiet: true to skip both).
export async function api(path, { method = 'GET', body, toast, quiet } = {}) {
  const build = async (force) => {
    const o = { method, credentials: 'include', headers: {} };
    if (method !== 'GET') {
      o.headers['X-CSRF-Token'] = await csrfToken(force);
      if (body instanceof FormData) o.body = body; // file upload: the browser sets the multipart header
      else {
        o.headers['Content-Type'] = 'application/json';
        o.body = JSON.stringify(body || {});
      }
    }
    return o;
  };
  let r = await fetch('/api/admin' + path, await build(false));
  if (r.status === 403 && method !== 'GET' && (await r.clone().json().catch(() => ({}))).error === 'csrf')
    r = await fetch('/api/admin' + path, await build(true));
  if (r.status === 401 && path !== '/me') window.dispatchEvent(new Event('admin:unauth'));
  const data = await r.json().catch(() => ({}));
  if (!r.ok) {
    const err = Object.assign(new Error(data.error || r.statusText), { status: r.status });
    if (method !== 'GET' && !quiet && r.status !== 401) fail(err.message);
    throw err;
  }
  if (toast && !quiet) ok(toast);
  return data;
}
export const qs = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== '' && v != null)).toString();
// Authenticated same-origin download (cookie is sent; server answers with Content-Disposition: attachment)
export const download = (path) => {
  info('Download starting…'); window.location.href = '/api/admin' + path;
  return new Promise((r) => setTimeout(r, 2500)); // keeps the button busy until the browser has picked the file up
};
