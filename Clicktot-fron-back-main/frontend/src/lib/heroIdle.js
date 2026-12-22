import { PERF, androidPhone } from "./perf";
import { phoneView } from "@/components/MobileEntry";

export const budgetPhone = () => PERF.tier === "low" && (androidPhone || phoneView());

// Wait for a real pause in scrolling, with a distance limit so even a fast
// fling gets the next section. Direct links bypass the delay.
export function whenHeroQuiet(ready, screens) {
  let timer;
  function cancel() {
    clearTimeout(timer);
    window.removeEventListener("scroll", check);
    window.removeEventListener("hashchange", finish);
  }
  function finish() {
    cancel();
    ready();
  }
  function check() {
    clearTimeout(timer);
    if (window.location.hash || window.scrollY >= window.innerHeight * screens) finish();
    else timer = setTimeout(finish, 160);
  }
  window.addEventListener("scroll", check, { passive: true });
  window.addEventListener("hashchange", finish);
  check();
  return cancel;
}
