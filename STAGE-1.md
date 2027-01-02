# GENESIS 1.0 | Stage 1 security handoff

This is the source project based on `genesis-1.0-web-production.zip`. It keeps the artwork, logos, fonts, CSS, day and night scenes, train, falling petals, college details and registration layout. New UI is limited to verification when needed, the privacy notice, error feedback and a conditional staff storage warning. Payment stays in demo mode.

**No cloud changes are included in the verification results.** The Git branch named `production` is the test branch. The CLI target named `production` is live. Use `test` for the next verification stage. The ZIP contains no deployment secrets.

## Run the checks

Use Node 24 from the extracted project root.

```sh
npm ci --ignore-scripts
npm run setup
npm --prefix vercel-test ci --ignore-scripts
npm run typecheck:backend
npm test
npm run check:worker -- test
for project in . backend frontend vercel-test; do
  npm --prefix "$project" audit --audit-level=moderate
done
```

The verification workflow runs on pull requests and pushes to `main` and `production`. It uses synthetic records and local services. It has read-only repository permissions and no deployment steps. The separate backup workflow is opt-in.

For a local preview, use a private `backend/.env` based on `backend/.env.example` and the same loopback origin as your browser. Build and run `npm start`. Local development may omit both Turnstile keys on HTTP at 127.0.0.1 only. The Worker requires both. Keep local and cloud databases separate.

## Protections and operational choices

| Operation | Server limit |
| --- | --- |
| Partner enquiry | 3 per 10 minutes per normalised email, with an additional edge limit of 60 per minute per network address |
| New registration | 5 per 10 minutes per signed-in account |
| Demo screenshot | 5 per minute per account at the edge and database |
| Registration status | 30 per minute per signed-in account |
| Organiser mutations | 30 per minute per account |
| XLSX exports | 5 per minute per organiser |
| Replies, retries and requested correction messages | 10 per minute per organiser, also subject to the mutation limit |
| Proof downloads, code reveals and read requests | 15, 12 and 90 per minute respectively, per organiser |

A separate shared-network ceiling of 1,200 requests per minute protects the other Worker routes. Unauthenticated registration status returns only the open flag and sign-in state. The limits above are starting settings. Check them on the campus network before the event.

- **Identity and access.** Google OAuth uses state and PKCE. Existing browser sessions require a new sign-in after the migration. New sessions expire after eight hours. POST sign-out revokes that session. Granting, changing or revoking staff access invalidates all sessions for the affected address. Each authorised request checks the current role. The original technical staff role still manages access. Registration and technical staff can see proofs. Partnership staff cannot. Only the owner can see the last 30 activity records.
- **Request safety.** The Vercel middleware signs backend requests with a short-lived HMAC over method, path, timestamp and an opaque client identifier. Direct unsigned Worker requests fail before database access. Form mutations require the configured origin and the correct application header. Only new team applications and partner submissions request Turnstile. Server verification checks action and hostname and rejects provider failure. The OAuth, registration, dashboard and staff responses are private. Only successful public announcement responses without a query have a five-minute CDN cache directive.
- **Data handling.** The connected v1 routes use bound database values, escaped HTML or text nodes for user content and literal Excel cells. The legacy event and upload routes remain disconnected. Do not expose them without separate review. Audit entries identify staff, operation and subject without storing screenshot contents, team codes or tokens. Do not enable raw request, cookie, callback-query or payment logging.
- **Registration.** The account, normalised team name and 80-place limit are enforced during the database write. New UTR/RRN fingerprints are keyed, case independent and unique across teams. Existing per-application digests are checked for compatibility. Rejected or removed registrations release the reference. No historical records are rewritten to resolve pre-existing duplicates.
- **Uploads.** Demo PNG/JPEG only, up to 1,900,000 bytes, at most 8,192 pixels per side and 12 megapixels. PNG validation includes CRC, bounded decompression and row validation. JPEG validation checks marker structure, dimensions and scan boundaries. These checks do not constitute malware scanning. Screenshots are encrypted and returned as attachments. Storage warnings appear for technical staff at 80% of a configured limit. Keep the private bucket inaccessible to the public.
- **Retention decision to review before migration.** Rejected and removed proofs enter cleanup immediately. Confirmed demo proofs enter cleanup 30 days after confirmation. This applies to existing confirmed demo applications using the stored update time. The readable reference is removed with the receipt. The unique digest remains. Pending proofs stay available for review until a decision. Review unresolved submissions after the event. Encrypted removed-registration records are cleared in batches starting 30 April 2027 IST. The existing five-minute scheduled job processes bounded batches and retries ordinary cleanup. Encrypted backup copies have their own retention window.

## Stage 2 prerequisites

