import { androidPhone } from "@/lib/perf";
// Purpose: "Houston, your brand has a problem." – a dark monitor covered in TV static. Wiping the cursor over it
// (or scrolling) clears the static and reveals the three problems underneath. Ported from the Mission Story page.
// Sits on the home page between the hero and the "Human × AI" About reveal. On desktop the stage is pinned while the
// scroll clears the static; on phones it is a normal block that clears as it scrolls through the screen.
import { useEffect, useRef, useState } from "react";
import { useInView } from "motion/react";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import "./NoiseProblem.css";

/** blur / rise in when scrolled into view */
function Reveal({ delay = 0, className = "", children }) {
  const ref = useRef(null);
  // phones: fades out again when it leaves the screen, like the rest of the site's text
  const phone = typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
  const on = useInView(ref, { once: !phone, amount: 0.15 });
  return (
    <div ref={ref} className={`nz-rv ${on ? "nz-in" : ""} ${className}`} style={{ "--d": `${delay}s` }}>
      {children}
    </div>
  );
}

/* Ported from the Mission Story page. A dark monitor is covered in TV static; wiping the cursor over it (or
   scrolling) clears the static and reveals the three problems underneath. On desktop the stage is pinned while
   the scroll clears it (same sticky pattern as "How we work"); on phones it is a normal block that clears as it
   scrolls through the screen. */
const FEEDS = [
  { code: "FEED 1 · COST", t: "Ad costs keep climbing", p: "More brands bid on the same keywords and audiences, so every lead costs more." },
  { code: "FEED 2 · SEARCH", t: "AI answers steal the click", p: "AI Overviews and chat assistants answer before anyone reaches your site." },
  { code: "FEED 3 · TEAMS", t: "Five vendors, zero owners", p: "Web, SEO, ads and social sit with different teams. Nobody owns the funnel." },
];

