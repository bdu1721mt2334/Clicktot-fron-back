// Purpose: /service – the services page (ServicesShowcase): headline + "Take free audit" / "Explore" on the left with the
//   five service cards stacked on the right; scrolling flies the cards down into a 3 + 2 grid, and below that each
//   category has its own row listing its individual services. Below it: the "talk to us" banner.
import { LiquidDyeButton } from "@/components/LiquidDyeButton/LiquidDyeButton";
import useSiteTheme from "@/hooks/useSiteTheme";
import ServicesShowcase from "./ServicesShowcase";
import "./servicesHub.css";

const talk = () => window.dispatchEvent(new Event("clicktots:talk"));

export default function ServicesHub({ category = null }) {
  const [theme] = useSiteTheme();
  const isLight = theme === "light";

  return (
    <div className="sh-page hs-page" data-site-theme={isLight ? "light" : "dark"}>
      {/* a shared /service/<category> link lands on that category's stage */}
      <ServicesShowcase category={category} />

      {/* ── Bottom CTA Banner ── */}
      <section className="sh-cta-banner" aria-label="Start a project">
        <div className="sh-cta-inner">
          <div>
            <p className="sh-cta-kicker">Need a tailored growth stack?</p>
            <h2 className="sh-cta-heading ct-h3">Let’s map the right services for your stage.</h2>
          </div>
          <LiquidDyeButton label="Talk to Our Experts" size="md" buttonWidth={216} buttonHeight={44} onClick={talk} />
        </div>
      </section>
    </div>
  );
}
