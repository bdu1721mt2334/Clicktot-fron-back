// Purpose: The three service folders on /service and the services inside each one.
//   Every service has its own page at /service/<folder>/<slug>. `page` names the existing service page whose content
//   (rocket story, FAQ, tools) it borrows – see pages/Services/serviceRoutes.js. Swap any `image` for a real
//   photo of that service whenever you have one – nothing else needs to change.
const P = {
  kinetix: "/projects/project_kinetix_acoustic_1794545105815.webp",
  meridian: "/projects/project_meridian_editorial_1794545107577.webp",
  vespera: "/projects/project_vespera_fragrance_1794545104538.webp",
};

export const HUB_CATEGORIES = [
  {
    slug: "predictive-seo-aeo",
    urlSlug: "predictive-seo-aeo",
    legacy: ["seo-aeo"],
    name: "Predictive SEO and AEO",
    short: "SEO & AEO",
    color: "#2DD4BF",
    icon: "megaphone",
    blurb: "Rank for the searches and AI answers that bring high-intent buyers to your brand.",
    services: [
      { slug: "seo", name: "Search Engine Optimization (SEO)", crumb: "SEO", desc: "Rank for the searches that bring buyers.", image: "/cycle/seo.webp", page: "seo" },
      { slug: "online-reputation-management", name: "Online Reputation Management", desc: "Reviews and search results you can be proud of.", image: "/images/role-seo.webp", page: "marketing" },
    ],
  },
  {
    slug: "predictive-ppc",
    urlSlug: "predictive-ppc",
    legacy: ["ppc"],
    name: "Predictive PPC",
    short: "Predictive PPC",
    color: "#FB923C",
    icon: "megaphone",
    blurb: "Performance ads, WhatsApp flows, and automated email journeys tuned for ROI.",
    services: [
      { slug: "performance-marketing", name: "Performance Marketing", desc: "Google & Meta ads tuned for cost per lead.", image: "/cycle/performance-ads.webp", page: "marketing" },
      { slug: "whatsapp-marketing", name: "WhatsApp Marketing", desc: "Broadcasts and chat flows that convert.", image: "/blog/cover-15.webp", page: "marketing" },
      { slug: "email-marketing", name: "Email Marketing", desc: "Automated journeys that bring customers back.", image: "/services/marketing/step-3.webp", page: "marketing" },
    ],
  },
  {
    slug: "content-engine",
    urlSlug: "content-engine",
    legacy: ["marketing", "digitalmarketing", "digital-marketing"],
    name: "Content Engine",
    short: "Content Engine",
    color: "#A78BFA",
    icon: "palette",
    blurb: "Social, content, creator campaigns, and video production built to compound attention.",
    services: [
      { slug: "social-media-marketing", name: "Social Media Marketing", desc: "Content and community that keeps you in the feed.", image: "/images/role-social.webp", page: "marketing" },
      { slug: "content-marketing", name: "Content Marketing", desc: "Blogs, scripts and stories that sell quietly.", image: "/cycle/content.webp", page: "marketing" },
      { slug: "influencer-marketing", name: "Influencer Marketing", desc: "The right creators, briefed and measured.", image: "/cycle/social-media.webp", page: "marketing" },
      { slug: "guerrilla-marketing", name: "Guerrilla Marketing", desc: "Low-budget, high-surprise ideas people share.", image: "/blog/cover-13.webp", page: "marketing" },
      { slug: "video-production", name: "Video Production", desc: "Ads, reels and explainers, shot and edited.", image: "/services/design/step-1.webp", page: "marketing" },
    ],
  },
  {
    slug: "brand-systems",
    urlSlug: "brand-systems",
    legacy: ["branding", "creativebranding", "creative", "creative-branding"],
    name: "Brand Systems",
    short: "Brand Systems",
    color: "#60A5FA",
    icon: "palette",
    blurb: "A brand people recognise at a glance – from the logo on day one to every screen, pack and print.",
    services: [
      { slug: "logo-design", name: "Logo Design", desc: "A mark that works from favicon to billboard.", image: "/services/branding/step-5.webp", page: "branding" },
      { slug: "graphic-design", name: "Graphic Design", desc: "Posts, banners and campaigns in one visual voice.", image: "/cycle/branding.webp", page: "design" },
      { slug: "ui-ux-design", name: "UI/UX Design", desc: "Screens that are clear, fast and easy to use.", image: "/images/role-brand-ui.webp", page: "design" },
      { slug: "packaging-design", name: "Packaging Design", desc: "Packs that win the shelf and the unboxing.", image: P.vespera, page: "design" },
      { slug: "business-card-design", name: "Business Card Design", desc: "First impressions that fit in a wallet.", image: "/services/design/step-3.webp", page: "branding" },
      { slug: "brochure-design", name: "Brochure Design", desc: "Print and PDF stories that close the deal.", image: P.meridian, page: "design" },
      { slug: "corporate-identity-branding", name: "Corporate Identity & Branding", desc: "Colours, type and rules for one consistent brand.", image: "/services/branding/step-1.webp", page: "branding" },
    ],
  },
  {
    slug: "ai-websites",
    urlSlug: "ai-websites",
    legacy: ["development", "webdevelopment", "webdev", "web-development"],
    name: "AI Websites",
    short: "AI Websites",
    color: "#E5A93C",
    icon: "code",
    blurb: "Fast, secure, search-ready builds – websites, online stores, web apps and mobile apps.",
    services: [
      { slug: "website-development", name: "Website Development", desc: "Fast, SEO-ready sites built to convert.", image: "/cycle/webdesign.webp", page: "webdevelopment" },
      { slug: "ecommerce-website-development", name: "E-commerce Website Development", desc: "Online stores with smooth checkout.", image: "/services/webdevelopment/step-6.webp", page: "webdevelopment" },
      { slug: "web-application-development", name: "Web Application Development", desc: "Dashboards, portals and custom tools.", image: "/images/role-web-dev.webp", page: "webdevelopment" },
      { slug: "app-development", name: "App Development", desc: "iOS and Android apps your customers keep.", image: "/services/webdevelopment/step-4.webp", page: "webdevelopment" },
    ],
  },
].map((c) => ({
  ...c,
  path: `/service/${c.urlSlug}`,
  services: c.services.map((s) => ({ ...s, path: `/service/${s.slug}`, category: c.slug })),
}));

