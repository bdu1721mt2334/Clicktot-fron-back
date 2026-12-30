import { uiScale } from "@/lib/uiScale";
import { MobileWords } from "@/components/MobileEntry";
// Purpose: The /service page's main showcase, scroll-driven but NOT pinned (it runs on the overlay's own scroller).
//   1. hero → headline + "Take free audit" / "Explore" on the left, five category cards fanned in a stack on the right
//   2. loop → as you scroll, the five cards fly down and join the other five: all 10 categories on a slowly turning
//             3D ring (the same idea as the ring on the Blog page). Hover slows it, a click glides to that category.
//   3. rows → one row per category (picture left / right, alternating) with its text and its individual services.
//             As the page reaches a row, that category's card leaves the loop and flies down into the row's picture.
//   The cards live in one absolutely-positioned layer over the whole section. Where they start and land is measured
//   from placeholder elements, so the landing is exact at any screen size.
//   Phones (and "reduced motion"): no flying – the 10 cards are a row you swipe, then the category rows.
import { useCallback, useEffect, useRef, useState } from "react";
import { PHONE_STILL } from "@/lib/perf";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { navigate, setNavRect } from "@/lib/router";
import { LiquidDyeButton } from "@/components/LiquidDyeButton/LiquidDyeButton";
import { HUB_CATEGORIES, HERO_CATEGORIES } from "./servicesHubData";
import { CLIENTS, clientLogo, retryLogo } from "@/lib/clients";
import "./ServicesShowcase.css";

const N = HUB_CATEGORIES.length;
// the order around the loop: the five hero cards first (they land in front), then the other five
const LOOP = [
  ...HERO_CATEGORIES.map((slug) => HUB_CATEGORIES.findIndex((c) => c.slug === slug)),
  ...HUB_CATEGORIES.map((_, i) => i).filter((i) => !HERO_CATEGORIES.includes(HUB_CATEGORIES[i].slug)),
];
const HERO_N = HERO_CATEGORIES.length;
const LOOP_POS = HUB_CATEGORIES.map((_, i) => LOOP.indexOf(i)); // category → its place in the loop
const STEP = 360 / N;
const FRONT = (HERO_N - 1) / 2; // the place that faces the visitor first

const ENTRY_MS = 1300; // the cards rise into place this long after the page has opened
const ENTRY_DELAY = 450;
const START_AT = 0.04; // × viewport height – the cards start to leave the hero after this much scroll
const LAND_AT = 0.56; // × viewport height – they are in the loop when its middle reaches this height
const STAGGER = 0.035; // × viewport height – each next card starts a little later
const HERO_CARD_MAX = 290; // px – largest a hero stack card gets (on big screens)
const TURN = 9; // degrees per second the loop turns
const TURN_HOVER = 1.5; // …while the pointer is over it
const ROW_START = 1.15; // × viewport height – a card leaves the loop when its row's picture is this far down the screen
const ROW_LAND = 0.34; // …and has arrived when that picture's top edge is this far down

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t) => 1 - (1 - t) ** 3;
const wrap180 = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
const RAD = Math.PI / 180;
const talk = () => window.dispatchEvent(new Event("clicktots:talk"));

const PHONE = "(max-width: 767px)";

