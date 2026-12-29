// Purpose: Implement the ClientShowcase components module, keeping this responsibility separate for maintainability.
import { useEffect, useRef } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { onFrame, scrollRect } from "@/lib/scroll";
import { Pointer } from "lucide-react";
import { uiScale } from "@/lib/uiScale";
import { CLIENTS, clientLogo, clientMark, retryLogo } from "@/lib/clients";
import ClientBackground from "./ClientBackground";
import "./ClientShowcase.css";

/* The companies are in src/lib/clients.js (shared with the Clients page). Each ball is white with the colour logo; hover, hold or
   tap turns it black with the white logo (<slug>-mark.webp). Logos have no background, so no box ever shows. */

/* the balls fall in this order: the best-known brands come last, so they land on top of the pile where people see them */
const BALLS = [...CLIENTS].reverse();

/* logo size inside the ball: as big as fits in the circle for its shape */
const logoBox = ({ w, h, badge }) => {
  const ratio = w / h;
  const across = badge ? 1.1 : 0.85; // the logo's diagonal, as a part of the ball
  const height = across / Math.hypot(ratio, 1);
  return { "--lw": `${(height * ratio * 100).toFixed(1)}%`, "--lh": `${(height * 100).toFixed(1)}%` };
};

/* ---- physics tuning ---- */
const GRAVITY = 2300; // px / s²
const BOUNCE_WALL = 0.42;
const BOUNCE_BALL = 0.5;
const MAX_THROW = 3200; // px / s
const SUB = 3; // sub-steps per frame
const ITER = 4; // collision passes per sub-step

