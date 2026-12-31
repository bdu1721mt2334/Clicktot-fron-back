# GoDaddy: website, admin and backend as one app

One GoDaddy **Node.js app** runs everything and replaces the old WordPress website:

| Address | What it is |
|---|---|
| `www.clicktots.com` | Website |
| `www.clicktots.com/admin` | Admin panel |
| `www.clicktots.com/api` | Backend |

The database stays on MongoDB Atlas. Files used: `server.js` (start), `build-all.mjs` (build), `.env.example` (names of the settings).

## 1. Make the app
1. GoDaddy > **Node.js Hosting** > **Upload ZIP** (the ready-built zip) or connect this GitHub repository (branch `main`).
2. It opens on a private preview address. It shows a list of missing settings until step 2 is done.

## 2. Settings (environment variables)
Use the names in `.env.example`. Preview and production have separate settings: fill in both.

| Name | Value |
|---|---|
| `SITE_URL` | `https://www.clicktots.com` (preview: the preview address) |
| `ADMIN_URL` | `https://www.clicktots.com/admin` |
| `ALLOWED_ORIGINS` | `https://www.clicktots.com,https://clicktots.com` (preview: the preview address) |
| `MAIL_PROVIDER` | `gmail-api` |
| `VITE_TURNSTILE_SITE_KEY` | from Cloudflare Turnstile |
| `VITE_FIREBASE_*` (all four) | same as `admin/.env` |
| everything else | same as on Render |

- No quotes, no `/` at the end of addresses. Do not add `PORT` or `VITE_API_URL`.
- `FILE_ENCRYPTION_KEY` must be the same as before, or old resumes will not open.
- After a change, restart the app.

## 3. Allow the server
- MongoDB Atlas > **Network Access**: the app's IP address must be allowed. If GoDaddy cannot tell you a fixed IP, `0.0.0.0/0` works, but then the database password must be long and used nowhere else.
- Cloudflare Turnstile > your widget: hostnames `clicktots.com` and `www.clicktots.com` (and the preview address while testing).

## 4. Check
- `/api/health` shows `{"ok":true}`; the website and `/admin` open; the log shows `MongoDB connected`.
- Send one enquiry and one career application, log in to the admin, download the resume.
- `TRUST_PROXY`: open **Audit** in the admin and compare the IP on your login with https://api.ipify.org. If it is different, try `2`, then `3`. (Important: with a wrong number all visitors look like one person and the enquiry limit blocks them.)

## 5. Replace the old website
1. Full backup of the old website in cPanel first (files and database).
2. **Publish**, then connect `www.clicktots.com` and `clicktots.com` to the app.
3. Do not change the **MX** records or nameservers: they carry the company email.
4. Google Search Console: add the sitemap `https://www.clicktots.com/sitemap.xml`.
5. Old addresses go to the matching new page: `backend/src/oldLinks.js`.
6. Turn off Render last.

To go back to the old website: point the domain's A record to the old server again (`68.178.234.120`).
