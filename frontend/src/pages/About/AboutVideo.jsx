// Purpose: The looping robotic-hand clip of the home About section ("Human × AI").
//
// Why this file was rewritten
//   Before, a stock office photo (Unsplash) was drawn as the video's poster and as the error fallback. On a slow
//   connection, or whenever the clip had not started, visitors saw that photo instead of the robotic hand.
//   Also, the video was only started when the section toggled visibility; if it mounted AFTER that moment
//   (fast scroll right after load) nothing ever called play() and the poster stayed forever.
//
// Now
//   - no third-party image at all: until the first video frame is ready a dark brand-coloured backdrop is shown
//   - the clip starts itself the moment it can play, but only while the About layer is visible
//   - if loading fails, stalls or playback stops, it is retried (one network hiccup no longer leaves it blank)
//
// To self-host the clip (recommended for production): put it in /public/videos/ and change ASSET_ABOUT_VIDEO.
import { forwardRef, useEffect, useRef, useState } from "react";
import { PERF } from "@/lib/perf";

export const ASSET_ABOUT_VIDEO =
  "https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260508_215831_c6a8989c-d716-4d8d-8745-e972a2eec711.mp4";

const FILL = {
  position: "absolute",
  inset: 0,
  width: "100%",
  height: "100%",
  objectFit: "cover",
  display: "block",
};

// shown until the first video frame is ready (and if the clip fails): same dark space tone as the hero
const BACKDROP =
  "radial-gradient(60% 55% at 50% 45%, rgba(10,132,255,0.22) 0%, rgba(10,132,255,0) 70%), linear-gradient(180deg, #05070c 0%, #0a1020 100%)";

/**
 * visibleRef : ref whose .current is true while the About layer is on screen (set by AboutReveal)
 */
export const AboutVideo = forwardRef(function AboutVideo({ visibleRef, style, ...props }, ref) {
  const [videoReady, setVideoReady] = useState(false);
  const lastProgress = useRef(0);

  // Mount the video only once the visitor starts scrolling / interacting, so the first paint (hero) stays light.
  const [activated, setActivated] = useState(() => typeof window !== "undefined" && window.scrollY > 10);
  useEffect(() => {
    if (activated) return undefined;
    const go = () => setActivated(true);
    // a first touch on a phone is not a reason to fetch the clip yet: scrolling is
    const EVENTS = PERF.coarse ? ["scroll", "keydown"] : ["scroll", "wheel", "touchstart", "keydown", "pointerdown"];
    EVENTS.forEach((e) => window.addEventListener(e, go, { once: true, passive: true }));
    // also start fetching it shortly after the page has settled, so it is ready before About scrolls in
    // phones: start later, so the 2.6 MB clip does not compete with the first pictures on a mobile connection
    const timer = setTimeout(go, PERF.saveData ? 15000 : PERF.coarse ? 5000 : 3000);
    return () => {
      clearTimeout(timer);
      EVENTS.forEach((e) => window.removeEventListener(e, go));
    };
  }, [activated]);

  // play whenever the clip comes (back) on screen, rest it when it is off screen, and use a tap to get
  // past phones that block autoplay (e.g. battery saver)
  const onScreen = useRef(true);
  useEffect(() => {
    const v = ref?.current;
    if (!activated || !v || typeof IntersectionObserver === "undefined") return undefined;
    const resume = () => {
      if (onScreen.current && v.paused && window.location.pathname === "/") v.play().catch(() => {});
    };
    const io = new IntersectionObserver(([entry]) => {
      onScreen.current = entry.isIntersecting;
      if (entry.isIntersecting) resume();
      else v.pause();
    }, { rootMargin: "50% 0px" });
    io.observe(v);
    window.addEventListener("touchend", resume, { passive: true });
    window.addEventListener("click", resume);
    return () => {
      io.disconnect();
      window.removeEventListener("touchend", resume);
      window.removeEventListener("click", resume);
    };
  }, [activated, ref]);

  // watchdog, once a second: restart a clip that stopped, reload one that failed or got stuck
  useEffect(() => {
    if (!activated) return undefined;
    let lastReload = 0;
    lastProgress.current = performance.now();
    const check = () => {
      const v = ref?.current;
      const now = performance.now();
      // leave it alone in a hidden tab or while an inner page (which pauses videos) is open
      const watching = onScreen.current && visibleRef?.current && !document.hidden && window.location.pathname === "/";
      if (!v) return;
      const failed = !!v.error || v.networkState === HTMLMediaElement.NETWORK_NO_SOURCE;
      const stuck = watching && v.readyState < 2 && now - lastProgress.current > 8000;
      if ((failed || stuck) && now - lastReload > 4000) {
        lastReload = now;
        lastProgress.current = now;
        v.load();
      }
      if (watching && v.paused) v.play().catch(() => {});
    };
    const timer = setInterval(check, 1000);
    return () => clearInterval(timer);
  }, [activated, ref, visibleRef]);

  const startIfVisible = (e) => {
    setVideoReady(true);
    if (visibleRef?.current && window.location.pathname === "/") e.currentTarget.play().catch(() => {});
  };

  return (
    <>
      <div aria-hidden="true" style={{ ...FILL, background: BACKDROP }} />
      {activated && (
        <video
          ref={ref}
          src={ASSET_ABOUT_VIDEO}
          loop
          muted
          playsInline
          preload={PERF.saveData ? "metadata" : "auto"}
          aria-hidden="true"
          tabIndex={-1}
          disablePictureInPicture
          onLoadedData={startIfVisible}
          onLoadedMetadata={(e) => {
            // makes phones paint the first frame even before playback is allowed
            if (e.currentTarget.currentTime === 0) e.currentTarget.currentTime = 0.01;
          }}
          onSeeked={() => setVideoReady(true)}
          onCanPlay={startIfVisible}
          onPlaying={() => setVideoReady(true)}
          onProgress={() => {
            lastProgress.current = performance.now(); // still downloading: don't restart it
          }}
          style={{
            ...FILL,
            opacity: videoReady ? 1 : 0,
            transition: "opacity 0.4s ease",
            transform: "translateZ(0)",
            ...style,
          }}
          {...props}
        />
      )}
    </>
  );
});

export default AboutVideo;
