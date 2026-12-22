// Purpose: The browser-tab title of one article, case study or job (also what Google and shared links show).
import { useEffect } from "react";

export function usePageTitle(title) {
  useEffect(() => {
    if (!title) return;
    // just after App.jsx has set the section's title ("Blog · …")
    queueMicrotask(() => { document.title = `${title} · Clicktots Technologies`; });
  }, [title]);
}
