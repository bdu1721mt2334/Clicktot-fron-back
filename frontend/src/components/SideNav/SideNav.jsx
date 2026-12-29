import { PHONE_STILL } from "@/lib/perf";
// Purpose: The animated side navigation drawer opened by the menu icon. Day / night aware (follows the site theme),
// with a circular reveal from the menu button, staggered numbered links, a drill-down Services panel and a
// built-in day/night switch.
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Moon, Sun, X } from "lucide-react";
import { LiquidDyeButton } from "@/components/LiquidDyeButton/LiquidDyeButtonLazy";
import { SHOW_CASE_STUDY } from "@/lib/siteFlags";
import "./SideNav.css";

const EASE = [0.22, 1, 0.36, 1];

export const SIDE_NAV_ITEMS = [
  { id: "home", label: "Home", hint: "Back to launch" },
  { id: "about", label: "About", hint: "Inside our AI engine" },
  { id: "services", label: "Services", hint: "5 mission paths", hasSub: true },
  { id: "clients", label: "Clients", hint: "Brands that trust us" },
  ...(SHOW_CASE_STUDY ? [{ id: "casestudy", label: "Case Study", hint: "Results, in detail" }] : []), // hidden for now (lib/siteFlags.js)
  { id: "blogs", label: "Blogs", hint: "Insights and ideas" },
  { id: "career", label: "Career", hint: "Join the crew" },
  { id: "contact", label: "Contact", hint: "Open a launch window" }
];


// the drawer opens as a circle growing out of the menu button (top-left corner)
const panelVariants = {
  hidden: { clipPath: "circle(0px at 42px 42px)", x: -24, opacity: 0.4 },
  show: {
    clipPath: "circle(160vmax at 42px 42px)",
    x: 0,
    opacity: 1,
    transition: { duration: 0.75, ease: EASE },
  },
  exit: {
    clipPath: "circle(0px at 42px 42px)",
    x: -16,
    opacity: 0,
    transition: { duration: 0.42, ease: [0.55, 0, 0.8, 0.3] },
  },
};

const rowVariants = {
  hidden: { opacity: 0, x: -28, filter: "blur(6px)" },
  show: (i) => ({
    opacity: 1,
    x: 0,
    filter: "blur(0px)",
    transition: { delay: 0.28 + i * 0.055, duration: 0.55, ease: EASE },
  }),
  exit: { opacity: 0, x: -14, transition: { duration: 0.15 } },
};

const levelVariants = {
  enter: (dir) => ({ opacity: 0, x: dir * 34 }),
  center: { opacity: 1, x: 0, transition: { duration: 0.32, ease: EASE } },
  leave: (dir) => ({ opacity: 0, x: dir * -34, transition: { duration: 0.18 } }),
};

