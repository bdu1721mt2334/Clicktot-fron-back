// Purpose: Service URLs in one place.
//   /service           → the services page (all 11 categories)
//   /service/<slug>    → the page of one category (/service/seo) or of one service (/service/local-seo)
//   Old addresses (/services, /services/<x>, /service/marketing/seo, /service/logo-design, /SEO …) are mapped here so
//   App can redirect them to the new ones with history.replaceState – shared links and search results keep working.
import { HUB_CATEGORIES, findHubPage, findHubService, findHubCategory } from "@/pages/ServicesHub/servicesHubData";

const clean = (p) => (String(p || "").split("?")[0].replace(/\/+$/, "") || "/").toLowerCase();

// the very old addresses without /service/
const OLD_PATHS = {
  "/service-web-development": "website-app-development",
  "/webdevelopment": "website-app-development",
  "/web-development": "website-app-development",
  "/websites": "website-app-development",
  "/service-seo": "seo",
  "/seo": "seo",
  "/seo-services": "seo",
  "/service-design": "ui-ux-design",
  "/design": "ui-ux-design",
  "/webdesign": "ui-ux-design",
  "/web-design": "ui-ux-design",
  "/service-branding": "branding-creative-design",
  "/branding": "branding-creative-design",
  "/brand": "branding-creative-design",
  "/service-marketing": "paid-advertising",
  "/marketing": "paid-advertising",
  "/digital-marketing": "social-media-content-marketing",
};

const cache = new Map();
/** The page data of a category or a service. Its text (content/<category>.js) is added by the service page itself
 *  (serviceOwn.js), so that text stays out of the code every visitor downloads first. */
export function serviceDetail(page) {
  if (!page) return null;
  if (cache.has(page.slug)) return cache.get(page.slug);
  const own = findHubCategory(page.slug); // the page of a category itself
  const cat = own || findHubCategory(page.category);
  const detail = {
    slug: page.slug,
    name: page.name,
    sub: page.sub,
    crumb: own ? own.short : page.name,
    image: page.image,
    color: cat.color,
    path: page.path,
    isCategory: !!own,
    children: own ? own.services : [], // the services listed on a category page
    hubCategory: { slug: cat.slug, name: cat.name, short: cat.short, path: cat.path },
    siblings: own ? HUB_CATEGORIES : cat.services,
  };
  cache.set(page.slug, detail);
  return detail;
}

/**
 * What lives at this URL:
 *   { kind: "service", service }   – a category's or a service's own page
 *   { kind: "hub" }                – the services page
 *   { kind: "redirect", to }       – an old / alias URL; replace it with `to`
 *   null                           – not a service URL
 */
export function resolveServiceUrl(pathname) {
  const p = clean(pathname);
  if (p === "/service") return { kind: "hub" };
  if (p === "/services") return { kind: "redirect", to: "/service" };
  const m = p.match(/^\/services?\/([^/]+)(?:\/([^/]+))?$/);
  if (m) {
    const exact = !m[2] && p.startsWith("/service/") ? findHubPage(m[1]) : null;
    if (exact) return { kind: "service", service: serviceDetail(exact) };
    return { kind: "redirect", to: servicePathFor(m[2] || m[1]) };
  }
  if (OLD_PATHS[p]) return { kind: "redirect", to: servicePathFor(OLD_PATHS[p]) };
  return null;
}

/** The address of a category or service (also for an old name). */
export const servicePathFor = (slug) => findHubService(slug)?.path || "/service";