/** phones keep the card stack but skip the grid: the cards go from the stack straight to their category rows */
function usePhone() {
  const [phone, setPhone] = useState(() => window.matchMedia(PHONE).matches);
  useEffect(() => {
    const mq = window.matchMedia(PHONE);
    const sync = () => setPhone(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);
  return phone;
}

/** the element that actually scrolls this page (the overlay wrapper), or window */
function findScroller(el) {
  let n = el.parentElement;
  while (n && n !== document.body) {
    const oy = getComputedStyle(n).overflowY;
    if (oy === "auto" || oy === "scroll") return n;
    n = n.parentElement;
  }
  return window;
}

/** the fanned stack in the hero: where card i (0 = front) sits relative to the centre of the stack area */
function stackPose(i, cw) {
  const ch = cw * 1.25;
  return { x: (i - 2) * 0.15 * cw, y: -i * 0.045 * ch - 6, r: -5 + i * 5, s: 1 - 0.035 * i };
}

function CardFace({ cat, lazy = false }) {
  return (
    <span className="ss-frame" style={{ "--cat": cat.color }}>
      <span className="ss-photo">
        <img src={cat.card} alt="" draggable={false} loading={lazy ? "lazy" : "eager"} decoding="async" />
      </span>
      <span className="ss-pill">{cat.short}</span>
    </span>
  );
}

const Arrow = () => (
  <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M7 17 17 7M8 7h9v9" />
  </svg>
);

function ServiceList({ cat, onOpen }) {
  return (
    <ul className="ss-list">
      {cat.services.map((svc) => (
        <li key={svc.slug}>
          <a className="ss-svc" href={svc.path} data-warm="service" aria-label={`View details: ${svc.name}`} onClick={(ev) => onOpen(ev, svc.path)}>
            <span className="ss-svc-txt">
              <b>{svc.name}</b>
              <small>{svc.desc}</small>
            </span>
            <span className="ss-svc-cta" aria-hidden="true">
              <span className="ss-svc-cta-label">View details</span>
              <span className="ss-svc-go">
                <Arrow />
              </span>
            </span>
          </a>
        </li>
      ))}
    </ul>
  );
}

function Intro({ onAudit, onExplore }) {
  return (
    <>
      <h1 className="ss-h2 ss-in ct-h1" style={{ "--i": 0 }}>
        <MobileWords>Services built to</MobileWords>{" "}<span><MobileWords>grow your brand.</MobileWords></span>
      </h1>
      <p className="ss-lede ss-in ct-lead" style={{ "--i": 1 }}><MobileWords>
        From marketing and branding to websites, software, AI and business consulting: our team plans, builds and manages
        each service around your business goals.
      </MobileWords></p>
      <div className="ss-ctas ss-in" style={{ "--i": 2 }}>
        <LiquidDyeButton label="Take Free Audit" arrow="→" size="md" buttonWidth={196} buttonHeight={46} onClick={onAudit} />
        <LiquidDyeButton label="Explore" arrow="↓" size="md" buttonWidth={156} buttonHeight={46} onClick={onExplore} />
      </div>
      <div className="shc-trust ss-in" style={{ "--i": 3 }}>
        <span className="shc-faces" aria-hidden="true">
          {CLIENTS.slice(0, 5).map((c) => (
              <img key={c.slug} src={clientLogo(c)} onError={retryLogo} alt="" loading="lazy" decoding="async" />
            ))}
        </span>
        <span>Trusted by 100+ happy clients across India &amp; the Gulf</span>
      </div>
    </>
  );
}

export default function ServicesShowcase() {
  const phone = usePhone();
  const reduced = useReducedMotion() || phone;

  const sectionRef = useRef(null);
  const heroRef = useRef(null);
  const anchorRef = useRef(null);
  const exploreRef = useRef(null);
  const loopRef = useRef(null);
  const cardRefs = useRef([]);
  const rowRefs = useRef([]);
  const frameRefs = useRef([]);
  const hover = useRef(false);

  /* ── glide the page's own scroller to an element (Lenis when present, else native) ── */
  const scrollToEl = useCallback((el, offset = 0) => {
    const section = sectionRef.current;
    if (!section || !el) return;
    const scroller = findScroller(section);
    const isWin = scroller === window;
    const base = isWin ? 0 : scroller.getBoundingClientRect().top;
    const current = isWin ? window.scrollY : scroller.scrollTop;
    const y = current + el.getBoundingClientRect().top - base - offset;
    if (scroller.__lenis) scroller.__lenis.scrollTo(y, { duration: 1.5 });
    else scroller.scrollTo({ top: y, behavior: "smooth" });
  }, []);
  const goExplore = useCallback(() => scrollToEl(exploreRef.current, 70 * uiScale()), [scrollToEl]);
  const goRow = useCallback((ev, i) => {
    ev.preventDefault();
    scrollToEl(rowRefs.current[i], 84 * uiScale());
  }, [scrollToEl]);

  /* a category or a service: its own page opens on top of this one */
  const openPage = useCallback((ev, path) => {
    ev.preventDefault();
    setNavRect(ev.currentTarget);
    navigate(path, { shutter: true });
  }, []);

  /* ── rows rise into view as they are scrolled to ── */
  useEffect(() => {
    const rows = rowRefs.current.filter(Boolean);
    if (!rows.length) return undefined;
    // phones / tablets: rows are shown at once (waiting for the "in view" signal left them blank on a busy phone)
    if (typeof IntersectionObserver === "undefined" || PHONE_STILL) {
      rows.forEach((r) => r.classList.add("is-in"));
      return undefined;
    }
    const io = new IntersectionObserver(
      (list) =>
        list.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }),
      { threshold: 0.12 }
    );
    rows.forEach((r) => io.observe(r));
    return () => io.disconnect();
  }, [reduced, phone]);

  /* ── the flying cards ── */
  useEffect(() => {
    if (reduced) return undefined;
    const section = sectionRef.current;
    const anchor = anchorRef.current;
    const loop = loopRef.current;
    if (!section || !anchor || !loop) return undefined;
    const scroller = findScroller(section);
    const isWin = scroller === window;
    const entryStart = performance.now() + ENTRY_DELAY;
    const sizes = []; // the width / height last written to each card (written again only when they change)
    let raf = 0;
    let disposed = false;
    let geo = null; // measured once per layout: where things are, relative to the section
    let rot = 0; // how far the loop has turned
    let speed = 0;
    let last = 0;

    const measure = () => {
      const s = section.getBoundingClientRect();
      const a = anchor.getBoundingClientRect();
      const l = loop.getBoundingClientRect();
      // each picture's resting place at the TOP of its row (its live position moves once it sticks)
      const rows = frameRefs.current.map((el, i) => {
        const r = el?.getBoundingClientRect();
        const row = rowRefs.current[i];
        if (!r?.width || !row) return null;
        const top = row.getBoundingClientRect().top + parseFloat(getComputedStyle(row).paddingTop);
        return { x: r.left - s.left + r.width / 2, y: top - s.top, w: r.width, h: r.height };
      });
      if (!a.width || !l.width || rows.some((r) => !r)) return;
      const k = uiScale();
      const viewH = isWin ? window.innerHeight : scroller.clientHeight;
      // hero stack card size: sized to the hero's stack area
      const cw = Math.round(Math.max(120, Math.min(HERO_CARD_MAX * k, a.width * 0.52, (a.height - 110) / 1.25)));
      // loop card size: the whole loop with its heading fits on one screen
      const w = Math.round(Math.max(150, Math.min(290 * k, l.width * (l.width < 900 ? 0.3 : 0.21), (viewH * 0.52) / 1.25)));
      loop.style.height = `${Math.round(w * 1.25 * 1.2)}px`;
      geo = {
        cw,
        stack: { x: a.left - s.left + a.width / 2, y: a.top - s.top + a.height / 2 },
        loop: { x: l.left - s.left + l.width / 2, y: l.top - s.top + Math.round(w * 1.25 * 1.2) / 2, w, h: w * 1.25 },
        R: Math.max(((w + 30 * k) * N) / (2 * Math.PI), l.width * 0.42),
        P: 1150 * k,
        rows,
      };
    };

    const render = (now) => {
      raf = 0;
      if (disposed || !geo) return;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 0);
      last = now;
      const viewH = isWin ? window.innerHeight : scroller.clientHeight;
      const base = isWin ? 0 : scroller.getBoundingClientRect().top;
      const secTop = section.getBoundingClientRect().top - base;
      const y = -secTop; // how far the section has been scrolled past the top of the view
      const pre = clamp01((now - entryStart) / ENTRY_MS);
      const { cw, stack, loop: L, R, P, rows } = geo;
      const ch = cw * 1.25;

      const yLand = L.y - LAND_AT * viewH;
      const lastStart = START_AT * viewH + (HERO_N - 1) * STAGGER * viewH;
      const arrived = clamp01((y - lastStart) / Math.max(80, yLand - lastStart));
      const loopShown = L.y + L.h > y && L.y - L.h < y + viewH;

      // the loop turns once the five cards are in it; on the way back up it turns back to where they came in
      if (arrived >= 1) {
        speed += ((hover.current ? TURN_HOVER : TURN) - speed) * Math.min(1, dt * 3);
        rot = (rot + speed * dt) % 360;
      } else {
        speed = 0;
        rot = wrap180(rot) * Math.exp(-7 * dt);
        if (Math.abs(rot) < 0.05) rot = 0;
      }

      for (let i = 0; i < N; i++) {
        const el = cardRefs.current[i];
        const row = rows[i];
        if (!el) continue;
        const pos = LOOP_POS[i];
        const inHero = pos < HERO_N;
        const angle = wrap180((FRONT - pos) * STEP + rot); // 0 = facing the visitor, positive = to the left
        const abs = Math.abs(angle);
        const seen = 1 - clamp01((abs - 62) / 20); // cards at the back of the loop are not drawn
        const near = Math.min(abs, 96) * Math.sign(angle || 1);
        const loopX = -R * Math.sin(near * RAD);
        const loopZ = Math.min(0.72 * R - R * Math.cos(near * RAD), 0.5 * P);

        // first flight: hero stack → loop
        const st = stackPose(pos, cw);
        const yStart = START_AT * viewH + pos * STAGGER * viewH;
        const p = inHero ? clamp01((y - yStart) / Math.max(80, yLand - yStart)) : arrived;
        const e = easeInOut(p);
        const en = easeOut(clamp01((pre - 0.04 - 0.07 * pos) / 0.5)); // the stack rises in once the page has opened
        const dir = pos % 2 === 0 ? -1 : 1;
        const swing = Math.sin(Math.PI * p);
        let cx = L.x;
        let cy = L.y;
        let W = L.w;
        let H = L.h;
        let X = loopX;
        let Y = 0;
        let Z = loopZ;
        let A = angle;
        let turn = 0;
        let o = seen * easeOut(clamp01((arrived - 0.45) / 0.55));
        if (inHero) {
          cx = lerp(stack.x, L.x, e) + (1 - en) * 70 * (1 - p);
          cy = lerp(stack.y, L.y, e) + (1 - en) * (0.3 * ch + pos * 24) * (1 - p);
          W = lerp(cw * st.s, L.w, e);
          H = W * 1.25;
          X = lerp(st.x, loopX, e) + swing * 0.12 * cw * dir;
          Y = lerp(st.y, 0, e);
          Z = loopZ * e;
          A = angle * e;
          turn = st.r * (1 - e) + swing * 4 * dir;
          o = (p > 0 ? 1 : en) * lerp(1, seen, e);
        }

        // second flight: loop → the picture of its own row (it comes in from just above the screen when the loop
        // is already out of sight)
        const y2End = row.y - ROW_LAND * viewH;
        const y2Start = Math.max(row.y - ROW_START * viewH, yLand + 40);
        const q = arrived >= 1 ? clamp01((y - y2Start) / Math.max(1, y2End - y2Start)) : 0;
        if (q > 0) {
          const e2 = easeInOut(q);
          // aim at where the picture is right now, so the hand-over is exact even if it is already sticking
          const liveY = frameRefs.current[i].getBoundingClientRect().top - base - secTop;
          cx = lerp(L.x, row.x, e2);
          cy = lerp(Math.max(L.y, y - H * 0.7), liveY + row.h / 2, e2);
          W = lerp(L.w, row.w, e2);
          H = lerp(L.h, row.h, e2);
          X = loopX * (1 - e2);
          Z = loopZ * (1 - e2);
          A = near * (1 - e2);
          turn = Math.sin(Math.PI * q) * 4 * (i % 2 ? 1 : -1);
          o = Math.max(seen, clamp01(q * 4));
        }

        const landed = q >= 1;
        const flying = (p > 0 && p < 1 && inHero) || (q > 0 && q < 1);
        const size = `${W.toFixed(1)}x${H.toFixed(1)}`;
        if (sizes[i] !== size) {
          sizes[i] = size;
          el.style.width = `${W.toFixed(1)}px`;
          el.style.height = `${H.toFixed(1)}px`;
        }
        el.style.transform = `translate3d(${(cx - W / 2).toFixed(1)}px,${(cy - H / 2).toFixed(1)}px,0) perspective(${P.toFixed(0)}px) translate3d(${X.toFixed(1)}px,${Y.toFixed(1)}px,${Z.toFixed(1)}px) rotateY(${A.toFixed(2)}deg) rotate(${turn.toFixed(2)}deg)`;
        el.style.opacity = o.toFixed(3);
        // once landed, the row's own CSS-sticky picture takes over (it follows the scroll without any jitter)
        frameRefs.current[i].classList.toggle("is-landed", landed);
        const hidden = landed || o < 0.01;
        el.style.visibility = hidden ? "hidden" : "";
        el.style.pointerEvents = !hidden && !flying && o > 0.6 ? "auto" : "none";
        el.style.zIndex = String(q > 0 ? 60 : p < 1 && inHero ? (p > 0 ? 50 + pos : 40 - pos) : 20 + Math.round(abs / 10));
        el.style.setProperty("--dim", (p > 0 ? 0 : 0.09 * Math.min(pos, 3)).toFixed(3));
      }

      // the hero text drifts up and fades a little as the cards leave
      heroRef.current?.style.setProperty("--hf", clamp01(y / (viewH * 0.7)).toFixed(3));

      // keep going while something moves by itself: the entrance, or the loop when it is on the screen
      if (pre < 1 || (loopShown && arrived >= 1) || rot !== 0) raf = requestAnimationFrame(render);
      else last = 0;
    };
    const kick = () => {
      if (!raf && !disposed) raf = requestAnimationFrame(render);
    };
    const onResize = () => {
      measure();
      kick();
    };
    measure();
    kick();
    scroller.addEventListener("scroll", kick, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(onResize) : null;
    ro?.observe(section);
    ro?.observe(anchor);
    const t1 = setTimeout(onResize, 500); // the page is still laying out right after it opens
    const t2 = setTimeout(onResize, 1500); // …and images may still be settling

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      clearTimeout(t1);
      clearTimeout(t2);
      scroller.removeEventListener("scroll", kick);
      window.removeEventListener("resize", onResize);
      ro?.disconnect();
    };
  }, [reduced]);

  const head = (
    <div ref={exploreRef} className="ss-explore-head">
      <span className="ss-chip">Explore</span>
      <h2 className="ss-h2b ct-h2">Ten core services built to scale your brand.</h2>
    </div>
  );

  const rows = (
    <div className="ss-rows">
      {HUB_CATEGORIES.map((cat, i) => (
        <article
          key={cat.slug}
          ref={(el) => (rowRefs.current[i] = el)}
          id={`service-${cat.slug}`}
          className={`ss-row${i % 2 ? " is-flip" : ""}`}
          style={{ "--cat": cat.color }}
        >
          <div className="ss-row-pic">
            {/* animated: the landing spot the category's card flies into · phones: the picture itself */}
            <a
              ref={(el) => (frameRefs.current[i] = el)}
              className="ss-row-frame"
              href={cat.path}
              data-warm="service"
              aria-label={cat.name}
              onClick={(ev) => openPage(ev, cat.path)}
            >
              <CardFace cat={cat} lazy={i > 1} />
            </a>
          </div>
          <div className="ss-row-text">
            <h2 className="ss-h3 ct-h2"><MobileWords>{cat.name}</MobileWords></h2>
            <p className="ss-headline">{cat.headline}</p>
            <p className="ss-lede ct-p"><MobileWords>{cat.blurb}</MobileWords></p>
            <a className="ss-more" href={cat.path} data-warm="service" onClick={(ev) => openPage(ev, cat.path)}>
              See how we do it <Arrow />
            </a>
            <ServiceList cat={cat} onOpen={openPage} />
          </div>
        </article>
      ))}
    </div>
  );

  /* ── phones and reduced motion: headline, the cards as a row to swipe, then the categories ── */
  if (reduced) {
    return (
      <section ref={sectionRef} className={`ss-scope ss-static${phone ? " ss-phone" : ""}`} data-text-fade="off" aria-label="Clicktots services">
        <div className="ss-hero">
          <div className="ss-hero-text">
            <Intro onAudit={talk} onExplore={goExplore} />
          </div>
        </div>
        {head}
        <div className="ss-swipe" data-lenis-prevent-touch>
          {LOOP.map((i, k) => (
            <a key={HUB_CATEGORIES[i].slug} className="ss-swipe-card" href={`#service-${HUB_CATEGORIES[i].slug}`} aria-label={HUB_CATEGORIES[i].name} onClick={(ev) => goRow(ev, i)}>
              <CardFace cat={HUB_CATEGORIES[i]} lazy={k > 1} />
            </a>
          ))}
        </div>
        {rows}
      </section>
    );
  }

  return (
    <section ref={sectionRef} className="ss-scope ss-live" data-text-fade="off" aria-label="Clicktots services">
      <div className="ss-glow" aria-hidden="true" />

      {/* 1 · hero: text on the left, the stack's resting place (an invisible anchor) on the right */}
      <div ref={heroRef} className="ss-hero">
        <div className="ss-hero-text">
          <Intro onAudit={talk} onExplore={goExplore} />
        </div>
        <div ref={anchorRef} className="ss-anchor" aria-hidden="true" />
      </div>

      {/* 2 · the heading, then the place where the loop turns */}
      {head}
      <div ref={loopRef} className="ss-loop" />

      {/* the cards themselves – one layer over the whole section so they can travel */}
      <div className="ss-fly" onPointerOver={() => (hover.current = true)} onPointerOut={() => (hover.current = false)}>
        {HUB_CATEGORIES.map((cat, i) => (
          <a
            key={cat.slug}
            ref={(el) => (cardRefs.current[i] = el)}
            className="ss-card"
            href={`#service-${cat.slug}`}
            style={{ "--cat": cat.color, opacity: 0 }}
            aria-label={`${cat.name}: ${cat.services.length} services`}
            onClick={(ev) => goRow(ev, i)}
            draggable={false}
          >
            <CardFace cat={cat} />
          </a>
        ))}
      </div>

      {/* 3 · one row per category with its individual services */}
      {rows}
    </section>
  );
}
