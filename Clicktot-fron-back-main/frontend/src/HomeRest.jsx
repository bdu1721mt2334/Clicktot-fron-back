import { budgetPhone, whenHeroQuiet } from "@/lib/heroIdle";
import { PHONE_STILL } from "@/lib/perf";
// Purpose: Code-split below-the-fold home page sections (including AboutReveal) so the hero paints with minimal initial JS and CSS.
import { startTransition, useEffect, useRef, useState } from "react";
import NoiseProblem from "@/components/NoiseProblem/NoiseProblem";
import { AboutReveal } from "@/pages/About/AboutReveal";
import ShutterTransition from "@/components/ShutterTransition/ShutterTransition";
import ProjectsRoute from "@/pages/Projects/ProjectsRoute";
import RingGallery from "@/components/RingGallery/RingGallery";
import ClientShowcase from "@/components/ClientShowcase/ClientShowcase";
import Testimonials from "@/pages/Testimonials/Testimonials";
import RocketJourney, { FLIGHT_VH } from "@/pages/Awards/RocketJourney";
import BranchesMap from "@/pages/Branches/BranchesMap";
import WorkInMotion from "@/pages/WorkInMotion/WorkInMotion";
import SectionShutter from "@/components/SectionShutter/SectionShutter";
import FAQChatAccordion from "@/components/FAQ/FAQChatAccordion";
import ContactSpotlight from "@/components/ContactSpotlight/ContactSpotlight";
import Footer from "@/components/Footer/Footer";
import { onFrame, scrollRect } from "@/lib/scroll";
import { usePathname } from "@/lib/router";

/* The Work in Motion block. Same hand-over as before the Awards section moved away: once the shutter bars have
   filled the screen and this block is about to scroll off, it is hidden right there, so the FAQ that waits
   pinned underneath is already in place (no empty grey scroll, no curtain sliding up). */
function WorkCover({ reduced, theme, children }) {
  const ref = useRef(null);
  useEffect(() => {
    if (reduced) return undefined;
    const el = ref.current;
    if (!el) return undefined;
    const off = onFrame(() => {
      const r = scrollRect(el);
      const done = r.bottom <= window.innerHeight + 1 && r.top < 0;
      const v = done ? "hidden" : "";
      if (el.style.visibility !== v) el.style.visibility = v;
    });
    return () => {
      off();
      el.style.visibility = "";
    };
  }, [reduced]);
  return (
    <div
      ref={ref}
      data-theme-lock="free"
      data-theme-scope="home"
      style={{
        position: "relative",
        zIndex: 10,
        background: theme === "dark" ? "#0b0e14" : "#E9E6DF",
        overflow: "clip",
        /* Work in Motion sits exactly under the pinned "Onward." page (pulled up by one screen); the Branches
           page dissolves in place to reveal it, so it does not arrive as a new page from below */
        marginTop: reduced ? 0 : "-100lvh",
      }}
    >
      {children}
    </div>
  );
}

/* The sections are added in 4 small steps (one every idle moment) instead of all ~1,700 elements at once:
   one big step was a single 0.5 s freeze ("Total Blocking Time"). Anything that needs the whole page right away
   (a #link, a reload half-way down, the visitor already scrolling) skips straight to the last step. */
const LAST = 4;
const HERO_PIN_SCREENS = 3.4; // 440lvh Earthrise minus the sticky screen
const idle = (fn) =>
  window.requestIdleCallback ? window.requestIdleCallback(fn, { timeout: 700 }) : setTimeout(fn, 120);

export default function HomeRest({ reduced, theme = "light" }) {
  const shutterColor = theme === "dark" ? "#141923" : "#DDD8CE";
  // the About bars close in the orbit's own background colour, so the Services orbit continues the same page
  const orbitColor = theme === "dark" ? "#0d1118" : "#e9e6df";

  const [stage, setStage] = useState(() => {
    if (typeof window === "undefined" || reduced || location.hash) return LAST;
    return !budgetPhone() && window.scrollY > 10 ? LAST : 1;
  });
  // About / Projects (or any page) open on top: the rest waits until the visitor is back on the home page,
  // so the page that is opening does not have to share the phone with it
  const onHome = usePathname().replace(/\/+$/, "") === "";
  useEffect(() => {
    if (stage >= LAST || !onHome) return undefined;
    // Keep the existing staged render during the pinned hero. A scroll
    // used to force all four stages into one frame, even on the first swipe.
    if (budgetPhone()) {
      let frame;
      const cancel = whenHeroQuiet(() => {
        if (location.hash) return setStage(LAST);
        frame = requestAnimationFrame(() => startTransition(() => setStage(s => Math.min(LAST, s + 1))));
      }, HERO_PIN_SCREENS + (stage - 1) * 2);
      return () => { cancel(); cancelAnimationFrame(frame); };
    }
    let id = 0;
    const all = () => setStage(LAST);
    const next = () => {
      id = idle(() => startTransition(() => setStage((s) => Math.min(LAST, s + 1))));
    };
    next();
    window.addEventListener("scroll", all, { passive: true, once: true });
    window.addEventListener("hashchange", all, { once: true });
    return () => {
      (window.cancelIdleCallback || clearTimeout)(id);
      window.removeEventListener("scroll", all);
      window.removeEventListener("hashchange", all);
    };
  }, [stage, onHome]);

  return (
    <>
      {/* hero → "Houston, your brand has a problem" → "Human × AI" About reveal */}
      <NoiseProblem />
      <AboutReveal />
      <ShutterTransition color={orbitColor} />
      {/* the /projects page itself stays (navbar "Projects", "Explore our work") */}
      {!PHONE_STILL && <ProjectsRoute />}
      {/* Key Facts + the Projects slider were removed: straight on to the orbit */}
      {stage >= 2 && <RingGallery overlapTop={false} />}

      {stage >= 3 && (
        <RocketJourney>
          <Testimonials base={<ClientShowcase />} flightVh={FLIGHT_VH} />
        </RocketJourney>
      )}
      {stage >= 3 && <BranchesMap />}
      {/* Awards & Milestones now lives on the About page; Work in Motion follows the branches map directly */}
      {stage >= LAST && (
        <>
          <WorkCover reduced={reduced} theme={theme}>
            <WorkInMotion />
            {!reduced && <SectionShutter color={shutterColor} />}
          </WorkCover>
          <FAQChatAccordion />
          <ContactSpotlight />
          <Footer />
        </>
      )}
    </>
  );
}