export default function ClientShowcase() {
  const sectionRef = useRef(null);
  const arenaRef = useRef(null);
  const ballRefs = useRef([]);
  const reduced = useReducedMotion();

  useEffect(() => {
    const arena = arenaRef.current;
    const section = sectionRef.current;
    if (!arena || !section) return;

    const N = BALLS.length;
    const balls = BALLS.map(() => ({ x: 0, y: -9999, vx: 0, vy: 0, wait: 0, live: false, held: false }));
    let W = arena.clientWidth;
    let H = arena.clientHeight;
    let R = 60;
    let rained = false;
    let running = false;
    let raf = 0;
    let last = 0;
    let idleFrames = 0;
    let drag = null; // { i, id, ox, oy, tx, ty }
    const finePointer = window.matchMedia("(pointer: fine)").matches;

    const radiusFor = (w, h) => {
      // never so big that the whole pile climbs over the title
      const pile = 0.5 * Math.sqrt((w * h * (w < 768 ? 0.56 : 0.42) * 0.84) / N);
      return Math.max(20, Math.min(pile, biggest(w, h)));
    };
    const biggest = (w, h) => {
      if (w >= 1024 && (w <= 1480 || h <= 820)) {
        return Math.max(40, Math.min(58 * uiScale(), w / 22));
      }
      // phones: smaller balls so the bigger client list still sits below the heading
      if (w < 600) return Math.max(32, w / 11.5);
      return Math.max(40, Math.min(74 * uiScale(), w / 15.5));
    };

    const place = (b, i) => {
      const el = ballRefs.current[i];
      if (!el) return;
      el.style.transform = `translate3d(${b.x - R}px, ${b.y - R}px, 0)`;
      el.style.visibility = b.live ? "visible" : "hidden";
    };
    const placeAll = () => balls.forEach(place);

    const sizeBalls = () => {
      ballRefs.current.forEach((el) => {
        if (el) {
          el.style.width = el.style.height = `${R * 2}px`;
        }
      });
    };

    const measure = () => {
      W = arena.clientWidth;
      H = arena.clientHeight;
      R = radiusFor(W, H);
      sizeBalls();
      balls.forEach((b) => {
        if (!b.live) return;
        b.x = Math.min(Math.max(b.x, R), W - R);
        b.y = Math.min(b.y, H - R);
      });
      placeAll();
    };

    /* ---------- the rain ---------- */
    const startRain = (instant) => {
      rained = true;
      idleFrames = 0;
      balls.forEach((b, i) => {
        const slot = ((i * 0.61803) % 1) * (W - 2 * R) + R; // spread across the width
        b.x = slot + (Math.random() - 0.5) * R * 0.5;
        b.y = -R - Math.random() * 40;
        b.vx = (Math.random() - 0.5) * 140;
        b.vy = 260 + Math.random() * 240;
        b.wait = instant ? 0 : 0.1 + i * Math.min(0.09, 1.9 / N) + Math.random() * 0.05;
        b.live = !!instant;
        b.held = false;
      });
      if (instant) {
        for (let k = 0; k < 420; k++) step(1 / 120);
        balls.forEach((b) => ((b.vx = 0), (b.vy = 0)));
      }
      placeAll();
    };
    const resetRain = () => {
      rained = false;
      drag = null;
      balls.forEach((b) => {
        b.live = false;
        b.held = false;
        b.y = -9999;
      });
      ballRefs.current.forEach((el) => el && el.classList.remove("cs-held"));
      placeAll();
    };

    /* ---------- physics ---------- */
    function step(dt) {
      for (let i = 0; i < N; i++) {
        const b = balls[i];
        if (!b.live) {
          if (rained && b.wait > 0) {
            b.wait -= dt;
            if (b.wait <= 0) {
              b.live = true;
              b.y = -R - Math.random() * 30;
            }
          }
          continue;
        }
        if (b.held && drag) {
          const nx = b.x + (drag.tx - b.x) * Math.min(1, dt * 38);
          const ny = b.y + (drag.ty - b.y) * Math.min(1, dt * 38);
          const mvx = (nx - b.x) / dt;
          const mvy = (ny - b.y) / dt;
          b.vx += (mvx - b.vx) * 0.35;
          b.vy += (mvy - b.vy) * 0.35;
          b.x = nx;
          b.y = ny;
        } else {
          b.vy += GRAVITY * dt;
          b.vx *= 0.9994;
          b.vy *= 0.9994;
          b.x += b.vx * dt;
          b.y += b.vy * dt;
        }
        const sp = Math.hypot(b.vx, b.vy);
        if (sp > MAX_THROW) {
          b.vx *= MAX_THROW / sp;
          b.vy *= MAX_THROW / sp;
        }
      }

      const iter = W < 768 ? 2 : ITER;
      for (let it = 0; it < iter; it++) {
        // balls vs balls
        for (let i = 0; i < N; i++) {
          const a = balls[i];
          if (!a.live) continue;
          for (let j = i + 1; j < N; j++) {
            const c = balls[j];
            if (!c.live) continue;
            const dx = c.x - a.x;
            const dy = c.y - a.y;
            const min = R * 2;
            const d2 = dx * dx + dy * dy;
            if (d2 >= min * min) continue;
            const d = Math.sqrt(d2) || 0.0001;
            const nx = dx / d;
            const ny = dy / d;
            const ia = a.held ? 0 : 1;
            const ic = c.held ? 0 : 1;
            const tot = ia + ic;
            if (!tot) continue;
            const over = min - d;
            a.x -= nx * over * (ia / tot);
            a.y -= ny * over * (ia / tot);
            c.x += nx * over * (ic / tot);
            c.y += ny * over * (ic / tot);
            const vn = (c.vx - a.vx) * nx + (c.vy - a.vy) * ny;
            if (vn < 0) {
              const jn = (-(1 + BOUNCE_BALL) * vn) / tot;
              a.vx -= jn * ia * nx;
              a.vy -= jn * ia * ny;
              c.vx += jn * ic * nx;
              c.vy += jn * ic * ny;
            }
          }
        }
        // balls vs walls (no ceiling for the rain; a far one for throws)
        for (let i = 0; i < N; i++) {
          const b = balls[i];
          if (!b.live) continue;
          if (b.x < R) {
            b.x = R;
            if (b.vx < 0) b.vx = -b.vx * BOUNCE_WALL;
          } else if (b.x > W - R) {
            b.x = W - R;
            if (b.vx > 0) b.vx = -b.vx * BOUNCE_WALL;
          }
          if (b.y > H - R) {
            b.y = H - R;
            if (b.vy > 0) b.vy = Math.abs(b.vy) < 90 ? 0 : -b.vy * BOUNCE_WALL;
            b.vx *= 0.992; // rolling friction on the floor
          }
          if (b.y < -H) {
            b.y = -H;
            if (b.vy < 0) b.vy = -b.vy * BOUNCE_WALL;
          }
        }
      }
    }

    /* ---------- title letters react to the cursor (fine-pointer desktops only) ---------- */
    const chars = finePointer ? [...arena.querySelectorAll(".cs-ch")].map((el) => ({ el, x: 0, y: 0 })) : [];
    const mouse = { x: -9999, y: -9999 };
    const onTitleMove = (e) => {
      mouse.x = e.clientX;
      mouse.y = e.clientY;
    };
    if (finePointer) window.addEventListener("pointermove", onTitleMove, { passive: true });

    const titleStep = () => {
      if (!finePointer || !section.classList.contains("cs-ready")) return;
      const RANGE = 150;
      // read every letter first, then write: interleaving them forced a style recalc per letter
      const rects = chars.map((c) => c.el.getBoundingClientRect());
      chars.forEach((c, ci) => {
        const r = rects[ci];
        const cx = r.left + r.width / 2 - c.x;
        const cy = r.top + r.height / 2 - c.y;
        const dx = cx - mouse.x;
        const dy = cy - mouse.y;
        const d = Math.hypot(dx, dy) || 1;
        const f = d < RANGE ? 1 - d / RANGE : 0;
        c.x += ((dx / d) * f * 20 - c.x) * 0.14;
        c.y += ((dy / d) * f * 20 - c.y) * 0.14;
        c.el.style.transform = `translate3d(${c.x.toFixed(2)}px, ${c.y.toFixed(2)}px, 0)`;
        c.el.style.setProperty("--g", f.toFixed(3));
      });
    };

    /* ---------- frame loop ---------- */
    const frame = (t) => {
      if (!running) return;
      const dtFrame = Math.min(0.033, (t - last) / 1000 || 0.016);
      last = t;
      const sub = W < 768 ? 2 : SUB;
      for (let s = 0; s < sub; s++) step(dtFrame / sub);
      titleStep();
      placeAll();

      // Auto-sleep physics loop on mobile/touch once all balls have settled on the floor
      if (!finePointer && rained && !drag) {
        let allLive = true;
        let energy = 0;
        for (let i = 0; i < N; i++) {
          const b = balls[i];
          if (!b.live) {
            allLive = false;
            break;
          }
          energy += Math.abs(b.vx) + Math.abs(b.vy);
        }
        if (allLive && energy < 18) {
          idleFrames += 1;
          if (idleFrames > 28) {
            stop();
            return;
          }
        } else {
          idleFrames = 0;
        }
      }
      raf = requestAnimationFrame(frame);
    };
    const run = () => {
      idleFrames = 0;
      if (running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    };
    const stop = () => {
      running = false;
      cancelAnimationFrame(raf);
    };

    /* ---------- pointer (hold, drag, throw) ---------- */
    const local = (e) => {
      const r = arena.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const clampTarget = (p) => {
      if (!drag) return;
      drag.tx = Math.min(Math.max(p.x - drag.ox, R), W - R);
      drag.ty = Math.min(Math.max(p.y - drag.oy, -H * 0.5), H - R);
    };
    const onDown = (e) => {
      const el = e.target.closest?.(".cs-ball");
      if (!el) return;
      const i = ballRefs.current.indexOf(el);
      const b = balls[i];
      if (i < 0 || !b || !b.live) return;
      e.preventDefault();
      const p = local(e);
      drag = { i, id: e.pointerId, ox: p.x - b.x, oy: p.y - b.y, tx: b.x, ty: b.y, sx: e.clientX, sy: e.clientY, t: performance.now() };
      b.held = true;
      b.vx = b.vy = 0;
      el.classList.add("cs-held");
      el.style.zIndex = 5;
      try {
        el.setPointerCapture(e.pointerId);
      } catch {}
      run();
    };
    const onMove = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      clampTarget(local(e));
    };
    const onUp = (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      const el = ballRefs.current[drag.i];
      balls[drag.i].held = false;
      // a quick tap (no drag) switches the ball's light on / off and keeps it lit
      const moved = Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy);
      if (el && e.type === "pointerup" && moved < 10 && performance.now() - drag.t < 450) {
        const on = !el.classList.contains("cs-lit");
        ballRefs.current.forEach((b) => b && b.classList.remove("cs-lit"));
        if (on) el.classList.add("cs-lit");
      }
      if (el) {
        el.classList.remove("cs-held");
        el.style.zIndex = "";
      }
      drag = null;
    };
    arena.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("pointercancel", onUp);

    /* ---------- scroll driver ----------
       - colour: white until the section is halfway up, fully black at the top
       - ENTER (top ≤ 55% of the screen): title rises + balls rain, straight away
       - RESET (section fully below the screen again): everything resets, so it replays next time */
    let readyTimer = 0;
    const unsubColor = onFrame(() => {
      const r = scrollRect(section);
      const vh = window.innerHeight;

      const start = vh * 0.45;
      const p = Math.min(1, Math.max(0, (start - r.top) / start));
      section.style.setProperty("--cs-p", p.toFixed(3));

      if (!rained && r.top <= vh * 0.55 && r.bottom > 0) {
        section.classList.add("cs-in");
        clearTimeout(readyTimer);
        readyTimer = setTimeout(() => section.classList.add("cs-ready"), 1400);
        measure();
        startRain(reduced);
        run();
      } else if (rained && (r.top >= vh * 0.98 || r.bottom <= 0)) {
        section.classList.remove("cs-in");
        clearTimeout(readyTimer);
        section.classList.remove("cs-ready");
        resetRain();
      }
    });

    // only run the physics while the section is on screen
    const io = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) run();
      else stop();
    });
    io.observe(section);

    const ro = new ResizeObserver(measure);
    ro.observe(arena);
    measure();
    placeAll();

    return () => {
      stop();
      unsubColor();
      io.disconnect();
      ro.disconnect();
      clearTimeout(readyTimer);
      arena.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      if (finePointer) window.removeEventListener("pointermove", onTitleMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("pointercancel", onUp);
    };
  }, [reduced]);

  return (
    <section ref={sectionRef} id="client-showcase" className="cs-section" aria-label="Our valuable clients">
      <div className="cs-bezel">
        <div ref={arenaRef} className="cs-arena">
          <ClientBackground />

          <div className="cs-title">
           <h2 className="cs-heading ct-h2" aria-label="Trusted by Brands. Driven by Growth.">
            {["Trusted", "by", "Brands.", "Driven", "by", "Growth."].map((w, i) => (
              <span key={`${w}-${i}`} aria-hidden="true">
                <span className="cs-word">
                  <span className="cs-rise" style={{ "--d": `${0.05 + i * 0.12}s` }}>
                    {[...w].map((ch, k) => (
                      <span key={k} className="cs-ch">
                        {ch}
                      </span>
                    ))}
                  </span>
                </span>{" "}
                {i === 2 && <br />}
              </span>
            ))}
          </h2>
          {/* Act II · neural brand network: the mesh is the shared intelligence graph */}
          <p className="cs-sub cs-sub-full">
            From trusted industry names to tomorrow's market leaders, our collaborations bring together human creativity, AI-powered intelligence and marketing expertise to create stronger digital possibilities.
          </p>
          {/* phones: shorter copy */}
          <p className="cs-sub cs-sub-short">
            Chennai leaders to digital challengers. Every campaign makes our AI sharper.
          </p>
          </div>

          {/* touch screens: how to play with the balls (top of the section, above the title) */}
          <p className="cs-hint">
            <Pointer className="cs-hint-hand" size={14} strokeWidth={2} aria-hidden="true" />
            Tap a ball to switch its light
          </p>

          {BALLS.map((c, i) => (
            <div
              key={c.slug}
              ref={(el) => (ballRefs.current[i] = el)}
              className="cs-ball"
              role="img"
              aria-label={c.name}
              style={{ "--glow": c.c1, "--hover-bg": "#ffffff", ...logoBox(c) }}
            >
              <div className="cs-face">
                <span className="cs-logo-box">
                  <img className="cs-logo cs-logo-white" src={clientMark(c)} onError={retryLogo} alt="" draggable={false} loading="lazy" decoding="async" />
                  <img className="cs-logo cs-logo-color" src={clientLogo(c)} onError={retryLogo} alt="" draggable={false} loading="lazy" decoding="async" />
                </span>
                <span className="cs-light" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}