/** Every individual service, in folder order. */
export const HUB_SERVICES = HUB_CATEGORIES.flatMap((c) => c.services);
export const findHubService = (slug) =>
  slug ? HUB_SERVICES.find((s) => s.slug === String(slug).toLowerCase()) || null : null;

// accepts the folder's slug (digital-marketing), its URL name (marketing) or an older URL name (digitalmarketing)
export const findHubCategory = (slug) => {
  const k = slug ? String(slug).toLowerCase() : "";
  return k ? HUB_CATEGORIES.find((c) => c.slug === k || c.urlSlug === k || (c.legacy || []).includes(k)) || null : null;
};

const serviceBySlug = (slug) => HUB_SERVICES.find((s) => s.slug === slug);
const pickServices = (slugs) => slugs.map(serviceBySlug).filter(Boolean);

export const NAV_SERVICE_GROUPS = [
  {
    slug: "predictive-seo-aeo",
    name: "Predictive SEO and AEO",
    color: "#2DD4BF",
    icon: "megaphone",
    path: "/service/predictive-seo-aeo",
    services: pickServices(["seo", "online-reputation-management"]),
  },
  {
    slug: "predictive-ppc",
    name: "Predictive PPC",
    color: "#FB923C",
    icon: "megaphone",
    path: "/service/predictive-ppc",
    services: pickServices(["performance-marketing", "whatsapp-marketing", "email-marketing"]),
  },
  {
    slug: "content-engine",
    name: "Content Engine",
    color: "#A78BFA",
    icon: "palette",
    path: "/service/content-engine",
    services: pickServices([
      "social-media-marketing",
      "content-marketing",
      "influencer-marketing",
      "guerrilla-marketing",
      "video-production",
    ]),
  },
  {
    slug: "brand-systems",
    name: "Brand Systems",
    color: "#60A5FA",
    icon: "palette",
    path: "/service/brand-systems",
    services: pickServices([
      "logo-design",
      "graphic-design",
      "ui-ux-design",
      "packaging-design",
      "business-card-design",
      "brochure-design",
      "corporate-identity-branding",
    ]),
  },
  {
    slug: "ai-websites",
    name: "AI Websites",
    color: "#E5A93C",
    icon: "code",
    path: "/service/ai-websites",
    services: pickServices([
      "website-development",
      "ecommerce-website-development",
      "web-application-development",
      "app-development",
    ]),
  },
];