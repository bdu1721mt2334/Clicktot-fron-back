// Purpose: The one site-wide day / dark mode toggle (lives in the navbar row on every page).
// On the home page some sections are always dark (space hero, Houston, About robot reveal, rocket flight, Branches map,
// footer…), where day mode makes no sense. Navbar.jsx passes `locked` while one of those sections sits under the switch:
//   • the switch only drops to 50% opacity – never hidden, never blurred (its frosted glass is switched off while locked)
//   • hover / tap / keyboard focus shows a small white chip: "NOT AVAILABLE HERE"
// When the visitor scrolls out of such a section into one where the switch works again, a small blue notice
// ("Day mode available") slides out from under the switch for ~3s and the switch gives a soft pulse – it never blocks
// clicks or moves anything on the page.
// Self-contained: every style this file needs is injected once by ensureStyles(), so copying this one file is enough.
import { remCss } from "@/lib/pxToRem";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { motion, AnimatePresence } from "motion/react";
import { Sun, Moon } from "lucide-react";

const DROP_EASE = [0.22, 1, 0.36, 1];
export const LOCKED_HINT = "Not available here";
const LOCKED_OPACITY = 0.5;
const TOUCH_HINT_MS = 1800;
const READY_SHOW_MS = 3200; // how long the "available" notice stays
const READY_COOLDOWN_MS = 2500; // only stops flicker when stopping right on a section edge

/* ───────────── styles (injected once, so this file works on its own) ───────────── */
const STYLE_ID = "ct-switch-lock-styles";
const CSS = remCss(`
/* locked: 50% opacity only – the frosted glass (backdrop blur) is turned off so nothing looks blurred */
.ct-switch.is-locked,
html[data-nav-tone] .ct-switch.is-locked {
  cursor: not-allowed;
  -webkit-backdrop-filter: none !important;
  backdrop-filter: none !important;
  box-shadow: none !important;
}
html[data-nav-tone="dark"] .ct-switch.is-locked,
.ct-switch.is-locked { background: rgb(22, 24, 30); }
html[data-nav-tone="light"] .ct-switch.is-locked { background: rgb(246, 243, 236); }
.ct-switch.is-locked:hover .ct-switch-ico:not(.is-on) { color: inherit; }

/* unlocked again: two soft ring pulses + the inactive icon nudges ("try me") */
.ct-switch.is-ready { animation: ct-sw-ring 1.1s cubic-bezier(0.33, 1, 0.68, 1) 2; }
.ct-switch.is-ready .ct-switch-ico:not(.is-on) svg { animation: ct-sw-nudge 0.9s ease-in-out 2; }
@keyframes ct-sw-ring {
  0%   { box-shadow: 0 0 0 0 rgba(10, 132, 255, 0.6); }
  100% { box-shadow: 0 0 0 11px rgba(10, 132, 255, 0); }
}
@keyframes ct-sw-nudge {
  0%, 100% { transform: scale(1) rotate(0); }
  35% { transform: scale(1.3) rotate(-14deg); }
  70% { transform: scale(1.1) rotate(10deg); }
}

/* "Day / Dark mode available" notice */
.ct-ready-pop {
  position: fixed;
  z-index: 9999;
  pointer-events: none;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px 12px 10px;
  border-radius: 14px;
  color: #fff;
  font-family: inherit;
  background: linear-gradient(135deg, #2b95ff 0%, #0a6cff 55%, #0050d4 100%);
  box-shadow: 0 18px 36px -14px rgba(0, 72, 200, 0.75), inset 0 1px 0 rgba(255, 255, 255, 0.3);
  transform-origin: top right;
  overflow: hidden;
}
.ct-ready-caret { /* small arrow pointing up at the switch */
  position: fixed;
  z-index: 9999;
  pointer-events: none;
  width: 12px;
  height: 12px;
  background: #2b8dff;
  border-radius: 2px;
  transform: rotate(45deg);
}
.ct-ready-pop::after { /* one light sweep across the notice as it lands */
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(105deg, transparent 30%, rgba(255, 255, 255, 0.35) 50%, transparent 70%);
  transform: translateX(-120%);
  animation: ct-ready-shine 1s 0.25s ease-out forwards;
}
@keyframes ct-ready-shine { to { transform: translateX(120%); } }
.ct-ready-ico {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 30px;
  height: 30px;
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.18);
  box-shadow: 0 0 0 4px rgba(255, 255, 255, 0.08);
}
.ct-ready-ico svg { width: 16px; height: 16px; color: #ffe27a; }
.ct-ready-txt { display: flex; flex-direction: column; gap: 2px; line-height: 1.2; white-space: nowrap; }
.ct-ready-txt strong { font-size: 12.5px; font-weight: 700; letter-spacing: 0.01em; }
.ct-ready-txt small { font-size: 11px; font-weight: 500; color: rgba(255, 255, 255, 0.8); }
.ct-ready-bar { /* time left before the notice closes */
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 5px;
  height: 2px;
  border-radius: 2px;
  background: rgba(255, 255, 255, 0.85);
  transform-origin: left center;
  animation: ct-ready-bar var(--ct-ready-ms, 3200ms) linear forwards;
}
@keyframes ct-ready-bar { from { transform: scaleX(1); } to { transform: scaleX(0); } }

@media (max-width: 767px) {
  .ct-ready-pop { gap: 6px; padding: 6px 10px 8px 6px; border-radius: 10px; }
  .ct-ready-ico { width: 22px; height: 22px; box-shadow: none; }
  .ct-ready-ico svg { width: 12px; height: 12px; }
  .ct-ready-txt { gap: 0; }
  .ct-ready-txt strong { font-size: 10.5px; }
  .ct-ready-txt small { font-size: 9px; }
  .ct-ready-bar { left: 8px; right: 8px; bottom: 3px; }
}

@media (prefers-reduced-motion: reduce) {
  .ct-switch.is-ready,
  .ct-switch.is-ready .ct-switch-ico:not(.is-on) svg,
  .ct-ready-pop::after { animation: none; }
}
`);
function ensureStyles() {
  if (typeof document === "undefined" || document.getElementById(STYLE_ID)) return;
  const el = document.createElement("style");
  el.id = STYLE_ID;
  el.textContent = CSS;
  document.head.appendChild(el);
}

