// Purpose: What the admin panel (Website page) has hidden on the website: career cards and
//   home-page service cards. Read once from GET /api/site-settings, remembered on this device,
//   so the next visit uses it at once (the backend can take a while to wake up).
//   If the backend can't be reached, everything simply shows.
import { useSyncExternalStore } from "react";

const API = import.meta.env.VITE_API_URL || "";
const KEY = "ct_site_settings";
const EMPTY = { hiddenRoles: [], hiddenServices: [] };

const clean = (d) => ({
  hiddenRoles: Array.isArray(d?.hiddenRoles) ? d.hiddenRoles.filter((x) => typeof x === "string") : [],
  hiddenServices: Array.isArray(d?.hiddenServices) ? d.hiddenServices.filter((x) => typeof x === "string") : [],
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

/** { hiddenRoles, hiddenServices } – re-renders when the admin's choice arrives */
export const useSiteSettings = () => useSyncExternalStore(subscribe, () => state, () => EMPTY);

/** the id a home service card has in the admin panel: its title in lower-case-with-dashes */
export const cardId = (title) => String(title).toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