export default function NoiseProblem({ scrollRef }) {
  const secRef = useRef(null);
  const cvRef = useRef(null);
  const clrRef = useRef(null);
  const reduced = usePrefersReducedMotion();
  const [cleared, setCleared] = useState(reduced);

  useEffect(() => {
    const scroller = scrollRef?.current;
    const sec = secRef.current;
    const cv = cvRef.current;
    const clrEl = clrRef.current;
    if (!sec || !cv || !clrEl) return undefined;
    if (reduced) {
      clrEl.textContent = "NOISE 0%";
      setCleared(true);
      return undefined;
    }
    const sx = cv.getContext("2d");
    const noiseC = document.createElement("canvas");
    noiseC.width = 200;
    noiseC.height = 110;
    const nx = noiseC.getContext("2d");
    const maskC = document.createElement("canvas");
    const mx = maskC.getContext("2d");
    if (!sx || !nx || !mx) {
      setCleared(true);
      clrEl.textContent = "NOISE 0%";
      return;
    }
    const img = nx.createImageData(200, 110);
    let scrollClear = 0;
    let wipeArea = 0;
    let wiped = 0;
    let on = false;
    let done = false;
    let raf = 0;
    let lastPct = -1;

    const size = () => {
      const d = androidPhone ? 1 : Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = Math.max(1, Math.round(cv.clientWidth * d));
      cv.height = Math.max(1, Math.round(cv.clientHeight * d));
      maskC.width = Math.max(1, Math.ceil(cv.clientWidth / 4));
      maskC.height = Math.max(1, Math.ceil(cv.clientHeight / 4));
      wipeArea = 0; // the wiped mask is wiped itself when the canvas is resized
      wiped = 0;
    };

    // phones: redraw the static ~16 times a second instead of 60 (it looks the same and leaves room for scrolling)
    const gap = window.matchMedia("(max-width: 767px)").matches ? 60 : 0;
    let lastDraw = 0;
    function draw(now = performance.now()) {
      raf = 0;
      if (now - lastDraw < gap) {
        if (on) raf = requestAnimationFrame(draw);
        return;
      }
      lastDraw = now;
      const d = img.data;
      for (let i = 0; i < d.length; i += 4) {
        const v = Math.random() * 255;
        const band = Math.random() < 0.015 ? 120 : 0;
        d[i] = v;
        d[i + 1] = v * 0.96;
        d[i + 2] = Math.min(255, v + 18 + band);
        d[i + 3] = 255;
      }
      nx.putImageData(img, 0, 0);
      const W = cv.width;
      const H = cv.height;
      sx.globalCompositeOperation = "source-over";
      sx.clearRect(0, 0, W, H);
      sx.globalAlpha = Math.max(0, 0.96 - scrollClear * 1.05);
      sx.imageSmoothingEnabled = false;
      sx.drawImage(noiseC, 0, 0, W, H);
      sx.globalAlpha = 1;
      sx.fillStyle = "rgba(0,0,0,.18)";
      for (let y = 0; y < H; y += 4) sx.fillRect(0, y, W, 1);
      sx.globalCompositeOperation = "destination-out";
      sx.imageSmoothingEnabled = true;
      sx.drawImage(maskC, 0, 0, W, H);
      const total = Math.min(1, scrollClear + wiped);
      const pct = Math.round((1 - total) * 100);
      if (pct !== lastPct) {
        lastPct = pct;
        clrEl.textContent = `NOISE ${pct}%`;
      }
      if (total > 0.88 && !done) {
        done = true;
        setCleared(true);
      }
      if (on) raf = requestAnimationFrame(draw);
    }

    // how far the visitor has scrolled through this block (0 → 1)
    const readScroll = () => {
      const vh = window.innerHeight;
      const r = sec.getBoundingClientRect();
      let p;
      if (window.matchMedia("(min-width: 900px)").matches) {
        const total = Math.max(1, sec.offsetHeight - vh); // pinned: progress through the pinned distance
        p = Math.min(1, Math.max(0, -r.top / total));
      } else {
        p = Math.min(1, Math.max(0, (0.7 * vh - r.top) / (0.3 * vh + r.height))); // phones: clears as it scrolls by
      }
      scrollClear = Math.min(1, Math.max(0, (p - 0.2) / 0.65));
    };

    const onMove = (e) => {
      const r = cv.getBoundingClientRect();
      const x = (e.clientX - r.left) / 4;
      const y = (e.clientY - r.top) / 4;
      const rad = 22;
      const g = mx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, "rgba(0,0,0,1)");
      g.addColorStop(1, "rgba(0,0,0,0)");
      mx.fillStyle = g;
      mx.beginPath();
      mx.arc(x, y, rad, 0, 7);
      mx.fill();
      wipeArea += 1;
      wiped = Math.min(1, wipeArea / 260);
    };

    size();
    readScroll();
    const ro = new ResizeObserver(() => { size(); readScroll(); });
    ro.observe(cv);
    const io = new IntersectionObserver(([e]) => {
      on = e.isIntersecting;
      if (on && !raf) raf = requestAnimationFrame(draw);
    });
    io.observe(cv);
    cv.addEventListener("pointermove", onMove);
    (scroller || window).addEventListener("scroll", readScroll, { passive: true });
    window.addEventListener("resize", readScroll);
    return () => {
      on = false;
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      cv.removeEventListener("pointermove", onMove);
      (scroller || window).removeEventListener("scroll", readScroll);
      window.removeEventListener("resize", readScroll);
    };
  }, [scrollRef, reduced]);

  return (
    <section ref={secRef} className="nz" data-nav-surface="dark" data-theme-lock="dark" data-nav-fade="0, 0, 0" data-theme-scope="home" data-text-fade="off" aria-label="Lost in the noise">
      <div className="nz-stage">
        <div className="ct-container">
          <Reveal>
            <p className="nz-label">Lost in the noise</p>
            <h2 className="nz-h2 ct-h2">Houston, your brand has a problem.</h2>
          </Reveal>
          <Reveal delay={0.1} className="nz-monitor-wrap">
            <div className="nz-monitor">
              <div className="nz-bar">
                <span>INCOMING TRANSMISSION · 3 FEEDS</span>
                <b className={cleared ? "nz-ok" : ""} aria-live="polite">{cleared ? "SIGNAL CLEAR · 3 PROBLEMS FOUND" : "SIGNAL JAMMED"}</b>
              </div>
              <div className="nz-body">
                <div className="nz-feeds">
                  {FEEDS.map((f) => (
                    <div key={f.code} className="nz-feed">
                      <span className="nz-code">{f.code}</span>
                      <h3>{f.t}</h3>
                      <p>{f.p}</p>
                    </div>
                  ))}
                </div>
                <canvas ref={cvRef} className="nz-static" aria-hidden="true" />
              </div>
            </div>
            <p className="nz-hint">
              <span><b>Move your cursor</b> over the monitor to clear the static, or keep scrolling.</span>
              <span ref={clrRef}>NOISE 100%</span>
            </p>
          </Reveal>
        </div>
      </div>
    </section>
  );
}