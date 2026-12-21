// Purpose: What the admin panel (Website page) chose for the website: hidden career cards, and
//   the services (max 10) shown in the home page service orbit. Read once from GET /api/site-settings, remembered on this device,
//   so the next visit uses it at once (the backend can take a while to wake up).
//   If the backend can't be reached, everything simply shows.
import { useSyncExternalStore } from "react";

const API = import.meta.env.VITE_API_URL || "";
const KEY = "ct_site_settings";
const EMPTY = { hiddenRoles: [], homeServices: [] };

const clean = (d) => ({
  hiddenRoles: Array.isArray(d?.hiddenRoles) ? d.hiddenRoles.filter((x) => typeof x === "string") : [],
  homeServices: Array.isArray(d?.homeServices) ? d.homeServices.filter((x) => typeof x === "string").slice(0, 10) : [],
});

let state = EMPTY;
try {
  const saved = typeof localStorage !== "undefined" && localStorage.getItem(KEY);
  if (saved) state = clean(JSON.parse(saved));
} catch {
  /* private mode / bad data: show everything */
}

const subs = new Set();
const set = (next) => {
  const n = clean(next);
  if (JSON.stringify(n) === JSON.stringify(state)) return;
  state = n;
  try { localStorage.setItem(KEY, JSON.stringify(n)); } catch { /* ignore */ }
  subs.forEach((fn) => fn());
};

let started = false;
export function loadSiteSettings() {
  if (started || typeof window === "undefined") return;
  started = true;
  fetch(`${API}/api/site-settings`)
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => d && set(d))
    .catch(() => {});
}

const subscribe = (fn) => {
  subs.add(fn);
  loadSiteSettings();
  return () => subs.delete(fn);
};

/** { hiddenRoles, homeServices } – re-renders when the admin's choice arrives */
export const useSiteSettings = () => useSyncExternalStore(subscribe, () => state, () => EMPTY);

/** shown in the home orbit until the admin saves a choice (same list as the backend's DEFAULT_HOME_SERVICES) */
export const DEFAULT_HOME_SERVICES = [
  "seo", "performance-marketing", "social-media-marketing", "website-development", "content-marketing",
  "ecommerce-website-development", "video-production", "ui-ux-design", "logo-design", "whatsapp-marketing",
];
