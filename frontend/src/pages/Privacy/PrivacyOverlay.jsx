// Purpose: The Privacy Policy overlay (/privacy-policy). Same transition, background, breadcrumbs and footer as Contact.
import { useEffect, useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";
import PageReveal from "@/components/PageReveal/PageReveal";
import { Z_BASE, Z_OPENING, Z_LEAVING } from "@/lib/pageReveal";
import { useShutterStage } from "@/hooks/useShutterStage";
import { PHONE_STILL } from "@/lib/perf";
import { attachMobileFade, attachTextFade } from "@/hooks/useTextFade";
import useSiteTheme from "@/hooks/useSiteTheme";
import PageBackground from "@/components/PageBackground/PageBackground";
import PageCrumbs, { HOME } from "@/components/PageCrumbs/PageCrumbs";
import Footer from "@/components/Footer/Footer";
import { navigate } from "@/lib/router";
import PrivacyPage from "./PrivacyPage";

const useEntryEffect = PHONE_STILL ? useLayoutEffect : useEffect;

function PrivacyContent({ onClose }) {
  const scrollRef = useRef(null);
  const [theme] = useSiteTheme();

  // text fades in as it comes into view
  useEntryEffect(() => PHONE_STILL ? attachMobileFade(scrollRef.current) : attachTextFade(scrollRef.current, { skipVisible: false }), []);

  // Native scrolling (no smoothing). The footer is position:fixed, so pass its wheel on to the page.
  useEffect(() => {
    const el = scrollRef.current;
    const onWheel = (e) => {
      if (e.target.closest?.(".ft")) el.scrollTop += e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY;
    };
    el.addEventListener("wheel", onWheel, { passive: true });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  return (
    <div className={`absolute inset-0 transition-colors duration-300 ${theme === "dark" ? "text-white" : "text-[#121110]"}`}>
      <PageBackground theme={theme} scrollRef={scrollRef} />
      <div ref={scrollRef} data-entry-page="privacy" data-lenis-prevent className="absolute inset-0 overflow-x-hidden overflow-y-auto overscroll-none">
        <PageCrumbs items={[HOME, { label: "Privacy Policy" }]} />
        <div>
          <PrivacyPage />
          <Footer standalone onHome={onClose} onNavigate={(path) => navigate(path)} />
        </div>
      </div>
    </div>
  );
}

export default function PrivacyOverlay({ open, onClose }) {
  const { contentOn, mounted, stage, handleBarDone } = useShutterStage(open, 0, onClose);
  if (typeof document === "undefined" || !mounted) return null;

  return createPortal(
    <div role="dialog" aria-modal="true" aria-label="Privacy Policy" className="fixed inset-0" style={{ zIndex: stage === "opening" ? Z_OPENING : stage === "handoff" ? Z_LEAVING : Z_BASE }}>
      <PageReveal stage={stage} onDone={handleBarDone}>
        {contentOn && (
          <div className="absolute inset-0">
            <PrivacyContent onClose={onClose} />
          </div>
        )}
      </PageReveal>
    </div>,
    document.body
  );
}