1. Secure a verified snapshot before migrating. Preserve the original `GENESIS_APPLICATION_KEY` for existing data. Never replace that key with a new value on a populated database.
2. Use a separate Turnstile widget for the test hostname. Configure the Worker values `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY`. Only the site key is returned to browsers. Set `GENESIS_PROXY_SECRET` to an independent random 32-byte value encoded as 64 lower-case hex characters. Set the same value in the test Worker secrets and the matching Vercel server environment. Keep it out of public variables and build output.
3. Preserve the existing test secrets file if you have one. Add the three new settings privately. For a new empty test setup only, `npm run init:secrets -- test` writes a non-overwriting template. Fill the owner and Google OAuth fields. The OAuth callback is the exact test origin followed by `/auth/callback`. Keep mail in preview mode.
4. Use `npm run configure -- test SITE WORKERS_SUBDOMAIN D1_UUID` with the actual isolated values, then `npm run preflight -- test`. This rebuilds the ignored test frontend configuration. For the branch preview set `GENESIS_TEST_SUBDOMAIN` to the Workers account prefix in Vercel. Ensure dependency installation is enabled and the routing middleware is included.
5. During an authorised test release apply pending migrations through `backend/drizzle/0018_security.sql` to the **test** database before enabling the new Worker. Coordinate the Worker and frontend update because the signed request check will reject an older frontend. Confirm the scheduled job and rate-limit bindings are active. Do not open registration automatically.
6. Verify the deployed preview with `npm run check:site -- test`. Exercise real Google sign-in and logout, Turnstile for both forms, role revocation, private attachment download, announcements, quota handling and cron cleanup with synthetic records. Check cache hits and bypass on demand at the actual CDN. Confirm that direct unsigned Worker access returns 403. Keep real payment and live email disabled. Run a separate authorised staging capacity test before opening to students.

## Backup and local recovery

Set `GENESIS_BACKUP_KEY` in a private environment using an independent 32-byte random key encoded as 64 lowercase hex characters. Secure it separately from the application encryption key. Use Cloudflare credentials scoped to the test database. Run from a private host with encrypted storage.

```sh
node backend/backup.mjs export test "$HOME/genesis-backups"
node backend/backup.mjs verify "$HOME/genesis-backups/FILE.gdbk"
node backend/backup.mjs restore "$HOME/genesis-backups/FILE.gdbk" "$HOME/genesis-restore/new.db"
```

Replace `FILE.gdbk` with the printed filename. Export reads the selected remote D1 database. It uses a temporary private directory for SQL, authenticates and encrypts the file with AES-256-GCM, tests a local restore and stores only the encrypted backup. Verify and restore never contact Cloudflare. Restore requires a fresh output path outside the project. It checks SQLite integrity, foreign keys and expected tables, then clears sessions. Use only backups created by a trusted operator. Protect and remove the local plaintext database when the exercise is complete. If the export host crashes, check for temporary `.genesis-` directories before reuse.

The scheduled test backup is off by default. For a private repository, protect the `genesis-test-backup` environment on the trusted default branch. Add `GENESIS_BACKUP_KEY`, `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` as environment secrets. Set the repository variable `GENESIS_TEST_BACKUPS` to `enabled` only when ready. The workflow runs at 20:17 UTC daily, verifies recovery before upload and retains encrypted artifacts for seven days. Keep a separately secured copy outside GitHub.

D1 backups do not include R2 contents, OAuth credentials or encryption keys. Keep separate restricted backups of those, the Worker configuration and the matching source revision. For recovery, restore to an isolated environment first, keep mail disabled, compare R2 object keys and byte counts with `r2_objects` and verify a sample decryption. Restore neither stale sessions nor expired proofs. Resolve uncertain storage writes only after outstanding operations are drained. Never clear the storage ledger to bypass a quota.

## Verification performed

- TypeScript, frontend and backend builds, frontend experience checks and 35 automated tests passed. All four npm audit checks reported zero known vulnerabilities at test time. The test Worker dry run passed.
- Applied all 19 migrations to a disposable local D1 database, exported it, encrypted it and restored a new local database. SQLite integrity passed and both audit and retention triggers survived the restore.
- Tested Node, local D1/R2 emulation and bundled Worker routes. Local Chromium checks exercised partner and registration submissions, refresh, sign-out and page loading at 1440 × 900 dark and 390 × 844 light. External service responses and signed-in browser data were simulated.
- The timer simulation recorded 4,800 scheduled requests for 400 continuously visible clients over an hour, compared with 48,000 at the old interval. This measures scheduling only. No live load test was performed.
- Test and live preflights intentionally block deployment from this source copy until the missing generated test frontend, real routing and private credentials are configured. The test suite also exercises preflights against isolated fixture configurations. No live OAuth, Turnstile, mail, cloud restore or GitHub Actions run was performed.

