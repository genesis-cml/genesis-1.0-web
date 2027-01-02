# GENESIS local Cloudflare testing

Use this mode to test registration and partner enquiries on a development machine. It loads the Cloudflare Turnstile widget and calls Cloudflare Siteverify using their public test pair. Wrangler emulates D1, R2 and the upload rate limiter on the same computer. Email stays in preview mode. No Cloudflare account login or Vercel proxy secret is required.

## Start

1. Extract this update into a new folder. Keep your original private files and databases in their existing location. Use your existing local `backend/.env` in the new folder, or create one from `backend/.env.example`. Never copy the contents of `worker-secrets.test.json` into the local file.
2. Keep your existing local owner email, Google client ID and secret, session secret and application encryption key. The five fields are `GENESIS_OWNER`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_SECRET` and `GENESIS_APPLICATION_KEY`. The last two must be distinct. Leave local `TURNSTILE_SITE_KEY` and `TURNSTILE_SECRET_KEY` empty or absent. Do not enter R2 access keys or Turso credentials. Quote-free values are expected.
3. Confirm these two lines in `backend/.env`.

```dotenv
GENESIS_ORIGIN=http://127.0.0.1:8787
GENESIS_MAIL_MODE=preview
```

4. From the extracted project root with Node 24 installed, run the following commands.

```sh
npm run setup
npm run dev:cloudflare
```

5. Open [GENESIS](http://127.0.0.1:8787/). The [health check](http://127.0.0.1:8787/api/health) should show `"storage":"cloudflare-local"` and `"db":"ready"`. Use the exact same host and port for the Google callback, `http://127.0.0.1:8787/auth/callback`. If your existing loopback origin uses another port, use that same port everywhere. This command serves both frontend and backend. Stop any other server using that port first.
6. Test the partner form with synthetic details. For registration, sign in to [Organisers](http://127.0.0.1:8787/organisers) using the configured owner account and open registration in this local database. It starts closed. Visit [Register](http://127.0.0.1:8787/register) with a test lead account and submit a demo screenshot and unique sample reference. Never upload real bank details or actual ID cards. Payment is simulated.

## What stays separate

- This command listens only on `127.0.0.1`, reads the local `backend/.env` and ignores remote database settings. It never reads the test Worker secrets file. Your existing local SQLite records will not appear in this fresh environment.
- Cloudflare development data persists under `backend/.wrangler/genesis-local/`. Keep the local encryption key stable to reopen it. Do not commit that directory or either private settings file.
- The normal `npm start` path after building still uses the original Node storage. Neither mode changes the hosted event database or bucket.
- The public Turnstile test pair exercises the widget, network request and success flow. It does not measure real bot detection. A real deployment still requires its own widget keys and strict hostname and action checks. Never add public test keys to the Worker secrets file. If you explicitly set a local pair, use a dedicated development widget configured for the loopback hostname.
- If verification fails, check connectivity to `challenges.cloudflare.com` and local filtering extensions. The form will reject an unavailable verification service. No real OAuth, email or payment credentials are included in the ZIP.
- Run `npm test` to repeat the full regression suite. The new local tests use disposable state and mocked external responses. They verify isolated key handling, migrations, encrypted upload and storage persistence.

[Cloudflare test keys](https://developers.cloudflare.com/turnstile/troubleshooting/testing/) · [Wrangler local bindings](https://developers.cloudflare.com/workers/wrangler/api/#getplatformproxy)
