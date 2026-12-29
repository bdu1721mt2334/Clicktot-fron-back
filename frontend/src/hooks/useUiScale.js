// Purpose: lib/uiScale.js as a React value: the component draws itself again when the window is resized.
import { useEffect, useState } from "react";
import { uiScale } from "@/lib/uiScale";

export function useUiScale() {
  const [scale, setScale] = useState(uiScale);
  useEffect(() => {
    const onResize = () => setScale(uiScale());
    onResize();
    window.addEventListener("resize", onResize, { passive: true });
    return () => window.removeEventListener("resize", onResize);
  }, []);
  return scale;
}
