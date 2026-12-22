import { androidPhone } from "@/lib/perf";
// Purpose: Implement the ClientShowcase components module, keeping this responsibility separate for maintainability.
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { onFrame, scrollRect } from "@/lib/scroll";
import { Pointer } from "lucide-react";
import ClientBackground from "./ClientBackground";
import "./ClientShowcase.css";

/* ------------------------------------------------------------------ *
 *  CLIENTS – real logos (public/clients/*.webp / .png) + 5 real clients shown as
 *  text wordmarks until their logo files are added.
 *  To swap a wordmark later: replace `sample` with `src: "/clients/xyz.webp"`.
 *  hoverBg : circle colour when hovered / held (default white)
 *  glow    : colour of the light that blooms around the ball
 *  w / h   : logo size inside the ball, in % (optional)
 *  fit     : trim the empty space around the logo and remove a plain background
 *            (so a logo on a white box still turns into a clean white mark on the dark hover ball)
 * ------------------------------------------------------------------ */
const CLIENTS = [
  { name: "Climate Changers", src: "/clients/climate.webp", glow: "#3f63c9", w: 74, h: 30 },
  { name: "Eumaxindia", sample: { text: "Eumaxindia", color: "#0B6FB8", size: 30 }, glow: "#3b9be0" },
  { name: "Shaya", src: "/clients/shaya.webp", glow: "#c42f45", w: 52, h: 58 },
  { name: "Icon Legal Services", sample: { text: "Icon Legal", color: "#7a4a1f", size: 31 }, glow: "#c98a4b" },
  { name: "Icon Gift Box", src: "/clients/icongift.webp", glow: "#f2b632", w: 76, h: 40 },
  { name: "Icon Media Entertainment", sample: { text: "Icon Media", color: "#6d28d9", size: 30 }, glow: "#8b5cf6" },
  { name: "Mani Mathew", src: "/clients/manimathew.webp", glow: "#1d8fa8", w: 58, h: 52 },
  { name: "Star Sea Food", sample: { text: "Star Sea Food", color: "#0f766e", size: 25 }, glow: "#14b8a6" },
  { name: "KingMakers IAS Academy", src: "/clients/kingmakers.webp", glow: "#1d3f9a", w: 76, h: 34 },
  { name: "NiloDesigners", sample: { text: "NiloDesigners", color: "#1e3a8a", size: 24 }, glow: "#3b82f6" },
  { name: "Anil Foods", src: "/clients/anil.webp", glow: "#f9a21f", w: 54, h: 60 },
  { name: "MakeMyTrip", src: "/clients/makemytrip.webp", glow: "#e7362a", w: 76, h: 40, fit: true },
  { name: "Mahalakshmi", src: "/clients/Mahalakshmi.webp", glow: "#d4a017", w: 62, h: 66, fit: true },
  { name: "Cubic Holidays", src: "/clients/cubicholiday.webp", glow: "#1d8fd6", w: 82, h: 42, fit: true },
  { name: "Polo", src: "/clients/polo.webp", glow: "#1e3a8a", w: 72, h: 46, fit: true },
  { name: "Rixo", src: "/clients/rixo.webp", glow: "#ef4444", w: 78, h: 42, fit: true },
  { name: "SMIT", src: "/clients/smit.webp", glow: "#2563eb", w: 78, h: 40, fit: true },
  { name: "SSI TMT Bars", src: "/clients/ssi.png", glow: "#c62828", w: 74, h: 42, fit: true },
  { name: "St. Joseph University", src: "/clients/stjoseph%20university.webp", glow: "#7c2d12", w: 68, h: 68, fit: true },
];

/* ---- physics tuning ---- */
const GRAVITY = 2300; // px / s²
const BOUNCE_WALL = 0.42;
const BOUNCE_BALL = 0.5;
const MAX_THROW = 3200; // px / s
const SUB = 3; // sub-steps per frame
const ITER = 4; // collision passes per sub-step

/* "fit" logos: crop the empty margin and turn a plain background (the colour of the corners) transparent.
   Done once per file in the browser, then reused by both copies of the logo (colour + white). */
