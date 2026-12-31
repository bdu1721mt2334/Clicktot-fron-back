// Purpose: The old WordPress website (clicktots.com until this website replaced it) had about 200 pages and 90 blog
//   posts that people still open from Google. Each old address goes to the new page about the same subject, for good (301).
//   Add an old address: write it in EXACT (one page) or add a word to TOPICS (many pages, such as "…-in-chennai").
const EXACT = {
  '/about-us': '/about', '/contact-us': '/contact', '/careers': '/career', '/our-clients': '/clients', '/portfolio': '/clients',
  '/blogs': '/blog', '/our-services': '/service', '/thank-you': '/', '/home': '/', '/demo': '/', '/test': '/', '/best-layout': '/',
  '/terms-and-conditions': '/', '/privacy-policy': '/', '/faq': '/contact', '/faqs': '/contact',
  '/sitemap_index.xml': '/sitemap.xml', '/page-sitemap.xml': '/sitemap.xml', '/post-sitemap.xml': '/sitemap.xml', '/wp-sitemap.xml': '/sitemap.xml',
};
// old post → new post about the same subject; every other old post opens the blog page
const POSTS = {
  'what-is-guerrilla-marketing-10-campaigns': 'guerrilla-marketing-campaign-examples',
  'what-is-local-seo-local-businesses-2025': 'why-local-seo-matters',
  'why-is-local-seo-important-for-small-business-owners': 'why-local-seo-matters',
  'what-is-the-future-of-affiliate-marketing-in-2025': 'affiliate-marketing-for-beginners',
  'google-ads-vs-seo': 'ppc-vs-seo',
  '10-best-seo-audit-tools-you-can-use-for-free-right-now': 'free-seo-audit-tools',
  'utilising-the-4-key-tactics-for-seo-success': 'seo-strategies-every-business',
  '10-seo-best-practices-2025': 'seo-strategies-every-business',
  'best-digital-marketing-agency-in-chennai': 'digital-marketing-agency-in-chennai',
  'top-10-digital-marketing-companies-in-chennai': 'digital-marketing-agency-in-chennai',
  'top-internet-marketing-services-in-chennai': 'internet-marketing-trends-chennai-2024',
  '7-best-social-media-marketing-agencies': 'social-media-marketing-company-chennai',
  'how-to-create-digital-marketing-strategy-for-small-businesses': 'internet-marketing-strategies-small-business',
};
// casino articles found on the old site: "gone" (410), so Google removes them quickly
const GONE = new Set(['the-game-when-the-ospreys-overhauled-the-foxes', 'why-a-pokie-lobby-can-feel-like-a-christmas-window-in-february',
  'give-the-piano-tuner-a-slot-of-its-own', 'what-a-fox-can-teach-us-about-a-partial-respin']);
// first match wins
const TOPICS = [
  [/ecommerce|e-commerce/, 'ecommerce-websites'], [/mobile-app|app-development/, 'mobile-app-development'],
  [/^web-|web-design|web-development|website/, 'website-development'], [/analytics/, 'data-analytics'],
  [/email/, 'email-marketing'], [/whatsapp/, 'whatsapp-marketing'], [/influencer/, 'influencer-marketing'],
  [/social-media/, 'social-media-management'], [/ott-|ppc|google-ads|performance-marketing|paid-/, 'performance-marketing'],
  [/seo|search-engine/, 'seo'], [/reputation/, 'reputation-management'], [/packag/, 'packaging-design'], [/logo/, 'logo-design'],
  [/brand/, 'branding'], [/content/, 'content-writing'], [/video/, 'video-production'], [/graphic|brochure/, 'graphic-design'],
  [/ui-ux|ux-/, 'ui-ux-design'], [/automation|artificial|^ai-/, 'ai-automation'], [/digital-marketing|marketing-agency/, 'digital-marketing'],
];
// addresses of the new website itself: never redirected
const OWN = /^\/(about|service|services|clients|projects?|career|blog|contact|case-study|admin|api)(\/|$)/;

/** Old address → new address, 'gone', or '' when it is not an old address. */
export function oldLink(pathname) {
  const p = pathname.toLowerCase().replace(/\/+$/, '') || '/';
  if (p === '/' || EXACT[p]) return EXACT[p] || '';
  const post = p.match(/^\/blogs\/([^/]+)$/)?.[1];
  if (post) return GONE.has(post) ? 'gone' : POSTS[post] ? `/blog/${POSTS[post]}` : '/blog';
  if (/^\/(blogs|category|tag|author|feed)(\/|$)/.test(p)) return '/blog';
  if (OWN.test(p) || /^\/service-/.test(p) || !/^\/[a-z0-9-]+$/.test(p)) return '';
  const hit = TOPICS.find(([re]) => re.test(p.slice(1)));
  return hit ? `/service/${hit[1]}` : '';
}
