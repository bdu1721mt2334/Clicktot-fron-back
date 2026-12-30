// Purpose: Header with Clicktots logo, left-aligned animated drill-down Menu bar, LiquidDyeButton CTA, and ThemeButton.
import { useEffect, useRef, useState } from "react";
import { notifyPromise } from "@/lib/notify";
import { createPortal } from "react-dom";
import { usePathname, navigate, setNavRect } from "@/lib/router";
import { onFrame, getScrollY } from "@/lib/scroll";
import { motion, AnimatePresence } from "motion/react";
import { ThemeButton } from "@/components/ThemeToggle/SiteThemeToggle";
import { sendLead as sendLeadToApi } from "@/lib/sendLead";
import { warmTurnstile } from "@/lib/turnstile";
import { LiquidDyeButton } from "@/components/LiquidDyeButton/LiquidDyeButtonLazy";
import { OrbitalButton } from "@/components/OrbitalButton/OrbitalButton";
import { SideNav } from "@/components/SideNav/SideNav";
import { HUB_CATEGORIES } from "@/pages/ServicesHub/servicesHubData";
import {
  PhoneCall,
  CheckCircle2,
  X,
  Menu,
} from "lucide-react";

const DROP_EASE = [0.22, 1, 0.36, 1];
const MENU_SPRING = { type: "spring", stiffness: 380, damping: 32, mass: 0.85 };

const drop = (revealed, delay = 0) => ({
  initial: { opacity: 0, y: -36 },
  animate: revealed ? { opacity: 1, y: 0 } : { opacity: 0, y: -36 },
  transition: { duration: 0.68, delay, ease: DROP_EASE },
});

/* ───────────────────────── "Talk to Our Experts" form ───────────────────────── */
const sendLead = (data) => sendLeadToApi(data, null, "expert-modal");

