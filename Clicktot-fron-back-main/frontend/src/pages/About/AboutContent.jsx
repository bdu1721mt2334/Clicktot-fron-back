import { MobileWords } from "@/components/MobileEntry";
// Purpose: The About page – wave-cut hero, four animated stat cards, "What we do", a pinned "How we work" stage
// (wave rail + animated scene per step), then Awards & Milestones and the footer.
// The animated background and smooth scrolling come from AboutClicktots (same background as Projects / Blogs / Career).
import { useEffect, useRef } from "react";
import { useInView } from "motion/react";
import { BadgeCheck, CalendarDays, FolderKanban, Users } from "lucide-react";
import Footer from "@/components/Footer/Footer";
import Awards from "@/pages/Awards/Awards";
import { navigate } from "@/lib/router";
import { LiquidDyeButton } from "@/components/LiquidDyeButton/LiquidDyeButton";
import { usePrefersReducedMotion } from "@/hooks/usePrefersReducedMotion";
import { PERF } from "@/lib/perf";
import { SCENES_HTML } from "./howScenes";
import "./AboutContent.css";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const talk = () => window.dispatchEvent(new Event("clicktots:talk"));
const NB = "\u00A0";
/* Phones and tablets: a calm About page. No running words under the photo; the numbers, bars, pictures and gauge are
   simply there, finished, from the first moment (styles: .ab-calm in AboutContent.css). */
const CALM = PERF.coarse || (typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches);

/* ───────────────────────── data ───────────────────────── */
const HEADLINE = ["Creativity", "starts", "with", "a", "click."];

// real client logos already in /public/clients
const CLIENT_LOGOS = [
  { name: "Climate Changers", src: "/clients/climate.webp" },
  { name: "Shaya", src: "/clients/shaya.webp" },
  { name: "Icon Gift Box", src: "/clients/icongift.webp" },
  { name: "KingMakers IAS Academy", src: "/clients/kingmakers.webp" },
  { name: "Mani Mathew", src: "/clients/manimathew.webp" },
  { name: "SSI TMT Bars", src: "/clients/ssi.png" },
  { name: "Anil Foods", src: "/clients/anil.webp" },
];

// real project images already in /public/projects
const PROJECT_THUMBS = [
  { name: "Monolith Gallery", src: "/projects/project_monolith_gallery_1794545105987.webp" },
  { name: "Vespera Fragrance", src: "/projects/project_vespera_fragrance_1794545104538.webp" },
  { name: "Kinetix Acoustic", src: "/projects/project_kinetix_acoustic_1794545105815.webp" },
  { name: "Meridian Editorial", src: "/projects/project_meridian_editorial_1794545107577.webp" },
  { name: "Solstice Lighting", src: "/projects/project_solstice_lighting_1794545104567.webp" },
];

const PILLARS = [
  {
    n: "1",
    title: "Strategy",
    text: "We start with your business, customers and market. Clear positioning, honest research and a plan you can measure, before a single design is made.",
    tags: ["Research", "Positioning", "Roadmaps"],
    icon: (
      <>
        <circle cx="12" cy="12" r="9" />
        <circle cx="12" cy="12" r="4.5" />
        <circle cx="12" cy="12" r=".8" fill="currentColor" />
        <path d="M12 3V1M12 23v-2M3 12H1M23 12h-2" />
      </>
    ),
  },
  {
    n: "2",
    title: "Creative",
    text: "Brand identity, content and campaigns made to be noticed and remembered, with ideas that come from the strategy rather than from a template.",
    tags: ["Branding", "Content", "Social media"],
    icon: <path d="M12 3l2.2 5.3L20 9l-4.3 3.8L17 19l-5-3-5 3 1.3-6.2L4 9l5.8-.7L12 3Z" />,
  },
  {
    n: "3",
    title: "Performance",
    text: "SEO, paid advertising and website conversion that bring the right visitors and turn them into enquiries, tracked and improved every month.",
    tags: ["SEO", "Paid ads", "Conversion"],
    icon: (
      <>
        <path d="M3 17l6-6 4 4 8-9" />
        <path d="M15 6h6v6" />
      </>
    ),
  },
];

const PRINCIPLES = [
  { b: "No silos", s: "Strategy, creative and ads share one plan and one team." },
  { b: "Human-led, AI-powered", s: "People make the decisions. AI speeds up the work behind them." },
  { b: "Measured on results", s: "Every campaign is tied to enquiries, not just impressions." },
];