/* ───────────── the white "NOT AVAILABLE HERE" chip (same look as the Career "Apply →" chip) ───────────── */
function LockChip({ pos }) {
  if (!pos || typeof document === "undefined") return null;
  return createPortal(
    <span
      role="status"
      style={{
        position: "fixed",
        top: pos.y,
        right: pos.right,
        zIndex: 9999,
        pointerEvents: "none",
        padding: "7px 12px",
        borderRadius: 999,
        background: "#FFFFFF",
        color: "#0074FF",
        border: "1px solid rgba(10, 20, 35, 0.12)",
        fontSize: 10,
        fontWeight: 700,
        letterSpacing: "0.08em",
        textTransform: "uppercase",
        whiteSpace: "nowrap",
        boxShadow: "0 10px 24px -8px rgba(5, 12, 30, 0.55), 0 1px 2px rgba(5, 12, 30, 0.2)",
      }}
    >
      {LOCKED_HINT}
    </span>,
    document.body
  );
}

/* ───────────── the blue "available" notice ───────────── */
function ReadyNotice({ pos, isDark }) {
  if (typeof document === "undefined") return null;
  const Icon = isDark ? Sun : Moon;
  return createPortal(
    <AnimatePresence>
      {pos && (
        <motion.div key="ct-ready" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.22 } }}>
          <motion.span
            className="ct-ready-caret"
            aria-hidden="true"
            style={{ top: pos.y - 5, left: pos.caretX - 6 }}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, ease: DROP_EASE }}
          />
          <motion.div
            role="status"
            aria-live="polite"
            className="ct-ready-pop"
            style={{ top: pos.y, right: pos.right, "--ct-ready-ms": `${READY_SHOW_MS}ms` }}
            initial={{ opacity: 0, y: -12, scale: 0.86, clipPath: "inset(0 0 100% 0 round 14px)" }}
            animate={{ opacity: 1, y: 0, scale: 1, clipPath: "inset(0 0 0% 0 round 14px)" }}
            exit={{ opacity: 0, y: -6, scale: 0.94 }}
            transition={{ type: "spring", stiffness: 380, damping: 28 }}
          >
            <motion.span
              className="ct-ready-ico"
              aria-hidden="true"
              initial={{ rotate: -140, scale: 0.3 }}
              animate={{ rotate: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 260, damping: 13, delay: 0.1 }}
            >
              <Icon strokeWidth={2.2} />
            </motion.span>
            <motion.span
              className="ct-ready-txt"
              initial={{ opacity: 0, x: 8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.35, delay: 0.16, ease: DROP_EASE }}
            >
              <strong>{isDark ? "Day mode available" : "Dark mode available"}</strong>
              <small>Tap the switch to try it</small>
            </motion.span>
            <span className="ct-ready-bar" aria-hidden="true" />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}

/** The day / dark switch: a pill with a sun and a moon; a round knob slides under the active one.
    Its glass follows the navbar's tone (html[data-nav-tone], set by Navbar.jsx). Every click switches at once –
    except while `locked` (an always-dark section is under it): then it is at 50% opacity and does nothing. */