export function SideNav({
  open,
  onClose,
  theme = "light",
  activeTab,
  categories = [],
  onSelectTab,
  onOpenPath,
  onTalk,
  onToggleTheme,
}) {
  const [level, setLevel] = useState("root"); // "root" | "services" | "category"
  const [catSlug, setCatSlug] = useState(null);
  const [dir, setDir] = useState(1);
  const dark = theme === "dark";
  const activeCat = categories.find((c) => c.slug === catSlug) || null;

  // reset the drill-down once the drawer has closed
  useEffect(() => {
    if (open) return undefined;
    if (PHONE_STILL) {
      setLevel("root");
      setCatSlug(null);
      return undefined;
    }
    const t = setTimeout(() => {
      setLevel("root");
      setCatSlug(null);
    }, 450);
    return () => clearTimeout(t);
  }, [open]);

  const goBack = () => {
    setDir(-1);
    if (level === "category") {
      setLevel("services");
      setCatSlug(null);
    } else setLevel("root");
  };

  // Escape steps back one level, then closes
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      if (level !== "root") goBack();
      else onClose();
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, level]);

  if (typeof document === "undefined") return null;

  const title = level === "services" ? "Services" : activeCat?.name || "Services";

  // A closing backdrop must not receive the first swipe on the new page.
  if (PHONE_STILL && !open) return null;
  return createPortal(
    <MotionConfig reducedMotion="user">
      <AnimatePresence>
        {open && (
          <div className="sn-root" data-sn-theme={dark ? "dark" : "light"} data-lenis-prevent>
            <motion.div
              className="sn-backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.35 } }}
              exit={{ opacity: 0, transition: { duration: 0.3 } }}
              onClick={onClose}
            />

            <motion.nav
              className="sn-panel"
              aria-label="Site navigation"
              variants={panelVariants}
              initial="hidden"
              animate="show"
              exit="exit"
            >
              {/* living background: drifting aurora, stars (night) and a slow orbit */}
              <div className="sn-bg" aria-hidden="true">
                <i className="sn-blob sn-blob-a" />
                <i className="sn-blob sn-blob-b" />
                <i className="sn-blob sn-blob-c" />
                <i className="sn-stars" />
                <i className="sn-grid" />
              </div>

              {/* header: logo (or back button) · day / night switch · close */}
              <div className="sn-head">
                {level === "root" ? (
                  <img
                    className="sn-logo"
                    src={dark ? "/assets/clicktots-logo-dark.webp" : "/assets/clicktots-logo.webp"}
                    alt="Clicktots Technologies"
                    width={150}
                    height={50}
                    decoding="async"
                  />
                ) : (
                  <button type="button" className="sn-back" onClick={goBack}>
                    <ChevronLeft size={14} />
                    <span>{level === "category" ? "Services" : "Menu"}</span>
                  </button>
                )}
                <button
                  type="button"
                  role="switch"
                  aria-checked={dark}
                  className={`sn-switch${dark ? " is-dark" : ""}`}
                  aria-label={dark ? "Dark mode on – switch to day mode" : "Day mode on – switch to dark mode"}
                  title={dark ? "Switch to Day Mode" : "Switch to Dark Mode"}
                  onClick={(e) => onToggleTheme?.(e)}
                >
                  <span className="sn-switch-knob" aria-hidden="true" />
                  <span className={`sn-switch-ico${dark ? "" : " is-on"}`} aria-hidden="true">
                    <Sun size={13} strokeWidth={2} />
                  </span>
                  <span className={`sn-switch-ico${dark ? " is-on" : ""}`} aria-hidden="true">
                    <Moon size={13} strokeWidth={2} />
                  </span>
                </button>
                <button type="button" className="sn-close" aria-label="Close navigation menu" onClick={onClose}>
                  <X size={16} strokeWidth={2.2} />
                </button>
              </div>

              {level !== "root" && (
                <div className="sn-title-wrap">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.h2
                      key={title}
                      className="sn-title"
                      initial={{ opacity: 0, y: 14 }}
                      animate={{ opacity: 1, y: 0, transition: { duration: 0.35, ease: EASE } }}
                      exit={{ opacity: 0, y: -10, transition: { duration: 0.12 } }}
                    >
                      {title}
                    </motion.h2>
                  </AnimatePresence>
                </div>
              )}

              {/* body */}
              <div className="sn-body">
                <AnimatePresence mode="wait" initial={false} custom={dir}>
                  {level === "root" && (
                    <motion.ul
                      key="root"
                      className="sn-list"
                      custom={dir}
                      variants={levelVariants}
                      initial="enter"
                      animate="center"
                      exit="leave"
                    >
                      {SIDE_NAV_ITEMS.map((item, i) => {
                        const active = (activeTab || "home") === item.id;
                        return (
                          <motion.li key={item.id} custom={i} variants={rowVariants} initial="hidden" animate="show" exit="exit">
                            <button
                              type="button"
                              data-warm={item.id}
                              className={`sn-link${active ? " is-active" : ""}`}
                              onClick={(e) => {
                                if (item.hasSub) {
                                  setDir(1);
                                  setLevel("services");
                                  return;
                                }
                                onSelectTab?.(item.id, e.currentTarget);
                              }}
                            >
                              <span className="sn-label">
                                <span className="sn-label-main">{item.label}</span>
                                <span className="sn-label-hint">{item.hint}</span>
                              </span>
                              <span className={`sn-arrow${item.hasSub ? " is-sub" : ""}`} aria-hidden="true">
                                {item.hasSub ? <ChevronRight size={18} /> : <ArrowUpRight size={18} />}
                              </span>
                            </button>
                          </motion.li>
                        );
                      })}
                    </motion.ul>
                  )}

                  {level === "services" && (
                    <motion.ul
                      key="services"
                      className="sn-list"
                      custom={dir}
                      variants={levelVariants}
                      initial="enter"
                      animate="center"
                      exit="leave"
                    >
                      {categories.map((cat, i) => (
                        <motion.li key={cat.slug} custom={i - 3} variants={rowVariants} initial="hidden" animate="show">
                          <button
                            type="button"
                            className="sn-link sn-link--cat"
                            style={{ "--cat": cat.color || "#0A84FF" }}
                            onClick={() => {
                              setDir(1);
                              setCatSlug(cat.slug);
                              setLevel("category");
                            }}
                          >
                            <span className="sn-label">
                              <span className="sn-label-main">{cat.name}</span>
                              <span className="sn-label-hint">
                                {cat.services.length} {cat.services.length === 1 ? "service" : "services"}
                              </span>
                            </span>
                            <span className="sn-arrow is-sub" aria-hidden="true">
                              <ChevronRight size={18} />
                            </span>
                          </button>
                        </motion.li>
                      ))}
                      <motion.li custom={categories.length - 2} variants={rowVariants} initial="hidden" animate="show">
                        <button
                          type="button"
                          data-warm="hub" className="sn-link sn-link--all"
                          onClick={(e) => onOpenPath?.("/service", e.currentTarget, { state: { hubCat: "all" } })}
                        >
                          <span className="sn-label">
                            <span className="sn-label-main">View all services</span>
                          </span>
                          <span className="sn-arrow" aria-hidden="true">
                            <ArrowUpRight size={18} />
                          </span>
                        </button>
                      </motion.li>
                    </motion.ul>
                  )}

                  {level === "category" && activeCat && (
                    <motion.ul
                      key={`cat-${activeCat.slug}`}
                      className="sn-list"
                      custom={dir}
                      variants={levelVariants}
                      initial="enter"
                      animate="center"
                      exit="leave"
                    >
                      {activeCat.services.map((svc, i) => (
                        <motion.li key={svc.slug} custom={i - 3} variants={rowVariants} initial="hidden" animate="show">
                          <button
                            type="button"
                            data-warm="service" className="sn-link sn-link--svc"
                            style={{ "--cat": activeCat.color || "#0A84FF" }}
                            onClick={(e) => onOpenPath?.(svc.path, e.currentTarget)}
                          >
                            <span className="sn-label">
                              <span className="sn-label-main">{svc.name}</span>
                              {svc.desc && <span className="sn-label-hint">{svc.desc}</span>}
                            </span>
                            <span className="sn-arrow" aria-hidden="true">
                              <ArrowUpRight size={18} />
                            </span>
                          </button>
                        </motion.li>
                      ))}
                      <motion.li custom={activeCat.services.length - 2} variants={rowVariants} initial="hidden" animate="show">
                        <button
                          type="button"
                          data-warm="hub" className="sn-link sn-link--all"
                          onClick={(e) => onOpenPath?.("/service", e.currentTarget, { state: { hubCat: activeCat.slug } })}
                        >
                          <span className="sn-label">
                            <span className="sn-label-main">Explore all {activeCat.name}</span>
                          </span>
                          <span className="sn-arrow" aria-hidden="true">
                            <ArrowUpRight size={18} />
                          </span>
                        </button>
                      </motion.li>
                    </motion.ul>
                  )}
                </AnimatePresence>
              </div>

              {/* footer: day / night switch + CTA */}
              <motion.div
                className="sn-foot"
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0, transition: { delay: 0.7, duration: 0.5, ease: EASE } }}
              >
                <div className="sn-cta">
                  <LiquidDyeButton label="Talk to Our Experts" size="sm" buttonWidth={window.innerWidth <= 640 ? Math.max(180, Math.round(window.innerWidth / 2)) - 24 : 196} buttonHeight={38} onClick={onTalk} />
                </div>
                <p className="sn-tag">Born in Chennai · powered by autonomous AI</p>
              </motion.div>
            </motion.nav>
          </div>
        )}
      </AnimatePresence>
    </MotionConfig>,
    document.body
  );
}

export default SideNav;