// "Build" now talks about coding AND writing
const STEPS = [
  { t: "Discover", icon: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', text: "Your business, customers, market and goals come first, creating a clear plan before any design work begins.", tags: ["Strategy", "Research", "Positioning"], tag: "Scanning the market" },
  { t: "Design", icon: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>', text: "Your brand and website take shape through clear ideas, simple page journeys and designs made for real customers.", tags: ["Brand Identity", "UX and UI", "Prototypes"], tag: "Shaping the brand" },
  { t: "Build", icon: '<path d="m16 18 6-6-6-6M8 6l-6 6 6 6"/>', text: "Approved designs become a fast, accessible website, with clean code, clear words written for your customers and strong performance on every device.", tags: ["Coding", "Content writing", "Performance"], tag: "Coding and writing" },
  { t: "Launch", icon: '<path d="M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 0 0-2.9-.1Z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.9A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22 22 0 0 1-4 2Z"/>', text: "Every page, form, link and connection is tested before launch, helping the website go live smoothly and without unwanted surprises.", tags: ["Quality Testing", "Migration", "Go-Live"], tag: "Lift-off checks" },
  { t: "Grow", icon: '<path d="M3 17l6-6 4 4 8-9"/><path d="M15 6h6v6"/>', text: "Search, paid advertising and website improvements help bring the right visitors, increase enquiries and support steady growth after launch.", tags: ["SEO", "Website Conversion", "Paid Advertising"], tag: "Compounding growth" },
];

/* ───────────────────────── small helpers ───────────────────────── */
const EASES = {
  out: (t) => 1 - (1 - t) ** 4,
  back: (t) => {
    const c1 = 1.9;
    const c3 = c1 + 1;
    return 1 + c3 * (t - 1) ** 3 + c1 * (t - 1) ** 2; // overshoots, then settles on the real number
  },
  inout: (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2),
};

/** counts from 0 to `to` once `run` turns true */
function Count({ to, ease = "out", dur = 1900, run, className }) {
  const ref = useRef(null);
  const reduced = usePrefersReducedMotion() || CALM;
  useEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    if (reduced) {
      el.textContent = String(to);
      return undefined;
    }
    if (!run) return undefined;
    const f = EASES[ease] || EASES.out;
    const t0 = performance.now();
    let raf = 0;
    const tick = (now) => {
      const t = clamp((now - t0) / dur);
      el.textContent = String(Math.round(to * f(t)));
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [run, reduced, to, ease, dur]);
  return <span ref={ref} className={className}>{reduced ? to : 0}</span>;
}

/** fade / blur / rise in when scrolled into view */
function Reveal({ as: Tag = "div", delay = 0, className = "", children, ...rest }) {
  const ref = useRef(null);
  // phones: fade out on leaving and in again on return
  const phone = typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
  const seen = useInView(ref, { once: !phone, amount: 0.15, margin: "0px 0px -6% 0px" });
  const on = seen || PERF.coarse; // phones/tablets: shown at once (never left hidden waiting for a signal)
  return (
    <Tag ref={ref} className={`abx-rv ${on ? "abx-in" : ""} ${className}`} style={{ "--d": `${delay}s` }} {...rest}>
      {children}
    </Tag>
  );
}

const spot = (e) => {
  const el = e.currentTarget;
  const r = el.getBoundingClientRect();
  el.style.setProperty("--mx", `${e.clientX - r.left}px`);
  el.style.setProperty("--my", `${e.clientY - r.top}px`);
};

/* ───────────────────────── 1 · hero ───────────────────────── */
const WAVE = {
  words: ["Creative", "Innovative", "Impactful"], // the three words that run along the wave
  gap: 3,
  separator: "•",
  speed: 19,
  reversed: true,
  waveFrequency: 0.5,
};

function buildWave(w, cy, waveHeight, freq) {
  const amplitude = waveHeight / 2;
  const ctrlAmp = amplitude * (4 / 3); // 4/3 so the rendered peak reaches the requested amplitude
  const half = Math.max(1, Math.round(freq * 2));
  const hw = w / half;
  const overflow = Math.max(100, w * 0.3); // wave runs past both edges: no visible end points
  const left = Math.ceil(overflow / hw);
  const right = Math.ceil(overflow / hw);
  const total = half + left + right;
  const xStart = -left * hw;
  const startSign = left % 2 === 0 ? -1 : 1;
  let d = `M ${xStart},${cy}`;
  for (let i = 0; i < total; i++) {
    const xa = xStart + i * hw;
    const xb = xStart + (i + 1) * hw;
    const py = cy + (i % 2 === 0 ? startSign * ctrlAmp : -startSign * ctrlAmp);
    d += ` C ${xa + hw / 3},${py} ${xb - hw / 3},${py} ${xb},${cy}`;
  }
  return { d, xStart, xEnd: xStart + total * hw, amplitude };
}

function Hero() {
  const heroRef = useRef(null);
  const svgRef = useRef(null);
  const tpRef = useRef(null);
  const m2Ref = useRef(null);
  const m4Ref = useRef(null);
  const wavePathRef = useRef(null);
  const waveLineRef = useRef(null);
  const clipWaveRef = useRef(null);
  const clipLeftRef = useRef(null);
  const imgRef = useRef(null);
  const shadeRef = useRef(null);
  const gradRef = useRef(null);
  const tagRef = useRef(null);
  const ctaRef = useRef(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const hero = heroRef.current;
    const svg = svgRef.current;
    const tp = tpRef.current;
    const m2 = m2Ref.current;
    const m4 = m4Ref.current;
    if (!hero || !svg || (!tp && !CALM)) return undefined;
    const gapStr = NB.repeat(WAVE.gap);
    const sepStr = gapStr + WAVE.separator + gapStr;
    const unitText = WAVE.words.join(sepStr) + sepStr;
    let unitW = 0;
    let repeat = 12;
    const hs = { fs: 30, w: 0, h: 0 };
    const NS = "http://www.w3.org/2000/svg";

    function buildRepeat() {
      const frag = document.createDocumentFragment();
      for (let r = 0; r < repeat; r++) {
        WAVE.words.forEach((wd) => {
          const a = document.createElementNS(NS, "tspan");
          a.textContent = wd;
          frag.appendChild(a);
          const b = document.createElementNS(NS, "tspan");
          b.textContent = sepStr;
          b.setAttribute("fill", "var(--ab-brand)");
          b.setAttribute("opacity", ".85");
          frag.appendChild(b);
        });
      }
      tp.textContent = "";
      tp.appendChild(frag);
    }

    function measure(w) {
      m2.textContent = unitText.repeat(2);
      m4.textContent = unitText.repeat(4);
      let la = 0;
      let lb = 0;
      try {
        la = m2.getComputedTextLength();
        lb = m4.getComputedTextLength();
      } catch (e) { /* not laid out yet */ }
      const period = (lb - la) / 2; // true repeat period (cancels edge-whitespace trimming)
      if (Number.isFinite(period) && period > 0) unitW = period;
      const est = unitText.length * hs.fs * 0.6;
      let pathLen = 0;
      try { pathLen = wavePathRef.current.getTotalLength(); } catch (e) { /* ignore */ }
      const need = Math.max(pathLen, w * 3) / (unitW || est);
      const want = Math.min(256, Math.max(2, Math.ceil(need) + 3));
      if (want !== repeat) {
        repeat = want;
        buildRepeat();
      }
    }

    function layout() {
      const r = hero.getBoundingClientRect();
      const w = Math.round(r.width);
      const h = Math.round(r.height);
      if (!w || !h) return;
      hs.w = w;
      hs.h = h;
      const narrow = w < 860;
      const fs = w < 520 ? 17 : w < 1000 ? 21 : 26;
      hs.fs = fs;
      svg.setAttribute("width", w);
      svg.setAttribute("height", h);
      svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      svg.style.width = `${w}px`;
      svg.style.height = `${h}px`;
      svg.querySelectorAll(".abx-wv-t").forEach((t) => { t.style.fontSize = `${fs}px`; });

      const waveHeight = w < 520 ? 70 : w < 1000 ? 100 : 140;
      const cy = h - 14 - (w < 520 ? 4 : 10); // sits close to the bottom edge so there is no big empty strip under the wave
      const wv = buildWave(w, cy, waveHeight, WAVE.waveFrequency);
      wavePathRef.current.setAttribute("d", wv.d);
      waveLineRef.current.setAttribute("d", wv.d);
      // the photo and the thin line are lifted clear of the text (extra room for the steep parts of the wave)
      const lift = CALM ? 0 : fs * 1.12 + 12 + waveHeight * 0.08; // no words on phones: the photo reaches the curve
      waveLineRef.current.setAttribute("transform", `translate(0,${-lift})`);
      clipWaveRef.current.setAttribute("d", `${wv.d} L ${wv.xEnd},-4000 L ${wv.xStart},-4000 Z`);
      clipWaveRef.current.setAttribute("transform", `translate(0,${-lift})`);

      const img = imgRef.current;
      const shade = shadeRef.current;
      const left = clipLeftRef.current;
      const tag = tagRef.current;
      if (!narrow) {
        tag.style.top = "";
        const x0 = w * 0.46;
        [img, shade].forEach((el) => {
          el.setAttribute("x", x0 - 40);
          el.setAttribute("y", 0);
          el.setAttribute("width", w - x0 + 40);
          el.setAttribute("height", h);
        });
        // S-shaped left edge, same soft curve family as the wave
        left.setAttribute("d", `M ${w * 0.57},-10 C ${w * 0.41},${h * 0.22} ${w * 0.63},${h * 0.5} ${w * 0.45},${h + 40} L ${w + 20},${h + 40} L ${w + 20},-10 Z`);
      } else {
        const cta = ctaRef.current.getBoundingClientRect();
        const top = Math.max(300, cta.bottom - r.top + 34);
        [img, shade].forEach((el) => {
          el.setAttribute("x", 0);
          el.setAttribute("y", top);
          el.setAttribute("width", w);
          el.setAttribute("height", h - top);
        });
        tag.style.top = `${top + 14}px`;
        const m = 14;
        const rr = 34;
        left.setAttribute("d", `M ${m},${top + rr} Q ${m},${top} ${m + rr},${top} L ${w - m - rr},${top} Q ${w - m},${top} ${w - m},${top + rr} L ${w - m},${h + 40} L ${m},${h + 40} Z`);
      }
      gradRef.current.setAttribute("x2", w);
      if (CALM) return;
      buildRepeat();
      measure(w);
    }

    // one long-lived rAF loop drives startOffset; wrapping by exactly one repeat unit is seamless
    let off = 0;
    let lastT = null;
    let raf = 0;
    let onScreen = true;
    // moving text along a curve makes the browser lay out every letter again: 30 times a second is enough on phones
    const minMs = PERF.coarse || PERF.tier === "low" ? 32 : 0;
    const loop = (t) => {
      raf = 0;
      if (!onScreen || document.hidden) return;
      raf = requestAnimationFrame(loop);
      if (lastT == null) lastT = t;
      if (t - lastT < minMs) return;
      const dt = Math.min((t - lastT) / 1000, 1 / 20);
      lastT = t;
      if (unitW > 0 && WAVE.speed > 0 && !reduced) {
        off += (WAVE.reversed ? 1 : -1) * WAVE.speed * 5 * dt;
        off -= Math.floor(off / unitW) * unitW;
        tp.setAttribute("startOffset", `${off}px`);
      }
    };
    const wake = () => {
      if (CALM || raf || !onScreen || document.hidden || reduced) return;
      lastT = null;
      raf = requestAnimationFrame(loop);
    };
    // the wave rests while the hero is scrolled away (it used to run for as long as the page was open)
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      hero.classList.toggle("abx-rest", !onScreen);
      wake();
    });
    io.observe(hero);
    document.addEventListener("visibilitychange", wake);

    layout();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);
    window.addEventListener("load", layout);
    const ro = new ResizeObserver(() => {
      const r = hero.getBoundingClientRect();
      if (Math.abs(r.width - hs.w) > 1 || Math.abs(r.height - hs.h) > 1) layout();
    });
    ro.observe(hero);
    wake();
    return () => {
      cancelAnimationFrame(raf);
      raf = 0;
      io.disconnect();
      document.removeEventListener("visibilitychange", wake);
      ro.disconnect();
      window.removeEventListener("load", layout);
    };
  }, [reduced]);

  return (
    <section ref={heroRef} className="abx-hero" aria-label="About Clicktots">
      <svg ref={svgRef} className="abx-hero-svg" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <defs>
          <clipPath id="abx-cpWave"><path ref={clipWaveRef} d="" /></clipPath>
          <clipPath id="abx-cpLeft"><path ref={clipLeftRef} d="" /></clipPath>
          <path ref={wavePathRef} id="abx-wavePath" d="" fill="none" />
          <linearGradient ref={gradRef} id="abx-waveGrad" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="800" y2="0">
            <stop offset="0" style={{ stopColor: "var(--ab-wave-a)" }} />
            <stop offset=".5" style={{ stopColor: "var(--ab-wave-b)" }} />
            <stop offset="1" style={{ stopColor: "var(--ab-wave-c)" }} />
          </linearGradient>
          <linearGradient id="abx-shadeGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0" stopColor="#050a1c" stopOpacity=".5" />
            <stop offset=".4" stopColor="#050a1c" stopOpacity="0" />
          </linearGradient>
        </defs>
        <g clipPath="url(#abx-cpWave)">
          <g clipPath="url(#abx-cpLeft)">
            <image ref={imgRef} href="/images/about-team.webp" preserveAspectRatio="xMidYMid slice" />
            <rect ref={shadeRef} fill="url(#abx-shadeGrad)" />
          </g>
        </g>
        <path ref={waveLineRef} fill="none" stroke="url(#abx-waveGrad)" strokeWidth="1.5" opacity=".5" />
        {!CALM && (<>
        {/* hidden measuring text (2 and 4 repeat units) */}
        <text ref={m2Ref} x="0" y="-9999" className="abx-wv-t" style={{ visibility: "hidden" }} xmlSpace="preserve" />
        <text ref={m4Ref} x="0" y="-9999" className="abx-wv-t" style={{ visibility: "hidden" }} xmlSpace="preserve" />
        <text className="abx-wv-t" fill="url(#abx-waveGrad)" xmlSpace="preserve">
          <textPath ref={tpRef} href="#abx-wavePath" xmlSpace="preserve" />
        </text>
        </>)}
      </svg>

      <div className="abx-hero-copy">
        <div className="ab-wrap">
          <div className="abx-hero-in">
            <span className="abx-pill">About Us</span>
            <h1 className="abx-h1 ct-h1" aria-label={HEADLINE.join(" ")}>
              {HEADLINE.map((w, i) => (
                <span key={w + i}>
                  <span className={`abx-w${w === "click." ? " abx-hl" : ""}`} style={{ "--i": i }} aria-hidden="true">{w}</span>{" "}
                </span>
              ))}
            </h1>
            <p className="abx-intro ct-lead"><MobileWords>
              We are a digital marketing agency in Chennai. We help brands get found, get noticed and get chosen, with strategy, creative and performance marketing that work together instead of in silos.
            </MobileWords></p>
            <div ref={ctaRef} className="abx-hero-cta">
              <LiquidDyeButton label="Let's connect" size="md" buttonWidth={190} buttonHeight={46} arrow="↗" onClick={talk} />
            </div>
          </div>
        </div>
      </div>
      <p ref={tagRef} className="abx-photo-tag">Born in Chennai · powered by autonomous AI</p>
    </section>
  );
}

