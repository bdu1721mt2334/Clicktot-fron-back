# ClickTots: Gmail API and deploy guide

Frontend on Cloudflare, backend + admin on Render, database on MongoDB Atlas.
Never put a filled-in `.env` file, key or password on GitHub.

## Part 1. Gmail API (once)
Use the company Gmail account that will send the emails. Menu names in Google can change a little.

1. Open https://console.cloud.google.com and create a project called `ClickTots`.
2. Search for **Gmail API** and press **Enable**.
3. Open **Google Auth Platform** and press **Get started**. Enter the app name `ClickTots` and your email.
   - Company Google Workspace account: choose **Internal**. Skip step 4.
   - Normal @gmail.com account: choose **External**, then add your Gmail under **Audience > Test users**.
4. Under **Audience**, press **Publish app** so the status is **In production**.
   - In "Testing" the access stops after 7 days and emails stop.
   - If the button is disabled, Google may want your website address and a privacy policy page first (under **Branding**). You can test now and publish later.
   - After publishing, do step 7 again. A token made in "Testing" still expires.
5. Open **Clients > Create client**, choose **Desktop app**, and create it.
6. Put the client ID and client secret in `backend/.env` as `GMAIL_CLIENT_ID` and `GMAIL_CLIENT_SECRET`.
7. In a terminal:
   ```
   cd backend
   npm install
   npm run gmail-token
   ```
   Open the link, sign in with the sending Gmail, and allow "Send email". If you see "Google hasn't verified this app", check that it is your own app, then choose **Advanced > Go to ClickTots**.
8. Copy the `GMAIL_REFRESH_TOKEN=...` line from the terminal into `backend/.env`.
9. Fill in `MAIL_FROM`, `REPLY_TO`, `SALES_NOTIFY_TO` and `HR_NOTIFY_TO`, start everything, and send a test enquiry.

## Part 2. GitHub
- Frontend: commit and push the `frontend` folder to its own repo.
- Backend and admin: put both folders side by side in one new **private** repo.

## Part 3. Render (backend + admin)
New **Web Service** from the private repo. Leave **Root Directory** empty.

Build command:
```
cd admin && npm install --include=dev && npm run build && cd ../backend && npm install
```
Start command:
```
cd backend && npm start
```
Environment:
| Key | Value |
|---|---|
| `NODE_ENV` | `production` |
| `NODE_VERSION` | `24` |
| `TRUST_PROXY` | `3` (see the check below) |
| `AUTO_INDEX` | `true` |
| `SITE_URL` | your Cloudflare website address |
| `ADMIN_URL` | `https://your-backend.onrender.com/admin` |
| `ALLOWED_ORIGINS` | `https://your-website,https://your-backend.onrender.com` (no `/` at the end) |
| `MAIL_PROVIDER` | `gmail-api` |
| `GMAIL_CLIENT_ID`, `GMAIL_CLIENT_SECRET`, `GMAIL_REFRESH_TOKEN` | from Part 1 |
| `MAIL_FROM`, `REPLY_TO`, `SALES_NOTIFY_TO`, `HR_NOTIFY_TO` | same as `backend/.env` |
| `MONGODB_URI`, `CSRF_SECRET`, `IP_HASH_SALT`, `FILE_ENCRYPTION_KEY` | same as `backend/.env` |
| `FIREBASE_SERVICE_ACCOUNT_JSON`, `SUPER_ADMIN_EMAILS` | same as `backend/.env` |
| `VITE_FIREBASE_*` (all four) | same as `admin/.env` |
| `TURNSTILE_SECRET_KEY` | from your real Turnstile widget |
| `ALLOW_UNSCANNED_RESUMES` | `true` only if your company accepts resumes without a virus scan |

In MongoDB Atlas > Network Access, allow Render's outbound IP addresses (Render shows them under **Connect**).

**Check `TRUST_PROXY`:** log in to the admin, open **Audit**, and compare the IP on your login with https://api.ipify.org. If they differ, try `2` or `1`. With a wrong value, all visitors can share one form limit.

## Part 4. Cloudflare (frontend)
- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Build variables: `VITE_API_URL=https://your-backend.onrender.com` and `VITE_TURNSTILE_SITE_KEY` (your real one)

Then put the website address in Render's `SITE_URL` and `ALLOWED_ORIGINS`, and add it to your Turnstile widget.

## Part 5. Test the live site
Send an enquiry, check both emails, apply with a resume, log in to the admin and download it.

## If emails do not arrive
Open **Emails** in the admin and read the error.
- "Gmail access expired or was removed": do Part 1 step 7 again and update `GMAIL_REFRESH_TOKEN`, then press Retry on failed emails.
- "Gmail API has not been used": do Part 1 step 2.

## Moving to Hostinger later
Use the same settings. `MAIL_PROVIDER=gmail-api` can stay. Change the addresses, and check `TRUST_PROXY` again.
