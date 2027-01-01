# GENESIS 1.0 · V1 deployment guide

Use this guide from the extracted **genesis-1.0-web-production** folder. Commands assume macOS, Linux or WSL, Node.js 24 and npm. Each numbered step starts at the project root unless it says otherwise.

**Release boundary.** This build connects registration and partner enquiries to a private organiser inbox. Records persist once deployed. The ₹1,000 transfer details are deliberately fictitious. Do not collect money or real financial screenshots. The team dashboard at `/desk` is a coming-soon page. A confirmation code is issued, but it does not unlock a participant portal yet. No college ID upload, QR pass, attendance, judging or PPT API is active.

**Before launch**, arrange an authorised Google account for the first technical organiser, access to the Vercel project and Cloudflare account, and a stable HTTPS website address. Live confirmations also need a sending domain you control and a Resend API key. You can test the entire approval workflow without sending any mail.

## 1. Understand what runs where

The project keeps the uploaded backend’s Hono/TypeScript services and SQL migration layout. The frontend uses the Sakura v17 pages and assets. Deploy the static frontend to Vercel and the API to one Cloudflare Worker. This path uses D1, a SQLite-compatible database, and a private R2 bucket. You do not need to manage a VM, PostgreSQL server or Redis instance for this release.

| Part | Where it runs | What it does |
| --- | --- | --- |
| `frontend/src`, `build.mjs`, `seo.mjs` | Vercel, root `frontend` | Builds public pages, data-free staff login shell, scripts, styles, local fonts, art, sitemap and robots file into `dist` |
| `frontend/vercel.json` | Vercel | Proxies `/auth/*` and `/api/*` to the Worker while the browser stays on the website domain |
| `backend/src/worker.ts`, `src/routes` | Cloudflare Workers | Google sessions, access checks, validation, exports, confirmation and mail retries |
| `backend/drizzle` | Cloudflare D1 binding `DB` | Applications, account IDs, partner enquiries, staff access, mail jobs and audit events |
| Private objects | Cloudflare R2 binding `BUCKET` | Encrypted sample screenshots. No public read access |
| `backend/src/index.ts` | Optional local Node server | Local SQLite and file storage for development |
| Google OAuth and Resend | External providers | Google handles sign-in. Resend delivers transactional confirmations in live mode |

The event root is `/`, the registration route is `/register`, the partnership form is `/#partners` and the data notice is `/privacy`. Privately share **`https://YOUR-SITE/organisers`** with approved staff only. The URL can be discovered. Google sign-in and server-side permissions protect every list, export, download and change.

## 2. Install and test the extracted project

Extract the ZIP in a fresh folder. Keep a backup of the current working website and make a new Git branch before replacing a deployed version. Keep the existing Git history. The archive does not contain a Git repository.

```bash
cd genesis-1.0-web-production
node --version
npm --version
npm run setup
npm test
npm run check:worker
```

- `setup` installs the locked backend dependencies including Wrangler. The frontend build uses Node built-ins.
- `npm test` rebuilds both parts. It runs local registration, role, upload, mail and Excel tests against Node and local Worker bindings. It checks production and preview search files separately. Google and Resend responses are simulated.
- `check:worker` bundles the Worker in dry-run mode. It does not deploy it.
- `npm run dev:frontend` serves a visual preview on `http://127.0.0.1:4173`. API requests need a running backend. Stop the preview with Ctrl+C before continuing.
- An initial `npm run preflight` will intentionally fail until you set real public identifiers and private credentials. It checks local configuration, not account ownership or network reachability.

Commit the source and lockfiles. Leave out dependency folders, generated builds, secrets, databases, backups and real uploads. Keep the root `.gitignore` when copying into another project. Do not put backend secrets in Vercel, GitHub, frontend code, screenshots or chat.

## 3. Choose the canonical Vercel address

