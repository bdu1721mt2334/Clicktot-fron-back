// Purpose: Where the text of every category and its services is (one file per category in ./content). A file is
//   downloaded only when a page of that category opens, so the site stays light on phones.
export const CONTENT = {
  "digital-marketing": () => import("./content/digital-marketing"),
  "branding": () => import("./content/branding"),
  "creative-services": () => import("./content/creative-services"),
  "website-development": () => import("./content/website-development"),
  "software-mobile-app-development": () => import("./content/software-mobile-app-development"),
  "ai-automation": () => import("./content/ai-automation"),
  "data-analytics": () => import("./content/data-analytics"),
  "ecommerce-management": () => import("./content/ecommerce-management"),
  "public-relations": () => import("./content/public-relations"),
  "business-consulting": () => import("./content/business-consulting"),
};