const fitCache = new Map();
function fitLogo(src) {
  if (!fitCache.has(src)) {
    fitCache.set(
      src,
      new Promise((resolve) => {
        const img = new Image();
        img.decoding = "async";
        img.onload = () => {
          try {
            const W = img.naturalWidth;
            const H = img.naturalHeight;
            const scale = Math.min(1, 600 / Math.max(W, H));
            const w = Math.max(1, Math.round(W * scale));
            const h = Math.max(1, Math.round(H * scale));
            const cv = document.createElement("canvas");
            cv.width = w;
            cv.height = h;
            const ctx = cv.getContext("2d", { willReadFrequently: true });
            ctx.drawImage(img, 0, 0, w, h);
            const data = ctx.getImageData(0, 0, w, h);
            const px = data.data;
            const at = (x, y) => (y * w + x) * 4;
            // background = the average of the four corners, only when they are solid and alike
            const corners = [at(0, 0), at(w - 1, 0), at(0, h - 1), at(w - 1, h - 1)];
            const solid = corners.every((k) => px[k + 3] > 200);
            let br = 0, bg = 0, bb = 0;
            corners.forEach((k) => { br += px[k]; bg += px[k + 1]; bb += px[k + 2]; });
            br /= 4; bg /= 4; bb /= 4;
            const alike = corners.every((k) => Math.abs(px[k] - br) + Math.abs(px[k + 1] - bg) + Math.abs(px[k + 2] - bb) < 60);
            const key = solid && alike;
            let x0 = w, y0 = h, x1 = -1, y1 = -1;
            for (let y = 0; y < h; y++) {
              for (let x = 0; x < w; x++) {
                const k = at(x, y);
                if (key) {
                  const d = Math.abs(px[k] - br) + Math.abs(px[k + 1] - bg) + Math.abs(px[k + 2] - bb);
                  if (d < 48) px[k + 3] = 0; // background → see-through
                  else if (d < 110) px[k + 3] = Math.round((px[k + 3] * (d - 48)) / 62); // soft edge
                }
                if (px[k + 3] > 24) {
                  if (x < x0) x0 = x;
                  if (x > x1) x1 = x;
                  if (y < y0) y0 = y;
                  if (y > y1) y1 = y;
                }
              }
            }
            if (x1 < 0) return resolve(src);
            ctx.putImageData(data, 0, 0);
            const pad = 2;
            x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad);
            x1 = Math.min(w - 1, x1 + pad); y1 = Math.min(h - 1, y1 + pad);
            const out = document.createElement("canvas");
            out.width = x1 - x0 + 1;
            out.height = y1 - y0 + 1;
            out.getContext("2d").drawImage(cv, x0, y0, out.width, out.height, 0, 0, out.width, out.height);
            resolve(out.toDataURL("image/png"));
          } catch {
            resolve(src); // anything unexpected: keep the original file
          }
        };
        img.onerror = () => resolve(src);
        img.src = src;
      })
    );
  }
  return fitCache.get(src);
}

function FitImg({ client, mode }) {
  const [src, setSrc] = useState(null);
  useEffect(() => {
    let alive = true;
    fitLogo(client.src).then((s) => alive && setSrc(s));
    return () => {
      alive = false;
    };
  }, [client.src]);
  if (!src) return null; // a blank ball for a moment, instead of the untrimmed logo flashing in
  return <img className={`cs-logo cs-logo-${mode}`} src={src} alt="" draggable={false} decoding="async" />;
}

function Logo({ client, mode }) {
  if (client.src && client.fit && !androidPhone) return <FitImg client={client} mode={mode} />;
  if (client.src) {
    return <img className={`cs-logo cs-logo-${mode}`} src={client.src} alt="" draggable={false} loading="lazy" decoding="async" />;
  }
  const { text, color, multi, size = 42 } = client.sample;
  const fill = mode === "white" ? "#fff" : color;
  return (
    <svg className={`cs-logo cs-logo-${mode} cs-sample`} viewBox="0 0 200 64" aria-hidden="true">
      <text
        x="100"
        y="44"
        textAnchor="middle"
        fontFamily="Inter Tight Variable, Inter Tight, system-ui, -apple-system, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
        fontWeight="700"
        fontSize={size}
        letterSpacing="-1"
        fill={fill}
      >
        {multi && mode === "color"
          ? text.split("").map((ch, i) => (
              <tspan key={i} fill={multi[i % multi.length]}>
                {ch}
              </tspan>
            ))
          : text}
      </text>
    </svg>
  );
}

export default function ClientShowcase() {
  const sectionRef = useRef(null);
  const arenaRef = useRef(null);
  const ballRefs = useRef([]);
  const reduced = useReducedMotion();

  useEffect(() => {
    const arena = arenaRef.current;
    const section = sectionRef.current;
    if (!arena || !section) return;

    const N = CLIENTS.length;
    const balls = CLIENTS.map(() => ({ x: 0, y: -9999, vx: 0, vy: 0, wait: 0, live: false, held: false }));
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
      if (w >= 1024 && (w <= 1480 || h <= 820)) {
        return Math.max(40, Math.min(58, w / 22));
      }
      // phones: smaller balls so the bigger client list still sits below the heading
      if (w < 600) return Math.max(32, w / 11.5);
      return Math.max(40, Math.min(74, w / 15.5));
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
      R = radiusFor(W);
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
        b.wait = instant ? 0 : 0.1 + i * 0.09 + Math.random() * 0.05;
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

          {CLIENTS.map((c, i) => (
            <div
              key={c.name}
              ref={(el) => (ballRefs.current[i] = el)}
              className="cs-ball"
              role="img"
              aria-label={c.name}
              style={{
                "--glow": c.glow,
                "--hover-bg": c.hoverBg || "#ffffff",
                "--lw": `${c.w || 66}%`,
                "--lh": `${c.h || 34}%`,
              }}
            >
              <div className="cs-face">
                <span className="cs-logo-box">
                  <Logo client={c} mode="white" />
                  <Logo client={c} mode="color" />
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