1. In Vercel, open the existing project or import the Git repository as a separate project for rehearsal. Keep your current production deployment available for rollback.
2. Use **Root Directory = frontend**, **Framework Preset = Other**, **Build Command = npm run build**, **Output Directory = dist** and Node.js 24. Leave the install command at its default. If the repository contains a containing folder, select the folder that directly contains the frontend package.json.
3. Check the Production Branch setting. A push to `v1-preview` will update production only if it is configured as the production branch. A preview has its own hostname. Do not use the per-commit hostname for Google sign-in.
4. In Domains, choose one permanent public hostname. Use the stable production `.vercel.app` address or your own domain. Follow the DNS records Vercel displays for that project. Redirect alternate hostnames, including www or the apex as appropriate, to the selected address.
5. Record the address as `SITE`, including `https://` and without a trailing slash or path. If you need an initial deployment to reserve the address, keep it private while you finish setup. Unconfigured rewrites intentionally point to an invalid host.
6. Leave Vercel system environment variables exposed to the build so it can read `VERCEL_ENV`. The SEO build only allows indexing when the site origin is configured and `VERCEL_ENV=production`. A preview deployment always blocks indexing.

Do not point a public frontend preview at a production API for testing. For a full staging rehearsal use a dedicated Vercel project with its own stable address, independent Worker name, D1 database, R2 bucket, keys and Google redirect. The simplest isolation is a separate Cloudflare account with the same resource names. If using one account with different names, also change the D1 database name in the backend scripts, Wrangler config and preflight, and give the staging Worker a separate rate-limit namespace. Keep staging password-protected or otherwise restricted.

## 4. Create the Cloudflare resources

Enable Workers and R2 in your Cloudflare dashboard. Check usage allowances, billing requirements and budget notifications. Configure your Workers subdomain under Workers & Pages. For the included Worker name the resulting endpoint is `https://genesis-v1-api.YOUR-SUBDOMAIN.workers.dev`. Use the exact subdomain shown in your account.

```bash
cd backend
npx wrangler login
npx wrangler whoami
npx wrangler d1 create genesis-v1
npx wrangler r2 bucket create genesis-v1-private
cd ..
```

Choose the correct account if prompted. If a resource already exists, verify who owns it and what data it contains before reusing it. Do not overwrite a live event database. Copy the D1 **database UUID** returned by the create command. If Wrangler offers to add configuration to the project, decline duplicate bindings. This project already defines one `DB` binding and one `BUCKET` binding.

Leave the bucket private. Keep public r2.dev access and custom-domain access disabled. The browser uploads through the API, so this Worker deployment needs no public bucket CORS policy or S3 access keys. Do not add an automatic deletion rule until you have agreed on a retention and recovery period.

## 5. Connect the public settings and initialise the database

Replace all three quoted values below. The example strings are not working credentials. Run the commands in the same terminal.

```bash
SITE='https://YOUR-SITE.vercel.app'
API='https://genesis-v1-api.YOUR-SUBDOMAIN.workers.dev'
D1_ID='PASTE-YOUR-DATABASE-UUID'
npm run configure -- "$SITE" "$API" "$D1_ID"
npm --prefix backend run db:local
npm --prefix backend run db:remote
```

Use lowercase hostnames. If you chose a different bucket name, add it as the fourth argument to `configure`. Inspect the changes in `frontend/site.json`, `frontend/vercel.json` and `backend/wrangler.jsonc`. These three files contain public configuration and should go into Git. The two rewrites must end in `/api/:path*` and `/auth/:path*` on the same Worker.

Check the remote database name before confirming migrations. A new database receives 13 migrations, numbered 0000 to 0012. Apply `0012_member_names.sql` before deploying the updated organiser desk. It stores display names separately from access permissions. If upgrading any previous database, export it first. Never apply this release over an old database with unknown migration history or a missing application key. Test a copy separately and reconcile any existing application or team data.

## 6. Set up Google sign-in

