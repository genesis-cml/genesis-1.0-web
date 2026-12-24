/**
 * Genesis 1.0 — Shared Event & Official Prize Pool Configuration
 * Single source of truth across 3D vault counter, map labels, landing page, tracks & breakdown.
 */
export const EVENT_CONFIG = {
  brand: 'Genesis 1.0',
  edition: 'Shogunate Edition',
  tagline: 'National Level Hackathon · Where Ideas Awaken & Build the Future',
  host: 'Global Academy of Technology, Bengaluru',
  department: 'Department of CSE (AI & ML)',
  duration: '24-Hour Build Sprint',
  datesLabel: 'Dates TBA · Coming Soon',
  registrationStatus: 'Registration Opening Soon',
  // Set an ISO launch date here once official registration date is announced; null shows "Registration Opening Soon" status timer
  countdownTargetIso: null,
  prizePool: {
    totalAmount: 60000,
    totalFormatted: '₹60,000',
    shortLabel: '₹60K',
    podium: [
      {
        id: 'first',
        rank: '1st Place',
        amount: '₹25,000',
        shortAmount: '₹25K',
        numeric: 25000,
        tierClass: 'is-first',
        subtitle: 'Grand Champion · Top overall build',
        spotlight:
          '₹25,000 Grand Prize awarded to the highest-scoring overall team across innovation, execution, impact, and craft.',
      },
      {
        id: 'second',
        rank: '2nd Place',
        amount: '₹15,000',
        shortAmount: '₹15K',
        numeric: 15000,
        tierClass: 'is-second',
        subtitle: 'First Runner-Up · Standout engineering',
        spotlight:
          '₹15,000 Runner-Up Prize recognizing exceptional technical architecture, working reliability, and demo polish.',
      },
      {
        id: 'third',
        rank: '3rd Place',
        amount: '₹10,000',
        shortAmount: '₹10K',
        numeric: 10000,
        tierClass: 'is-third',
        subtitle: 'Second Runner-Up · High-potential build',
        spotlight:
          '₹10,000 Third Prize celebrating bold problem framing, rapid execution, and clear real-world potential.',
      },
    ],
    bounties: [
      {
        id: 'social-impact-bounty',
        rank: 'Special Track',
        title: 'Best Social Impact',
        amount: '₹5,000',
        shortAmount: '₹5K',
        numeric: 5000,
        subtitle: 'Highest measurable civic, climate, accessibility, or community benefit.',
        spotlight:
          '₹5,000 Special Bounty for the prototype delivering the clearest positive social, civic, or sustainability impact.',
      },
      {
        id: 'uiux-open-bounty',
        rank: 'Special Track',
        title: 'Best UI/UX · Open Innovation',
        amount: '₹5,000',
        shortAmount: '₹5K',
        numeric: 5000,
        subtitle: 'Peak visual craft, interaction polish, or fearless open-ended invention.',
        spotlight:
          '₹5,000 Special Bounty celebrating unforgettable interface design, usability, and unconventional open innovation.',
      },
    ],
  },
};
