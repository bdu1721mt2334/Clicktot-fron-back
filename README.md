# ClickTots: website + admin panel + backend

| Folder | What it is | Where it runs |
|---|---|---|
| `frontend/` | The website (React + Vite) | Cloudflare |
| `admin/` | The admin panel (React), opened at `/admin` | Render, served by the backend |
| `backend/` | The API (Node, Express, MongoDB): forms, resumes, emails, jobs, admin | Render |

To host everything as one app on Hostinger, see [HOSTINGER.md](HOSTINGER.md).

- Putting it online, and every setting: `DEPLOY-GUIDE.md`
- Which file to edit for each part of the website: `frontend/docs/PROJECT-GUIDE.md`

## Run it on your computer
Needs Node 22 or newer. Open three terminals:

```bash
cd backend  && npm install && npm run dev    # http://localhost:4000
cd admin    && npm install && npm run dev    # opened through the website at /admin
cd frontend && npm install && npm run dev    # http://localhost:3000
```
Each folder has its own `.env` file on your computer (the names are listed in `DEPLOY-GUIDE.md`). **Never put a `.env` file, key or password on GitHub.** `npm run gen-secrets` in `backend` makes new random secrets.

## Who can do what in the admin panel
| Role | Can use |
|---|---|
| Super Admin | Everything: users, website page, audit log, delete |
| HR | Applications, resumes, application emails, job openings |
| Sales | Enquiries and enquiry emails |

The backend checks the role on every request. Login is email + password (Firebase); the Super Admin adds users on the Users page.

## Security already built in
- Forms: Cloudflare Turnstile robot check, limits per visitor, strict checking of every field, no duplicates.
- Resumes: real file type checked, risky PDFs and macro files refused, encrypted before saving, only HR and Super Admin can download, every download logged.
- Admin: HTTP-only session cookie, CSRF protection, sessions can be cancelled, audit log.
- API: only the addresses in `ALLOWED_ORIGINS` may use it; errors never show internal details.
- Website: browser protection rules in `frontend/scripts/security-headers.ts`. **If you add a new outside service (analytics, chat, video host), add its address there, or the browser blocks it.**

## Tests
`cd backend && npm test`. Add `TEST_MONGODB_URI=<an empty test database>` to also run the database test.

## Good to know
- Job openings are managed in the admin panel. `frontend/src/pages/Career/careerData.js` is only the backup list, shown when the backend cannot be reached.
- Visitor limits are kept in memory. If you ever run more than one backend server, use a shared store such as Redis.
- Excel / CSV downloads hold up to 10,000 rows.
- Resumes are not virus scanned (only the file type is checked, and files with scripts or macros are refused). Scan them with your antivirus before opening.
