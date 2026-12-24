// Purpose: Get a Cloudflare Turnstile token for form submissions (Invisible widget: no visible UI).
//   Set VITE_TURNSTILE_SITE_KEY in .env. Without it no token is sent (the API only allows that outside production).
const SITE_KEY = import.meta.env.VITE_TURNSTILE_SITE_KEY;
let loading;
const load = () =>
  (loading ??= new Promise((resolve, reject) => {
    if (window.turnstile) return resolve(window.turnstile);
    const s = document.createElement("script");
    s.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    s.async = true;
    s.onload = () => resolve(window.turnstile);
    s.onerror = () => { loading = null; reject(new Error("Security check could not load.")); };
    document.head.appendChild(s);
  }));

/** Call when someone starts filling a form: the check is then already downloaded when they press send. */
export const warmTurnstile = () => { if (SITE_KEY) load().catch(() => {}); };

export async function getTurnstileToken() {
  if (!SITE_KEY) return "";
  const ts = await load();
  return new Promise((resolve, reject) => {
    const host = document.createElement("div");
    host.style.cssText = "position:fixed;left:-9999px;top:0;width:0;height:0;overflow:hidden";
    document.body.appendChild(host);
    const done = (fn, v) => { ts.remove(id); host.remove(); fn(v); };
    const id = ts.render(host, {
      sitekey: SITE_KEY,
      callback: (t) => done(resolve, t),
      "error-callback": () => done(reject, new Error("Security check failed. Please retry.")),
      "timeout-callback": () => done(reject, new Error("Security check expired. Please retry.")),
    });
  });
}
