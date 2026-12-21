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

export const CAREER_ROLES = {
  'web-developer': 'Web Developer (MERN Stack)',
  'brand-ui-designer': 'Brand & UI/UX Designer',
  'performance-ads-strategist': 'Performance Marketing Strategist',
  'seo-growth-lead': 'SEO & Organic Growth Lead',
  'social-content-strategist': 'Social Media & Content Strategist',
};
// The 20 individual services (frontend: src/pages/ServicesHub/servicesHubData.js). Up to 10 of them
// are shown in the home page service orbit, chosen in the admin panel (Website page).
export const SITE_SERVICES = {
  'seo': 'Search Engine Optimization (SEO)',
  'online-reputation-management': 'Online Reputation Management',
  'performance-marketing': 'Performance Marketing',
  'whatsapp-marketing': 'WhatsApp Marketing',
  'email-marketing': 'Email Marketing',
  'social-media-marketing': 'Social Media Marketing',
  'content-marketing': 'Content Marketing',
  'influencer-marketing': 'Influencer Marketing',
  'video-production': 'Video Production',
  'logo-design': 'Logo Design',
  'graphic-design': 'Graphic Design',
  'ui-ux-design': 'UI/UX Design',
  'packaging-design': 'Packaging Design',
  'business-card-design': 'Business Card Design',
  'brochure-design': 'Brochure Design',
  'corporate-identity-branding': 'Corporate Identity & Branding',
  'website-development': 'Website Development',
  'ecommerce-website-development': 'E-commerce Website Development',
  'web-application-development': 'Web Application Development',
  'app-development': 'App Development',
};
export const HOME_SERVICES_MAX = 10;
// shown until the admin saves a choice (the website has the same list)
export const DEFAULT_HOME_SERVICES = [
  'seo', 'performance-marketing', 'social-media-marketing', 'website-development', 'content-marketing',
  'ecommerce-website-development', 'video-production', 'ui-ux-design', 'logo-design', 'whatsapp-marketing',
];
export const ROLES = ['super_admin', 'hr', 'sales'];
export const ENQUIRY_STATUSES = ['new', 'contacted', 'qualified', 'won', 'lost', 'spam'];
export const APPLICATION_STATUSES = ['new', 'reviewing', 'shortlisted', 'interview', 'offered', 'hired', 'rejected'];