export function ThemeButton({ theme, onToggle, locked = false, className = "" }) {
  const isDark = theme === "dark";
  const btnRef = useRef(null);
  const hideT = useRef(0);
  const readyT = useRef(0);
  const mounted = useRef(false);
  const wasLocked = useRef(locked);
  const lockedPath = useRef(typeof window !== "undefined" ? window.location.pathname : "");
  const lastReady = useRef(-Infinity);
  const [chip, setChip] = useState(null); // { y, right } in viewport px
  const [ready, setReady] = useState(null); // { y, right, caretX } or null
  const [pulse, setPulse] = useState(false);

  useEffect(() => {
    ensureStyles();
    mounted.current = true;
    return () => {
      clearTimeout(hideT.current);
      clearTimeout(readyT.current);
    };
  }, []);

  const dismissReady = () => {
    clearTimeout(readyT.current);
    setReady(null);
    setPulse(false);
  };

  // locked ⇄ unlocked
  useEffect(() => {
    const prev = wasLocked.current;
    wasLocked.current = locked;
    if (locked) {
      lockedPath.current = window.location.pathname;
      dismissReady(); // back in an always-dark section: the notice goes at once
      return;
    }
    setChip(null); // the "not available" chip goes at once
    if (!prev) return; // was never locked → nothing to announce
    if (lockedPath.current !== window.location.pathname) return; // a page change, not a scroll into a section
    const now = performance.now();
    if (now - lastReady.current < READY_COOLDOWN_MS) return;
    const r = btnRef.current?.getBoundingClientRect();
    if (!r || !r.width) return; // switch not on screen
    lastReady.current = now;
    setReady({
      y: r.bottom + 12,
      right: Math.max(8, window.innerWidth - r.right),
      caretX: r.left + r.width / 2,
    });
    setPulse(true);
    clearTimeout(readyT.current);
    readyT.current = setTimeout(dismissReady, READY_SHOW_MS);
  }, [locked]);

  const at = (x, y) => setChip({ y: y + 18, right: Math.max(8, window.innerWidth - x - 4) });
  const underButton = () => {
    const r = btnRef.current?.getBoundingClientRect();
    if (!r) return;
    setChip({ y: r.bottom + 10, right: Math.max(8, window.innerWidth - r.right) });
  };
  const flashHint = () => {
    underButton();
    clearTimeout(hideT.current);
    hideT.current = setTimeout(() => setChip(null), TOUCH_HINT_MS);
  };

  const onPointerEnter = (e) => {
    if (locked && e.pointerType === "mouse") at(e.clientX, e.clientY);
  };
  const onPointerMove = (e) => {
    if (locked && e.pointerType === "mouse") at(e.clientX, e.clientY);
  };
  const onPointerLeave = () => {
    clearTimeout(hideT.current);
    setChip(null);
  };
  const onPointerDown = (e) => {
    if (locked && e.pointerType !== "mouse") flashHint(); // finger / pen: show the chip for a moment
  };
  const click = (e) => {
    if (locked) {
      e.preventDefault();
      if (e.detail === 0) flashHint(); // keyboard activation
      return;
    }
    dismissReady(); // they found it – the notice can go
    onToggle?.(e);
  };

  return (
    <>
      <motion.button
        ref={btnRef}
        type="button"
        role="switch"
        aria-checked={isDark}
        aria-disabled={locked || undefined}
        onClick={click}
        onPointerEnter={onPointerEnter}
        onPointerMove={onPointerMove}
        onPointerLeave={onPointerLeave}
        onPointerDown={onPointerDown}
        onFocus={() => locked && underButton()}
        onBlur={onPointerLeave}
        initial={{ opacity: 0, y: -36 }}
        animate={{ opacity: locked ? LOCKED_OPACITY : 1, y: 0 }}
        transition={{
          y: { duration: 0.68, delay: 0.54, ease: DROP_EASE },
          opacity: mounted.current ? { duration: 0.3 } : { duration: 0.68, delay: 0.54, ease: DROP_EASE },
        }}
        // inline too, so the switch is never blurred while locked even if the injected styles are overridden
        style={locked ? { backdropFilter: "none", WebkitBackdropFilter: "none" } : undefined}
        data-site-toggle=""
        aria-label={
          locked
            ? "Day mode is not available in this section"
            : isDark
              ? "Dark mode on – switch to day mode"
              : "Day mode on – switch to dark mode"
        }
        title={locked ? undefined : isDark ? "Switch to Day Mode" : "Switch to Dark Mode"}
        className={`ct-switch ${isDark ? "is-dark" : "is-light"}${locked ? " is-locked" : ""}${pulse ? " is-ready" : ""} ${className}`}
      >
        <span className="ct-switch-knob" aria-hidden="true" />
        <span className={`ct-switch-ico${isDark ? "" : " is-on"}`} aria-hidden="true">
          <Sun strokeWidth={2} />
        </span>
        <span className={`ct-switch-ico${isDark ? " is-on" : ""}`} aria-hidden="true">
          <Moon strokeWidth={2} />
        </span>
      </motion.button>
      <LockChip pos={locked ? chip : null} />
      <ReadyNotice pos={locked ? null : ready} isDark={isDark} />
    </>
  );
}

/** Phones / tablets: the fixed button beside the menu icon (hidden on desktop, where the navbar holds it). */
export default function SiteThemeToggle({ theme, onToggle, locked = false }) {
  return (
    <div className="ct-site-theme-wrap fixed right-16 top-[18px] sm:right-[76px] sm:top-[26px] z-[9200] lg:hidden">
      <ThemeButton theme={theme} onToggle={onToggle} locked={locked} />
    </div>
  );
}
