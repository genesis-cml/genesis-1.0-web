# GENESIS 1.0 · Team preview

The default build is a frontend-only demo. Use the directory containing this README and `vercel.json` as the project root. The included configuration selects the build and installation commands.

## Demo and live modes

| Build setting | What opens at the root | What the mode button does |
| --- | --- | --- |
| `GENESIS_MODE=demo` or unset | Static demo with no functions, API, sign-in or backend dependencies to install | Shows that live mode is off |
| `GENESIS_MODE=live` | Original Vercel application with its real backend | Switches between the live site and the isolated demo under `/demo/` |

The button is in the homepage updates strip and in the lower-right corner of the other screens. A live build requires the existing backend settings listed in `.env.vercel.example`, a prepared database, Google sign-in and file storage. Keep credentials in server environment variables. The live build checks for required settings and stops if any are missing. It does not run migrations. Payment instructions remain under the existing event owner's controls.

Changing the build setting requires a rebuild. A URL or browser preference cannot enable the backend in a demo-only build. In a live build, the button changes the current page without copying records, files, team codes or form data. Switching to the demo leaves any live login intact.

## Try the demo

1. Open `/register` and choose **Use sample details**. Complete the member steps, skip the optional files, and submit the simulated proof. No money or email is sent.
2. Choose **Review as organiser**, check the demo acknowledgement and select **Approve team**. Return to the registration tab for the team code and passes.
3. Open `/desk` to switch teams. Meridian starts with an example brief, a timer and presentation uploads enabled. Use **View pass** and **Try check-in** to simulate attendance and meal stamps.
4. At `/access/organiser`, try **Crew profiles**, **Rounds & PPTs**, staff role previews, attendance exports, announcements and event dates. Check crew changes at `/#crew`. The scanner also opens directly at `/access/night-shift`.

Use fictional data and sample files. Demo data stays in IndexedDB in the same browser profile and site origin. Tabs share changes, while other devices, browsers and preview URLs have independent records. The scanner can select a demo participant without camera access. The organiser sidebar’s **Reset demo** restores the original sample data and removes locally saved files.

## Local checks

Use Node.js 22.13 or newer. Run `npm run dev` to serve only the static demo on the loopback address shown in the terminal. No package installation is required for this local preview. Run `npm test` for offline checks of the static files, demo operations, QR codes and mode routing. These tests use an in-memory storage adapter.

The Vercel commands are `node preview/install.mjs` and `npm run build:vercel`. Output is written to `.vercel/output`. The demo templates and browser scripts under `preview/` reuse shared visual assets from `public/` and `backstage/`. The original backend remains in place. The previous package manifests, Vercel configuration and README are preserved in `original-config/`.
