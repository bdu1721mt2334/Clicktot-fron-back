// Purpose: Implement the AboutReveal pages module, keeping this responsibility separate for maintainability.

// Purpose: Implement the AboutReveal pages module, keeping this responsibility separate for maintainability.
import { uiScale } from "@/lib/uiScale";
import { Fragment, useRef, useEffect, useCallback } from "react";
import { useScroll, useMotionValueEvent } from "motion/react";
import { LiquidDyeButton } from "@/components/LiquidDyeButton/LiquidDyeButton";
import { AboutVideo } from "@/pages/About/AboutVideo";
import { PERF } from "@/lib/perf";

// Exposed so AboutClicktots / ShutterTransition can reference the single video element.
export const aboutVideoRef = { current: null };

const EXPAND_START = 0.48; // photo starts growing out of the pill
const EXPAND_END = 0.72; // photo is fullscreen (and stays)
const TRACK_VH = 238; // 100vh stage + 138vh of AboutReveal scroll (was 330 / 230vh – 40% shorter)
const SHUTTER_VH = 72; // extra vh so the single <video> stays pinned during ShutterTransition (was 120)
const OVERLAP_VH = 70; // how much of Earthrise's pinned tail it overlaps
const OVERLAP_LOCAL = OVERLAP_VH / (TRACK_VH - 100);
const ASTRONAUT_RATE = 58 / (0.3 * (440 - 100));
const ABOUT_GAP_VH = 42;
// The "Houston, your brand has a problem" section now sits between the hero and this reveal, so the reveal no longer
// slides up over the hero's tail: it starts on its own black stage with "Human × AI" already in place.
const STANDALONE = true;

export const ABOUT_CTA = "Inside our AI engine";

const CAPTION_BEFORE = "Born in Chennai, built for the digital future. As a leading";
const CAPTION_KEYWORD = "digital marketing agency in Chennai,";
const CAPTION_AFTER =
  "Clicktots combines AI-powered strategies, creative thinking and performance-driven execution. From expert SEO Services to integrated digital campaigns, we help ambitious brands build visibility, attract audiences and accelerate growth.";
export const CAPTION_WORDS = `${CAPTION_BEFORE} ${CAPTION_KEYWORD} ${CAPTION_AFTER}`.split(" ");
const KEY_FROM = CAPTION_BEFORE.split(" ").length;
const KEY_TO = KEY_FROM + CAPTION_KEYWORD.split(" ").length;
export const renderCaption = (renderWord) => {
  const words = (from, to) =>
    CAPTION_WORDS.slice(from, to).map((word, n) => (
      <Fragment key={from + n}>{renderWord(word, from + n)} </Fragment>
    ));
  return (
    <>
      {words(0, KEY_FROM)}
      <strong style={{ fontWeight: 800 }}>{words(KEY_FROM, KEY_TO)}</strong>
      {words(KEY_TO)}
    </>
  );
};
const CAPTION_START = 0.74;
const CAPTION_END = 0.93;

const clamp01 = (v) => Math.min(1, Math.max(0, v));
const easeInOutCubic = (t) =>
  t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const map = (p, a, b, from, to) => from + (to - from) * clamp01((p - a) / (b - a));

const pillSize = (w) => ({
  pw: Math.min(w * 0.28, 400 * uiScale()),
  ph: Math.min(w * 0.11, 150 * uiScale()),
});

