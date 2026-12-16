# ClickTots: website + backend + admin dashboard

```
clicktots-v11-merged/  existing site (UI, animations, routing untouched; 3 forms now call the API)
backend/               Node + Express + Mongoose API (forms, resumes, email queue, admin API)
admin/                 React + Tailwind admin dashboard, served at /admin
```

## 1. Local setup
Requires Node 20+.

```bash
# backend
cd backend && npm install && cp .env.example .env && npm run gen-secrets   # paste output into .env
#   then fill MONGODB_URI, FIREBASE_SERVICE_ACCOUNT_JSON, SUPER_ADMIN_EMAILS, SMTP_*, *_NOTIFY_TO
npm run dev                                                                  # http://localhost:4000

# admin dashboard
cd admin && npm install && cp .env.example .env     # fill the VITE_FIREBASE_* web config
npm run dev                                          # :5174 (reached through the site at /admin)

# website
cd clicktots-v11-merged && npm install && cp .env.example .env && npm run dev   # http://localhost:3000
```
Open **http://localhost:3000/admin** (the site's dev server proxies `/api` to :4000 and `/admin` to :5174, so cookies stay first-party).
Production-style build: `cd admin && npm run build`; the backend then serves `admin/dist` at `/admin` by itself.

## 2. External configuration you must do (nothing here can be done from code)
1. **MongoDB Atlas**: create a cluster, a DB user with `readWrite` on the `clicktots` database only, and an IP access list. Put the URI in `MONGODB_URI`. For the first production start run once with `AUTO_INDEX=true` so the unique indexes (duplicate prevention) are created.
2. **Firebase**: create a project, enable Authentication > Google, add your domains under Authorized domains, register a Web app (values go in `admin/.env`), create a service account key (Project settings > Service accounts) and paste the JSON, on one line, into `FIREBASE_SERVICE_ACCOUNT_JSON`.
3. **First Super Admin**: put your Google email in `SUPER_ADMIN_EMAILS`; it is created on first sign-in. Everyone else is added in *Users*, where the Super Admin sets their email, password and role (no email is sent; give them the password yourself). Unapproved or unverified Google accounts are refused.
4. **Email**: set `MAIL_PROVIDER=gmail-api` (works where SMTP ports are blocked, see `DEPLOY-GUIDE.md`) or `smtp`. For SMTP: Google Workspace (smtp.gmail.com:465 with an App Password, requires 2-Step Verification) or your company SMTP. Set `MAIL_FROM`, `SALES_NOTIFY_TO`, `HR_NOTIFY_TO`. For good deliverability set SPF/DKIM/DMARC for your sending domain.
5. **Cloudflare Turnstile**: create a widget of type **Invisible**; secret -> `backend/.env`, site key -> `clicktots-v11-merged/.env`. Dev test keys are listed in the `.env.example` files.
6. **ClamAV**: run `clamd` reachable on `CLAMAV_HOST:CLAMAV_PORT` (e.g. `docker run -p 3310:3310 clamav/clamav`). With `MALWARE_SCAN_REQUIRED=true` resumes are rejected when the scanner is down. Production needs either that or `ALLOW_UNSCANNED_RESUMES=true`, which accepts resumes without a virus scan (the dashboard then shows a warning). In development with it `false` scanning is skipped and logged.

## 3. API
Public: `POST /api/enquiries` (JSON), `POST /api/applications` (multipart, field `resume`), `GET /api/health`.
Admin (cookie session + `X-CSRF-Token`): `GET /api/admin/csrf`, `POST /api/admin/auth/session|logout`, `GET /me`, `/analytics`,
`/enquiries` and `/applications` (list, `/:id`, `PATCH /:id` status, `POST /:id/notes`, `/export?format=csv|xlsx`, `/applications/:id/resume`),
`/emails` (+`POST /:id/retry`), `/users` (+`PATCH`, `POST /:id/revoke`), `/audit`.

Roles: **super_admin** everything; **sales** enquiries + enquiry emails; **hr** applications + resumes + application emails. Enforced on the server for every route.

## 4. How the main requirements are met
- **Submissions are saved first; email never blocks them.** Each email is a persistent `EmailLog` job. A worker (15 s) claims jobs atomically, retries with exponential backoff (up to `EMAIL_MAX_ATTEMPTS`), enforces `EMAIL_MAX_PER_HOUR` and `EMAIL_MAX_PER_RECIPIENT_DAY`, and survives restarts. If SMTP is not configured, jobs wait in the queue. Failed jobs can be retried from the dashboard.
- **Resumes**: extension + magic-byte check, PDF active-content and Office macro rejection, 10 MB limit, ClamAV scan, AES-256-GCM encryption, stored in GridFS (never a public path), served only to authorised roles as an attachment, every download audited.
- **Auth**: Google sign-in in the browser -> backend verifies the ID token (revocation checked, Google provider, verified email, fresh sign-in) -> approved `AdminUser` required -> role set as Firebase custom claim -> HTTP-only, SameSite=Strict (Secure in production) session cookie with expiry `SESSION_MAX_HOURS`. Each request re-verifies the cookie (revocation checked) and the DB record, so disabling a user or changing a role takes effect immediately. Logout and "Revoke sessions" call `revokeRefreshTokens`.
- **Security**: Helmet (+ strict CSP), exact-origin CORS and Origin guard, Zod strict schemas, `$`-key stripping + Mongoose `sanitizeFilter`, escaped regex search, HTML stripped on input and escaped in emails, HMAC double-submit CSRF for admin, rate limits, Turnstile (fails closed), CSV/Excel formula-injection guard, append-only audit log, duplicate prevention via unique hashed keys, secrets only from env (validated at boot).

## 5. Tests
`cd backend && npm test` runs 16 offline tests (headers, CORS/origin, validation, injection, CSRF, auth gates, rate limit, file validation, ClamAV protocol with a fake server, export safety, role matrix).
`TEST_MONGODB_URI=<throwaway db> npm test` also runs the database integration test.

## 6. Not tested / known limits (please read)
- **Not run end-to-end here:** real MongoDB Atlas, Firebase sign-in, SMTP delivery, Turnstile, real ClamAV, and the browser UI of the dashboard. The code compiles/builds and the offline tests pass, but you must do a first full run with your own credentials.
- **MFA:** Firebase multi-factor is not issued for Google federated sign-in. Turn on 2-Step Verification on the Google accounts of every admin. `REQUIRE_MFA=true` only helps if your Firebase setup produces second-factor tokens; otherwise it blocks all logins.
- **Rate limits and CSRF/session** are per-instance memory limits; use a shared store (e.g. Redis) if you run more than one API instance.
- Excel/CSV export is capped at 10,000 rows. No delete endpoints exist (a data-erasure process, if you need one for privacy law, is not included).
- Career roles are validated against the list in `backend/src/config/env.js` (`CAREER_ROLES`); when you add a role to `careerData.js`, add it there too.
- The 3 website forms keep their look; changes: `lib/sendLead.js`, `lib/turnstile.js` (new), `Navbar.jsx` (expert form now really submits and shows an error line on failure), `CareerDetail.jsx` (real submit + error line), `vite.config.ts` (dev proxy only).
