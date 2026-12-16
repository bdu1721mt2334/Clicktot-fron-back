let csrf;
async function csrfToken(force) {
  if (!csrf || force) csrf = (await (await fetch('/api/admin/csrf', { credentials: 'include' })).json()).token;
  return csrf;
}
export async function api(path, { method = 'GET', body } = {}) {
  const build = async (force) => {
    const o = { method, credentials: 'include', headers: {} };
    if (method !== 'GET') {
      o.headers['X-CSRF-Token'] = await csrfToken(force);
      o.headers['Content-Type'] = 'application/json';
      o.body = JSON.stringify(body || {});
    }
    return o;
  };
  let r = await fetch('/api/admin' + path, await build(false));
  if (r.status === 403 && method !== 'GET' && (await r.clone().json().catch(() => ({}))).error === 'csrf')
    r = await fetch('/api/admin' + path, await build(true));
  if (r.status === 401 && path !== '/me') window.dispatchEvent(new Event('admin:unauth'));
  const data = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(data.error || r.statusText), { status: r.status });
  return data;
}
export const qs = (o) => new URLSearchParams(Object.entries(o).filter(([, v]) => v !== '' && v != null)).toString();
// Authenticated same-origin download (cookie is sent; server answers with Content-Disposition: attachment)
export const download = (path) => { window.location.href = '/api/admin' + path; };