/* ───────────────────────── 2 · stats ───────────────────────── */
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];

function Stat({ cls, delay = 0, children }) {
  const ref = useRef(null);
  const on = useInView(ref, { once: true, amount: 0.4 }) || CALM || PERF.coarse;
  return (
    <li
      ref={ref}
      className={`abx-glass abx-stat ${cls} abx-rv ${on ? "abx-in" : ""}`}
      style={{ "--d": `${delay}s` }}
      onPointerMove={spot}
    >
      {children(on)}
    </li>
  );
}

function Stats() {
  return (
    <section className="abx-stats" aria-label="Clicktots in numbers">
      <div className="ab-wrap">
        <ul className="abx-stat-grid">
          {/* 1 · odometer roll + a bar for every year */}
          <Stat cls="abx-s1">
            {() => (
              <>
                <div className="abx-num">
                  <span className="abx-odo" aria-hidden="true">
                    <span className="abx-col" style={{ "--to": 1 }}>{DIGITS.map((d) => <i key={d}>{d}</i>)}</span>
                    <span className="abx-col" style={{ "--to": 5, "--cd": ".18s" }}>{DIGITS.map((d) => <i key={d}>{d}</i>)}</span>
                  </span>
                  <span className="abx-plus" aria-hidden="true">+</span>
                  <span className="abx-sr">15+</span>
                </div>
                <div className="abx-lbl"><span className="abx-lbl-ico"><CalendarDays size={16} strokeWidth={1.9} aria-hidden="true" /></span>Years of experience</div>
                <div className="abx-viz">
                  <div className="abx-yrs">
                    {Array.from({ length: 15 }, (_, i) => <b key={i} style={{ "--i": i, "--h": `${28 + Math.round(i * 4.8)}%` }} />)}
                  </div>
                  <div className="abx-yrs-cap"><span>Year 1</span><span>Year 15</span></div>
                </div>
              </>
            )}
          </Stat>

          {/* 2 · blur-to-sharp count + our project images fan out one by one */}
          <Stat cls="abx-s2" delay={0.08}>
            {(on) => (
              <>
                <div className="abx-num"><Count className="abx-cnt" to={150} ease="out" run={on} /><span className="abx-plus">+</span></div>
                <div className="abx-lbl"><span className="abx-lbl-ico"><FolderKanban size={16} strokeWidth={1.9} aria-hidden="true" /></span>Projects delivered</div>
                <div className="abx-viz">
                  <div className="abx-fan">
                    {PROJECT_THUMBS.map((p, i) => (
                      <span key={p.name} className="abx-pj" style={{ "--i": i }} title={p.name}>
                        <img src={p.src} alt={p.name} loading="lazy" decoding="async" draggable={false} />
                      </span>
                    ))}
                  </div>
                </div>
              </>
            )}
          </Stat>

          {/* 3 · bouncy count + our real client logos pop in */}
          <Stat cls="abx-s3" delay={0.16}>
            {(on) => (
              <>
                <div className="abx-num"><Count className="abx-cnt" to={50} ease="back" run={on} />+</div>
                <div className="abx-lbl"><span className="abx-lbl-ico"><Users size={16} strokeWidth={1.9} aria-hidden="true" /></span>Clients</div>
                <div className="abx-viz">
                  <div className="abx-logos" aria-hidden="true">
                    {CLIENT_LOGOS.map((c, i) => (
                      <span key={c.name} className="abx-lg" style={{ "--i": i }} title={c.name}>
                        <img src={c.src} alt="" loading="lazy" decoding="async" draggable={false} />
                      </span>
                    ))}
                    <span className="abx-lg abx-lg-more" style={{ "--i": CLIENT_LOGOS.length }}>&amp; more</span>
                  </div>
                </div>
              </>
            )}
          </Stat>

          {/* 4 · radial gauge sweeps to 100% and draws a tick */}
          <Stat cls="abx-s4" delay={0.24}>
            {(on) => (
              <>
                <div className="abx-num"><Count className="abx-cnt" to={100} ease="inout" dur={2300} run={on} />%</div>
                <div className="abx-lbl"><span className="abx-lbl-ico"><BadgeCheck size={16} strokeWidth={1.9} aria-hidden="true" /></span>Result driven</div>
                <div className="abx-viz">
                  <div className="abx-gauge" aria-hidden="true">
                    <svg viewBox="0 0 104 104">
                      <circle className="abx-trk" cx="52" cy="52" r="46" fill="none" strokeWidth="7" />
                      <circle className="abx-bar" cx="52" cy="52" r="46" fill="none" strokeWidth="7" />
                    </svg>
                    <div className="abx-tick"><svg viewBox="0 0 40 40"><path d="M9 21l8 8 14-17" /></svg></div>
                  </div>
                </div>
              </>
            )}
          </Stat>
        </ul>
      </div>
    </section>
  );
}

