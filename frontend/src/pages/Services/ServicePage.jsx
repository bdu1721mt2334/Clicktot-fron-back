// Purpose: Implement the ServicePage pages module, keeping this responsibility separate for maintainability.
import { useEffect, useRef, useState } from "react";
import { phoneView } from "@/components/MobileEntry";
import { PERF, PHONE_STILL } from "@/lib/perf";
import { motion } from "motion/react";
import { ArrowUpRight, Check, Plus, Route, TrendingUp, Users } from "lucide-react";
import { LiquidDyeButton } from "@/components/LiquidDyeButton/LiquidDyeButton";
import BlurReveal from "@/components/animations/BlurReveal";
import { navigate, setNavRect } from "@/lib/router";
import { serviceThumb } from "@/pages/ServicesHub/servicesHubData";
import SpaceBackdrop from "@/components/SpaceBackdrop/SpaceBackdrop";
import useSiteTheme from "@/hooks/useSiteTheme";
import { storyFor } from "./storyData";
import RocketStory, { storyScreens } from "./story/RocketStory";
import HeroImage from "./HeroImage";
import ToolBox from "./ToolBox";
import { ForYou, MeetAndVisit, askFor } from "./ConsultingSections";
import Footer from "@/components/Footer/Footer";
import { attachTextFade } from "@/hooks/useTextFade";

/* The content of one category page (/service/digital-marketing) or one service page (/service/seo).
   It lives inside ServiceOverlay (the About-style expand animation).
   Page flow: hero → rocket story (story/RocketStory: the hero flies away, a rocket explains every
   step in space) → a category: its services / a service: approach, suitable for, benefit →
   what you get → tools box (ToolBox) → FAQ → CTA → footer.
   Text fades in as it scrolls into view (the same fade as the home page).
   Everything here is about the SERVICE – no Projects data or components are used.
   All text: content/<category>.js · tool logos: toolLogos.js */

const EASE = [0.22, 1, 0.36, 1];

const rise = (delay = 0) => ({
  // phones: no waiting for "in view" (that could leave the page blank) – shown at once
  initial: PHONE_STILL ? false : { opacity: 0, y: 26, filter: "blur(8px)" },
  whileInView: { opacity: 1, y: 0, filter: "blur(0px)" },
  viewport: { once: true, margin: "0px 0px -8% 0px" },
  transition: { duration: 0.8, ease: EASE, delay },
});

/* columns that slide in from a side (dir -1 = left, 1 = right); children stagger in */
const fromSide = (dir) => ({
  initial: PHONE_STILL ? false : "hide",
  whileInView: "show",
  viewport: { once: false, amount: 0.25 },
  variants: {
    show: {
      transition: { staggerChildren: 0.07, delayChildren: dir > 0 ? 0.15 : 0 },
    },
  },
});
const itemV = (dir, dist = 60) => ({
  hide: { opacity: 0, x: dir * dist, filter: "blur(8px)" },
  show: {
    opacity: 1,
    x: 0,
    filter: "blur(0px)",
    transition: { duration: 0.9, ease: EASE },
  },
});
const fadeUp = {
  hide: { opacity: 0, y: 22, filter: "blur(6px)" },
  show: {
    opacity: 1,
    y: 0,
    filter: "blur(0px)",
    transition: { duration: 0.8, ease: EASE },
  },
};

const openExpertForm = () => window.dispatchEvent(new Event("clicktots:talk"));

function FaqItem({ q, a, color, isDark }) {
  return (
    <details
      className={`group border-b py-4 sm:py-5 [&_summary::-webkit-details-marker]:hidden ${
        isDark ? "border-white/12" : "border-black/10"
      }`}
    >
      <summary
        className={`flex cursor-pointer list-none items-center justify-between gap-4 sm:gap-6 text-[15.5px] sm:text-base leading-snug font-medium ${
          isDark ? "text-[#f5f7fa]" : "text-[#121110]"
        }`}
      >
        <span className="min-w-0 flex-1">{q}</span>
        <span
          aria-hidden="true"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#121110] transition-transform duration-300 group-open:rotate-45"
          style={{ background: color }}
        >
          <Plus className="h-3.5 w-3.5" strokeWidth={2.6} />
        </span>
      </summary>
      <p
        className={`mt-3 max-w-2xl pr-10 text-[15px] sm:text-sm leading-relaxed ${
          isDark ? "text-white/70" : "text-black/65"
        }`}
      >
        {a}
      </p>
    </details>
  );
}

