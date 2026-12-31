# Hostinger: website, admin and backend as one app

One Hostinger **Web App** runs everything on one address:

| Address | What it is |
|---|---|
| `/` | Website |
| `/admin` | Admin panel |
| `/api` | Backend |

The database stays on MongoDB Atlas. Files used: `server.js` (start), `build-all.mjs` (build), `.env.example` (names of the settings).

## 1. Create the app
1. hPanel > **Websites** > **Add website** > **Web app**. Choose **Continue with temporary domain** first, so the old website stays online.
2. Import this GitHub repository.
3. Settings:

| Setting | Value |
|---|---|
| Framework | Express |
| Branch | `main` |
| Node.js version | 24 |
| Root directory | empty or `/` |
| Build command | `build` |
| Package manager | npm |
| Output directory | empty |
| Entry file | `server.js` |

## 2. Environment variables
The names come from `.env.example`. Fill in the values:

| Name | Value |
|---|---|
| `SITE_URL` | `https://your-address` |
| `ADMIN_URL` | `https://your-address/admin` |
| `ALLOWED_ORIGINS` | `https://your-address` (with your own domain: `https://www.clicktots.com,https://clicktots.com`) |
| `MONGODB_URI`, `CSRF_SECRET`, `IP_HASH_SALT`, `FILE_ENCRYPTION_KEY`, `TURNSTILE_SECRET_KEY`, `FIREBASE_SERVICE_ACCOUNT_JSON`, `SUPER_ADMIN_EMAILS`, `GMAIL_*`, `MAIL_FROM`, `REPLY_TO`, `SALES_NOTIFY_TO`, `HR_NOTIFY_TO` | same as the live server now |
| `VITE_TURNSTILE_SITE_KEY` | same as in Cloudflare / `frontend/.env` |
| `VITE_FIREBASE_*` (all four) | same as `admin/.env` |

- No quotes around values, no `/` at the end of addresses. Do not add `PORT` or `VITE_API_URL`.
- `FILE_ENCRYPTION_KEY` must be the same as before, or old resumes will not open.
- After changing a `VITE_` value, redeploy.

## 3. Allow the server
- MongoDB Atlas > **Network Access**: add the Hostinger server's IP address.
- Cloudflare Turnstile > your widget: add the new address to its hostnames.

## 4. Check
- `/api/health` shows `{"ok":true}`, and the website and `/admin` open.
- Runtime logs show `MongoDB connected`.
- Send one enquiry and one career application, log in to the admin, download the resume.
- `TRUST_PROXY`: open **Audit** in the admin and compare the IP on your login with https://api.ipify.org. If it is different, try `2`.

## 5. Replace the old website (clicktots.com)
The domain, its DNS and the old WordPress website are on GoDaddy. The company email runs on Google.

1. Full backup of the old website in cPanel first (files and database).
2. hPanel > the app > **Connect domain** > `clicktots.com`. Choose to point the domain with **A / CNAME records**, not with nameservers.
3. GoDaddy > **My Products** > `clicktots.com` > **DNS**: change only the records Hostinger shows (usually the `A` record `@`, and `www`).
   Do **not** change the nameservers or the **MX** and **TXT** records: they carry the company email.
4. Change `SITE_URL`, `ADMIN_URL` and `ALLOWED_ORIGINS` to `https://www.clicktots.com`, redeploy, and add both addresses in Turnstile.
5. Google Search Console: add the sitemap `https://www.clicktots.com/sitemap.xml`.
6. Old addresses go to the matching new page: `backend/src/oldLinks.js`.
7. Turn off the Render service last (two servers can run at the same time without sending an email twice).

To go back to the old website: set the `A` record `@` to `68.178.234.120` again.
