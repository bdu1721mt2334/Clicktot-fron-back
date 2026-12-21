import { phoneView } from "@/components/MobileEntry";
import { PHONE_STILL, PERF } from "@/lib/perf";
// Purpose: Site-wide scroll text fade-in & fade-out hook (runs once per element).
import { useEffect, useLayoutEffect } from "react";
const useEntryEffect = PHONE_STILL ? useLayoutEffect : useEffect;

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

// The browser owns the text at all times. A short animation enhances it only
// when the block actually enters the viewport. No timers or scroll listeners.
function revealWords(el, budget) {
  const words = el.querySelectorAll("[data-ct-word], .abx-w, .ba-word, .csd-word, [data-mobile-copy] > span[aria-hidden=true]");
  const heading = el.matches("h1,h2,h3");
  const low = PERF.tier === "low";
  const nodes = words.length && words.length <= budget.left ? words : [el];
  const spread = Math.min(low ? 230 : 380, (nodes.length-1) * (heading ? 68 : 38));
  const duration = low ? 250 : 360;
  for (let i=0; i<nodes.length; i++) {
    const word = nodes[i];
    const start = {opacity: .52};
    const end = {opacity: 1};
    // Never blur a whole paragraph or an image. Only short, inline runs.
    if (word !== el && (!low || heading)) {
      start.filter = low ? "blur(1.6px)" : "blur(3px)";
      end.filter = "blur(0px)";
    }
    word.animate?.([start,end], {
      delay: spread * i / Math.max(1, nodes.length - 1),
      duration, easing: "cubic-bezier(.22,1,.36,1)", fill: "backwards"
    });
  }
  budget.left -= nodes.length;
}

export function attachMobileFade(root, home = false) {
  if (!PHONE_STILL || !root || typeof IntersectionObserver === "undefined" ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const selector = "h1,h2,h3,h4,h5,p,blockquote,figcaption,dt,dd,[data-mobile-copy]";
  const skip = "nav,footer,.ft,svg,.sr-only,[hidden],.rk,.preloader-progress-bar,.preloader-mask,form,[aria-hidden=true]";
  const phone = phoneView();
  const observed = new Set();
  const first = new WeakSet();
  const primed = new WeakSet();
  const io = new IntersectionObserver(entries => {
    const budget = {left: PERF.tier === "low" ? 22 : 42};
    for (const {target, isIntersecting} of entries) {
      if (!observed.has(target)) continue;
      if (primed.delete(target) && isIntersecting) continue;
      const before = first.has(target);
      first.add(target);
      if (isIntersecting && phone) {
        if (budget.left > 0) revealWords(target,budget);
      } else if (before) {
        target.animate?.([{opacity:isIntersecting ? .58 : 1},{opacity:isIntersecting ? 1 : .58}],
          {duration:190,easing:"ease-out"});
      }
    }
  }, { root: home ? null : root, rootMargin: "-10% 0px -7% 0px" });
  const each = (node, fn) => {
    if (node.nodeType !== 1) return;
    if (node.matches(selector)) fn(node);
    node.querySelectorAll(selector).forEach(fn);
  };
  function add(el) {
    if (observed.has(el) || el.closest(skip) || el.parentElement?.closest(selector)) return;
    if (home && !el.matches(".ct-home-h1") && !el.querySelector("[data-ct-word]") && (!el.closest(".ct-home-flow") || el.closest("header,[data-text-fade=off], .ct-home-flow > :first-child"))) return;
    observed.add(el);
    io.observe(el);
  }
  function remove(el) {
    if (!observed.delete(el)) return;
    io.unobserve(el);
    first.delete(el);
    primed.delete(el);
  }
  each(root, add);
  // Start visible copy before the first paint. Only measure a few candidates,
  // before making any changes. Later entries come from the observer.
  if (phone) {
    const visible = [];
    let count = 0;
    for (const el of observed) {
      if (++count > 8) break;
      const r = el.getBoundingClientRect();
      if (r.width && r.bottom > 0 && r.top < window.innerHeight) visible.push(el);
    }
    const budget = {left: PERF.tier === "low" ? 22 : 42};
    for (const el of visible) {
      if (budget.left <= 0) break;
      primed.add(el);
      first.add(el);
      revealWords(el,budget);
    }
  }
  const changes = new MutationObserver(records => {
    for (const record of records) {
      record.removedNodes.forEach(node => each(node, remove));
      record.addedNodes.forEach(node => each(node, add));
    }
  });
  changes.observe(root, {childList:true, subtree:true});
  return () => {
    changes.disconnect();
    io.disconnect();
    observed.forEach(remove);
  };
}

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
  useEntryEffect(() => {
    if (reduced) return undefined;
    if (PHONE_STILL) return attachMobileFade(document.getElementById("root"), true);
    return attachTextFade(document.getElementById("root"), { skipVisible: false });
  }, [reduced]);
}
