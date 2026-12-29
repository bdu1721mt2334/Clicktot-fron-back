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
  ALLOWED_ORIGINS: z.string().default('http://localhost:3000').transform((s) => s.split(',').map((x) => x.trim()).filter(Boolean)),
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
  MAIL_FROM: z.string().default('ClickTots Technologies <info@clicktots.com>'),
  SALES_NOTIFY_TO: z.string().optional(),
  HR_NOTIFY_TO: z.string().optional(),
  REPLY_TO: z.string().optional(),
  EMAIL_MAX_PER_HOUR: z.coerce.number().default(60),
  EMAIL_MAX_PER_RECIPIENT_DAY: z.coerce.number().default(3),
  EMAIL_MAX_ATTEMPTS: z.coerce.number().default(6),
  CLAMAV_HOST: z.string().default('127.0.0.1'),
  CLAMAV_PORT: z.coerce.number().default(3310),
  MALWARE_SCAN_REQUIRED: bool,
  ALLOW_UNSCANNED_RESUMES: bool, // true = accept resumes in production even when no virus scanner is running
}).superRefine((e, ctx) => {
  if (e.NODE_ENV !== 'production') return;
  const mailKeys = e.MAIL_PROVIDER === 'gmail-api'
    ? ['GMAIL_CLIENT_ID', 'GMAIL_CLIENT_SECRET', 'GMAIL_REFRESH_TOKEN']
    : ['SMTP_HOST', 'SMTP_USER', 'SMTP_PASS'];
  for (const k of ['TURNSTILE_SECRET_KEY', 'FIREBASE_SERVICE_ACCOUNT_JSON', ...mailKeys]) {
    if (!e[k] && !(k === 'FIREBASE_SERVICE_ACCOUNT_JSON' && process.env.GOOGLE_APPLICATION_CREDENTIALS))
      ctx.addIssue({ code: 'custom', path: [k], message: 'required in production' });
  }
  if (!e.MALWARE_SCAN_REQUIRED && !e.ALLOW_UNSCANNED_RESUMES) ctx.addIssue({ code: 'custom', path: ['MALWARE_SCAN_REQUIRED'], message: 'must be true in production (or set ALLOW_UNSCANNED_RESUMES=true to accept resumes without a virus scan)' });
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

// The 11 service categories and their 72 services (frontend: src/pages/ServicesHub/servicesHubData.js). Up to 10 of
// them are shown in the home page service orbit, chosen in the admin panel (Website page).
export const SITE_SERVICE_GROUPS = [
  { id: 'seo', title: 'Search Engine Optimization (SEO)', services: {
    'website-seo-audit': 'Website SEO Audit',
    'on-page-seo': 'On-Page SEO',
    'technical-seo': 'Technical SEO',
    'local-seo': 'Local SEO',
    'ecommerce-seo': 'E-commerce SEO',
    'link-building': 'Link Building',
  } },
  { id: 'ai-search-visibility', title: 'Artificial Intelligence (AI) Search Visibility', services: {
    'generative-engine-optimization': 'Generative Engine Optimization (GEO)',
    'answer-engine-optimization': 'Answer Engine Optimization (AEO)',
    'voice-search-optimization': 'Voice Search Optimization',
    'ai-brand-visibility-report': 'AI Brand Visibility Report',
  } },
  { id: 'paid-advertising', title: 'Paid Advertising', services: {
    'google-search-ads': 'Google Search Ads',
    'facebook-instagram-ads': 'Facebook and Instagram Ads',
    'linkedin-ads': 'LinkedIn Ads',
    'youtube-ads': 'YouTube Ads',
    'streaming-app-ads': 'Streaming App Ads',
    'display-remarketing-ads': 'Display and Remarketing Ads',
    'lead-generation': 'Lead Generation Campaigns',
  } },
  { id: 'social-media-content-marketing', title: 'Social Media & Content Marketing', services: {
    'social-media-management': 'Social Media Management',
    'reels-short-videos': 'Reels and Short Videos',
    'website-blog-content-writing': 'Website and Blog Content Writing',
    'tamil-regional-content': 'Tamil and Regional Language Content',
    'influencer-celebrity-marketing': 'Influencer and Celebrity Marketing',
    'email-marketing': 'Email Marketing',
    'personal-branding': 'Personal Branding',
  } },
  { id: 'branding-creative-design', title: 'Branding & Creative Design', services: {
    'brand-strategy': 'Brand Strategy',
    'logo-brand-identity': 'Logo and Brand Identity',
    'rebranding': 'Rebranding',
    'creative-campaigns': 'Creative Campaigns',
    'graphic-design': 'Graphic Design',
    'video-production': 'Video Production',
    'animation-motion-graphics': 'Animation and Motion Graphics',
    'product-photography': 'Product Photography',
  } },
  { id: 'website-app-development', title: 'Website & App Development', services: {
    'business-websites': 'Business Websites',
    'ecommerce-websites': 'E-commerce Websites',
    'landing-pages': 'Landing Pages',
    'website-redesign': 'Website Redesign',
    'ui-ux-design': 'UI/UX Design',
    'mobile-apps': 'Mobile Apps',
    'custom-web-applications': 'Custom Web Applications',
    '3d-ar-vr-experiences': '3D, AR and VR Experiences',
    'website-maintenance': 'Website Maintenance, Speed and Security',
  } },
  { id: 'ai-solutions-automation', title: 'AI Solutions & Automation', services: {
    'ai-consulting': 'AI Consulting for Business',
    'ai-chatbots': 'AI Chatbots',
    'ai-calling-agents': 'AI Calling Agents',
    'ai-agents': 'AI Agents',
    'whatsapp-automation': 'WhatsApp Automation',
    'marketing-automation': 'Marketing Automation',
    'crm-setup': 'CRM Setup',
    'business-tool-integration': 'Business Tool Integration',
  } },
  { id: 'predictive-proactive-growth', title: 'Predictive & Proactive Growth', services: {
    'sales-lead-forecasting': 'Sales and Lead Forecasting',
    'predictive-lead-scoring': 'Predictive Lead Scoring',
    'customer-drop-off-prediction': 'Customer Drop-off Prediction',
    'product-demand-prediction': 'Product Demand Prediction',
    'campaign-monitoring': 'Proactive Campaign Monitoring',
    'website-health-monitoring': 'Proactive Website Health Monitoring',
  } },
  { id: 'data-analytics-consulting', title: 'Data, Analytics & Consulting', services: {
    'website-analytics-setup': 'Website Analytics Setup',
    'live-business-dashboards': 'Live Business Dashboards',
    'campaign-roi-reports': 'Campaign and ROI Reports',
    'conversion-rate-optimization': 'Conversion Rate Optimization (CRO)',
    'customer-insights': 'Customer Insights',
    'market-competitor-research': 'Market and Competitor Research',
    'growth-strategy-consulting': 'Growth Strategy and Consulting',
  } },
  { id: 'pr-reputation', title: 'Public Relations (PR) & Reputation', services: {
    'online-pr-news-coverage': 'Online PR and News Coverage',
    'online-reputation-management': 'Online Reputation Management (ORM)',
    'social-listening': 'Social Listening',
    'crisis-management': 'Crisis Management',
    'event-promotion': 'Event Promotion',
  } },
  { id: 'ecommerce-marketplace-growth', title: 'E-commerce & Marketplace Growth', services: {
    'amazon-flipkart-marketing': 'Amazon and Flipkart Marketing',
    'product-listings-catalog': 'Product Listings and Catalog Management',
    'social-selling': 'Social Selling',
    'customer-retention-loyalty': 'Customer Retention and Loyalty',
    'affiliate-marketing': 'Affiliate Marketing',
  } },
];
export const SITE_SERVICES = Object.fromEntries(SITE_SERVICE_GROUPS.flatMap((g) => [[g.id, g.title], ...Object.entries(g.services)]));
// names saved before 29 Dec 2026 → the service that replaced them
export const OLD_SERVICE_SLUGS = {
  'performance-marketing': 'paid-advertising',
  'whatsapp-marketing': 'whatsapp-automation',
  'social-media-marketing': 'social-media-management',
  'content-marketing': 'website-blog-content-writing',
  'influencer-marketing': 'influencer-celebrity-marketing',
  'ott-marketing': 'streaming-app-ads',
  'q-commerce-marketing': 'ecommerce-marketplace-growth',
  'logo-design': 'logo-brand-identity',
  'corporate-identity-branding': 'logo-brand-identity',
  'business-card-design': 'graphic-design',
  'brochure-design': 'graphic-design',
  'packaging-design': 'graphic-design',
  'website-development': 'business-websites',
  'ecommerce-website-development': 'ecommerce-websites',
  'web-application-development': 'custom-web-applications',
  'app-development': 'mobile-apps',
};
export const HOME_SERVICES_MAX = 10;
// shown until the admin saves a choice (the website has the same list)
export const DEFAULT_HOME_SERVICES = [
  'seo', 'paid-advertising', 'social-media-management', 'business-websites', 'website-blog-content-writing',
  'ecommerce-websites', 'mobile-apps', 'ui-ux-design', 'logo-brand-identity', 'whatsapp-automation',
];
export const ROLES = ['super_admin', 'hr', 'sales'];
export const ENQUIRY_STATUSES = ['new', 'contacted', 'qualified', 'won', 'lost', 'spam'];
export const APPLICATION_STATUSES = ['new', 'reviewing', 'shortlisted', 'interview', 'offered', 'hired', 'rejected'];
