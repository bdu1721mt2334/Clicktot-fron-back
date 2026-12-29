// Purpose: Same LiquidDyeButton, but its big liquid code (≈46 KB) downloads after the page has loaded
//   instead of with the first screen. Used by the header, side menu and About transition, which
//   only show the button after a click. Until the code arrives a plain pill of the same size stands in.
import { uiScale } from "@/lib/uiScale";
import { lazy, Suspense } from "react";

const load = () => import("./LiquidDyeButton");
const Real = lazy(load);

// fetch it quietly once the page is idle, so it is ready before anyone opens a menu
if (typeof window !== "undefined") {
  const warm = () => (window.requestIdleCallback || setTimeout)(() => load().catch(() => {}), { timeout: 4000 });
  if (document.readyState === "complete") warm();
  else window.addEventListener("load", () => setTimeout(warm, 2500), { once: true });
}

function Stand({ ref, label, buttonWidth, buttonHeight, onClick, type = "button", disabled, loading, href, className }) {
  const ui = uiScale();
  const style = {
    width: buttonWidth && buttonWidth * ui, height: buttonHeight && buttonHeight * ui, borderRadius: 999, display: "inline-flex", alignItems: "center",
    justifyContent: "center", background: "#0a84ff", color: "#fff", font: `600 ${Math.round((buttonHeight || 44) * 0.3 * ui)}px "Inter Tight Variable", system-ui, sans-serif`,
    border: 0, cursor: "pointer",
  };
  if (href) return <a ref={ref} href={href} className={className} style={style}>{label}</a>;
  return <button ref={ref} type={type} disabled={disabled || loading} onClick={onClick} className={className} style={style}>{label}</button>;
}

export function LiquidDyeButton(props) {
  return (
    <Suspense fallback={<Stand {...props} />}>
      <Real {...props} />
    </Suspense>
  );
}

export default LiquidDyeButton;
