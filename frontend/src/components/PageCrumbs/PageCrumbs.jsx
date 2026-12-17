// Purpose: Breadcrumb path shown at the top of every inner page: "Home / Case Study / <case title>".
//   Each earlier step is clickable and goes through the same navigation as the navbar tabs
//   (App.jsx listens for the "clicktots:nav-tab" event), so the active tab and history stay right.
//   Rendered inside the page's scroller (position:absolute), so it scrolls away with the content.
import { setNavRect } from "@/lib/router";

export const goTab = (tab) => window.dispatchEvent(new CustomEvent("clicktots:nav-tab", { detail: tab }));

/** line: no pill behind the path, just underlined links (the line draws itself again on hover).
    items: [{ label, tab?, onClick? }] – the last item is the current page (not clickable, unless it has link: true). */
export default function PageCrumbs({ items, pinned = false, line = false }) {
  return (
    <nav className={`ct-crumbs${pinned ? " is-pinned" : ""}${line ? " is-line" : ""}`} aria-label="Breadcrumb">
      <ol>
        {items.map((it, i) => {
          const last = i === items.length - 1;
          return (
            <li key={`${i}-${it.label}`}>
              {(last && !it.link) || (!it.tab && !it.onClick) ? (
                <span className="ct-crumb-current" aria-current={last ? "page" : undefined} title={it.label}>
                  {it.label}
                </span>
              ) : (
                <button type="button" className="ct-crumb-link" onClick={(e) => { setNavRect(e.currentTarget); it.onClick ? it.onClick() : goTab(it.tab); }}>
                  {it.label}
                </button>
              )}
              {!last && (
                <i aria-hidden="true" className="ct-crumb-sep">
                  /
                </i>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

/** The usual first steps. */
export const HOME = { label: "Home", tab: "home" };
export const CRUMB = {
  about: { label: "About", tab: "about" },
  services: { label: "Services", tab: "services" },
  projects: { label: "Projects", tab: "projects" },
  casestudy: { label: "Case Study", tab: "casestudy" },
  blogs: { label: "Blogs", tab: "blogs" },
  career: { label: "Career", tab: "career" },
  contact: { label: "Contact", tab: "contact" }
};