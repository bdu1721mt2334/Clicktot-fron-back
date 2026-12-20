// Purpose: The page-change curtain. When the visitor opens another page (Blog, Case Study, About, a service…)
//   a curtain with the logo slides up over the screen, stays while the new page builds and its first pictures
//   and text are ready, then opens with the same round reveal as the first-visit screen.
//   So the visitor never sees a half-loaded page. Going back to the home page needs no curtain (it is ready).
import { useEffect, useRef, useState } from "react";
import { usePathname } from "@/lib/router";
import "./PageCurtain.css";

const IN_MS = 420; // curtain sliding up
const MIN_MS = 700; // shortest time on screen (so it never just flickers)
const MAX_MS = 4000; // never longer than this, even on a very slow network
const OUT_MS = 700; // the round reveal

const isHome = (p) => (p || "/").replace(/\/+$/, "") === "";

/** the page that is opening: the full-screen dialog on top (a page being left sits lower) */
function topPage() {
  let best = null;
  let bestZ = -Infinity;
  document.querySelectorAll('[role="dialog"]').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.width < window.innerWidth * 0.9 || r.height < window.innerHeight * 0.9) return;
    let z = 0;
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      const v = parseInt(getComputedStyle(n).zIndex, 10);
      if (!Number.isNaN(v)) z = Math.max(z, v);
    }
    if (z >= bestZ) {
      bestZ = z;
      best = el;
    }
  });
  return best;
}

/** its text is there and the pictures on the first screen have arrived */
function pageReady(page) {
  if (!page || (page.innerText || "").trim().length < 20) return false;
  const vh = window.innerHeight;
  for (const img of page.querySelectorAll("img")) {
    const r = img.getBoundingClientRect();
    if (r.width < 24 || r.bottom <= 0 || r.top >= vh) continue; // not on the first screen
    if (!img.complete) return false; // still downloading
  }
  return true;
}

export default function PageCurtain() {
  const path = usePathname();
  const prev = useRef(path);
  const [phase, setPhase] = useState("off"); // off | cover | out

  useEffect(() => {
    const from = prev.current;
    prev.current = path;
    if (path === from || isHome(path)) return undefined;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return undefined;

    setPhase("cover");
    const t0 = performance.now();
    let timer = 0;
    let done = false;
    const open = () => {
      if (done) return;
      done = true;
      setPhase("out");
      timer = setTimeout(() => setPhase("off"), OUT_MS);
    };
    const check = () => {
      const waited = performance.now() - t0;
      if (waited >= MAX_MS || (waited >= Math.max(MIN_MS, IN_MS) && pageReady(topPage()))) {
        // one more frame so the page paints its first picture before the reveal
        requestAnimationFrame(() => requestAnimationFrame(open));
      } else timer = setTimeout(check, 90);
    };
    timer = setTimeout(check, IN_MS);
    return () => clearTimeout(timer);
  }, [path]);

  if (phase === "off") return null;
  const dark = document.documentElement.dataset.siteTheme === "dark";
  return (
    <div className={`ct-curtain${phase === "out" ? " is-out" : ""}`} aria-hidden="true">
      <div className="ct-curtain-in">
        <img src={dark ? "/assets/clicktots-logo-dark.webp" : "/assets/clicktots-logo.webp"} alt="" width="170" height="57" />
        <span className="ct-curtain-bar" />
      </div>
    </div>
  );
}