export function AboutReveal() {
  const containerRef = useRef(null);
  const stageRef = useRef(null);
  const videoLayerRef = useRef(null);
  const overlayRef = useRef(null);
  const wordsLayerRef = useRef(null);
  const leadWordRef = useRef(null);
  const trailWordRef = useRef(null);
  const pillGapRef = useRef(null);
  const captionLayerRef = useRef(null);
  const buttonWrapRef = useRef(null);
  const wordRefs = useRef([]);
  const wordPrevRef = useRef([]);
  const shutterActiveRef = useRef(false);

  const sizeRef = useRef(
    typeof window !== "undefined"
      ? { w: window.innerWidth, h: window.innerHeight }
      : { w: 1440, h: 900 }
  );
  const aboutVisibleRef = useRef(false);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });

  const applyProgress = useCallback((local) => {
    const p = 0.16 + local * 0.84;
    const { w, h } = sizeRef.current;
    const { pw, ph } = pillSize(w);

    const scrolledVH = local * (TRACK_VH - 100);
    const offsetVH = STANDALONE ? 0 : Math.max(0, ABOUT_GAP_VH - ASTRONAUT_RATE * scrolledVH);
    const tRise = clamp01(1 - offsetVH / ABOUT_GAP_VH);
    const aboutO = map(tRise, 0, 0.3, 0, 1);
    const aboutY = (offsetVH / 100) * h;
    const aboutScale = 0.85 + 0.15 * tRise;
    const riseTransform = `translate3d(0, ${aboutY.toFixed(2)}px, 0) scale(${aboutScale.toFixed(4)})`;

    const aboutVisible = aboutO > 0.01;
    if (aboutVisible !== aboutVisibleRef.current) {
      aboutVisibleRef.current = aboutVisible;
      const v = aboutVideoRef.current;
      if (v) {
        if (aboutVisible) v.play().catch(() => {});
        else v.pause();
      }
    }

    const e = easeInOutCubic(clamp01((p - EXPAND_START) / (EXPAND_END - EXPAND_START)));
    const push = e * ((w - pw) / 2 + 40);
    const wordsO = 1 - 0.85 * e;
    const wordsGone = p >= EXPAND_END;
    const k = 1 - e;
    const insetY = ((h - ph) / 2) * k;
    const insetX = ((w - pw) / 2) * k;
    const radius = (ph / 2) * k;
    const photoFull = p >= EXPAND_END;
    const photoClip = photoFull
      ? "none"
      : `inset(${insetY.toFixed(2)}px ${insetX.toFixed(2)}px ${insetY.toFixed(2)}px ${insetX.toFixed(2)}px round ${radius.toFixed(2)}px)`;
    const overlayO = map(p, 0.66, 0.76, 0, 0.72);

    const captionO = map(p, 0.74, 0.82, 0, 1);
    const captionY = (1 - captionO) * 20;

    if (stageRef.current) {
      stageRef.current.style.background =
        STANDALONE || local >= OVERLAP_LOCAL ? "#000" : "transparent";
    }

    if (videoLayerRef.current) {
      const vl = videoLayerRef.current.style;
      vl.visibility = aboutVisible ? "visible" : "hidden";
      vl.opacity = String(aboutO.toFixed(3));
      vl.transform = photoFull ? "none" : riseTransform;
      vl.clipPath = photoClip;
      vl.WebkitClipPath = photoClip;
    }

    if (overlayRef.current) {
      overlayRef.current.style.opacity = String(overlayO.toFixed(3));
    }

    if (wordsLayerRef.current) {
      const wl = wordsLayerRef.current.style;
      wl.visibility = wordsGone || !aboutVisible ? "hidden" : "visible";
      wl.opacity = wordsGone ? "0" : String(aboutO.toFixed(3));
      wl.transform = riseTransform;
    }

    if (leadWordRef.current) {
      leadWordRef.current.style.transform = `translate3d(${(-push).toFixed(2)}px, 0, 0)`;
      leadWordRef.current.style.opacity = String(wordsO.toFixed(3));
    }

    if (trailWordRef.current) {
      trailWordRef.current.style.transform = `translate3d(${push.toFixed(2)}px, 0, 0)`;
      trailWordRef.current.style.opacity = String(wordsO.toFixed(3));
    }

    if (captionLayerRef.current) {
      captionLayerRef.current.style.opacity = shutterActiveRef.current
        ? "0"
        : String(captionO.toFixed(3));
      captionLayerRef.current.style.transform = `translate3d(0, ${captionY.toFixed(2)}px, 0)`;
    }

    if (buttonWrapRef.current) {
      buttonWrapRef.current.style.pointerEvents =
        !shutterActiveRef.current && captionO > 0.5 ? "auto" : "none";
    }

    const skipBlur = w < 768 || PERF.tier === "low";
    for (let i = 0; i < CAPTION_WORDS.length; i++) {
      const span = wordRefs.current[i];
      if (!span) continue;
      const start =
        CAPTION_START +
        (i / CAPTION_WORDS.length) * (CAPTION_END - CAPTION_START - 0.04);
      const t = clamp01((p - start) / 0.04);
      if (wordPrevRef.current[i] === t) continue;
      wordPrevRef.current[i] = t;
      span.style.opacity = String(t.toFixed(3));
      if (!skipBlur) {
        const blur = (1 - t) * 8;
        span.style.filter = blur > 0.08 ? `blur(${blur.toFixed(2)}px)` : "none";
      } else if (span.style.filter) {
        span.style.filter = "none";
      }
      span.style.transform =
        t > 0.999 ? "none" : `translate3d(0, ${((1 - t) * 10).toFixed(2)}px, 0)`;
    }
  }, []);

  useMotionValueEvent(scrollYProgress, "change", applyProgress);

  useEffect(() => {
    const onShutter = (e) => {
      shutterActiveRef.current = Boolean(e.detail);
      applyProgress(scrollYProgress.get());
    };
    window.addEventListener("shutter-active", onShutter);
    return () => window.removeEventListener("shutter-active", onShutter);
  }, [applyProgress, scrollYProgress]);

  useEffect(() => {
    const measure = () => {
      const el = stageRef.current;
      if (!el) return;
      const w = el.clientWidth;
      const h = el.clientHeight;
      sizeRef.current = { w, h };
      if (pillGapRef.current) {
        const { pw, ph } = pillSize(w);
        pillGapRef.current.style.width = `${pw}px`;
        pillGapRef.current.style.height = `${ph}px`;
      }
      applyProgress(scrollYProgress.get());
    };
    measure();
    window.addEventListener("resize", measure, { passive: true });
    return () => window.removeEventListener("resize", measure);
  }, [applyProgress, scrollYProgress]);

  const { pw, ph } = pillSize(sizeRef.current.w);

  return (
    <section
      data-nav-surface="dark"
      data-theme-lock="dark"
      data-nav-bar="off"
      data-theme-scope="home"
      data-nav-section="about"
      className="relative z-10 w-full"
      style={{ height: `${TRACK_VH + SHUTTER_VH}vh`, marginTop: STANDALONE ? 0 : `-${100 + OVERLAP_VH}vh` }}
    >
      {/* Scroll-progress measure box matching the AboutReveal track */}
      <div
        ref={containerRef}
        className="pointer-events-none absolute inset-x-0 top-0"
        style={{ height: `${TRACK_VH}vh` }}
      />

      {/* Pinned stage: stays pinned through both AboutReveal and ShutterTransition */}
      <div
        ref={stageRef}
        className="sticky top-0 h-screen w-full overflow-hidden"
        style={{ background: STANDALONE ? "#000" : "transparent" }}
      >
        {/* VIDEO LAYER */}
        <div
          ref={videoLayerRef}
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 20,
            pointerEvents: "none",
            opacity: 0,
            willChange: "transform, clip-path, opacity",
          }}
        >
          <AboutVideo ref={aboutVideoRef} visibleRef={aboutVisibleRef} />
          <div
            ref={overlayRef}
            style={{
              position: "absolute",
              inset: 0,
              opacity: 0,
              background:
                "linear-gradient(to top, rgba(0,0,0,0.9) 0%, rgba(0,0,0,0.5) 55%, rgba(0,0,0,0) 100%)",
            }}
          />
        </div>

        {/* WORDS LAYER: "About [gap] Us" */}
        <div
          ref={wordsLayerRef}
          style={{
            position: "absolute",
            inset: 0,
            zIndex: 10,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: "0 1rem",
            pointerEvents: "none",
            opacity: 0,
            willChange: "transform, opacity",
          }}
        >
          {/* Seam 1 bridge: the astronaut's vision → the AI hand that executes it */}
          <p
            className="font-mono uppercase"
            style={{
              position: "absolute",
              top: "18%",
              left: 0,
              right: 0,
              margin: 0,
              color: "rgba(255,255,255,0.62)",
              fontSize: "clamp(0.78rem, 1vw, 0.95rem)",
              letterSpacing: "0.32em",
              textAlign: "center",
            }}
          >
            Vision needs an engine · About us
          </p>
          <div
            className="font-serif font-medium select-none"
            style={{
              display: "grid",
              // equal side columns (minmax(0,…) so a long word can't widen its side): the gap stays exactly in
              // the middle, where the video pill opens – on phones "Human" used to push it off-centre
              gridTemplateColumns: "minmax(0,1fr) auto minmax(0,1fr)",
              alignItems: "center",
              columnGap: "clamp(10px, 2vw, 1.5rem)",
              width: "100%",
              lineHeight: 1,
              letterSpacing: "-0.025em",
              fontSize: "clamp(1.05rem, 4.8vw, 4.2rem)",
              whiteSpace: "nowrap",
            }}
          >
            <span
              ref={leadWordRef}
              style={{
                justifySelf: "end",
                color: "#0A84FF",
                textShadow: "0 4px 28px rgba(10,132,255,0.7)",
                willChange: "transform",
              }}
            >
              Human
            </span>

            <span ref={pillGapRef} style={{ display: "block", width: pw, height: ph }} />

            <span
              ref={trailWordRef}
              style={{
                justifySelf: "start",
                color: "#0A84FF",
                textShadow: "0 4px 28px rgba(10,132,255,0.7)",
                willChange: "transform",
              }}
            >
              × AI
            </span>
          </div>
        </div>

        {/* TEXT + BUTTON on top of the fullscreen video */}
        <div
          ref={captionLayerRef}
          className="absolute inset-x-0 bottom-0 flex flex-col sm:flex-row sm:items-end justify-between gap-4 sm:gap-6 px-5 pt-8 pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:p-10 lg:p-14 text-white"
          style={{
            zIndex: 40,
            pointerEvents: "none",
            opacity: 0,
          }}
        >
          <div className="max-w-[40rem]">
            <p
              style={{
                margin: 0,
                color: "#fff",
                fontWeight: 500,
                fontSize: "clamp(0.95rem, 1.3vw, 1.3rem)",
                lineHeight: 1.6,
                letterSpacing: "-0.01em",
                textAlign: "left",
                textShadow: "0 1px 10px rgba(0,0,0,0.55)",
              }}
            >
                {renderCaption((word, i) => (
                <span
                  ref={(el) => {
                    wordRefs.current[i] = el;
                  }}
                  style={{
                    display: "inline-block",
                    opacity: 0,
                  }}
                >
                  {word}
                </span>
              ))}
            </p>
          </div>

          <div
            ref={buttonWrapRef}
            className="shrink-0"
            style={{ pointerEvents: "none" }}
          >
            <LiquidDyeButton
              label={ABOUT_CTA}
              size="md"
              buttonWidth={228}
              buttonHeight={46}
              className="ct-about-cta"
              onMouseEnter={() => window.dispatchEvent(new CustomEvent("prefetch-about-frames"))}
              onFocus={() => window.dispatchEvent(new CustomEvent("prefetch-about-frames"))}
              onClick={(e) => {
                const rect = e.currentTarget.getBoundingClientRect();
                window.dispatchEvent(new CustomEvent("open-about-clicktots", { detail: rect }));
              }}
            />
          </div>
        </div>
      </div>
    </section>
  );
}

export default AboutReveal;
