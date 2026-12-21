import { useLayoutEffect } from "react";

// Scope the transition to phones, including short landscape viewports.
export const phoneView = () => typeof window !== "undefined" &&
  window.matchMedia("(max-width: 767px), (pointer: coarse) and (max-height: 500px) and (max-width: 960px)").matches;

const labels = { home: "Home", about: "About Us", projects: "Projects", blog: "Blog",
  career: "Career", "case-study": "Case Study", contact: "Contact", service: "Services" };

function firstImages(page, id) {
  const items = [];
  const nodes = page.querySelectorAll(id === "home" ? "picture img" : "img,svg image");
  // Stop after the first few relevant images, never scan the entire article or gallery.
  for (let i = 0; i < Math.min(nodes.length, 24); i++) {
    const el = nodes[i];
    if (el.closest("footer,.ft,.rk,.preloader-logo") || el.style.visibility === "hidden") continue;
    const r = el.getBoundingClientRect();
    if (r.width < 64 || r.height < 40 || r.bottom < 0 || r.right < 0 ||
        r.left >= innerWidth || r.top >= innerHeight) continue;
    if (el.tagName.toLowerCase() === "image") {
      const src = el.getAttribute("href");
      if (src) { const img = new Image(); img.src = src; items.push(img); }
    } else items.push(el);
    if (items.length >= (id === "home" ? 6 : 3)) break;
  }
  return items;
}

function ready(img, signal) {
  if (img.loading === "lazy") img.loading = "eager";
  const decode = () => img.naturalWidth && img.decode ? img.decode().catch(() => {}) : undefined;
  if (img.complete) return Promise.resolve(decode());
  return new Promise(resolve => {
    img.addEventListener("load", () => resolve(decode()), { once: true, signal });
    img.addEventListener("error", () => resolve(), { once: true, signal });
    signal.addEventListener("abort", () => resolve(), { once: true });
  });
}

export default function MobileEntry({ path, service, category }) {
  useLayoutEffect(() => {
    const cover = document.getElementById("ct-entry");
    if (!cover) return;
    cover.dataset.mounted = "1";
    const part = path.split("/")[1]?.toLowerCase() || "home";
    const id = service ? "detail" : part === "project" ? "projects" : part;
    const title = service || category || (Object.prototype.hasOwnProperty.call(labels,id) ? labels[id] : null);
    if (!phoneView() || !title) { cover.hidden = true; return; }
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const controller = new AbortController();
    const {signal} = controller;
    let imageDeadline;
    let frame, retry, finish, exit, page, closing = false;
    const titleNode = cover.querySelector("span");
    titleNode.textContent = title;
    cover.hidden = false;
    cover.className = "";
    // Restart the pill even when a second navigation interrupts the first.
    titleNode.parentElement.replaceWith(titleNode.parentElement.cloneNode(true));
    const fadeCopy = () => {
      if (!page || !page.isConnected || reduced) return;
      const candidates = page.querySelectorAll("h1,h2,p,blockquote,[data-mobile-copy]");
      let count = 0;
      for (let i = 0; i < Math.min(40,candidates.length) && count < 8; i++) {
        const el = candidates[i];
        if (el.closest("nav,footer,.preloader-logo,[aria-hidden=true],.sr-only") ||
            el.parentElement?.closest("h1,h2,p,blockquote,[data-mobile-copy]")) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || r.bottom < 0 || r.top > innerHeight) continue;
        el.animate?.([{ opacity: 0.48 }, { opacity: 1 }],
          {duration: 300, delay: 120 + count++ * 15, easing: "ease-out", fill: "backwards"});
      }
    };
    const reveal = () => {
      if (closing || signal.aborted) return;
      closing = true;
      clearTimeout(timeout); clearTimeout(imageDeadline);
      controller.abort();
      clearTimeout(retry);
      cancelAnimationFrame(finish);
      cancelAnimationFrame(frame);
      if (reduced) { cover.hidden = true; return; }
      fadeCopy();
      cover.className = "ct-entry-out";
      exit = setTimeout(() => { cover.hidden = true; }, 120);
    };
    // A swipe should work immediately, including while the last picture decodes.
    const skip = () => { if (page && !closing) reveal(); };
    for (const event of ["touchmove","wheel"]) window.addEventListener(event,skip,{passive:true,signal});
    const timeout = setTimeout(reveal, 1100);
    const check = () => {
      if (closing || signal.aborted) return;
      page = document.querySelector('[data-entry-page="' + id + '"]');
      if (!page || !page.querySelector("h1,h2,p")) {
        retry = setTimeout(check, 50);
        return;
      }
      const images = firstImages(page,id);
      const tasks = images.filter(img => !img.complete).map(img => ready(img,signal));
      // Wait only for visible images. Text uses swap fonts and must never queue behind other faces.
      imageDeadline = setTimeout(reveal, 280);
      Promise.allSettled(tasks).then(() => {
        if (closing || signal.aborted) return;
        finish = requestAnimationFrame(reveal);
      });
    };
    frame = requestAnimationFrame(check);
    return () => {
      controller.abort();
      clearTimeout(timeout); clearTimeout(imageDeadline); clearTimeout(retry); cancelAnimationFrame(finish); clearTimeout(exit);
      cancelAnimationFrame(frame);
      cover.hidden = true;
    };
  }, [path, service, category]);
  return null;
}
