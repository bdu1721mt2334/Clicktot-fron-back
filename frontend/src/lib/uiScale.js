// Purpose: how much bigger the design is on this screen than on a laptop (1 up to 1600px wide, 1.6 at 2560px, …).
//   Animations that work out sizes in pixels multiply their numbers by it, so they grow together with the CSS.
//   The formula itself is in src/index.css ("Big screens"): this only reads the result.
let value = 0;
const read = () => { value = Math.max(1, (parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) / 16); };

if (typeof window !== "undefined") window.addEventListener("resize", () => { value = 0; }, { capture: true, passive: true });

export function uiScale() {
  if (typeof window === "undefined" || window.innerWidth <= 1600) return 1;
  if (!value) read();
  return value;
}
