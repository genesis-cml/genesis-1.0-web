<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="frontend/src/assets/images/mark.webp">
    <img src="frontend/src/assets/images/mark-day.webp" alt="GENESIS 1.0 logo" width="170">
  </picture>
</p>

<h1 align="center">GENESIS 1.0</h1>

<p align="center">
  A 24-hour national hackathon at Global Academy of Technology, Bengaluru.<br>
  March 2027 · 80 teams · ₹60,000 in prizes
</p>

<p align="center">
  <a href="https://genesis-10-git-production-genesis-3f24.vercel.app/">Testing website</a> ·
  <a href="https://www.instagram.com/genesis.cml/">Instagram</a> ·
  <a href="mailto:genesis.cml@gat.ac.in">Contact</a>
</p>

## About the website

GENESIS 1.0 is a national hackathon hosted by the Department of CSE (AI & ML) at Global Academy of Technology. Teams of two to four students have 24 hours to turn a problem statement revealed on campus into a working prototype.

A train journey connects the campus, competition and people behind GENESIS. Along the way, visitors can switch between day and night scenes, explore the three domains and register a team.

## Explore the homepage

| Section | What you’ll find |
| --- | --- |
| [Home](https://genesis-10-git-production-genesis-3f24.vercel.app/#home) | Dates, venue, countdown and announcements |
| [Sponsors and hosts](https://genesis-10-git-production-genesis-3f24.vercel.app/#hosts) | Sponsor logos, Global Academy of Technology and the organising CSE (AI & ML) department |
| [About](https://genesis-10-git-production-genesis-3f24.vercel.app/#about) | How teams move from the opening brief to the final presentation |
| [Domains](https://genesis-10-git-production-genesis-3f24.vercel.app/#domains) | Project ideas and expectations for software development, AI and machine learning, and cybersecurity |
| [Prizes](https://genesis-10-git-production-genesis-3f24.vercel.app/#prizes) | How the ₹60,000 prize pool is divided |
| [Timeline](https://genesis-10-git-production-genesis-3f24.vercel.app/#timeline) | The event schedule from check-in to the awards ceremony |
| [Guidelines](https://genesis-10-git-production-genesis-3f24.vercel.app/#guidelines) | Team size, on-campus rounds, presentations and judging |
| [Jury](https://genesis-10-git-production-genesis-3f24.vercel.app/#jury) | The judges who evaluate projects |
| [Crew](https://genesis-10-git-production-genesis-3f24.vercel.app/#crew) | Organiser profiles grouped by team and role |
| [Partners](https://genesis-10-git-production-genesis-3f24.vercel.app/#partners) | Organisations supporting the event and ways to get involved |
| [FAQ](https://genesis-10-git-production-genesis-3f24.vercel.app/#faq) | Answers about registration, check-in and problem statements |
| [Registration](https://genesis-10-git-production-genesis-3f24.vercel.app/#registration) | How to register a new team or resume a saved application |
| [Contact](https://genesis-10-git-production-genesis-3f24.vercel.app/#contact) | Tap a number to open WhatsApp or press and hold to copy it |

## Participant pages

- **[Team registration](https://genesis-10-git-production-genesis-3f24.vercel.app/register)** lets the lead sign in with Google, select a domain, add members and submit a sample screenshot for review. Payment is simulated. No money should be transferred.
- **[Team dashboard](https://genesis-10-git-production-genesis-3f24.vercel.app/desk)** is coming soon. For now, leads can check their registration status by signing back in.

## Team codes and dashboard plans

Confirmation assigns the next number within the selected domain. Software Development starts at **SD-01**, Cybersecurity at **CS-01** and AI & ML at **AIML-01**. Existing confirmed teams keep their issued codes. Keep the domain counters in database backups when restoring the event.

The [v2 team dashboard plan](TEAM-DASHBOARD-V2.md) covers member sign-in and the lead’s first visit. This release keeps the dashboard in its coming-soon state.

## Security and verification

The `production` Git branch hosts the [testing website](https://genesis-10-git-production-genesis-3f24.vercel.app/). Use the `test` target for this preview. The `production` CLI target points to the live environment.

1. Run `npm run preflight -- test` to check the local configuration. Keep credentials and backup keys out of Git.
2. Run `npm test` and `npm run check:worker -- test` to test the application and check the Worker build without deploying it.
3. Before applying any remote migration, confirm that the target database is `genesis-v1-test` and verify a fresh backup.

## Opening registration for testing

Both databases start closed. Apply pending migrations through `0019_domain_team_codes.sql` to the test database during the testing release. Run `npm run check:site -- test` and confirm the printed address belongs to the test project.

1. On that test site, open `/organisers` and sign in as the event owner or a technical organiser.
2. In **Overview**, check the hostname under **Team registration**. Stop if it shows the official site.
3. Choose **Open registration** and confirm. Visit `/register` on the test site to verify it. Production uses a separate database and stays closed.
4. After testing, choose **Close registration** and confirm. New registrations stop immediately. Existing teams can still sign in, check status and finish payment.

The setting persists across deployments. Changes are logged. No configuration edit or redeploy is needed to switch it.