1. Open [Google Cloud Console](https://console.cloud.google.com/), select or create the event project and open Google Auth Platform.
2. Set branding, a monitored support email and developer contacts. Supply the event homepage and `SITE/privacy` where required. Review that page with the event owner first, including the support address, approved data use and retention period.
3. Choose the appropriate audience. For students from other colleges and personal Gmail addresses, use External. While testing, add your own account and authorised testers where Google requires it. Complete any Google publication or verification steps applicable to your project before opening registration publicly.
4. Use basic OpenID scopes `openid email profile`. This project never asks to read anyone’s Gmail or send from a participant’s mailbox.
5. Under Clients, create a **Web application** client. Register the exact authorised redirect URI `https://YOUR-SITE/auth/callback`. If setting a JavaScript origin, use just `https://YOUR-SITE`. Do not use the Worker address as the callback.
6. Copy the client ID and client secret into your secure password manager. Use a separate local development client for the optional localhost flow.

Google sign-in identifies the lead and each organiser. The other team members only supply their email addresses in the form. Those addresses can be Gmail, college or other working addresses. The application does not verify member mailbox ownership, so have leads double-check their entries.

## 7. Create the secrets and deploy the Worker

For a **new** database, run this once in the root.

```bash
npm run init:secrets
```

Open the newly created `backend/worker-secrets.json` in a private editor. The script creates two independent keys using the system random generator and refuses to overwrite a file. For an existing installation restore the original secrets from your vault instead.

| Setting | Value |
| --- | --- |
| `GENESIS_OWNER` | The exact Gmail or Google Workspace address of the first trusted technical organiser |
| `AUTH_GOOGLE_ID` | OAuth Web client ID ending in `.apps.googleusercontent.com` |
| `AUTH_GOOGLE_SECRET` | Matching private Google client secret |
| `AUTH_SECRET` | Keep the generated session-signing key. Rotating it signs users out |
| `GENESIS_APPLICATION_KEY` | Preserve the generated 64-character lowercase hex string. It decrypts applications and R2 attachments |

**Back up the original application key securely before accepting any entries.** Losing it makes encrypted registrations and screenshots unreadable. A database restore alone cannot recover them. Never replace this key during an ordinary redeploy.

In a Git checkout, check that `git check-ignore backend/worker-secrets.json` prints the filename. If it does not, fix the ignore rules before staging anything. An already-tracked secret still needs to be removed from tracking and rotated.

```bash
npm run preflight
npm run check:worker
npm run deploy:cf
curl -fsS "$API/api/health"
```

The deploy command repeats preflight and uses the local Wrangler version with `--secrets-file`. Check the printed Worker URL against the API address configured in step 5. If different, run configure again using the exact URL. A healthy response has `ok: true`, `db: "ready"`, `storage: "r2"` and `storageReady: true`. This checks basic D1 and R2 access and required configuration. Real Google sign-in and outgoing mail each need a separate smoke test.

## 8. Deploy the website

Review the Git diff, especially the three public configuration files and the ignore rules. For a new release branch in an existing checkout, an example sequence from the repository root is below. Change the branch name if needed. Do not force-push or overwrite your old version.

```bash
git status --short
git switch -c genesis-v1-release
git add .gitignore .npmrc README.md HOSTING.md package.json package-lock.json frontend backend
git diff --cached --stat
git diff --cached --name-only
```

Check the staged file names before committing. Leave credentials, upload files, SQL dumps, local databases and generated builds out. Commit and push only after reviewing the staged changes.

```bash
git commit -m "feat: connect GENESIS registration and partnerships to the organiser dashboard"
git push -u origin genesis-v1-release
```

When ready, merge the reviewed release into the production branch for the selected Vercel project. Confirm the build ran from `frontend` and served the generated `dist`. Deploying the Vercel project does not deploy the Worker. If you change the Worker, deploy it separately. Leave automatic Vercel deployments restricted to trusted branches.

Run these checks against the live domain once DNS and HTTPS work.

```bash
npm run check:site
curl -fsS "$SITE/api/health"
curl -fsS "$SITE/robots.txt"
curl -fsS "$SITE/sitemap.xml"
curl -sSI "$SITE/lakeside.webp"
curl -sSI "$SITE/organisers"
```

The read-only site check tests the main pages, search files, icon, missing route, API and the first Google redirect. It does not log in, create records or send mail. A protected preview will return its own sign-in response. Use the intended production domain for this check.

## 9. Assign organiser permissions

1. Open `SITE/organisers` in a private window. Sign in with the Google account set as `GENESIS_OWNER`.
2. Open **Member access** and choose **Add member**. Enter the organiser’s name and exact Google email address, select a role, then choose **Add member**.
3. Send the organiser the private URL yourself. Saving access does not send a Google invitation or create an inbox. They sign in with that same Google account.
4. Choose **Edit** to change a name or role. **Delete** removes the member’s display name and organiser access after confirmation. Membership is checked on every data request. Removing access cannot recall an already downloaded workbook or screenshot.
5. Test a registration-only and a partners-only account in separate browser profiles. Test a regular participant account too. It must not see the organiser inbox. The configured owner retains full access. The owner and technical members can edit their own names. They cannot change their own roles or delete themselves. Only the owner can edit the owner’s name.

| Role | Registrations and screenshots | Confirm and retry email | Partners | Excel exports | Manage access |
| --- | --- | --- | --- | --- | --- |
| Registration only | Yes | Yes | No | Registrations | No |
| Partners only | No | No | Yes | Enquiries | No |
| Technical · Full access | Yes | Yes | Yes | Both | Yes |

Give full access only to trusted technical leads. Enable two-step verification on organiser and hosting accounts. Keep an owner recovery method and revoke staff who leave the team. Sessions last up to eight hours. Use the sign-out link on shared devices.

## 10. Verify the two submission flows

**Team registration.** Use a rehearsal environment and an authorised test Google account. One lead can create one registration. The team name must be unique. The public label reads “LIMITED spots”. The backend counts up to 80 teams including saved applications awaiting their demo payment. Unfinished applications do not expire automatically. Test records consume capacity, so keep rehearsal data out of production.

1. Start from the website’s registration section, choose a domain and sign in as the lead.
2. Enter a team name, domain and team size. Choose 2–4 people including the lead. Add a name, email, Indian mobile number and college for each person. The lead email is locked to the verified Google address. No college ID file is requested.
3. Check all values and consent before saving. Saving the Members step persists the application. A lead can now sign back in at `/register` to resume. Unsaved member entries are not recoverable after closing the tab.
4. Enter a fictional UTR/RRN like `GEN12345678`. Valid references contain 8–35 letters or numbers, at least one digit and no spaces. Attach a harmless sample JPG or PNG up to 4 MiB. Do not use a real banking image.
5. In the organiser inbox, refresh **Registrations**, open the team, check the details and download the sample screenshot. Choose **Confirm registration** once. It generates a shared team code. The lead can see it by signing back into registration. A second click cannot generate a second code.
6. Choose **Export to Excel**. The workbook contains one row per member, with the demo fee and reference on the lead row. It omits team codes and image contents. Times are in IST.

**Partner enquiries.** Open `/#partners`, send a test enquiry and copy the receipt reference. Refresh **Partner enquiries** and match the reference. Download the separate Excel workbook and verify one row per enquiry. The form writes directly to D1. It does not create a mail draft or send a confirmation email.

The inbox displays 12 records per page. Excel exports cover the entire selected section up to 1,000 records. If a section exceeds that limit, use the database export in step 13 for an authorised offline extraction. A SQL dump cannot be opened directly as an Excel workbook.

## 11. Enable automatic confirmation emails

**Who gets mail?** The lead’s verified Google address and each other member’s submitted email get individual messages. Every member receives the same team code and the link to `SITE/desk`. No recipient sees anyone else’s address. The staff allowlist has no effect on recipients. A confirmation explicitly describes the demo payment and the coming-soon dashboard.

**Who sends mail?** The implemented delivery method is the Resend HTTPS API. You can use one sender address on a verified domain or subdomain without creating a Gmail account for each organiser. Use a monitored sender if you want people to reply. You cannot verify gmail.com or vercel.app as your own sending domain. If the college manages DNS, have its administrator approve the sender and publish the provider’s records. Alternatively, use an event domain you control.

1. Keep `GENESIS_MAIL_MODE` at `preview` for rehearsal. Confirmations generate codes and unsent preview records. No email goes out in this mode.
2. In [Resend Domains](https://resend.com/domains), add the sender domain, for example the mail subdomain of your event domain. Copy the exact DNS records supplied by Resend into the authoritative DNS provider. Do not overwrite existing college mail records or add a duplicate SPF record for the same hostname. Wait for verification.
3. Create a sending-only API key scoped to the verified domain where available. Add these two **additional fields** to your existing ignored `backend/worker-secrets.json`. Keep all five original values. Use a plain address and a real sending key.

```json
{
  "GENESIS_FROM": "confirmations@mail.your-event-domain.tech",
  "RESEND_API_KEY": "REPLACE_WITH_YOUR_PRIVATE_KEY"
}
```

4. Set `GENESIS_MAIL_MODE` to `live` inside `vars` in `backend/wrangler.jsonc`. Run `npm run preflight` and `npm run deploy:cf`. Keep the deployed setting in sync with your release configuration. Check that the organiser inbox shows **Email on**.
5. Confirm one test team containing only addresses you control. Verify one separate message per participant, the same code, the right domain and working dashboard link. Check the provider log and spam folders. Use a separate API key for staging.
6. Future approvals send immediately. Previously confirmed preview records stay unsent until an authorised organiser deliberately selects **Send outstanding emails** for that team. Preview records are never bulk-mailed automatically.

Approval and queued delivery jobs are stored together. The Worker tries to send immediately. A scheduled handler runs every five minutes and processes up to eight due messages per run. Temporary errors are retried with increasing delays. After five unsuccessful delivery attempts, inspect the provider error and use the retry button after correcting it. Resend deduplicates the same idempotency key for 24 hours. Verify provider history before retrying older uncertain deliveries. **Accepted** means the provider accepted the message. It does not prove it reached the inbox. Bounces and actual delivery are visible in Resend, not synchronised back to this dashboard.

Plan for up to **320 initial messages** for 80 four-person teams. Check current daily, monthly and per-second limits before approving a batch. Do not assume a free plan can deliver all of them on one day. If the sender domain changes, previously issued codes keep their stored dashboard URL. Maintain redirects for any previous site hostname.

To pause new sending, change the mode back to `preview` and redeploy. Existing pending jobs resume on returning to live mode. For an alternative using a college Google Workspace sender, a developer would need to integrate the Gmail API or an approved mail relay and configure its separate authorisation. Google sign-in alone does not send mail. Never put a personal Gmail password in this project.

## 12. Search visibility, caching and performance

- **Discovery.** The production build generates `/sitemap.xml` with the canonical homepage and `/register`. Sections such as `#partners` are part of the homepage. The staff path is absent from public navigation, robots and sitemap. The desktop and mobile layouts use the same URLs. The holding page, staff login, privacy notice and error page have noindex metadata.
- **Search checks.** Verify site ownership in [Google Search Console](https://search.google.com/search-console/), submit `sitemap.xml`, inspect the homepage and registration page, and check the event with the [Rich Results Test](https://search.google.com/test/rich-results). Validate title, description, canonical origin and social image. A sitemap helps discovery but cannot guarantee ranking or rich results.
- **Event details.** Dates are 13–14 March 2027 in Bengaluru. No exact opening time is specified in the event markup. If dates change, update the homepage copy, `frontend/src/scripts/event-time.js`, `frontend/seo.mjs` and the date assertions in `backend/tests/site.test.mjs` together.
- **Cache policy.** Vercel hosts the static files. Art and fonts have a one-day browser lifetime and a one-hour stale revalidation window. Scripts, styles and discovery files revalidate. Version or rename changed art for immediate replacement. API, authentication and organiser responses must remain private and uncached. Do not add a cache-everything rule or a service worker that stores form data, sign-in responses or Excel files.
- **If using Cloudflare DNS with Vercel**, start with DNS only and use Vercel’s requested records. Avoid adding another caching proxy until you have tested cookies, redirects, files and cache headers. Do not cache the Worker API or any OAuth callback. D1 is authoritative. A separate Redis or KV cache adds no benefit to these private form writes.
- **Performance rehearsal.** Use a staging environment with fictional records. Check the intro, theme swap, ticket scroll, navigation, signup and return from `/desk` on an actual iPhone, Android and macOS Safari. Test slow networks and reduced motion. Check a near-4-MiB upload and a full 80-team workbook. Monitor Worker CPU, request errors, D1 latency and R2 operations. Cloudflare Workers Free has a small CPU allowance. Rehearse the heaviest exports and uploads on the intended plan before admitting traffic.
- **Abuse controls.** Input sizes, upload types, permitted operations and the request origin are checked. A Worker rate-limit binding covers partner submissions. A proxy can group many visitors under the same egress IP, so monitor 429 responses. If abusive submissions become a problem, add challenge verification before accepting more submissions.
- **Monitoring.** Configure an external HTTPS monitor for `SITE/api/health` every few minutes. Alert on non-200 responses. This check performs a database query and an R2 list operation, which count toward usage. Watch Cloudflare and Vercel dashboards and Resend errors. Avoid collecting request bodies, OAuth codes, team codes and cookies in logs.

## 13. Backups, recovery and later releases

Keep separate backups of D1, R2 and the application key. Excel exports are operational reports. They cannot restore the full app. Take at least daily backups while registration is open, before schema changes, before large approvals and after registration closes. Shorten the interval if the event needs a smaller recovery window. The following backups are manual unless you schedule them in your own environment.

From the project root on a trusted machine, use a private, encrypted backup destination outside the Git checkout. The example creates a time-stamped directory. Do not share its contents.

```bash
umask 077
BACKUP="$HOME/genesis-private-backups/$(date -u +%Y%m%dT%H%M%SZ)"
mkdir -p "$BACKUP"
cd backend
npx wrangler d1 export genesis-v1 --remote --output="$BACKUP/database.sql"
cd ..
```

For the bucket, configure [rclone for R2](https://developers.cloudflare.com/r2/examples/rclone/) on the backup machine with a separate read-only key scoped to the private bucket. Call that remote `genesisr2`. Replace the bucket name below if you changed it. The copy operation preserves object names and does not delete files from the bucket.

```bash
rclone copy genesisr2:genesis-v1-private "$BACKUP/objects"
rclone check genesisr2:genesis-v1-private "$BACKUP/objects" --one-way
```

Application details and screenshot contents are encrypted using the application key. Partner enquiries, account emails, staff addresses and operational metadata are readable to database administrators. Protect the entire SQL dump, object backups, staff devices, downloaded screenshots and workbooks. Keep the key separately in an access-controlled vault. Agree on retention, deletion and backup expiry with GAT before collecting participant information. There is no automatic personal-data expiry in this version.

**Rehearse a restore.** Use a new, empty recovery database and private bucket, with an isolated Worker and mail disabled. Import the saved SQL into that new database with `npx wrangler d1 execute RECOVERY-DB --remote --file=/absolute/path/database.sql` from the backend directory. Copy objects to the new bucket preserving their exact paths. Bind the recovery Worker to those resources with the original application key and a fresh session secret. Check counts, login, one known screenshot download and both Excel exports. Inspect restored mail jobs and access grants before allowing any live sends. Do not run the normal production migration command against the recovery database until the migration ledger has been checked.

D1 Time Travel also supports recent point-in-time recovery. Current documented windows are seven days on Workers Free and 30 days on Workers Paid. It does not roll R2 back. Verify a matching object backup and record the current state before any production restore.

**Later release order.** Keep the last working Git revision, Vercel deployment and Worker version. Back up data, test on staging, apply compatible migrations, deploy the Worker, check health, then release the frontend. To roll back a code-only fault, restore the compatible prior Worker and Vercel deployment. Avoid rewinding the database for a frontend bug. If you change the canonical domain, repeat the configure command, register the new Google callback, deploy both sides and submit the new sitemap.

## 14. Optional local end-to-end run

Copy `backend/.env.example` to `backend/.env` on your development machine only. Set `GENESIS_ORIGIN=http://127.0.0.1:8787`, a test owner, new independent development keys, a local Google Web client ID and its secret. Use the matching local Google callback `http://127.0.0.1:8787/auth/callback`. Keep mail in preview mode. Leave the Turso and S3 fields empty. To generate each development key, run `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` separately in a private terminal.

```bash
npm run build
npm start
```

Open `http://127.0.0.1:8787` directly. The Node server serves both the static build and API. It migrates `backend/local.db` and stores local attachments under `backend/.local-r2`. These files are ignored by Git. This is separate from Wrangler’s emulated D1. The Worker cron is not run by the local Node server. Rebuild after editing source files.

## 15. Common launch issues

| Symptom | Check first |
| --- | --- |
| Old frontend or an unstyled page | Vercel production branch, Root Directory, output folder and active deployment. Confirm a versioned stylesheet loads with a CSS content type. |
| Login reports redirect_uri_mismatch | Compare the exact scheme, host and `/auth/callback` in Google to the configured site. Check for www redirects. |
| Invalid sign-in state | Restart sign-in on the canonical domain. Check cookies and uncached `/auth/*` rewrites. Complete sign-in within ten minutes. |
| 401 or 403 in the staff inbox | Sign in with the exact authorised account. Verify the role, owner address and request origin. |
| 502 or 503 on forms | Check both rewrite targets, Worker deployment and secrets, D1 migrations, R2 binding and `/api/health` on both hosts. |
| Upload fails | Use a real JPG or PNG file containing sample content under 4 MiB. Check Worker CPU, request limits and R2 write access. |
| No email after approval | Check preview versus live, sender verification, provider limits, mailbox spelling, cron and the staff delivery status. Inspect provider logs before retrying. |
| Empty sitemap in production | Check `frontend/site.json`, Vercel system variables and Production environment. Redeploy. Local and preview builds intentionally omit public entries. |
| Old entries fail to decrypt | Stop writes, verify the original application key and storage binding, and inspect a backup. Do not generate a replacement key. |

## Provider references

- [Vercel builds](https://vercel.com/docs/builds/configure-a-build) · [rewrites](https://vercel.com/docs/rewrites) · [cache headers](https://vercel.com/docs/headers/cache-control-headers) · [system environment variables](https://vercel.com/docs/environment-variables/system-environment-variables)
- [D1 setup](https://developers.cloudflare.com/d1/get-started/) · [migrations](https://developers.cloudflare.com/d1/reference/migrations/) · [export and import](https://developers.cloudflare.com/d1/best-practices/import-export-data/) · [Time Travel](https://developers.cloudflare.com/d1/reference/time-travel/)
- [R2 bucket setup](https://developers.cloudflare.com/r2/buckets/create-buckets/) · [Worker bindings](https://developers.cloudflare.com/r2/api/workers/workers-api-usage/) · [R2 pricing](https://developers.cloudflare.com/r2/pricing/)
- [Worker deployment commands](https://developers.cloudflare.com/workers/wrangler/commands/workers/) · [secrets](https://developers.cloudflare.com/workers/configuration/secrets/) · [scheduled jobs](https://developers.cloudflare.com/workers/configuration/cron-triggers/) · [Worker limits](https://developers.cloudflare.com/workers/platform/limits/)
- [Google web OAuth](https://developers.google.com/identity/protocols/oauth2/web-server) · [sitemap guidance](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap) · [event metadata](https://developers.google.com/search/docs/appearance/structured-data/event)
- [Resend sender verification](https://resend.com/docs/dashboard/domains/introduction) · [sending API](https://resend.com/docs/api-reference/emails/send-email) · [retry protection](https://resend.com/docs/dashboard/emails/idempotency-keys) · [limits](https://resend.com/docs/api-reference/rate-limit)