function Tick({ color }) {
  return (
    <span
      className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[#121110]"
      style={{ background: color }}
    >
      <Check className="h-3 w-3" strokeWidth={3} />
    </span>
  );
}

const box = (isDark) =>
  `rounded-3xl border p-6 sm:p-8 transition-colors duration-300 ${
    isDark
      ? "border-white/15 bg-[#0c1220]/78 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.85)]"
      : "border-black/10 bg-white/75 shadow-[0_18px_48px_-28px_rgba(18,17,16,0.16)]"
  }`;

/* a service: how we work, who it is for and what it brings */
function HowWeWork({ service, isDark }) {
  const cards = [
    { title: "Our approach", text: service.approach, Icon: Route, wide: true },
    { title: "Suitable for", text: service.suitable, Icon: Users },
    { title: "Business benefit", text: service.benefit, Icon: TrendingUp },
  ];
  return (
    <section className="relative z-10 grid gap-5 pt-4 sm:gap-8 sm:pt-8 md:grid-cols-2" data-text-fade="off" aria-label={`About ${service.name}`}>
      {cards.map(({ title, text, Icon, wide }, i) => (
        <motion.div key={title} {...rise(i * 0.06)} className={`${box(isDark)} ${wide ? "md:col-span-2" : ""}`}>
          <h2 className={`ct-h3 flex items-center gap-3 ${isDark ? "text-white" : "text-[#121110]"}`}>
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[#121110]" style={{ background: service.color }}>
              <Icon className="h-5 w-5" strokeWidth={2.2} />
            </span>
            {title}
          </h2>
          <p className={`ct-p mt-4 max-w-4xl ${isDark ? "text-white/75" : "text-black/70"}`}>{text}</p>
        </motion.div>
      ))}
    </section>
  );
}

/* a category: its services, each with its picture */
function ServiceCards({ service, isDark }) {
  const open = (e, path) => {
    e.preventDefault();
    setNavRect(e.currentTarget);
    navigate(path);
  };
  return (
    <section className="relative z-10 pt-4 sm:pt-8" data-text-fade="off" aria-labelledby="cat-services">
      <h2 id="cat-services" className={`ct-h2 ${isDark ? "text-white" : "text-[#121110]"}`}>
        Services in {service.crumb}
      </h2>
      <ul className={`mt-6 grid list-none gap-4 p-0 sm:mt-8 sm:grid-cols-2 sm:gap-6 ${[4, 7, 8].includes(service.children.length) ? "lg:grid-cols-4" : "lg:grid-cols-3"}`}>
        {service.children.map((s, i) => (
          <motion.li key={s.slug} {...rise((i % 3) * 0.05)}>
            <a
              href={s.path}
              onClick={(e) => open(e, s.path)}
              className={`group flex h-full flex-col overflow-hidden rounded-3xl border no-underline transition-[border-color,translate] duration-300 hover:-translate-y-1 focus-visible:outline-2 focus-visible:outline-offset-4 ${
                isDark ? "border-white/15 bg-[#0c1220]/85 text-white" : "border-black/10 bg-white/90 text-[#121110]"
              } hover:border-[var(--c)]`}
              style={{ "--c": service.color, outlineColor: service.color }}
            >
              <img src={serviceThumb(s.slug)} width="480" height="384" alt="" loading="lazy" decoding="async" className="aspect-[16/10] w-full object-cover" />
              <span className="flex flex-1 flex-col gap-2 p-5">
                <span className="flex items-start justify-between gap-3 text-[17px] font-semibold leading-snug">
                  {s.name}
                  <ArrowUpRight className="mt-0.5 h-5 w-5 shrink-0 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
                <span className={`text-[14.5px] leading-relaxed ${isDark ? "text-white/70" : "text-black/65"}`}>{s.desc}</span>
              </span>
            </a>
          </motion.li>
        ))}
      </ul>
    </section>
  );
}

export default function ServicePage({ service, onClose, onNavigate }) {
  const pageRef = useRef(null);
  const [theme] = useSiteTheme();
  const isDark = theme === "dark";
  const slug = service?.slug;
  // the site-wide text fade, inside this page too (the overlay lives outside #root)
  useEffect(
    () => attachTextFade(pageRef.current, { skipVisible: false }),
    [slug],
  );

  /* The rocket story is heavy (hundreds of elements + the 3D scene). Mount it only after the opening
     animation has finished (or the moment the visitor tries to scroll), so the click → page → flying
     picture stays perfectly smooth. Until then an empty block keeps the page the same height. */
  // Avoid inserting a multi-screen spacer that gets replaced on the first swipe.
  const [mobileStory] = useState(phoneView);
  const [simpleSteps] = useState(() => mobileStory && (PERF.tier === "low" ||
    window.matchMedia("(prefers-reduced-motion: reduce)").matches));
  const [storyOn, setStoryOn] = useState(mobileStory);
  useEffect(() => {
    if (mobileStory) return;
    setStoryOn(false);
    let done = false;
    const go = () => {
      if (done) return;
      done = true;
      setStoryOn(true);
    };
    const t = setTimeout(() => (window.requestIdleCallback ? window.requestIdleCallback(go, { timeout: 600 }) : go()), 1400);
    const evs = ["wheel", "touchmove", "keydown"];
    evs.forEach((e) => window.addEventListener(e, go, { passive: true, once: true }));
    return () => {
      done = true;
      clearTimeout(t);
      evs.forEach((e) => window.removeEventListener(e, go));
    };
  }, [slug]);

  /* The hero stays pinned while the rocket story plays over it (RocketStory moves the hero's text,
     picture and background itself). Taller heroes (phones) scroll first and pin once their bottom
     reaches the bottom of the screen. */
  const pinRef = useRef(null);
  useEffect(() => {
    if (simpleSteps) return;
    const pin = pinRef.current;
    if (!pin) return undefined;
    const update = () => {
      pin.style.top = `${Math.min(0, window.innerHeight - pin.offsetHeight)}px`;
    };
    const ro = new ResizeObserver(update);
    ro.observe(pin);
    window.addEventListener("resize", update);
    update();
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [slug]);

  if (!service) return null;
  const isPhone = window.matchMedia("(max-width: 639px)").matches;

  // the pages listed at the bottom (and "Next"): the services of the same category, or the other categories
  const list = service.siblings;
  const idx = list.findIndex((s) => s.slug === service.slug);
  const next = list[(idx + 1) % list.length];
  const story = storyFor(service);
  const belowBg = isDark ? "#050811" : "#E9E6DF";

  return (
    <div
      ref={pageRef}
      className={`min-h-full transition-colors duration-300 ${
        isDark ? "text-[#f5f7fa]" : "text-[#121110]"
      }`}
      style={{
        color: isDark ? "#f5f7fa" : "#121110",
        "--svc-below-bg": belowBg,
      }}
    >
      {/* ── top bar (right side is left free for the floating close button) ── */}
      {/* hero + story: the hero is pinned while the story panel scrolls over it */}
      <div className="relative">
        <div ref={pinRef} className={simpleSteps ? "relative" : "sticky z-[1]"} style={{ top: 0 }}>
          <div className="relative flex min-h-[calc(100*var(--ov-vh,1svh))] flex-col overflow-hidden">
            {/* Hero cosmic space backdrop matched to Earthrise & RocketStory: fades out as rocket launches */}
            <div
              data-rk-bg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden transition-colors duration-300"
              style={{ backgroundColor: isDark ? "#060912" : "#E9E6DF" }}
            >
              {isDark && (
                <img
                  src="/space/milkyway.webp"
                  alt=""
                  aria-hidden="true"
                  className="absolute inset-0 h-full w-full object-cover opacity-45 mix-blend-screen"
                />
              )}
              <SpaceBackdrop variant="journal" theme={theme} />
              <div
                className="absolute inset-0"
                style={{
                  background: isDark
                    ? `radial-gradient(64% 62% at 76% 32%, ${service.color}2b 0%, transparent 66%), radial-gradient(60% 55% at 15% 85%, rgba(10, 132, 255, 0.16) 0%, transparent 68%), linear-gradient(180deg, rgba(6,9,18,0.45) 0%, rgba(6,9,18,0.82) 100%)`
                    : `radial-gradient(60% 58% at 78% 28%, ${service.color}26 0%, transparent 64%), radial-gradient(58% 50% at 14% 88%, rgba(10, 132, 255, 0.09) 0%, transparent 65%), linear-gradient(180deg, rgba(233,230,223,0.45) 0%, rgba(233,230,223,0.78) 100%)`,
                }}
              />
            </div>

            {/* spacer under the navbar (the path Home / Services / … is drawn by PageCrumbs in ServiceOverlay) */}
            <header data-rk-head className="ct-container relative z-10 flex items-center gap-4 pt-[84px] sm:pt-32" />

            <main className="ct-container relative z-10 flex flex-1 flex-col pb-6 sm:pb-16">
              {/* ── hero ── */}
              <section className={`svc-hero pt-0`}>
                {/* text on the left, the service picture in the free space on the right */}
                <div className="grid items-start gap-4 sm:gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,460px)] lg:gap-12 xl:grid-cols-[minmax(0,1fr)_minmax(0,600px)]">
                  <div data-rk-text className="min-w-0">

                    <h1
                      className={`ct-h1 mt-0 tracking-tight ${
                        isDark ? "text-white" : "text-[#121110]"
                      }`}
                    >
                      <BlurReveal
                        text={service.name}
                        delay={0.2}
                        duration={1.1}
                        blur={14}
                        y={18}
                      />
                    </h1>

                    {/* the service's own headline, smaller, right under its name */}
                    {service.headline && (
                      <BlurReveal
                        as="p"
                        text={service.headline}
                        delay={0.35}
                        duration={0.9}
                        className={`ct-h3 svc-headline mt-2 sm:mt-4 ${
                          isDark ? "text-white" : "text-[#121110]"
                        }`}
                      />
                    )}

                    <BlurReveal
                      as="p"
                      text={service.tagline}
                      delay={0.45}
                      duration={0.9}
                      className={`ct-lead mt-2 sm:mt-5 max-w-2xl ${
                        isDark ? "text-white/85" : "text-black/80"
                      }`}
                    />
                    {service.intro && <BlurReveal
                      as="p"
                      text={service.intro}
                      delay={0.65}
                      duration={0.9}
                      className={`ct-p mt-2 sm:mt-4 max-w-2xl ${
                        isDark ? "text-white/85" : "text-black/80"
                      }`}
                    />}
                    {service.forYou && <ForYou service={service} isDark={isDark} />}

                    <motion.div
                      initial={PHONE_STILL ? false : { opacity: 0, y: 14, filter: "blur(8px)" }}
                      animate={{
                        opacity: 1,
                        y: 0,
                        filter: "blur(0px)",
                        transition: { duration: 0.8, ease: EASE, delay: 0.85 },
                      }}
                      className="mt-4 sm:mt-8 flex flex-wrap gap-2 sm:gap-3"
                    >
                      <LiquidDyeButton
                        label="Talk to Our Experts"
                        size={isPhone ? "sm" : "md"}
                        buttonWidth={isPhone ? 170 : 216}
                        buttonHeight={isPhone ? 38 : 44}
                        onClick={openExpertForm}
                      />
                      <LiquidDyeButton
                        label="All Services"
                        size={isPhone ? "sm" : "md"}
                        buttonWidth={isPhone ? 136 : 168}
                        buttonHeight={isPhone ? 38 : 44}
                        arrow="←"
                        onClick={(e) => {
                          navigate("/service", { rect: e.currentTarget.getBoundingClientRect() });
                        }}
                      />
                    </motion.div>
                  </div>

                  <div data-rk-image className="lg:-mt-6">
                    <HeroImage key={service.slug} service={service} />
                  </div>
                </div>
              </section>
            </main>

            {/* clear "scroll" prompt at the bottom of the hero – fades away as soon as the visitor scrolls */}
            {story && (
              <div data-rk-cue className={simpleSteps ? "hidden" : "rk-cue"} style={{ "--c": service.color }} aria-hidden="true">
                <div className="rk-cue-body">
                  <span className="rk-cue-mouse">
                    <i />
                  </span>
                  <span className="rk-cue-t">
                    Scroll down to launch the mission
                    <small>Watch the rocket explain every step</small>
                  </span>
                  <span className="rk-cue-arrows">
                    <b />
                    <b />
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ── rocket story: the process, told by a rocket flying through space ── */}
        {story ? (
          storyOn ? (
            <RocketStory simpleSteps={simpleSteps} key={service.slug} service={service} story={story} />
          ) : (
            <div aria-hidden="true" style={{ height: `calc(${100 + storyScreens(service.flow.length) * 100} * var(--ov-vh, 1svh))`, marginTop: "calc(-100 * var(--ov-vh, 1svh))", marginBottom: 0 }} />
          )
        ) : (
          <div />
        )}
      </div>

      {/* ── Below-rocket cosmic wrapper: space-matched orbital backdrop seamlessly continuing the rocket mission ── */}
      <div
        className="relative overflow-hidden transition-colors duration-300"
        style={{ backgroundColor: belowBg }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden"
          style={{
            WebkitMaskImage: "linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.45) 140px, #000 320px)",
            maskImage: "linear-gradient(180deg, transparent 0%, rgba(0,0,0,0.45) 140px, #000 320px)",
          }}
        >
          {isDark && (
            <img
              src="/space/milkyway.webp"
              alt=""
              aria-hidden="true"
              className="absolute inset-0 h-full w-full object-cover opacity-40 mix-blend-screen"
            />
          )}
          <SpaceBackdrop variant="orbit" theme={theme} />
          <div
            className="absolute inset-0"
            style={{
              background: isDark
                ? `radial-gradient(58% 45% at 14% 16%, ${service.color}22 0%, transparent 66%), radial-gradient(60% 50% at 86% 78%, rgba(10, 132, 255, 0.16) 0%, transparent 70%), linear-gradient(180deg, rgba(5,8,17,0.5) 0%, rgba(5,8,17,0.72) 100%)`
                : `radial-gradient(55% 42% at 15% 16%, ${service.color}1e 0%, transparent 64%), radial-gradient(55% 45% at 85% 82%, rgba(10, 132, 255, 0.08) 0%, transparent 68%)`,
            }}
          />
        </div>

        <main className="ct-container relative z-10 pb-24 pt-12 sm:pt-16">
          {service.md && <MeetAndVisit service={service} isDark={isDark} />}
          {service.isCategory ? <ServiceCards service={service} isDark={isDark} /> : service.forYou ? null : <HowWeWork service={service} isDark={isDark} />}

          {/* ── what's included (left) + tools box (right) ── */}
          <section
            className={`relative z-10 mt-8 grid items-start gap-8 md:gap-10 ${service.deliverables ? "md:grid-cols-2" : ""}`}
            data-text-fade="off"
          >
            {service.deliverables && <motion.div
              {...fromSide(-1)}
              className={`rounded-3xl border p-6 sm:p-8 transition-colors duration-300 ${
                isDark
                  ? "border-white/15 bg-[#0c1220]/78 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.85)]"
                  : "border-black/10 bg-white/75 shadow-[0_18px_48px_-28px_rgba(18,17,16,0.16)]"
              }`}
            >
              <motion.h2
                variants={itemV(-1)}
                className={`ct-h3 ${isDark ? "text-white" : "text-[#121110]"}`}
              >
                What you get
              </motion.h2>
              <ul className="mt-6 m-0 p-0 list-none space-y-3.5">
                {service.deliverables.map((d) => (
                  <motion.li
                    key={d}
                    variants={itemV(-1)}
                    className={`flex items-start gap-3 text-sm leading-relaxed ${
                      isDark ? "text-white/80" : "text-black/75"
                    }`}
                  >
                    <Tick color={service.color} />
                    {d}
                  </motion.li>
                ))}
              </ul>
            </motion.div>}

            <motion.div
              {...fromSide(1)}
              className={`min-w-0 rounded-3xl border p-6 sm:p-8 transition-colors duration-300 ${
                isDark
                  ? "border-white/15 bg-[#0c1220]/78 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.85)]"
                  : "border-black/10 bg-white/75 shadow-[0_18px_48px_-28px_rgba(18,17,16,0.16)]"
              }`}
            >
              <motion.h2
                variants={itemV(1)}
                id={`tb-title-${service.slug}`}
                className={`ct-h3 ${isDark ? "text-white" : "text-[#121110]"}`}
              >
                Tools we use
              </motion.h2>
              {/* logo balls in a dark box, sized to fit this column */}
              <motion.div variants={itemV(1, 70)}>
                <ToolBox key={service.slug} service={service} />
              </motion.div>
            </motion.div>
          </section>

          {/* ── FAQ ── */}
          <section
            className={`mt-10 sm:mt-20 rounded-3xl border px-5 py-6 sm:p-10 transition-colors duration-300 ${
              isDark
                ? "border-white/15 bg-[#0c1220]/78 shadow-[0_24px_60px_-30px_rgba(0,0,0,0.85)]"
                : "border-black/10 bg-white/78 shadow-[0_18px_48px_-28px_rgba(18,17,16,0.16)]"
            }`}
            aria-labelledby="faq-title"
          >
            <p className={`text-[13px] uppercase tracking-[0.2em] ${isDark ? "text-white/55" : "text-black/50"}`}>FAQ</p>
            <h2
              id="faq-title"
              className={`ct-h2 mt-2 ${isDark ? "text-white" : "text-[#121110]"}`}
            >
              Questions we hear a lot
            </h2>
            <motion.div
              className={`mt-4 sm:mt-6 border-t ${isDark ? "border-white/12" : "border-black/10"}`}
              initial={PHONE_STILL ? false : "hide"}
              whileInView="show"
              viewport={{ once: true, amount: 0.2 }}
              variants={{
                show: {
                  transition: { staggerChildren: 0.1, delayChildren: 0.1 },
                },
              }}
            >
              {service.faqs.map((f) => (
                <motion.div key={f.q} variants={fadeUp} data-text-fade="off">
                  <FaqItem q={f.q} a={f.a} color={service.color} isDark={isDark} />
                </motion.div>
              ))}
            </motion.div>
          </section>

          {/* ── CTA + other services ── */}
          <section
            className={`mt-14 sm:mt-20 rounded-3xl border p-8 sm:p-12 transition-colors duration-300 ${
              isDark
                ? "border-white/18 shadow-[0_28px_70px_-32px_rgba(0,0,0,0.9)]"
                : "border-black/12 shadow-[0_20px_54px_-30px_rgba(18,17,16,0.18)]"
            }`}
            style={{
              background: isDark
                ? `radial-gradient(circle at 85% 0%, ${service.color}38, transparent 58%), rgba(12, 18, 32, 0.88)`
                : `radial-gradient(circle at 85% 0%, ${service.color}50, transparent 58%), rgba(255, 255, 255, 0.88)`,
            }}
          >
            <h2
              className={`ct-h3 max-w-xl ${
                isDark ? "text-white" : "text-[#121110]"
              }`}
            >
              {service.end ? service.end.title : `Ready to start with ${service.isCategory ? service.crumb : service.name}?`}
            </h2>
            {service.end && <p className={`ct-p mt-3 max-w-xl ${isDark ? "text-white/75" : "text-black/70"}`}>{service.end.text}</p>}
            <div className="mt-7 flex flex-wrap gap-3">
              <LiquidDyeButton
                label={service.end ? service.end.button : "Talk to Our Experts"}
                size={service.end && isPhone ? "sm" : "md"}
                buttonWidth={service.end ? (isPhone ? 250 : 320) : 216}
                buttonHeight={44}
                onClick={service.end ? () => askFor(service.end.button, "I would like to book a business consultation.") : openExpertForm}
              />
              <LiquidDyeButton
                label={isPhone && (next.short || next.name).length > 20 ? "Next service" : `Next: ${next.short || next.name}`}
                size="md"
                buttonHeight={44}
                arrow="→"
                onClick={() => onNavigate(next.path)}
              />
            </div>

            <nav aria-label={service.isCategory ? "All service categories" : `${service.hubCategory.name} services`} className="mt-8 flex flex-wrap gap-2">
              {list.map((s) => (
                <button
                  key={s.slug}
                  type="button"
                  onClick={() => onNavigate(s.path)}
                  aria-current={s.slug === service.slug ? "page" : undefined}
                  className={`ct-btn px-4 py-2 text-xs border ${
                    s.slug === service.slug
                      ? "border-[#0074FF] bg-[#0074FF] text-white"
                      : isDark
                        ? "border-white/22 text-white/75 hover:border-[#0a84ff] hover:text-white"
                        : "border-black/20 text-black/75 hover:border-[#0a84ff] hover:text-[#0a84ff]"
                  }`}
                >
                  {service.isCategory ? s.short : s.name}
                </button>
              ))}
            </nav>
          </section>
        </main>
      </div>

      {/* ── the site footer, on every service page ── */}
      <Footer standalone onHome={onClose} onNavigate={onNavigate} />
    </div>
  );
}
