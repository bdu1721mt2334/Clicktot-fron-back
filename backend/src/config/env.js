import 'dotenv/config';
import { z } from 'zod';

const bool = z.enum(['true', 'false']).default('false').transform((v) => v === 'true');
const list = z.string().default('').transform((s) => s.split(',').map((x) => x.trim().toLowerCase()).filter(Boolean));
const isTest = process.env.NODE_ENV === 'test';
const testDefaults = isTest
  ? { CSRF_SECRET: 'x'.repeat(40), IP_HASH_SALT: 'y'.repeat(20), FILE_ENCRYPTION_KEY: 'ab'.repeat(32), MONGODB_URI: 'mongodb://127.0.0.1/test' }
  : {};

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().default(4000),
  ALLOWED_ORIGINS: z.string().default('http://localhost:3000').transform((s) => s.split(',').map((x) => x.replace(/["'\s]/g, '').replace(/\/+$/, '').toLowerCase()).filter(Boolean)),
  SITE_URL: z.string().default('http://localhost:3000'),
  ADMIN_URL: z.string().default('http://localhost:3000/admin'),
  TRUST_PROXY: z.coerce.number().default(0),
  MONGODB_URI: z.string().min(10),
  CSRF_SECRET: z.string().min(32),
  IP_HASH_SALT: z.string().min(16),
  FILE_ENCRYPTION_KEY: z.string().regex(/^[0-9a-fA-F]{64}$/, 'must be 64 hex chars'),
  TURNSTILE_SECRET_KEY: z.string().optional(),
  FIREBASE_SERVICE_ACCOUNT_JSON: z.string().optional(),
  SUPER_ADMIN_EMAILS: list,
  SESSION_MAX_HOURS: z.coerce.number().min(0.1).max(336).default(8),
  REQUIRE_MFA: bool,
  // How emails are sent: "smtp" (Gmail App Password or a mailbox) or "gmail-api" (works where SMTP ports are blocked)
  MAIL_PROVIDER: z.enum(['smtp', 'gmail-api']).default('smtp'),
  GMAIL_CLIENT_ID: z.string().optional(),
  GMAIL_CLIENT_SECRET: z.string().optional(),
  GMAIL_REFRESH_TOKEN: z.string().optional(),
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.coerce.number().default(465), // 465 needs SMTP_SECURE=true; 587 needs SMTP_SECURE=false
  SMTP_SECURE: bool,
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().default('ClickTots Technologies <clicktotstechnologies@gmail.com>'),
  SALES_NOTIFY_TO: z.string().optional(),
  HR_NOTIFY_TO: z.string().optional(),
  REPLY_TO: z.string().optional(),
  EMAIL_MAX_PER_HOUR: z.coerce.number().default(60),
  EMAIL_MAX_PER_RECIPIENT_DAY: z.coerce.number().default(3),
  EMAIL_MAX_ATTEMPTS: z.coerce.number().default(6),
}).superRefine((e, ctx) => {
  if (e.NODE_ENV !== 'production') return;
  const mailKeys = e.MAIL_PROVIDER === 'gmail-api'
    ? ['GMAIL_CLIENT_ID', 'GMAIL_CLIENT_SECRET', 'GMAIL_REFRESH_TOKEN']
    : ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS'];
  for (const k of ['TURNSTILE_SECRET_KEY', 'FIREBASE_SERVICE_ACCOUNT_JSON', ...mailKeys]) {
    if (!e[k] && !(k === 'FIREBASE_SERVICE_ACCOUNT_JSON' && process.env.GOOGLE_APPLICATION_CREDENTIALS))
      ctx.addIssue({ code: 'custom', path: [k], message: 'required in production' });
  }
  if (e.ALLOWED_ORIGINS.some((o) => o === '*' || o.startsWith('http://')))
    ctx.addIssue({ code: 'custom', path: ['ALLOWED_ORIGINS'], message: 'must be https origins in production' });
});

const parsed = schema.safeParse({ ...testDefaults, ...process.env });
if (!parsed.success) {
  console.error('Invalid environment configuration:');
  for (const i of parsed.error.issues) console.error(` - ${i.path.join('.')}: ${i.message}`);
  process.exit(1);
}
export const env = parsed.data;
export const isProd = env.NODE_ENV === 'production';

// The 10 service categories and their 58 services (frontend: src/pages/ServicesHub/servicesHubData.js). Up to 10 of
// them are shown in the home page service orbit, chosen in the admin panel (Website page).
export const SITE_SERVICE_GROUPS = [
  { id: 'digital-marketing', title: 'Digital Marketing', services: {
    'seo': 'Search Engine Optimization (SEO)',
    'ai-search-optimization': 'AI Search Optimization',
    'performance-marketing': 'Performance Marketing',
    'social-media-management': 'Social Media Management',
    'email-marketing': 'Email Marketing',
    'whatsapp-marketing': 'WhatsApp Marketing',
  } },
  { id: 'branding', title: 'Branding', services: {
    'brand-strategy': 'Brand Strategy',
    'logo-design': 'Logo Design',
    'corporate-identity': 'Corporate Identity',
    'rebranding': 'Rebranding',
    'packaging-design': 'Packaging Design',
  } },
  { id: 'creative-services', title: 'Creative Services', services: {
    'campaign-ideas': 'Campaign Ideas',
    'content-writing': 'Content Writing',
    'regional-language-content': 'Regional Language Content',
    'graphic-design': 'Graphic Design',
    'video-production': 'Video Production',
    'animation': 'Animation',
    'photography': 'Photography',
  } },
  { id: 'website-development', title: 'Website Development', services: {
    'business-websites': 'Business Websites',
    'ecommerce-websites': 'E-commerce Websites',
    'landing-pages': 'Landing Pages',
    'ui-ux-design': 'UI/UX Design',
    'website-maintenance': 'Website Maintenance',
  } },
  { id: 'software-mobile-app-development', title: 'Software & Mobile App Development', services: {
    'mobile-app-development': 'Mobile App Development',
    'crm-development': 'CRM Development',
    'erp-development': 'ERP Development',
    'web-application-development': 'Web Application Development',
    'customer-portal-development': 'Customer Portal Development',
    'custom-software-development': 'Custom Software Development',
    'api-integration': 'API Integration',
  } },
  { id: 'ai-automation', title: 'AI & Automation', services: {
    'ai-consulting': 'AI Consulting',
    'ai-chatbots': 'AI Chatbots',
    'ai-calling-agents': 'AI Calling Agents',
    'ai-knowledge-assistants': 'AI Knowledge Assistants',
    'marketing-automation': 'Marketing Automation',
    'sales-automation': 'Sales Automation',
    'workflow-automation': 'Workflow Automation',
  } },
  { id: 'data-analytics', title: 'Data Analytics', services: {
    'marketing-analytics': 'Marketing Analytics',
    'business-dashboards': 'Business Dashboards',
    'conversion-optimization': 'Conversion Optimization',
    'market-research': 'Market Research',
    'data-management': 'Data Management',
  } },
  { id: 'ecommerce-management', title: 'E-commerce Management', services: {
    'marketplace-management': 'Marketplace Management',
    'product-listing': 'Product Listing',
    'marketplace-advertising': 'Marketplace Advertising',
    'inventory-integration': 'Inventory Integration',
  } },
  { id: 'public-relations', title: 'Public Relations', services: {
    'influencer-marketing': 'Influencer Marketing',
    'media-relations': 'Media Relations',
    'reputation-management': 'Reputation Management',
    'social-listening': 'Social Listening',
    'crisis-communication': 'Crisis Communication',
    'personal-branding': 'Personal Branding',
  } },
  { id: 'business-consulting', title: 'Business Consulting', services: {
    'growth-strategy': 'Growth Strategy',
    'marketing-strategy': 'Marketing Strategy',
    'product-launch-strategy': 'Product Launch Strategy',
    'digital-transformation': 'Digital Transformation',
    'process-improvement': 'Process Improvement',
    'technology-consulting': 'Technology Consulting',
  } },
];
export const SITE_SERVICES = Object.fromEntries(SITE_SERVICE_GROUPS.flatMap((g) => [[g.id, g.title], ...Object.entries(g.services)]));
// names saved before 30 Dec 2026 → the service that replaced them
export const OLD_SERVICE_SLUGS = {
  'website-seo-audit': 'seo',
  'on-page-seo': 'seo',
  'technical-seo': 'seo',
  'local-seo': 'seo',
  'ecommerce-seo': 'seo',
  'link-building': 'seo',
  'ai-search-visibility': 'ai-search-optimization',
  'generative-engine-optimization': 'ai-search-optimization',
  'answer-engine-optimization': 'ai-search-optimization',
  'voice-search-optimization': 'ai-search-optimization',
  'ai-brand-visibility-report': 'ai-search-optimization',
  'paid-advertising': 'performance-marketing',
  'google-search-ads': 'performance-marketing',
  'facebook-instagram-ads': 'performance-marketing',
  'linkedin-ads': 'performance-marketing',
  'youtube-ads': 'performance-marketing',
  'streaming-app-ads': 'performance-marketing',
  'display-remarketing-ads': 'performance-marketing',
  'lead-generation': 'performance-marketing',
  'social-media-content-marketing': 'digital-marketing',
  'reels-short-videos': 'video-production',
  'website-blog-content-writing': 'content-writing',
  'tamil-regional-content': 'regional-language-content',
  'influencer-celebrity-marketing': 'influencer-marketing',
  'branding-creative-design': 'branding',
  'logo-brand-identity': 'logo-design',
  'creative-campaigns': 'campaign-ideas',
  'animation-motion-graphics': 'animation',
  'product-photography': 'photography',
  'website-app-development': 'website-development',
  'website-redesign': 'business-websites',
  'mobile-apps': 'mobile-app-development',
  'custom-web-applications': 'web-application-development',
  '3d-ar-vr-experiences': 'website-development',
  'ai-solutions-automation': 'ai-automation',
  'ai-agents': 'workflow-automation',
  'whatsapp-automation': 'whatsapp-marketing',
  'crm-setup': 'crm-development',
  'business-tool-integration': 'api-integration',
  'predictive-proactive-growth': 'data-analytics',
  'sales-lead-forecasting': 'business-dashboards',
  'predictive-lead-scoring': 'sales-automation',
  'customer-drop-off-prediction': 'data-analytics',
  'product-demand-prediction': 'inventory-integration',
  'campaign-monitoring': 'marketing-analytics',
  'website-health-monitoring': 'website-maintenance',
  'data-analytics-consulting': 'data-analytics',
  'website-analytics-setup': 'marketing-analytics',
  'live-business-dashboards': 'business-dashboards',
  'campaign-roi-reports': 'marketing-analytics',
  'conversion-rate-optimization': 'conversion-optimization',
  'customer-insights': 'market-research',
  'market-competitor-research': 'market-research',
  'growth-strategy-consulting': 'growth-strategy',
  'pr-reputation': 'public-relations',
  'online-pr-news-coverage': 'media-relations',
  'online-reputation-management': 'reputation-management',
  'crisis-management': 'crisis-communication',
  'event-promotion': 'campaign-ideas',
  'ecommerce-marketplace-growth': 'ecommerce-management',
  'amazon-flipkart-marketing': 'marketplace-management',
  'product-listings-catalog': 'product-listing',
  'social-selling': 'whatsapp-marketing',
  'customer-retention-loyalty': 'email-marketing',
  'affiliate-marketing': 'influencer-marketing',
  'social-media-marketing': 'social-media-management',
  'content-marketing': 'content-writing',
  'ott-marketing': 'performance-marketing',
  'q-commerce-marketing': 'marketplace-management',
  'corporate-identity-branding': 'corporate-identity',
  'business-card-design': 'corporate-identity',
  'brochure-design': 'graphic-design',
  'ecommerce-website-development': 'ecommerce-websites',
  'app-development': 'mobile-app-development',
  'seo-services': 'seo',
  'google-ads': 'performance-marketing',
  'ppc': 'performance-marketing',
  'ott': 'performance-marketing',
  'q-commerce': 'marketplace-management',
  'quick-commerce-marketing': 'marketplace-management',
  'ecommerce': 'ecommerce-websites',
  'predictive-seo-aeo': 'seo',
  'seo-aeo': 'seo',
  'predictive-ppc': 'performance-marketing',
  'content-engine': 'content-writing',
  'brand-systems': 'branding',
  'ai-websites': 'website-development',
  'marketing': 'digital-marketing',
  'digitalmarketing': 'digital-marketing',
  'guerrilla-marketing': 'campaign-ideas',
  'creative': 'creative-services',
  'creative-branding': 'branding',
  'creativebranding': 'branding',
  'development': 'website-development',
  'web-development': 'website-development',
  'webdevelopment': 'website-development',
  'webdev': 'website-development',
  'design': 'graphic-design',
};
export const HOME_SERVICES_MAX = 10;
// shown until the admin saves a choice (the website has the same list)
export const DEFAULT_HOME_SERVICES = [
  'seo', 'performance-marketing', 'social-media-management', 'website-development', 'content-writing',
  'ui-ux-design', 'logo-design', 'whatsapp-marketing', 'influencer-marketing', 'mobile-app-development',
];
export const ROLES = ['super_admin', 'hr', 'sales'];
export const ENQUIRY_STATUSES = ['new', 'contacted', 'qualified', 'won', 'lost', 'spam'];
export const APPLICATION_STATUSES = ['new', 'reviewing', 'shortlisted', 'interview', 'offered', 'hired', 'rejected'];
