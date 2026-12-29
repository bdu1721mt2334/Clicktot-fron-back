// Purpose: Where the text of every category and its services is (one file per category in ./content). A file is
//   downloaded only when a page of that category opens, so the site stays light on phones.
export const CONTENT = {
  "seo": () => import("./content/seo"),
  "ai-search-visibility": () => import("./content/ai-search-visibility"),
  "paid-advertising": () => import("./content/paid-advertising"),
  "social-media-content-marketing": () => import("./content/social-media-content-marketing"),
  "branding-creative-design": () => import("./content/branding-creative-design"),
  "website-app-development": () => import("./content/website-app-development"),
  "ai-solutions-automation": () => import("./content/ai-solutions-automation"),
  "predictive-proactive-growth": () => import("./content/predictive-proactive-growth"),
  "data-analytics-consulting": () => import("./content/data-analytics-consulting"),
  "pr-reputation": () => import("./content/pr-reputation"),
  "ecommerce-marketplace-growth": () => import("./content/ecommerce-marketplace-growth"),
};
