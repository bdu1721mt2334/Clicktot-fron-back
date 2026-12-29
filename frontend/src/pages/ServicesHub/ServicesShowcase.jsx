import { uiScale } from "@/lib/uiScale";
import { MobileWords } from "@/components/MobileEntry";
// Purpose: The /service page's main showcase, scroll-driven but NOT pinned (it runs on the overlay's own scroller).
//   1. hero      → headline + "Take free audit" / "Explore" on the left, the five service cards fanned in a stack on the right
//   2. explore   → "Five core disciplines built to scale your brand." – as you scroll, the five stacked cards fly DOWN out of
//                  the hero, sweep over that heading and settle into a bigger 3 + 2 grid
//   3. rows      → one row per category (big picture left / right, alternating) listing its INDIVIDUAL services;
//                  each one opens its own service page. Clicking a grid card glides to that category's row.
//   4. second flight → the same five cards then travel on, one by one, from their grid slot down to the big picture of
//                  their own row as the page scrolls to it (the slot keeps a faint ghost). Scroll back up and they return.
//   The flying cards live in one absolutely-positioned layer that covers the whole section: their start (stack) and end
//   (grid slot) positions are measured from placeholder elements, so the landing is pixel-exact at any screen size.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { PHONE_STILL } from "@/lib/perf";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { navigate, setNavRect } from "@/lib/router";
import { LiquidDyeButton } from "@/components/LiquidDyeButton/LiquidDyeButton";
import { HUB_CATEGORIES, HUB_SERVICES } from "./servicesHubData";
import { CLIENTS, clientLogo } from "@/lib/clients";
import "./ServicesShowcase.css";

// one picture per category, same order as HUB_CATEGORIES (SEO · PPC · Content · Brand · Websites)
// the 5 folder cards on /service, in order – replace a file in public/services/categories (same name) to change it
const CARD_IMAGES = [
  "/services/categories/seo-aeo.webp",
  "/services/categories/predictive-ppc.webp",
  "/services/categories/content-engine.webp",
  "/services/categories/brand-systems.webp",
  "/services/categories/ai-websites.webp",
];

const N = HUB_CATEGORIES.length;
const ENTRY_MS = 1300; // the cards rise into place this long after the page has opened
const ENTRY_DELAY = 450;
const START_AT = 0.04; // × viewport height – the cards start to leave the hero after this much scroll
const LAND_AT = 0.3; // × viewport height – a card has landed when its slot's top edge reaches this height
const HERO_CARD_MAX = 290; // px – largest a hero stack card gets (on big screens)
const ROW_START = 1.2; // × viewport height – a card leaves its slot when its row's picture is this far down the screen
const ROW_LAND = 0.32; // …and has arrived when that picture's top edge is this far down (lands as soon as the row is reached)
const PHONE_LAND = 0.18; // × viewport height – phones: card 1 has landed when its picture is this far down
const STAGGER = 0.07; // each next card starts a little later (share of the travel)

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const lerp = (a, b, t) => a + (b - a) * t;
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeOut = (t) => 1 - (1 - t) ** 3;
const pad = (n) => String(n);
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

function CardFace({ cat, i, image }) {
  return (
    <span className="ss-frame" style={{ "--cat": cat.color }}>
      <span className="ss-photo">
        <img src={image} alt="" draggable={false} loading="eager" decoding="async" />
      </span>
      <span className="ss-no">{pad(i + 1)}</span>
      <span className="ss-pill">{cat.short}</span>
    </span>
  );
}