function ExpertModal({ open, ask, submitted, onSubmitted, onClose }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const firstField = useRef(null);
  const sending = useRef(false); // blocks a second click at once

  useEffect(() => {
    if (!open) return undefined;
    warmTurnstile();
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose();
    };
    window.addEventListener("keydown", onKey, true);
    const t = setTimeout(() => firstField.current?.focus(), 350);
    return () => {
      clearTimeout(t);
      window.removeEventListener("keydown", onKey, true);
    };
  }, [open, onClose]);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (sending.current) return;
    sending.current = true;
    setBusy(true);
    setError("");
    try {
      await notifyPromise(sendLead(Object.fromEntries(new FormData(e.currentTarget))), {
        loading: "Sending request…",
        success: "Request sent",
        successText: "Our experts will contact you soon.",
        error: "Request not sent",
      });
      onSubmitted();
    } catch (err) {
      setError(err.message || "That didn’t go through. Please try again.");
    } finally {
      sending.current = false;
      setBusy(false);
    }
  };

  const field =
    "w-full rounded-lg border border-white/15 bg-white/[0.06] px-3.5 py-3 text-[14px] text-white placeholder:text-white/40 outline-none transition-colors focus:border-[#0A84FF] focus:bg-white/[0.09]";

  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="expert-modal"
          className="fixed inset-0 z-[9700] flex items-center justify-center p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
        >
          <div className="absolute inset-0 bg-black/55 backdrop-blur-[6px]" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ct-expert-title"
            data-lenis-prevent
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1, transition: MENU_SPRING }}
            exit={{ opacity: 0, y: 12, scale: 0.97, transition: { duration: 0.2 } }}
            className="ct-ultra-glass relative w-full max-w-[460px] max-h-[92svh] overflow-y-auto rounded-[22px] border border-white/20 p-6 sm:p-8 text-white"
          >
            <button
              type="button"
              aria-label="Close"
              onClick={onClose}
              className="absolute right-4 top-4 flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-[#0A84FF]/30 cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>

            {submitted ? (
              <div className="py-8 text-center">
                <CheckCircle2 className="mx-auto h-12 w-12 text-[#5eb0ff]" strokeWidth={1.6} />
                <h2 id="ct-expert-title" className="mt-4 text-lg">Thank you!</h2>
                <p className="mt-2 text-[14px] leading-relaxed text-white/70">
                  Our growth team will reach out within one business day.
                </p>
                <div className="mt-6 flex justify-center">
                  <LiquidDyeButton label="Done" size="md" buttonWidth={148} buttonHeight={42} onClick={onClose} />
                </div>
              </div>
            ) : (
              <>
                <p className="flex items-center gap-2 text-[12px] uppercase tracking-[0.16em] text-[#8cc6ff]">
                  <PhoneCall className="h-3.5 w-3.5" /> {ask ? "Business consulting" : "Free strategy call"}
                </p>
                <h2 id="ct-expert-title" className="mt-3 pr-10 text-xl leading-snug">
                  {ask?.title || "Talk to our experts"}
                </h2>
                <p className="mt-2 text-[13.5px] leading-relaxed text-white/65">
                  {ask ? "Share your name, business and a suitable time. We reply within one business day." : "Tell us where you want to grow. We reply within one business day."}
                </p>
                <form onSubmit={onSubmit} className="mt-6 grid gap-3">
                  <input ref={firstField} name="name" required autoComplete="name" placeholder="Your name" className={field} />
                  <input name="phone" type="tel" required autoComplete="tel" placeholder="Phone / WhatsApp" className={field} />
                  <input name="email" type="email" autoComplete="email" placeholder="Email (optional)" className={field} />
                  <select name="service" defaultValue="" className={`${field} appearance-none`}>
                    <option value="" className="bg-[#0b0f17]">What do you need help with?</option>
                    {HUB_CATEGORIES.map((c) => (
                      <optgroup key={c.slug} label={c.name} className="bg-[#0b0f17]">
                        {c.services.map((sv) => (
                          <option key={sv.name} value={sv.name} className="bg-[#0b0f17]">
                            {sv.name}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                  <textarea name="message" rows={3} defaultValue={ask?.message} placeholder="A line about your business (optional)" className={`${field} resize-none`} />
                  {error && <p role="alert" className="rounded-lg border border-red-300/40 bg-red-400/10 px-3 py-2.5 text-[13.5px] text-red-200">{error}</p>}
                  <div className="mt-2 flex justify-center">
                    <LiquidDyeButton
                      type="submit"
                      loading={busy}
                      label={busy ? "Sending..." : "Request my call"}
                      size="md"
                      buttonWidth={230}
                      buttonHeight={46}
                    />
                  </div>
                </form>
              </>
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}


export function Navbar({ isRevealed, logoLanded = true, activeTab, onTabChange, onLogoClick, onToggleTheme, theme = "light" }) {
  const [isExpertModalOpen, setIsExpertModalOpen] = useState(false);
  const [ask, setAsk] = useState(null); // the form's own heading / first line (Business Consulting buttons)
  const [expertFormSubmitted, setExpertFormSubmitted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [onLightSurface, setOnLightSurface] = useState(false);
  // true while an always-dark section (space hero, About robot reveal, Branches, footer…) sits under the day / dark switch
  const [themeLocked, setThemeLocked] = useState(false);
  const [fadeColor, setFadeColor] = useState(""); // "r, g, b" of the dark section behind the top bar
  const [overScene, setOverScene] = useState(true); // a full-screen space scene is behind the top bar

  useEffect(() => {
    document.documentElement.dataset.navTone = onLightSurface ? "light" : "dark";
  }, [onLightSurface]);

  const pathname = usePathname();

  useEffect(() => {
    if (theme === "dark") {
      setOnLightSurface(false);
      return undefined;
    }
    const isInnerPage = pathname.replace(/\/+$/, "") !== "";
    if (isInnerPage) {
      const syncInner = () => {
        const darkOverride = document.documentElement.dataset.navDarkOverride === "1";
        setOnLightSurface(theme === "light" && !darkOverride);
      };
      syncInner();
      window.addEventListener("clicktots:navsurface", syncInner);
      return () => window.removeEventListener("clicktots:navsurface", syncInner);
    }
    let lastSig = "";
    let lastLight = null;
    const probeY = 40;

    const checkSurface = (force = false) => {
      const y = Math.round(getScrollY() || window.scrollY || 0);
      const shutterEl = document.querySelector("[data-shutter-light]");
      const shutterLight = shutterEl?.getAttribute("data-shutter-light") === "1";
      const branchesEl = document.getElementById("c-branches");
      const branchesPaper = branchesEl?.dataset?.branchesPaper === "1";
      const sig = `${y}|${shutterLight ? 1 : 0}|${branchesPaper ? 1 : 0}`;
      if (!force && sig === lastSig) return;
      lastSig = sig;

      let darkHit = false;
      const darkSections = document.querySelectorAll('[data-nav-surface="dark"]');
      for (let i = 0; i < darkSections.length; i++) {
        const el = darkSections[i];
        if (shutterLight && el.dataset.navSection === "about") continue;
        if (branchesPaper && el.id === "c-branches") continue;
        const r = el.getBoundingClientRect();
        if (r.top <= probeY && r.bottom >= probeY) {
          darkHit = true;
          break;
        }
      }
      if (!darkHit) {
        const testSec = document.getElementById("c-testimonials");
        if (testSec) {
          const tr = testSec.getBoundingClientRect();
          if (tr.top <= probeY && tr.bottom >= probeY) {
            const panel = testSec.querySelector(".soh-panel");
            if (panel) {
              const pr = panel.getBoundingClientRect();
              if (pr.bottom < probeY) darkHit = true;
            }
          }
        }
      }
      const nextLight = !darkHit;
      if (nextLight !== lastLight) {
        lastLight = nextLight;
        setOnLightSurface(nextLight);
      }
    };

    checkSurface(true);
    const t = setTimeout(() => checkSurface(true), 250);
    const off = onFrame(() => checkSurface(false));
    const onScroll = () => checkSurface(false);
    const onResize = () => checkSurface(true);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize, { passive: true });
    return () => {
      clearTimeout(t);
      off();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [theme, pathname]);

  // Day / dark switch lock. Sections that look the same in day mode (space hero, Houston, About robot, rocket flight, Branches,
  // the service rocket story, footer) carry data-theme-lock="dark"; theme-aware sections that sit ON TOP of one of them
  // (Work in Motion over the Branches page) carry data-theme-lock="free". Of all marked sections under the switch the one
  // that is last in the page (the one on top) decides. data-theme-scope="home" / "inner" keeps the home page (still mounted
  // under an overlay) from locking an inner page, and the other way round. data-theme-lock-except="<selector>" skips a
  // marker while that element (e.g. the light testimonial panel) covers the switch.
  useEffect(() => {
    const isInnerPage = pathname.replace(/\/+$/, "") !== "";
    const probeY = 36;
    let last = null;
    let raf = 0;
    const covers = (r, x) => r.top <= probeY && r.bottom >= probeY && r.left <= x && r.right >= x;
    const check = () => {
      raf = 0;
      const sw = document.querySelector(".ct-switch-inline");
      const sr = sw ? sw.getBoundingClientRect() : null;
      const probeX = sr && sr.width ? sr.left + sr.width / 2 : window.innerWidth - 50;
      const shutterEl = document.querySelector("[data-shutter-light]");
      const shutterLight = shutterEl?.getAttribute("data-shutter-light") === "1";
      let verdict = false;
      let scene = false;
      let fade = "";
      const marked = document.querySelectorAll("[data-theme-lock]");
      for (let i = 0; i < marked.length; i++) {
        const el = marked[i];
        const scope = el.dataset.themeScope;
        if ((scope === "home" && isInnerPage) || (scope === "inner" && !isInnerPage)) continue;
        if (shutterLight && el.dataset.navSection === "about") continue; // the light shutter is over the About reveal
        if (getComputedStyle(el).visibility === "hidden") continue;
        const r = el.getBoundingClientRect();
        if (!covers(r, probeX)) continue;
        const except = el.dataset.themeLockExcept;
        if (except) {
          let skip = false;
          document.querySelectorAll(except).forEach((x) => {
            if (!skip && covers(x.getBoundingClientRect(), probeX)) skip = true;
          });
          if (skip) continue;
        }
        verdict = el.dataset.themeLock === "dark"; // later in the page = on top = wins
        scene = el.dataset.navBar === "off";
        fade = el.dataset.navFade || "";
      }
      setOverScene(scene);
      setFadeColor(fade);
      if (verdict !== last) {
        last = verdict;
        setThemeLocked(verdict);
      }
    };
    const schedule = () => {
      if (!raf) raf = requestAnimationFrame(check);
    };
    check();
    const poll = setInterval(check, 400); // layout can change without a scroll (pinned sections, route changes); runs straight, not via rAF, so a busy page cannot delay it
    window.addEventListener("scroll", schedule, { passive: true, capture: true }); // capture: overlays scroll inside their own box
    window.addEventListener("resize", schedule, { passive: true });
    return () => {
      clearInterval(poll);
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", schedule);
    };
  }, [pathname]);

  // the menu is open: the visitor is about to pick a page, so its code starts downloading now (App.jsx)
  useEffect(() => {
    if (menuOpen) window.dispatchEvent(new Event("clicktots:warm-pages"));
  }, [menuOpen]);

  // Reset drill-down when menu closes or route changes
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  const headerRef = useRef(null);

  // Once a page is scrolled, its text fades out before it reaches the logo (index.css, "Page scrolled").
  // It stays away over the space scenes (hero, rocket flight …): those are marked data-nav-bar="off".
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const inner = pathname.replace(/\/+$/, "") !== "";
    const check = () => {
      if (!inner) return setScrolled(window.scrollY > 12);
      const pages = document.querySelectorAll("[data-entry-page]:not([data-entry-page='home'])");
      const page = pages[pages.length - 1]; // the page on top
      setScrolled(!!page && page.scrollTop > 12);
    };
    check();
    const late = setTimeout(check, 700); // the new page has replaced the old one by now
    const onScroll = (e) => { if (e.target === document || e.target?.dataset?.entryPage) check(); };
    window.addEventListener("scroll", onScroll, { passive: true, capture: true }); // pages scroll inside their own box
    return () => {
      clearTimeout(late);
      window.removeEventListener("scroll", onScroll, { capture: true });
    };
  }, [pathname]);
  // inner pages on computers: the page itself fades (its real background shows); everywhere else: a fade in the
  // colour of the section behind the top row (data-nav-fade)
  const byPage = scrolled && !overScene && !fadeColor && pathname.replace(/\/+$/, "") !== "" && typeof window !== "undefined" && window.matchMedia("(min-width: 1024px)").matches;
  const stuck = scrolled && !overScene && !byPage;
  useEffect(() => {
    if (!byPage) return undefined;
    const pages = document.querySelectorAll("[data-entry-page]:not([data-entry-page='home'])");
    const page = pages[pages.length - 1];
    page?.setAttribute("data-nav-mask", "1");
    return () => page?.removeAttribute("data-nav-mask");
  }, [byPage, pathname]);
  useEffect(() => {
    if (typeof window !== "undefined" && window.innerWidth < 1024) return undefined;
    let t = 0;
    let on = false;
    let last = getScrollY();
    const off = onFrame(() => {
      const y = getScrollY();
      if (y === last) return;
      last = y;
      if (!on) {
        on = true;
        headerRef.current?.classList.add("is-scrolling");
      }
      clearTimeout(t);
      t = setTimeout(() => {
        on = false;
        headerRef.current?.classList.remove("is-scrolling");
      }, 160);
    });
    return () => {
      clearTimeout(t);
      off();
    };
  }, []);

  useEffect(() => {
    // a button may send its own heading and first line: new CustomEvent("clicktots:talk", { detail: { title, message } })
    const open = (e) => {
      setAsk(e.detail?.title ? e.detail : null);
      setIsExpertModalOpen(true);
    };
    window.addEventListener("clicktots:talk", open);
    return () => window.removeEventListener("clicktots:talk", open);
  }, []);

  const goPath = (path, el, opts) => {
    if (el) setNavRect(el);
    setMenuOpen(false);
    navigate(path, { shutter: true, ...opts });
  };


  return (
    <>
      <header
        ref={headerRef}
        data-stuck={stuck ? "1" : undefined}
        data-tone={onLightSurface ? "light" : "dark"}
        style={fadeColor ? { "--nav-fade": fadeColor } : undefined}
        className="ct-nav fixed top-0 inset-x-0 z-[9150] pointer-events-none pt-4 sm:pt-6"
      >
        <div className="ct-container relative flex items-center justify-between gap-3">
          {/* Left: Icon-only Menu trigger + Clicktots Logo */}
          <motion.div {...drop(logoLanded, 0.08)} className="pointer-events-auto flex shrink-0 items-center gap-2.5 sm:gap-3.5">
            {/* Menu trigger before the Clicktots logo (icon-only) */}
            <button
              type="button"
              aria-label={menuOpen ? "Close navigation menu" : "Open navigation menu"}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((v) => !v)}
              className={`ct-menu-btn inline-flex h-10 w-10 items-center justify-center rounded-full border transition-all duration-200 cursor-pointer backdrop-blur-md ${
                onLightSurface
                  ? "border-[#121110]/15 bg-[#f6f3ec]/80 text-[#121110] hover:bg-white hover:border-[#121110]/30"
                  : "border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.14] hover:border-white/30"
              }`}
            >
              {menuOpen ? <X className="h-5 w-5" strokeWidth={2} /> : <Menu className="h-5 w-5" strokeWidth={2} />}
            </button>

            <a
              href="#"
              onClick={onLogoClick ? (e) => { e.preventDefault(); onLogoClick(); } : undefined}
              className="group flex items-center transition-transform duration-300 hover:scale-[1.03] active:scale-[0.98]"
              title="Clicktots Technologies"
            >
              <img
                id="nav-logo-img"
                src={onLightSurface ? "/assets/clicktots-logo.webp" : "/assets/clicktots-logo-dark.webp"}
                alt="Clicktots Technologies"
                width={150}
                height={50}
                decoding="sync"
                className={`h-11 sm:h-12 lg:h-11 xl:h-13 w-auto object-contain ${
                  onLightSurface
                    ? "lg:drop-shadow-[0_2px_10px_rgba(18,17,16,0.12)]"
                    : "lg:drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)]"
                }`}
              />
            </a>
          </motion.div>

          {/* Right: OrbitalButton CTA + Theme Toggle */}
          <motion.div {...drop(isRevealed, 0.24)} className="pointer-events-auto flex shrink-0 items-center gap-3 xl:gap-4">
            <div className="hidden sm:inline-flex items-center">
              <OrbitalButton
                wrapClassName="orbit-wrap--nav"
                onClick={() => setIsExpertModalOpen(true)}
              >
                Talk to Our Experts
              </OrbitalButton>
            </div>
            <ThemeButton theme={theme} onToggle={onToggleTheme} locked={themeLocked} className="ct-switch-inline" />
          </motion.div>
        </div>

      </header>

      {/* Animated side navigation drawer (day / night aware) */}
      <SideNav
        open={menuOpen}
        onClose={() => setMenuOpen(false)}
        theme={theme}
        onToggleTheme={onToggleTheme}
        activeTab={activeTab}
        categories={HUB_CATEGORIES}
        onSelectTab={(id, el) => {
          if (el) setNavRect(el);
          setMenuOpen(false);
          onTabChange?.(id);
        }}
        onOpenPath={goPath}
        onTalk={() => {
          setMenuOpen(false);
          setIsExpertModalOpen(true);
        }}
      />

      <ExpertModal
        open={isExpertModalOpen}
        ask={ask}
        submitted={expertFormSubmitted}
        onSubmitted={() => setExpertFormSubmitted(true)}
        onClose={() => {
          setIsExpertModalOpen(false);
          setTimeout(() => setExpertFormSubmitted(false), 300);
        }}
      />
    </>
  );
}

export default Navbar;