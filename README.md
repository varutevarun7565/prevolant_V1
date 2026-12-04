# Prevolant website: full stack (site + backend + secure admin)

The Prevolant public website and admin CMS run together as one Node.js app with SQLite. The public site is rendered from published CMS content.

- **Public site** renders the Prevolant design with motion, mobile navigation, SEO metadata and a contact form
- **Backend** includes an encrypted enquiry inbox, input validation, rate limits, optional Turnstile checks, content and uploads
- **Admin CMS** includes password and mandatory 2FA, roles, draft preview and publishing, the enquiry inbox, media library, users, audit log and session management

## 1. Run locally

Install Node.js **22.13 or newer**. Extract the ZIP and open a terminal in the folder containing `package.json`. Run these commands in Bash, PowerShell or Command Prompt.

```sh
npm ci
npm run gen:secrets -- --local
npm run create-owner -- you@company.com "Your Name"
npm start
```

Visit <http://localhost:3000>. Open the admin URL printed by `create-owner`, enter the temporary password, and follow the prompts to enroll an authenticator, save your backup codes and set a new password. Use your company email address in the command. Install dependencies with `npm ci` and start with `npm start` on subsequent runs.

The local setup command creates `.env` with fresh secrets and configures `data/prevolant.db` and `data/uploads/`. If `.env` already exists, keep the original keys and use that configuration. On Windows, prefer a short folder path outside OneDrive if it locks files during installation.

Run `npm test` for the automated suite and `npm audit --omit=dev` to check the installed dependency versions.

## 2. Deploy (Render, recommended)
1. Push this folder to a **private** GitHub repository.
2. On render.com: New → Blueprint → select the repo (it reads `render.yaml`). SQLite needs the persistent disk that the Blueprint creates (a paid instance type is required for disks).
3. In the service's Environment tab fill the values marked `sync: false`: `SITE_URL` (https address), `ADMIN_PATH`, `SESSION_SECRET`, `DATA_ENCRYPTION_KEYS` (from `npm run gen:secrets`), and optionally SMTP and Turnstile keys.
4. Deploy, then open the Shell tab and run `npm run create-owner -- you@company.com "Your Name"`.
5. Add your custom domain in Render (HTTPS certificate is automatic). Update `SITE_URL` to match.
6. Visit `SITE_URL + ADMIN_PATH`, sign in, set up 2FA.

Any Docker host works too: `docker build -t prevolant . && docker run -p 3000:3000 -v prevolant-data:/var/data --env-file .env prevolant`. Keep it behind HTTPS (the app redirects HTTP to HTTPS in production and trusts one proxy hop).

## 3. Using the admin
| Area | What it does |
|---|---|
| Content | Edit every section (hero, about, services, industries, projects, team, process, why, tech, contact, site settings). Save draft, **Preview draft**, then **Save & publish**. |
| Enquiries | Browse and search encrypted contact submissions, see team email delivery status, mark read or replied, add notes, delete, and export CSV after re-confirming your identity. |
| Media | Upload JPEG/PNG/WebP (≤5 MB). Images are re-encoded and stripped of metadata. |
| Users | Owner only. Roles: **Owner** (everything), **Admin** (content + inbox), **Editor** (content + media). New users get a one-time temporary password and must set 2FA and a new password. |
| Audit log | Owner only. Sign-ins, failures, content changes, exports, user changes. |
| Security | Change password, see and revoke sessions. |

## 4. Environment variables
See `.env.example` (every variable is documented). Required: `ADMIN_PATH`, `SESSION_SECRET`, `DATA_ENCRYPTION_KEYS`, and in production `SITE_URL` (https). The app refuses to start if they are missing or weak.

**Email** (optional): set `SMTP_*`. With SMTP configured, the app sends a team alert and a visitor confirmation after saving each enquiry. The inbox shows whether the team alert was accepted by SMTP, failed, is pending or was disabled. The SMTP acceptance status does not guarantee final delivery. Older enquiries show unknown delivery status. **Turnstile** is optional. Set both Cloudflare widget keys to enable it. Its script loads near the form. When JavaScript is disabled, visitors can submit the native form if Turnstile is off or use the listed phone and email if it is on.

## 5. Operations
- **Backups**: `npm run backup` writes a consistent database copy; also back up `UPLOAD_DIR`. Store `DATA_ENCRYPTION_KEYS` separately (a password manager). Without the keys, encrypted enquiries cannot be read.
- **Key rotation**: add a new key to `DATA_ENCRYPTION_KEYS` (e.g. `1:...,2:...`), set `DATA_KEY_CURRENT=2`, restart, run `npm run rotate-keys`, and remove the old key only when it reports 0 re-encrypted fields.
- **Locked out / lost 2FA**: another Owner can use Users → Reset. If you are the only Owner, run `npm run create-owner` with a new email, then remove the old account.
- **Retention**: enquiries older than `RETENTION_MONTHS` (default 12) are deleted automatically.
- **Changing the admin URL**: change `ADMIN_PATH` and restart.

### Move an existing installation

1. Pause writes for the final cutover and run `npm run backup` on the old installation. Save the generated database and copy the directory configured as `UPLOAD_DIR`.
2. Restore the snapshot as the new `DB_PATH` on a persistent disk, and restore the media files to the new `UPLOAD_DIR`. Bring the original `DATA_ENCRYPTION_KEYS` with every active key version. Keep the old application and backup available for rollback.
3. Start the revised application. Opening an older SQLite file adds the email notification status column automatically. Existing enquiry content and its encryption are preserved.
4. Compare record counts, check SQLite integrity, and test admin sign-in, an existing enquiry, media, draft and publish, and one new enquiry before switching traffic. Run the same checks against a staging copy first.

For an older site using a different database or CMS, export it and map the data to the tables in `src/db.js`. Preserve IDs and relationships, timestamps, status values, draft and published content, and media references. Import into a staging SQLite file in a transaction, encrypt enquiry data through the app's existing encryption functions, and check all data before cutover. Reuse password hashes only when compatible, or require new passwords.

### Public asset delivery

The app serves Inter locally and provides smaller image choices for the bundled logo, projects and team photos. Public HTML, CSS and JavaScript support Brotli or gzip. Versioned assets use long-lived production cache headers. If you enable CDN caching for HTML, invalidate the homepage after publishing and exclude the admin, previews and contact responses.

## 6. Project layout
```
server.js            start-up
src/app.js           routes, security middleware, auth, admin API
src/render.js        public page templates (design)    src/content.js  content model + validation
src/crypto.js        encryption, argon2id, TOTP        src/db.js       database schema
public/              site.css, site.js, images         admin/          admin panel UI
scripts/             create-owner, gen-secrets, rotate-keys, backup
tests/               automated tests                   render.yaml, Dockerfile, .github/workflows
```
To change the look, edit `public/site.css` and `src/render.js`. To change wording or images, use the admin.

## 7. Production verification
Set your production secrets and domain, test SMTP and Turnstile with your provider settings, and verify the privacy notice reflects your deployment and retention policy. See `SECURITY.md` for the controls and their limitations.