function ServiceList({ cat, image, onOpen }) {
  return (
    <ul className="ss-list">
      {cat.services.map((svc, j) => (
        <li key={svc.slug}>
          <a
            className="ss-svc"
            href={svc.path}
            aria-label={`View details: ${svc.name}`}
            onClick={(ev) => {
              ev.preventDefault();
              onOpen(ev, svc, image);
            }}
          >
            <span className="ss-svc-n">{pad(j + 1)}</span>
            <span className="ss-svc-txt">
              <b>{svc.name}</b>
              <small>{svc.desc}</small>
            </span>
            <span className="ss-svc-cta" aria-hidden="true">
              <span className="ss-svc-cta-label">View details</span>
              <span className="ss-svc-go">
                <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M7 17 17 7M8 7h9v9" />
                </svg>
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
      <div className="shc-pill ss-in" style={{ "--i": 0 }}>
        <strong>{N} disciplines</strong>
        <span>· {HUB_SERVICES.length} capabilities, one growth system</span>
      </div>
      <h1 className="ss-h2 ss-in ct-h1" style={{ "--i": 1 }}>
        <MobileWords>Services built to</MobileWords>{" "}<span><MobileWords>grow your brand.</MobileWords></span>
      </h1>
      <p className="ss-lede ss-in ct-lead" style={{ "--i": 2 }}><MobileWords>
        From predictive SEO and performance media to brand systems and AI-ready web engineering, explore every
        capability we ship.
      </MobileWords></p>
      <div className="ss-ctas ss-in" style={{ "--i": 3 }}>
        <LiquidDyeButton label="Take Free Audit" arrow="→" size="md" buttonWidth={196} buttonHeight={46} onClick={onAudit} />
        <LiquidDyeButton label="Explore" arrow="↓" size="md" buttonWidth={156} buttonHeight={46} onClick={onExplore} />
      </div>
      <div className="shc-trust ss-in" style={{ "--i": 4 }}>
        <span className="shc-faces" aria-hidden="true">
          {CLIENTS.slice(0, 5).map((c) => (
              <img key={c.slug} src={clientLogo(c)} alt="" loading="lazy" decoding="async" />
            ))}
        </span>
        <span>Trusted by 100+ happy clients across India &amp; the Gulf</span>
      </div>
    </>
  );
}

export default function ServicesShowcase({ category = null }) {
  const phone = usePhone();
  const reduced = useReducedMotion() || phone;
  const cats = HUB_CATEGORIES;
  const images = useMemo(() => CARD_IMAGES, []);

  const sectionRef = useRef(null);
  const heroRef = useRef(null);
  const anchorRef = useRef(null);
  const exploreRef = useRef(null);
  const cardRefs = useRef([]);
  const slotRefs = useRef([]);
  const noteRefs = useRef([]);
  const rowRefs = useRef([]);
  const framePhRefs = useRef([]);

  /* ── glide the page's own scroller to an element (Lenis when present, else native) ── */
  const scrollToEl = useCallback((el, offset = 0, immediate = false) => {
    const section = sectionRef.current;
    if (!section || !el) return;
    const scroller = findScroller(section);
    const isWin = scroller === window;
    const base = isWin ? 0 : scroller.getBoundingClientRect().top;
    const current = isWin ? window.scrollY : scroller.scrollTop;
    const y = current + el.getBoundingClientRect().top - base - offset;
    if (scroller.__lenis) {
      if (immediate) scroller.__lenis.scrollTo(y, { immediate: true, force: true });
      else scroller.__lenis.scrollTo(y, { duration: 1.5 });
    } else scroller.scrollTo({ top: y, behavior: immediate ? "auto" : "smooth" });
  }, []);

  const goExplore = useCallback(() => scrollToEl(exploreRef.current, 70 * uiScale()), [scrollToEl]);
  const goRow = useCallback((i, immediate = false) => scrollToEl(rowRefs.current[i], 96 * uiScale(), immediate), [scrollToEl]);

  /* a service in a row: its own page opens on top of this one with the shutter bars */
  const openService = useCallback((ev, svc) => {
    setNavRect(ev.currentTarget);
    navigate(svc.path, { shutter: true });
  }, []);

  /* a grid card: glide to that category's row */
  const onCardActivate = useCallback(
    (ev, i) => {
      ev.preventDefault();
      goRow(i);
    },
    [goRow]
  );

  /* ── a shared /service/<category> link (or the menu): land on that category's row ── */
  const catSlug = category?.slug || null;
  const firstLink = useRef(true);
  useLayoutEffect(() => {
    if (!catSlug) return undefined;
    const k = cats.findIndex((c) => c.slug === catSlug);
    if (k < 0) return undefined;
    const first = firstLink.current;
    firstLink.current = false;
    if (PHONE_STILL) {
      goRow(k, true);
      return undefined;
    }
    const t = setTimeout(() => goRow(k, first), first ? 450 : 0);
    return () => clearTimeout(t);
  }, [catSlug, cats, goRow]);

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
      { threshold: 0.18 }
    );
    rows.forEach((r) => io.observe(r));
    return () => io.disconnect();
  }, [reduced, phone]);

  /* ── the flying cards ── */
  useEffect(() => {
    if (reduced) return undefined;
    const section = sectionRef.current;
    const anchor = anchorRef.current;
    if (!section || !anchor) return undefined;
    const scroller = findScroller(section);
    const isWin = scroller === window;
    let raf = 0;
    let disposed = false;
    let entryStart = performance.now() + ENTRY_DELAY;
    let geo = null; // measured once per layout: where each card starts / ends, relative to the section
    let lastKey = "";

    const measure = () => {
      const sRect = section.getBoundingClientRect();
      const aRect = anchor.getBoundingClientRect();
      const slots = phone ? [] : slotRefs.current.map((el) => el?.getBoundingClientRect());
      // each picture's resting place at the TOP of its row (its live position moves once it sticks)
      const frames = framePhRefs.current.map((el, i) => {
        const r = el?.getBoundingClientRect();
        const row = rowRefs.current[i];
        if (!r || !row) return null;
        const top = row.getBoundingClientRect().top + parseFloat(getComputedStyle(row).paddingTop);
        return { left: r.left, top, width: r.width, height: r.height };
      });
      if (!aRect.width || slots.some((r) => !r || !r.width) || frames.some((r) => !r || !r.width)) return;
      // hero stack card size: sized to the hero's stack area (not to the grid slot), so the cards look bigger
      // up top and shrink down to the slot size as they land
      const cw = Math.round(Math.max(120, Math.min(HERO_CARD_MAX * uiScale(), aRect.width * 0.52, (aRect.height - 110) / 1.25)));
      geo = {
        cw,
        a: { cx: aRect.left - sRect.left + aRect.width / 2, cy: aRect.top - sRect.top + aRect.height / 2, w: aRect.width, h: aRect.height },
        slots: slots.map((r) => ({
          x: r.left - sRect.left,
          y: r.top - sRect.top,
          w: r.width,
          h: r.height,
        })),
        rows: frames.map((r) => ({
          x: r.left - sRect.left,
          y: r.top - sRect.top,
          w: r.width,
          h: r.height,
        })),
      };
      lastKey = "";
    };

    const render = () => {
      raf = 0;
      if (disposed || !geo) return;
      const now = performance.now();
      const viewH = isWin ? window.innerHeight : scroller.clientHeight;
      const base = isWin ? 0 : scroller.getBoundingClientRect().top;
      const secTop = section.getBoundingClientRect().top - base;
      const y = -secTop; // how far the section has been scrolled past the top of the view
      const pre = PHONE_STILL ? 1 : clamp01((now - entryStart) / ENTRY_MS);
      const key = `${y.toFixed(1)}|${pre.toFixed(3)}|${viewH}`;
      if (key !== lastKey) {
        lastKey = key;
        // phones: no grid – card 1 flies from the stack into its row, the others drop away and swing into theirs
        for (let i = 0; phone && i < N; i++) {
          const el = cardRefs.current[i];
          const row = geo.rows[i];
          if (!el || !row) continue;
          const st = stackPose(i, geo.cw);
          const dir = i % 2 === 0 ? -1 : 1;
          const first = geo.rows[0];
          const yStart = START_AT * viewH;
          const p = clamp01((y - yStart) / Math.max(80, first.y - PHONE_LAND * viewH - yStart));
          const e = easeInOut(p);
          const en = easeOut(clamp01((pre - 0.04 - 0.07 * i) / 0.5));
          const sx = geo.a.cx + st.x;
          const sy = geo.a.cy + st.y;
          const ch = geo.cw * 1.25;
          // q: how far card 2–5 has come in, from its picture entering the screen until it is half way up
          const q = i === 0 ? p : p >= 1 ? clamp01((y - (row.y - viewH)) / (viewH * 0.5)) : 0;
          let cx, cy, W, H, R, S, o;
          if (i === 0) {
            cx = lerp(sx, row.x + row.w / 2, e) - Math.sin(Math.PI * p) * 0.14 * geo.cw + (1 - en) * 70 * (1 - p);
            cy = lerp(sy, row.y + row.h / 2, e) + (1 - en) * 0.3 * ch * (1 - p);
            W = lerp(geo.cw, row.w, e);
            H = lerp(ch, row.h, e);
            R = lerp(st.r, 0, e) - Math.sin(Math.PI * p) * 4;
            S = lerp(st.s, 1, e);
            o = p > 0 ? 1 : en;
          } else if (p < 1) {
            cx = sx + e * dir * geo.cw * 0.6 + (1 - en) * 70;
            cy = sy + e * ch * 0.7 + (1 - en) * (0.3 * ch + i * 24);
            W = geo.cw;
            H = ch;
            R = st.r + e * dir * 10;
            S = st.s;
            o = en * (1 - e);
          } else {
            const e2 = easeOut(q);
            cx = row.x + row.w / 2 + (1 - e2) * dir * row.w * 0.45;
            cy = row.y + row.h / 2 + (1 - e2) * 90;
            W = row.w;
            H = row.h;
            R = (1 - e2) * dir * 9;
            S = 1;
            o = e2;
          }
          const landed = q >= 1;
          el.style.width = `${W.toFixed(1)}px`;
          el.style.height = `${H.toFixed(1)}px`;
          el.style.transform = `translate3d(${(cx - W / 2).toFixed(1)}px,${(cy - H / 2).toFixed(1)}px,0) rotate(${R.toFixed(2)}deg) scale(${S.toFixed(4)})`;
          el.style.opacity = o.toFixed(3);
          framePhRefs.current[i]?.classList.toggle("is-landed", landed);
          el.style.visibility = landed || o < 0.01 ? "hidden" : "";
          el.style.zIndex = String(50 - i);
          el.style.setProperty("--dim", (p > 0 ? 0 : 0.09 * Math.min(i, 3)).toFixed(3));
          el.style.pointerEvents = en > 0.9 ? "auto" : "none";
        }
        for (let i = 0; !phone && i < N; i++) {
          const el = cardRefs.current[i];
          const slot = geo.slots[i];
          if (!el || !slot) continue;
          const st = stackPose(i, geo.cw);
          // the stack card is centred on the stack area, the landed card sits in its slot
          const sx = geo.a.cx + st.x;
          const sy = geo.a.cy + st.y;
          const ex = slot.x + slot.w / 2;
          const ey = slot.y + slot.h / 2;
          // this card has landed when its slot's top edge is LAND_AT down the screen
          const yStart = START_AT * viewH + i * STAGGER * viewH * 0.5;
          const yLand = Math.max(yStart + 80, slot.y - LAND_AT * viewH);
          const p = clamp01((y - yStart) / (yLand - yStart));
          const e = easeInOut(p);
          // a sideways swing, so the cards sweep across the heading instead of dropping straight down
          const dir = i % 2 === 0 ? -1 : 1;
          const swing = Math.sin(Math.PI * p) * (0.1 + 0.03 * i) * geo.cw * 1.4 * dir;
          // the cards keep their size on the way down and only grow into the slot at the very end
          const grow = easeInOut(clamp01((p - 0.65) / 0.35));
          const rot = lerp(st.r, 0, e) + Math.sin(Math.PI * p) * 4 * dir;
          // entrance: the stack rises into place once the page has opened
          const en = easeOut(clamp01((pre - 0.04 - 0.07 * i) / 0.5));
          let cx = lerp(sx, ex, e) + swing + (1 - en) * 70 * (1 - p);
          let cy = lerp(sy, ey, e) + (1 - en) * (0.3 * geo.cw * 1.25 + i * 24) * (1 - p);
          // real width/height (not a scale-up), so the bigger hero card stays sharp
          let W = lerp(geo.cw, slot.w, grow);
          let H = lerp(geo.cw * (slot.h / slot.w), slot.h, grow);
          let R = rot;
          let S = lerp(st.s, 1, grow);
          // second flight: from the grid slot down to the picture of its own row
          const row = geo.rows[i];
          const y2End = row.y - ROW_LAND * viewH;
          const y2Start = Math.max(row.y - ROW_START * viewH, yLand + 40);
          const q = p >= 1 ? clamp01((y - y2Start) / Math.max(1, y2End - y2Start)) : 0;
          if (q > 0) {
            const e2 = easeInOut(q);
            const bump = Math.sin(Math.PI * q);
            // aim at where the picture is right now, so the hand-over is exact even if it is already sticking
            const liveY = framePhRefs.current[i].getBoundingClientRect().top - base - secTop;
            cx = lerp(ex, row.x + row.w / 2, e2) + bump * 46 * dir;
            cy = lerp(ey, liveY + row.h / 2, e2);
            W = lerp(slot.w, row.w, e2);
            H = lerp(slot.h, row.h, e2);
            R = bump * 3.5 * dir;
            S = 1;
          }
          el.style.width = `${W.toFixed(1)}px`;
          el.style.height = `${H.toFixed(1)}px`;
          el.style.transform = `translate3d(${(cx - W / 2).toFixed(1)}px,${(cy - H / 2).toFixed(1)}px,0) rotate(${R.toFixed(2)}deg) scale(${S.toFixed(4)})`;
          el.style.opacity = (p > 0 ? 1 : en).toFixed(3);
          // once landed, the row's own CSS-sticky picture takes over (it follows the scroll without any jitter)
          const landed = q >= 1;
          framePhRefs.current[i]?.classList.toggle("is-landed", landed);
          el.style.visibility = landed ? "hidden" : "";
          // moving cards ride above everything (the heading included); the landed ones settle back in order
          const moving = (p > 0 && p < 1) || (q > 0 && q < 1);
          el.style.zIndex = String(moving ? 50 + i : q >= 1 ? 12 : 10 + (N - i));
          el.style.setProperty("--dim", (p > 0 ? 0 : 0.16 * Math.min(i, 3) * 0.55).toFixed(3));
          const live = en > 0.9;
          if (el.dataset.live !== (live ? "1" : "0")) {
            el.dataset.live = live ? "1" : "0";
            el.style.pointerEvents = live ? "auto" : "none";
            el.tabIndex = live ? 0 : -1;
          }
          // the slot it left shows a faint ghost
          slotRefs.current[i]?.style.setProperty("--gone", q > 0.02 ? "1" : "0");
          const note = noteRefs.current[i];
          if (note) note.style.opacity = clamp01((p - 0.6) / 0.4).toFixed(3);
        }
        // the hero text drifts up and fades a little as the cards leave
        const hero = heroRef.current;
        if (hero) {
          const f = clamp01(y / (viewH * 0.7));
          hero.style.setProperty("--hf", f.toFixed(3));
        }
      }
      if (pre < 1) raf = requestAnimationFrame(render); // keep going until the entrance has finished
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
  }, [reduced, phone]);

  const rows = (
    <div className="ss-rows">
      {cats.map((cat, i) => (
        <article
          key={cat.slug}
          ref={(el) => (rowRefs.current[i] = el)}
          id={`service-${cat.urlSlug}`}
          className={`ss-row${i % 2 ? " is-flip" : ""}`}
          style={{ "--cat": cat.color }}
        >
          <div className="ss-row-pic">
            {/* animated: an empty landing spot the grid card flies into · reduced motion: the picture itself */}
            <span ref={(el) => (framePhRefs.current[i] = el)} className="ss-row-frame">
              {reduced ? (
                <>
                  <img src={images[i]} alt={cat.name} loading={phone && i < 2 ? "eager" : "lazy"} decoding="async" draggable={false} />
                  <span className="ss-no">{pad(i + 1)}</span>
                  <span className="ss-pill">{cat.short}</span>
                </>
              ) : (
                <CardFace cat={cat} i={i} image={images[i]} />
              )}
            </span>
          </div>
          <div className="ss-row-text">
            <p className="ss-eyebrow">
              {pad(i + 1)} / {pad(N)} · Individual services
            </p>
            <h2 className="ss-h3 ct-h2"><MobileWords>{cat.name}</MobileWords></h2>
            <p className="ss-lede ct-p"><MobileWords>{cat.blurb}</MobileWords></p>
            <ServiceList cat={cat} image={images[i]} onOpen={openService} />
          </div>
        </article>
      ))}
    </div>
  );

  /* the five cards themselves – one layer over the whole section so they can travel */
  const fly = (
    <div className="ss-fly">
        {cats.map((cat, i) => (
          <a
            key={cat.slug}
            ref={(el) => (cardRefs.current[i] = el)}
            className="ss-card"
            href={`#service-${cat.urlSlug}`}
            style={{ "--cat": cat.color, opacity: 0 }}
            aria-label={`${cat.name} – ${cat.services.length} services`}
            onClick={(ev) => onCardActivate(ev, i)}
            draggable={false}
          >
            <CardFace cat={cat} i={i} image={images[i]} />
          </a>
        ))}
      </div>
  );

  /* ── phones: headline and card stack, then straight to the five categories ── */
  if (phone) {
    return (
      <section ref={sectionRef} className={`ss-scope ss-phone ${reduced ? "ss-static" : "ss-live"}`} data-text-fade="off" aria-label="Clicktots services">
        <div ref={heroRef} className="ss-hero">
          <div className="ss-hero-text">
            <Intro onAudit={talk} onExplore={() => goRow(0)} />
          </div>
          {!reduced && <div ref={anchorRef} className="ss-anchor" aria-hidden="true" />}
        </div>
        {!reduced && fly}
        {rows}
      </section>
    );
  }

  /* ── reduced motion: no flying – the grid is a plain grid of links ── */
  if (reduced) {
    return (
      <section className="ss-scope ss-static" data-text-fade="off" aria-label="Clicktots services">
        <div className="ss-hero">
          <div className="ss-hero-text">
            <Intro onAudit={talk} onExplore={() => exploreRef.current?.scrollIntoView()} />
          </div>
        </div>
        <div ref={exploreRef} className="ss-explore-head">
          <span className="ss-chip">Explore</span>
          <h2 className="ss-h2b ct-h2">Five core disciplines built to scale your brand.</h2>
        </div>
        <div className="ss-grid">
          {cats.map((cat, i) => (
            <div key={cat.slug} className="ss-slot-wrap">
              <a className="ss-slot ss-static-card" href={`#service-${cat.urlSlug}`} style={{ "--cat": cat.color }}>
                <CardFace cat={cat} i={i} image={images[i]} />
              </a>
              <div className="ss-note">
                <b>{cat.name}</b>
                <small>{cat.services.length} services</small>
              </div>
            </div>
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

      {/* 2 · the heading the cards fly over, then the grid they land in */}
      <div ref={exploreRef} className="ss-explore-head">
        <span className="ss-chip">Explore</span>
        <h2 className="ss-h2b ct-h2">Five core disciplines built to scale your brand.</h2>
      </div>
      <div className="ss-grid">
        {cats.map((cat, i) => (
          <div key={cat.slug} className="ss-slot-wrap">
            <a
              ref={(el) => (slotRefs.current[i] = el)}
              className="ss-slot"
              href={`#service-${cat.urlSlug}`}
              tabIndex={-1}
              aria-hidden="true"
              style={{ "--cat": cat.color }}
              onClick={(ev) => onCardActivate(ev, i)}
            >
              <img src={images[i]} alt="" draggable={false} loading="lazy" decoding="async" />
              <span className="ss-ghost-no">{pad(i + 1)}</span>
            </a>
            <div ref={(el) => (noteRefs.current[i] = el)} className="ss-note" style={{ "--cat": cat.color, opacity: 0 }}>
              <b>{cat.name}</b>
              <small>{cat.services.length} services · see all</small>
            </div>
          </div>
        ))}
      </div>

      {fly}

      {/* 3 · individual services, one row per category */}
      {rows}
    </section>
  );
}