/* ───────────────────────── 3 · what we do ───────────────────────── */
function WhatWeDo({ sectionRef }) {
  return (
    <section ref={sectionRef} className="abx-what" aria-label="What we do">
      <div className="ab-wrap">
        <div className="abx-what-head">
          <Reveal>
            <p className="abx-eyebrow">What we do</p>
            <h2 className="abx-h2 ct-h2"><MobileWords>One team for strategy, creative and performance.</MobileWords></h2>
          </Reveal>
          <Reveal as="p" delay={0.1} className="abx-lead ct-p"><MobileWords>
            Most agencies hand your brand from one specialist to the next. We keep everyone in the same room, so the plan, the creative and the numbers all point the same way, and your brand gets found, noticed and chosen.
          </MobileWords></Reveal>
        </div>

        <div className="abx-pillars">
          {PILLARS.map((p, i) => (
            <Reveal key={p.n} as="article" delay={i * 0.1} className="abx-glass abx-pillar" onPointerMove={spot}>
              <div className="abx-top">
                <span className="abx-ico">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">{p.icon}</svg>
                </span>
                <span className="abx-no">{p.n}</span>
              </div>
              <h3 className="ct-h3"><MobileWords>{p.title}</MobileWords></h3>
              <p className="ct-p"><MobileWords>{p.text}</MobileWords></p>
              <div className="abx-chips">{p.tags.map((t) => <span key={t} className="abx-chip">{t}</span>)}</div>
            </Reveal>
          ))}
        </div>

        <div className="abx-principles">
          {PRINCIPLES.map((p, i) => (
            <Reveal key={p.b} delay={i * 0.08} className="abx-principle">
              <b>{p.b}</b>
              <span>{p.s}</span>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── 4 · how we work ───────────────────────── */
/** Pinned stage: scrolling moves a wave rail with a travelling orb; every step has its own animated scene. */
function HowWeWork({ scrollRef }) {
  const secRef = useRef(null);
  const sceneRef = useRef(null);
  const railRef = useRef(null);
  const reelRef = useRef(null);
  const reduced = usePrefersReducedMotion();
  const N = STEPS.length;

  useEffect(() => {
    const scroller = scrollRef?.current;
    const sec = secRef.current;
    const scene = sceneRef.current;
    const rail = railRef.current;
    const reelEl = reelRef.current;
    if (!scroller || !sec || !scene || !rail || !reelEl) return undefined;
    const tagline = scene.querySelector(".abx-tagline");
    const scs = [...scene.querySelectorAll(".abx-sc")];
    const cps = [...sec.querySelectorAll(".abx-copy")];

    const RH = 96;
    let RW = 0;
    let pts = [];
    let nodeX = [];
    let nodeEls = [];
    let target = 0;
    let pos = 0;
    let cur = -1;
    let raf = 0;
    let alive = true;

    function paint(p) {
      if (!RW) return;
      const x = nodeX[0] + (nodeX[N - 1] - nodeX[0]) * (p / (N - 1));
      const orb = rail.querySelector(".abx-orb");
      const rcr = rail.querySelector("#abx-rcr");
      if (!orb || !rcr) return;
      let y = RH / 2;
      for (let i = 0; i < pts.length; i++) { y = pts[i][1]; if (pts[i][0] >= x) break; }
      orb.setAttribute("transform", `translate(${x},${y})`);
      rcr.setAttribute("width", x);
      nodeEls.forEach((n, k) => n.classList.toggle("abx-on", p >= k - 0.02));
    }

    function goStep(i) {
      const sc = scroller.getBoundingClientRect();
      const tr = sec.getBoundingClientRect();
      const total = Math.max(1, sec.offsetHeight - sc.height);
      const y = scroller.scrollTop + (tr.top - sc.top) + total * (i / (N - 1)) + 2;
      const lenis = scroller.__lenis;
      if (lenis) lenis.scrollTo(y);
      else scroller.scrollTo({ top: y, behavior: reduced ? "auto" : "smooth" });
    }

    function buildRail() {
      RW = rail.clientWidth;
      if (!RW) return;
      const padL = 36;
      const span = RW - 72;
      const f = (x) => RH / 2 - 8 + Math.sin(((x - padL) / span) * Math.PI * 2 * 2) * 15;
      pts = [];
      for (let x = padL; x <= padL + span; x += 3) pts.push([x, f(x)]);
      const d = "M" + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" L");
      nodeX = STEPS.map((_, i) => padL + (span * i) / (N - 1));
      rail.innerHTML = `<svg viewBox="0 0 ${RW} ${RH}" width="${RW}" height="${RH}" aria-hidden="true">
        <defs><clipPath id="abx-rc"><rect id="abx-rcr" x="0" y="-20" width="0" height="${RH + 40}"/></clipPath></defs>
        <path class="abx-trk" d="${d}"/><path class="abx-fill" clip-path="url(#abx-rc)" d="${d}"/>
        ${nodeX.map((x, i) => `<g class="abx-node" data-i="${i}" tabindex="0" role="button" aria-label="Go to step ${i + 1}: ${STEPS[i].t}"><circle r="22" cx="${x}" cy="${f(x)}" fill="transparent"/><circle class="abx-o" r="7" cx="${x}" cy="${f(x)}"/><text x="${x}" y="${RH - 4}">${STEPS[i].t}</text></g>`).join("")}
        <g class="abx-orb"><circle class="abx-halo" r="9" fill="#9edfff" opacity=".5"/><circle r="6" fill="#fff"/></g></svg>`;
      nodeEls = [...rail.querySelectorAll(".abx-node")];
      nodeEls.forEach((n, i) => {
        n.addEventListener("click", () => goStep(i));
        n.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); goStep(i); } });
        n.classList.toggle("abx-cur", i === cur);
      });
      paint(pos);
    }

    function setStep(i) {
      if (i === cur) return;
      cur = i;
      cps.forEach((c, k) => { c.classList.toggle("abx-is-active", k === i); c.classList.toggle("abx-is-past", k < i); });
      scs.forEach((s, k) => s.classList.toggle("abx-is-active", k === i));
      reelEl.querySelectorAll(".abx-col").forEach((c) => {
        c.querySelectorAll("i").forEach((el) => { el.style.transform = `translateY(calc(${-i} * 1em))`; });
      });
      if (tagline) tagline.innerHTML = `<b>${i + 1}</b> &nbsp; ${STEPS[i].tag}`;
      nodeEls.forEach((n, k) => n.classList.toggle("abx-cur", k === i));
    }

    function readScroll() {
      const sc = scroller.getBoundingClientRect();
      const tr = sec.getBoundingClientRect();
      const total = Math.max(1, sec.offsetHeight - sc.height);
      target = clamp((sc.top - tr.top) / total) * (N - 1);
    }

    function tick() {
      raf = 0;
      if (!alive) return;
      pos += (target - pos) * (reduced ? 1 : 0.14);
      if (Math.abs(target - pos) < 0.0005) pos = target;
      paint(pos);
      setStep(clamp(Math.round(target), 0, N - 1));
      if (pos !== target) raf = requestAnimationFrame(tick); // settled: sleep until the next scroll
    }
    let seen = false;
    const onScroll = () => {
      if (!seen) return;
      readScroll();
      if (!raf) raf = requestAnimationFrame(tick);
    };
    sec.classList.add("abx-rest");
    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      sec.classList.toggle("abx-rest", !seen);
      onScroll();
    }, { root: scroller, rootMargin: "20% 0px" });
    io.observe(sec);

    const onResize = () => { buildRail(); readScroll(); if (!raf) raf = requestAnimationFrame(tick); };
    scroller.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    buildRail();
    readScroll();
    pos = target;
    setStep(clamp(Math.round(target), 0, N - 1));
    raf = requestAnimationFrame(tick);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => alive && buildRail());
    return () => {
      alive = false;
      cancelAnimationFrame(raf);
      io.disconnect();
      scroller.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [scrollRef, N, reduced]);

  return (
    <section ref={secRef} className="abx-how" style={{ height: `${100 + (N - 1) * 58}vh` }} aria-label="How we work">
      <div className="abx-stage">
        <div className="ab-wrap">
          <div className="abx-how-head">
            <div>
              <p className="abx-eyebrow">Process</p>
              <h2 className="abx-h2 abx-how-t">How we work</h2>
            </div>
            <div className="abx-reel" aria-hidden="true">
              <span ref={reelRef} className="abx-odo">
                <span className="abx-col">{[1, 2, 3, 4, 5].map((d) => <i key={d}>{d}</i>)}</span>
              </span>
              <span>/ 5</span>
            </div>
          </div>
        </div>

        <div className="ab-wrap abx-mid">
          <div className="abx-how-body" style={{ width: "100%" }}>
            <div className="abx-copies">
              {STEPS.map((s, i) => (
                <article key={s.t} className="abx-copy" aria-label={`Step ${i + 1}: ${s.t}`}>
                  <span className="abx-ico">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" dangerouslySetInnerHTML={{ __html: s.icon }} />
                  </span>
                  <p className="abx-stp">Step {i + 1} / {N}</p>
                  <h3 className="abx-step-t" aria-label={s.t}>
                    {[...s.t].map((c, k) => (
                      <span key={k} className="abx-ch" aria-hidden="true"><i style={{ "--i": k }}>{c}</i></span>
                    ))}
                  </h3>
                  <p className="ct-p">{s.text}</p>
                  <div className="abx-chips">{s.tags.map((t) => <span key={t} className="abx-chip">{t}</span>)}</div>
                </article>
              ))}
            </div>
            <div
              ref={sceneRef}
              className="abx-glass abx-scene"
              aria-hidden="true"
              dangerouslySetInnerHTML={{ __html: `${SCENES_HTML}<p class="abx-tagline"></p>` }}
            />
          </div>
        </div>

        <div className="ab-wrap">
          <div ref={railRef} className="abx-rail" aria-label="Process steps" />
        </div>
      </div>
    </section>
  );
}

