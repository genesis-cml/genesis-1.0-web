<p align="center">
  <img src="public/mark.webp" alt="GENESIS 1.0 logo" width="170">
</p>

<h1 align="center">GENESIS 1.0</h1>

<p align="center">
  A 24-hour national hackathon at Global Academy of Technology, Bengaluru.<br>
  13–14 March 2027 · 80 teams · ₹60,000 in prizes
</p>

<p align="center">
  <a href="https://genesis-10-web.vercel.app/">Website preview</a> ·
  <a href="https://www.instagram.com/genesis.cml/">Instagram</a> ·
  <a href="mailto:genesis.cml@gat.ac.in">Contact</a>
</p>

## About the website

GENESIS 1.0 is a national hackathon hosted by the Department of CSE (AI & ML) at Global Academy of Technology. Teams of two to four students have 24 hours to turn a problem statement revealed on campus into a working prototype.

The website follows a train journey through the event. Visitors can explore the competition, choose a domain and register their team. The team dashboard is coming soon.

## Explore the homepage

| Section | What you’ll find |
| --- | --- |
| [Home](https://genesis-gat-sakura-2027.dotingpenguin256.chatgpt.site/#home) | Event dates, venue, countdown, announcements and available team spots |
| [Sponsors and hosts](https://genesis-gat-sakura-2027.dotingpenguin256.chatgpt.site/#hosts) | Sponsor logos, Global Academy of Technology and the organising CSE (AI & ML) department |
| [About](https://genesis-gat-sakura-2027.dotingpenguin256.chatgpt.site/#about) | How teams move from the opening brief to the final presentation |
| [Domains](https://genesis-gat-sakura-2027.dotingpenguin256.chatgpt.site/#domains) | Project ideas and expectations for software development, AI and machine learning, and cybersecurity |
| [Prizes](https://genesis-gat-sakura-2027.dotingpenguin256.chatgpt.site/#prizes) | How the ₹60,000 prize pool is divided |
| [Timeline](https://genesis-gat-sakura-2027.dotingpenguin256.chatgpt.site/#timeline) | The event schedule from check-in to the awards ceremony |
| [Guidelines](https://genesis-gat-sakura-2027.dotingpenguin256.chatgpt.site/#guidelines) | Team size, college IDs, QR passes and presentation requirements |
| [Jury](https://genesis-gat-sakura-2027.dotingpenguin256.chatgpt.site/#jury) | The judges who evaluate projects |
| [Crew](https://genesis-gat-sakura-2027.dotingpenguin256.chatgpt.site/#crew) | Automatic introductions, team filters and an organiser directory |
| [Partners](https://genesis-gat-sakura-2027.dotingpenguin256.chatgpt.site/#partners) | Organisations supporting the event and ways to get involved |
| [FAQ](https://genesis-gat-sakura-2027.dotingpenguin256.chatgpt.site/#faq) | Answers about registration, team codes and problem statements |
| [Registration](https://genesis-gat-sakura-2027.dotingpenguin256.chatgpt.site/#registration) | How to register a team or access an existing registration |
| [Contact](https://genesis-gat-sakura-2027.dotingpenguin256.chatgpt.site/#contact) | Tap-to-call registration and general support contacts |

## Participant pages

- **[Team registration](https://genesis-gat-sakura-2027.dotingpenguin256.chatgpt.site/register)** lets the team lead choose a domain, add members, submit college IDs and track approval.
- **[Team dashboard](https://genesis-gat-sakura-2027.dotingpenguin256.chatgpt.site/desk)** shows the upcoming team access page.


## Project structure

```text
genesis-1.0-web/
├── frontend/          # Static HTML/CSS/JS UI + local dev server & API proxy (port 4173)
│   ├── public/        # Homepage, registration, and team desk assets
│   ├── backstage/     # Organiser desk and QR scanner UI
│   └── preview/       # Build, serve, and test scripts
├── backend/           # TypeScript + Hono API server (port 8787)
│   ├── src/
│   │   ├── index.ts   # Hono routes (/api/health, /api/desk, /api/portrait)
│   │   ├── db/        # LibSQL / SQLite D1-compatible adapter & auto-migrations
│   │   ├── storage/   # Cloudflare R2 S3-compatible adapter (with local fallback)
│   │   └── lib/       # Core GENESIS event, registration, and pass logic
│   └── drizzle/       # SQLite schema migrations
```

## Local development

```bash
# 1. Start the Hono backend (http://127.0.0.1:8787)
npm run dev:backend

# 2. Start the frontend + /api proxy (http://127.0.0.1:4173)
npm run dev:frontend
```

For Cloudflare R2, copy `backend/.env.example` to `backend/.env` and set `R2_ACCOUNT_ID`, `R2_BUCKET`, `R2_ACCESS_KEY_ID`, and `R2_SECRET_ACCESS_KEY`.
