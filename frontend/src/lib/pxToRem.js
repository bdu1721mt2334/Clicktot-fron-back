// Purpose: one size for every big screen. Every "px" size in the site's CSS is turned into "rem" while the site is built
//   (vite.config.ts) and in the few <style> blocks written inside components. 1rem = 16px on phones, tablets and laptops,
//   so nothing changes there; above 1600px wide the root size grows with the screen (src/index.css, "Big screens") and
//   the whole design grows with it. Thin lines (up to 2px) and @media sizes stay in px.
const PX = /(^|[^\w.#-])(-?\d*\.?\d+)px\b/g;
const toRem = (text) =>
  text.replace(PX, (all, before, n) => (Math.abs(+n) <= 2 ? all : `${before}${+(+n / 16).toFixed(5)}rem`));

// text inside drawings that already grow with their own box
export const KEEP_PX = /\.abx-ide\b|\.hi-seal-ring text|abk-fly|\.bm-(?:pin|label|ilabel|w?ring|burst|country)\b/;

/** One CSS value (used by the build). */
export const pxToRem = (value) => (value.includes("px") && !value.includes("url(") ? toRem(toRem(value)) : value);

/** A whole block of CSS text written inside a component: the @media / @container conditions are left alone. */
export const remCss = (css) => css.replace(/@(?:media|container|supports)[^{]*\{|[^@]+/g, (part) => (part[0] === "@" ? part
  : part.replace(/([^{}]*)(\{[^{}]*\}|\{)/g, (rule, sel, body) => (KEEP_PX.test(sel) ? rule : sel + toRem(toRem(body))))));
