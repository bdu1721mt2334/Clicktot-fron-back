// Purpose: Smooth (Lenis) scrolling for full-screen overlay pages, shared by Projects, Blog, Career,
//   Case Study and the Service pages.
//   Why it matters: every overlay ends with the site footer, which is position:fixed (revealed from underneath).
//   Browsers do NOT chain wheel scrolling from a fixed element into the scroller behind it, so with plain native
//   scrolling the page stops responding whenever the pointer is over the footer. Lenis listens on the wrapper
//   itself, so the wheel works everywhere on the page. With reduced motion (no Lenis) a small forwarder does it.
import { useEffect } from "react";
import Lenis from "lenis";
import { PERF } from "@/lib/perf";

export function useOverlayScroll(scrollRef, contentRef, deps = []) {
  useEffect(() => {
    const wrapper = scrollRef.current;
    const content = contentRef?.current || wrapper?.firstElementChild;
    if (!wrapper || !content) return undefined;

    // 1% of this page's real visible height. Phone toolbars make svh / lvh wrong inside a fixed page, so its
    // full-screen pinned parts size themselves with var(--ov-vh, 1svh) and always end exactly at the bottom edge.
    const setVh = () => wrapper.clientHeight > 0 && wrapper.style.setProperty("--ov-vh", `${wrapper.clientHeight / 100}px`);
    setVh();
    const ro = new ResizeObserver(setVh);
    ro.observe(wrapper);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const onWheel = (e) => {
        if (e.target.closest?.(".ft")) wrapper.scrollTop += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
      };
      wrapper.addEventListener("wheel", onWheel, { passive: true });
      return () => {
        ro.disconnect();
        wrapper.removeEventListener("wheel", onWheel);
      };
    }

    // phones / tablets: the browser's own momentum scrolling is smoother (and cheaper) than JS-driven smoothing,
    // and there is no wheel to forward. Every page that reads wrapper.__lenis already falls back to native scroll.
    if (PERF.coarse) return () => ro.disconnect();

    // a softer lerp + slightly lighter wheel = the glide of the home page (services, paths, blog, career …)
    const lenis = new Lenis({ wrapper, content, lerp: 0.085, wheelMultiplier: 0.9, touchMultiplier: 1.2, smoothWheel: true, autoRaf: true });
    wrapper.__lenis = lenis; // kept on the scroller so pages can scroll with it (jump links, step rails)
    return () => {
      ro.disconnect();
      lenis.destroy();
      delete wrapper.__lenis;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}