import { PHONE_STILL } from "@/lib/perf";
// Purpose: Site-wide scroll text fade-in & fade-out hook (runs once per element).
import { useEffect } from "react";

/* Site-wide text fade-in & fade-out: headings, paragraphs, list items, and captions smoothly fade
   in once as they enter the viewport.
   - Purely additive: skips elements with inline opacity/transform/filter or custom word reveals.
   - Respects [data-text-fade='off'] on scroll-pinned canvas/SVG sections (hero, branches, rocket).
   - Reduced motion: nothing is hidden and nothing animates. */

const SELECTOR = "h1,h2,h3,h4,h5,p,li,blockquote,figcaption,dt,dd,label";
const SKIP = ".rg-scope,[data-text-fade='off'],nav,header,canvas,svg,button,a>*:only-child";

const hasOwnMotion = (el) => {
  const st = el.style;
  if (st.opacity || st.transform || st.filter || st.translate) return true;
  // BlurReveal / word-rise: words are already animated spans inside
  return !!el.querySelector(":scope > span[aria-hidden='true'], :scope .rg-rise");
};

/** Attach continuous fade-in to every text element inside `root` (now and added later). */
export function attachTextFade(root, { skipVisible = false } = {}) {
  if (!root || typeof IntersectionObserver === "undefined") return () => {};
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return () => {};
  // phones / tablets: text is simply shown. Waiting for each paragraph's "in view" signal (and re-checking the
  // whole page after every change) made inner pages open with missing text on a busy phone.
  if (PHONE_STILL) return () => {};

  // phones use a shorter stagger.
  // Cheap on purpose: only opacity + translate, no blur and no per-scroll JavaScript.
  const phone = window.matchMedia?.("(max-width: 767px)").matches;
  const seen = new WeakSet();
  let batch = 0;
  let batchTimer = 0;

  const io = new IntersectionObserver(
    (entries) => {
      const entering = [];
      for (const e of entries) {
        if (e.isIntersecting) {
          entering.push(e);
        }
        // leaving the screen does nothing: text fades in ONCE. Fading it out and in again on every pass meant
        // dozens of blurred, moving text blocks toggling during each scroll, which made scrolling look stuck / shaky.
      }
      if (entering.length) {
        entering
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
          .forEach((e) => {
            const el = e.target;
            if (el.classList.contains("ct-in")) return;
            const delay = Math.min(batch++, phone ? 3 : 6) * (phone ? 45 : 55);
            clearTimeout(batchTimer);
            batchTimer = setTimeout(() => (batch = 0), 180);
            el.style.setProperty("--ct-d", `${delay}ms`);
            requestAnimationFrame(() => el.classList.add("ct-in"));
            io.unobserve(el);
          });
      }
    },
    { rootMargin: phone ? "-10% 0px -6% 0px" : "-4% 0px -6% 0px", threshold: 0.04 }
  );

  const register = () => {
    root.querySelectorAll(SELECTOR).forEach((el) => {
      if (seen.has(el)) return;
      seen.add(el);
      if (el.closest(SKIP) || hasOwnMotion(el)) return;
      if (!el.textContent.trim()) return;
      const r = el.getBoundingClientRect();
      const onScreenNow = r.top < window.innerHeight * 0.94 && r.bottom > 0;
      if (skipVisible && onScreenNow && window.scrollY < 40) return;
      el.classList.add("ct-fade");
      if (onScreenNow) {
        el.classList.add("ct-in");
      }
      io.observe(el);
    });
  };

  register();
  let t = 0;
  const mo = new MutationObserver(() => {
    clearTimeout(t);
    t = setTimeout(register, 200);
  });
  mo.observe(root, { childList: true, subtree: true });

  return () => {
    io.disconnect();
    mo.disconnect();
    clearTimeout(t);
    clearTimeout(batchTimer);
  };
}

export function useTextFade(reduced) {
  useEffect(() => {
    if (reduced) return undefined;
    return attachTextFade(document.getElementById("root"), { skipVisible: false });
  }, [reduced]);
}
