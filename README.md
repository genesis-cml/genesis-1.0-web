<p align="center">
  <img src="public/mark.webp" alt="GENESIS 1.0 logo" width="170">
</p>

<h1 align="center">GENESIS 1.0</h1>

<p align="center">
  A 24-hour national hackathon at Global Academy of Technology, Bengaluru.<br>
  13–14 March 2027 · 80 teams · ₹60,000 in prizes
</p>

<p align="center">
  <a href="https://genesis-10-web.vercel.app/">Live website</a> ·
  <a href="https://www.instagram.com/genesis.cml/">Instagram</a> ·
  <a href="mailto:genesis.cml@gat.ac.in">Contact</a>
</p>

## About

GENESIS brings student teams together for a day of building, collaboration, and competition. This project includes the event website and tools for registration and event-day operations.

## Website

- Event information, schedule, domains, and organiser profiles
- Team registration and QR passes
- Organiser review, announcements, presentation management, and participant check-in

## Team preview

The `v1-preview` branch runs as a frontend-only demo by default. The homepage, registration form, team dashboard, organiser desk and scanner share one set of sample records in your browser.

[Run locally](#run-locally) · [Try the demo](#try-the-demo) · [Switch modes](#switch-modes) · [Push to GitHub](#push-to-github) · [Deploy to Vercel](#deploy-to-vercel)

### Run locally

Use Node.js 22.13 or newer. Open a terminal in the folder containing `package.json` and `vercel.json`, then run the following command.

```bash
npm run dev
```

Open [localhost:4173](http://127.0.0.1:4173/) or the address printed in your terminal. The local demo needs no dependency installation, credentials or database. Run `npm test` to check the static pages, demo workflows, QR codes and mode switching.

### Try the demo

| Page | Path | What to try |
| --- | --- | --- |
| Event website | `/` | Explore the domains, schedule, announcements and themes |
| Crew | `/#crew` | Filter the roster and check published profile changes |
| Registration | `/register` | Register a sample team and review its status |
| Team dashboard | `/desk` | Switch teams, read a brief, upload a presentation and view passes |
| Organiser desk | `/access/organiser` | Review requests, manage crew and staff, set timers and export attendance |
| Scanner | `/access/night-shift` | Record check-ins and meals with a QR code or sample participant |

#### Walk through registration and check-in

1. Open **Registration** and select **Use sample details**. Complete the member steps, skip the optional attachments and submit the simulated payment proof.
2. Select **Review as organiser**. In the new tab, tick the review acknowledgement and select **Approve team**.
3. Return to the registration tab to see the team code and individual QR passes. Select **Open team dashboard**.
4. Choose **View pass → Try check-in** and confirm attendance. Close the pass and check the participant’s updated status. You can also select a sample participant in the scanner without using a camera.

To explore an active round immediately, select **Meridian** on the team dashboard. It starts with a sample problem statement, a running timer and presentation uploads enabled.

#### Update the crew and homepage

Open **Organiser desk → Crew profiles**. Edit a role, add a portrait or change who appears on the roster. Keep the roster published and open **View website** in the same browser to check the result. You can also publish announcements and edit event dates from **Overview**.

> **Use fictional details and sample files.** Demo payments and emails are simulated. Records and files stay in IndexedDB and survive reloads. Tabs on the same site in the same browser profile share changes. Other browsers, devices and preview URLs have separate data. **Reset workspace** in the organiser sidebar restores the sample records and removes locally saved demo files.

### Switch modes

| Vercel build setting | Site behaviour |
| --- | --- |
| `GENESIS_MODE=demo` or unset | Builds only static pages. Backend functions, sign-in and API routes stay inactive. |
| `GENESIS_MODE=live` | Builds the application with its backend. |

Set `GENESIS_MODE` in Vercel and rebuild to change modes. Visitors cannot switch modes on the website.

Live mode requires the server settings listed in [the environment example](.env.vercel.example), Google sign-in, a prepared database and file storage. Keep credentials in Vercel environment variables. The live build checks required settings and does not run database migrations. The event owner controls payment instructions separately.

### Push to GitHub

Use these steps once to create a fresh `v1-preview` branch from the downloaded ZIP. If the branch already exists, clone it and commit changes normally.

1. If you are retiring `varshith/v1-preview`, check for work you need to keep. On GitHub, open **Branches** and delete only `varshith/v1-preview`. Leave `main` unchanged.
2. Copy the repository URL from **Code → HTTPS**.
3. In a terminal, extract the ZIP into a new folder. Adjust the filename if needed.

```bash
cd ~/Downloads
mkdir genesis-preview
cd genesis-preview
unzip ../genesis-1.0-v1-preview.zip
git init -b v1-preview
git add .
git status
```

4. Check that `package.json`, `vercel.json` and `preview/` are at the repository root and that no private credentials are staged. Replace `YOUR_REPOSITORY_URL` with the HTTPS URL you copied.

```bash
git commit -m "GENESIS 1.0 frontend preview with demo and live modes"
git remote add origin YOUR_REPOSITORY_URL
git push -u origin v1-preview
```

This creates an independent branch with its own history. No merge into `main` is required.

### Deploy to Vercel

1. Open the project in the [Vercel dashboard](https://vercel.com/dashboard) and confirm the GitHub repository is connected. Keep **Production → Branch Tracking** set to `main`.
2. Under **Settings → Environment Variables**, set `GENESIS_MODE` to `demo` for **Preview**, scoped to `v1-preview`. The package also defaults to demo mode when the variable is unset.
3. Use the repository root as the project root. The included [Vercel configuration](vercel.json) supplies the install and build commands.

| Setting | Value |
| --- | --- |
| Framework preset | Other |
| Root directory | `./` |
| Install command | `node preview/install.mjs` |
| Build command | `npm run build:vercel` |
| Output directory | Leave the override disabled |
| Node.js | 22.x |

4. Open **Deployments** and find the build for `v1-preview`. If you changed variables after the push, redeploy that branch. If no build appears, choose **Create Deployment** and enter `v1-preview`.
5. Once the build is **Ready**, open **Visit**, check the homepage and team dashboard and share the branch preview URL with the team. The live website link at the top of this README points to the existing event site.

## Project structure

| Path | Purpose |
| --- | --- |
| `preview/` | Demo pages, browser storage, build configuration, build scripts and offline tests |
| `public/` and `backstage/` | Shared artwork, fonts, styles and interface scripts |
| `app/`, `lib/`, `hosting/` and `worker/` | Original application routes and server integrations |
| `db/` and `drizzle/` | Database definitions and migrations |
| `original-config/` | Original README, package manifests and Vercel configuration |

The Vercel build writes its output to `.vercel/output/`. The default demo build includes only static files.