/* ───────────────────────── page ───────────────────────── */
export default function AboutContent({ scrollRef, onClose }) {
  return (
    <div className={CALM ? "ab ab-calm" : "ab"}>
      {/* shared gradients used by the gauge, the wave rail and the radar scene */}
      <svg width="0" height="0" aria-hidden="true" focusable="false" style={{ position: "absolute" }}>
        <defs>
          <linearGradient id="abx-gGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#9edfff" /><stop offset="1" stopColor="#4f8bff" /></linearGradient>
          <linearGradient id="abx-railGrad" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#4f8bff" /><stop offset="1" stopColor="#9edfff" /></linearGradient>
          <radialGradient id="abx-sweepG" cx="0" cy="0" r="1" gradientUnits="userSpaceOnUse" gradientTransform="scale(120)"><stop offset="0" stopColor="#9edfff" stopOpacity=".05" /><stop offset="1" stopColor="#9edfff" stopOpacity=".55" /></radialGradient>
        </defs>
      </svg>

      <Hero />
      <Stats />
      <WhatWeDo />
      <HowWeWork scrollRef={scrollRef} />

      {/* soft hand-over from the page background into the Awards section */}
      <div className="abx-to-awards" aria-hidden="true" />

      {/* Awards & Milestones (kept from the project, not taken from the HTML file) */}
      <Awards />

      {/* the site footer at the end of every inner page */}
      <Footer standalone onHome={onClose} onNavigate={(path) => navigate(path)} />
    </div>
  );
}
