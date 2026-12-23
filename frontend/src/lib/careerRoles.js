// Purpose: The job openings for the Career page. They are created in the admin panel (Job openings) and read
//   from GET /api/jobs. Remembered on this device so the next visit shows them at once; until the first answer
//   arrives (or if the backend can't be reached) the built-in list in careerData.js is used. An empty list = no open jobs.
import { useSyncExternalStore } from "react";
import { CAREER_ROLES } from "@/pages/Career/careerData";

const API = import.meta.env.VITE_API_URL || "";
const KEY = "ct_jobs_v1";

// uploaded pictures live on the backend; built-in ones (/images/…) on the website itself
const fixImage = (src) => (typeof src === "string" && src.startsWith("/api/") ? `${API}${src}` : src || "");
// The job page shows the picture very wide, so its top and bottom are cut. For these pictures the important part
// is near the top; every other picture stays centred.
const FOCUS = {
  "/images/job-hr-manager.webp": "50% 8%",
  "/images/job-social-media-executive.webp": "50% 15%",
  "/images/job-social-media-manager.webp": "50% 30%",
  "/images/job-ad-campaign-executive.webp": "50% 40%",
};
export const imageFocus = (src) => FOCUS[src] || "50% 50%";
const strs = (a, n) => (Array.isArray(a) ? a.filter((x) => typeof x === "string").slice(0, n) : []);
function clean(list) {
  if (!Array.isArray(list)) return null;
  const out = list
    .filter((j) => j && typeof j.slug === "string" && typeof j.title === "string")
    .map((j) => ({
      ...j,
      image: fixImage(j.image),
      cardSkills: strs(j.cardSkills, 5),
      keySkills: strs(j.keySkills, 8),
      responsibilities: strs(j.responsibilities, 12),
      eligibility: strs(j.eligibility, 12),
      perks: strs(j.perks, 10),
      rarity: Math.min(5, Math.max(1, Number(j.rarity) || 4)),
    }));
  return out; // may be empty: every job is hidden in the admin panel
}

let state = CAREER_ROLES;
try {
  const saved = clean(JSON.parse(localStorage.getItem(KEY) || "null"));
  if (saved) state = saved;
} catch {
  /* private mode / old data: built-in list */
}

const subs = new Set();
let started = false;
function load() {
  if (started || typeof window === "undefined") return;
  started = true;
  fetch(`${API}/api/jobs`)
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      const list = clean(d?.jobs);
      if (!list) return;
      try { localStorage.setItem(KEY, JSON.stringify(d.jobs)); } catch { /* ignore */ }
      if (JSON.stringify(list) === JSON.stringify(state)) return;
      state = list;
      subs.forEach((fn) => fn());
    })
    .catch(() => {});
}
const subscribe = (fn) => {
  subs.add(fn);
  load();
  return () => subs.delete(fn);
};

/** the job openings to show, in order (re-renders when the admin's list arrives) */
export const useCareerRoles = () => useSyncExternalStore(subscribe, () => state, () => CAREER_ROLES);

/** one job by its web address, from the current list (a hidden or deleted job has no page any more) */
export function findRole(roles, slug) {
  if (!slug) return null;
  const t = String(slug).toLowerCase();
  return roles.find((r) => r.slug.toLowerCase() === t) || null;
}
