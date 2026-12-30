// Purpose: The /service overlay: the services page with all 10 categories (ServicesHub). Opens and closes like Blog /
//   Career. A category's or a service's own page opens ON TOP of this one (`covered`), so closing it lands back here
//   at the same place.
import { useRef } from "react";
import { createPortal } from "react-dom";
import PageReveal from "@/components/PageReveal/PageReveal";
import { Z_BASE, Z_OPENING, Z_LEAVING } from "@/lib/pageReveal";
import { useShutterStage } from "@/hooks/useShutterStage";
import Footer from "@/components/Footer/Footer";
import { useOverlayScroll } from "@/hooks/useOverlayScroll";
import { navigate } from "@/lib/router";
import PageBackground from "@/components/PageBackground/PageBackground";
import PageCrumbs, { HOME } from "@/components/PageCrumbs/PageCrumbs";
import useSiteTheme from "@/hooks/useSiteTheme";
import ServicesHub from "./ServicesHub";

const BAR_COUNT = 5;

function HubContent({ onClose }) {
  const scrollRef = useRef(null);
  const contentRef = useRef(null);
  const [theme] = useSiteTheme();
  const isDark = theme === "dark";
  useOverlayScroll(scrollRef, contentRef);

  return (
    <div className={`absolute inset-0 transition-colors duration-300 ${isDark ? "text-white" : "text-[#121110]"}`}>
      <PageBackground theme={theme} scrollRef={scrollRef} />
      <div ref={scrollRef} data-entry-page="service" data-lenis-prevent className="absolute inset-0 overflow-x-hidden overflow-y-auto overscroll-contain">
        <PageCrumbs items={[HOME, { label: "Services" }]} />
        <div ref={contentRef}>
          <ServicesHub />
          <Footer standalone onHome={onClose} onNavigate={(path) => navigate(path)} />
        </div>
      </div>
    </div>
  );
}

export default function ServicesHubOverlay({ open, covered = false, onClose }) {
  const coveredRef = useRef(covered);
  coveredRef.current = covered;
  const { contentOn, mounted, stage, handleBarDone } = useShutterStage(open, BAR_COUNT, () => {
    if (!coveredRef.current) onClose(); // (covered: Esc belongs to the service page on top)
  });

  if (typeof document === "undefined" || !mounted) return null;

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Clicktots services"
      aria-hidden={covered || undefined}
      className="fixed inset-0"
      style={{ zIndex: stage === "opening" ? Z_OPENING : stage === "handoff" ? Z_LEAVING : Z_BASE - 10 }}
    >
      {/* the page grows out of the clicked tab with its content already inside */}
      <PageReveal stage={stage} onDone={handleBarDone}>
        {contentOn && (
          <div className="absolute inset-0" style={{ pointerEvents: covered ? "none" : "auto" }}>
            <HubContent onClose={onClose} />
          </div>
        )}
      </PageReveal>
    </div>,
    document.body
  );
}
