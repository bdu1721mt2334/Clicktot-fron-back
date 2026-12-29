// Purpose: The Clients page (/clients), in place of the old Projects page. Same opening animation, background, breadcrumb and
//   footer as the other pages. Each box shows only the logo; hover (or tap) fills it with the company's colour and shows
//   the name, one short line and a small logo in the corner. The clients themselves are in src/lib/clients.js.
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import PageReveal from "@/components/PageReveal/PageReveal";
import { Z_BASE, Z_OPENING, Z_LEAVING } from "@/lib/pageReveal";
import { useShutterStage } from "@/hooks/useShutterStage";
import { useOverlayScroll } from "@/hooks/useOverlayScroll";
import useSiteTheme from "@/hooks/useSiteTheme";
import PageBackground from "@/components/PageBackground/PageBackground";
import PageCrumbs, { HOME, CRUMB, goTab } from "@/components/PageCrumbs/PageCrumbs";
import Footer from "@/components/Footer/Footer";
import { navigate, setNavRect } from "@/lib/router";
import { CLIENTS, clientLogo, retryLogo } from "@/lib/clients";
import "./clients.css";

const TOUCH = typeof window !== "undefined" && window.matchMedia("(hover: none)").matches;

// the last box ("Your brand here") fills what is left of its row
const lastSpan = (columns) => columns - (CLIENTS.length % columns);

function ClientCard({ client, dark, on, onOpen, onClose }) {
  const ref = useRef(null);
  const touch = useRef(false);
  const src = clientLogo(client, dark);
  // the colour opens from the point where the pointer comes in
  const from = (e) => {
    const r = ref.current.getBoundingClientRect();
    ref.current.style.setProperty("--x", `${Math.min(r.width, Math.max(0, e.clientX - r.left))}px`);
    ref.current.style.setProperty("--y", `${Math.min(r.height, Math.max(0, e.clientY - r.top))}px`);
  };
  return (
    <li>
      <button
        ref={ref}
        type="button"
        className={`cl-card${on ? " is-on" : ""}`}
        style={{ "--c1": client.c1, "--c2": client.c2, "--k": client.k }}
        aria-expanded={on}
        aria-label={`${client.name}. ${client.text}`}
        onPointerEnter={(e) => { if (e.pointerType === "mouse") { from(e); onOpen(); } }}
        onPointerLeave={(e) => { if (e.pointerType === "mouse") { from(e); onClose(); } }}
        onPointerDown={(e) => { touch.current = e.pointerType !== "mouse"; }}
        onClick={(e) => {
          if (!touch.current && e.detail) return; // a mouse only hovers; touch and keyboard open and close
          if (e.detail) from(e);
          touch.current = false;
          if (on) onClose();
          else onOpen();
        }}
        onBlur={onClose}
      >
        <span className="cl-logo"><img src={src} onError={retryLogo} width={client.w} height={client.h} alt="" loading="lazy" decoding="async" draggable={false} /></span>
        <span className="cl-info">
          <span className="cl-name">{client.name}</span>
          <span className="cl-text">{client.text}</span>
          <span className="cl-mini"><img src={src} onError={retryLogo} width={client.w} height={client.h} alt="" loading="lazy" decoding="async" draggable={false} /></span>
        </span>
      </button>
    </li>
  );
}

function ClientsContent({ onClose }) {
  const scrollRef = useRef(null);
  const contentRef = useRef(null);
  useOverlayScroll(scrollRef, contentRef);
  const [theme] = useSiteTheme();
  const dark = theme === "dark";
  const [open, setOpen] = useState(null);

  useEffect(() => {
    const onKey = (e) => e.key === "Escape" && setOpen(null);
    const onDown = (e) => { if (!e.target.closest?.(".cl-card")) setOpen(null); };
    window.addEventListener("keydown", onKey);
    window.addEventListener("pointerdown", onDown);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("pointerdown", onDown);
    };
  }, []);

  return (
    <div className={`absolute inset-0 transition-colors duration-300 ${dark ? "text-white" : "text-[#121110]"}`}>
      <PageBackground theme={theme} scrollRef={scrollRef} />
      <div ref={scrollRef} data-entry-page="clients" data-lenis-prevent className="absolute inset-0 overflow-x-hidden overflow-y-auto overscroll-contain">
        <div ref={contentRef}>
          <PageCrumbs items={[HOME, CRUMB.clients]} />
          <main className="cl-page ct-container" data-dark={dark ? "1" : "0"}>
            <h1 className="ct-h1 font-display font-semibold tracking-tight">Our Clients</h1>
            <p className="cl-lead ct-lead">
              From food and fashion to education, travel and healthcare, these are the brands that trust Clicktots with their digital presence.
            </p>
            <p className="cl-hint">{TOUCH ? "Tap" : "Hover over"} a logo to see the company and what they do.</p>
            <ul className="cl-grid" style={{ "--end5": lastSpan(5), "--end4": lastSpan(4), "--end2": lastSpan(2) }}>
              {CLIENTS.map((c) => (
                <ClientCard
                  key={c.slug}
                  client={c}
                  dark={dark}
                  on={open === c.slug}
                  onOpen={() => setOpen(c.slug)}
                  onClose={() => setOpen((o) => (o === c.slug ? null : o))}
                />
              ))}
              <li className="cl-last">
                <button type="button" className="cl-cta" onClick={(e) => { setNavRect(e.currentTarget); goTab("contact"); }}>
                  <span className="cl-name">Your brand here</span>
                  <span className="cl-text">Talk to our experts</span>
                </button>
              </li>
            </ul>
          </main>
          <Footer standalone onHome={onClose} onNavigate={(path) => navigate(path)} />
        </div>
      </div>
    </div>
  );
}

export default function ClientsOverlay({ open, onClose }) {
  const { contentOn, mounted, stage, handleBarDone } = useShutterStage(open, 0, onClose);
  if (typeof document === "undefined" || !mounted) return null;

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Our Clients" className="fixed inset-0" style={{ zIndex: stage === "opening" ? Z_OPENING : stage === "handoff" ? Z_LEAVING : Z_BASE }}>
      <PageReveal stage={stage} onDone={handleBarDone}>
        {contentOn && (
          <div className="absolute inset-0">
            <ClientsContent onClose={onClose} />
          </div>
        )}
      </PageReveal>
    </div>,
    document.body
  );
}
