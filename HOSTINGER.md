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

## 5. Your own domain
When everything works: **Connect domain** in hPanel, then change `SITE_URL`, `ADMIN_URL` and `ALLOWED_ORIGINS`, and add the domain in Turnstile. Turn off the Render service last (two servers can run at the same time without sending an email twice).
