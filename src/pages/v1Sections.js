import './v1Sections.css';
import { EVENT_CONFIG } from '../data/eventConfig.js';

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export const DOMAINS_DATA = [
  {
    id: 'ai-agents',
    index: '01',
    kanji: '智',
    jpNum: '壱',
    accent: '#FF4935',
    title: 'AI & Autonomous Agents',
    tagline: 'Multi-agent reasoning, developer copilots, and real-world workflow automation.',
    description:
      'Build intelligent systems that perceive context, plan across tools, and collaborate reliably with humans under real latency, safety, and evaluation constraints.',
    deliverables: 'Working live agent demo with verifiable tool-call traces, fallback guardrails, and reproducible evaluation metrics.',
    judgingFocus: 'Reasoning reliability, real tool integration, latency/cost discipline, and human-in-the-loop safety.',
    prompts: [
      'Autonomous research, triage, or debugging agents with verifiable tool traces',
      'Local-first or edge-optimized multimodal assistants for low-bandwidth setups',
      'Guardrails, evaluation harnesses, and safe human-in-the-loop orchestration',
    ],
    tags: ['LLM Agents', 'RAG', 'Tool Use', 'Edge AI'],
    // Stylized monochrome/duotone robotic neural head illustration
    icon: `<svg width="46" height="46" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="square" aria-hidden="true"><path d="M18 22L24 14H40L46 22V42L38 50H26L18 42V22Z"/><path d="M24 28H30M34 28H40" stroke-width="3"/><path d="M26 38H38"/><path d="M32 14V8M12 26V36M52 26V36M18 31H12M46 31H52"/><circle cx="32" cy="6" r="2.2" fill="currentColor"/></svg>`,
  },
  {
    id: 'web3-open',
    index: '02',
    kanji: '鎖',
    jpNum: '弐',
    accent: '#DFFF00',
    title: 'Web3 & Open Innovation',
    tagline: 'Decentralized coordination, verifiable trust, and open-source developer tooling.',
    description:
      'Reimagine digital ownership, public goods infrastructure, or wild-card technical breakthroughs without boundaries — from zero-knowledge rails to open dev-tools.',
    deliverables: 'Open-source repository with working testnet/protocol demo, architecture diagram, and clear developer onboarding.',
    judgingFocus: 'Protocol originality, cryptographic or systems rigor, composability, and real developer utility.',
    prompts: [
      'Zero-knowledge or privacy-preserving identity and credential verification',
      'Transparent public-goods funding, DAO governance, or open supply-chain rails',
      'Open-source dev-tools, compilers, or protocols solving real engineering bottlenecks',
    ],
    tags: ['Open Source', 'ZK & Privacy', 'Protocols', 'Wildcard'],
    // Geometric interconnected isometric blocks illustration
    icon: `<svg width="46" height="46" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="miter" aria-hidden="true"><polygon points="32,8 50,18 32,28 14,18"/><polygon points="14,18 32,28 32,46 14,36"/><polygon points="50,18 32,28 32,46 50,36"/><path d="M32 46V56M14 36L8 40M50 36L56 40" stroke-dasharray="3 3"/><circle cx="32" cy="56" r="2.5" fill="currentColor"/><circle cx="8" cy="40" r="2.5" fill="currentColor"/><circle cx="56" cy="40" r="2.5" fill="currentColor"/></svg>`,
  },
  {
    id: 'social-impact',
    index: '03',
    kanji: '和',
    jpNum: '参',
    accent: '#387BFF',
    title: 'Social Impact',
    tagline: 'Civic accessibility, climate resilience, and inclusive community technology.',
    description:
      'Engineer practical, field-ready solutions that uplift underserved communities, protect ecosystems, and bridge everyday accessibility or civic service gaps.',
    deliverables: 'Accessible, mobile-first prototype with measurable impact thesis, offline/low-bandwidth consideration, and real user flow.',
    judgingFocus: 'Measurable community impact, inclusive accessibility, real-world deployability, and empathy in UX.',
    prompts: [
      'Assistive interfaces, multilingual voice access, and neurodiverse learning tools',
      'Hyper-local climate monitoring, waste reduction, or water/energy optimization',
      'Civic transparency, disaster response coordination, and rural connectivity',
    ],
    tags: ['Accessibility', 'Climate Tech', 'Civic', 'EdTech'],
    // Stylized graphic globe & orbital community network illustration
    icon: `<svg width="46" height="46" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" aria-hidden="true"><circle cx="32" cy="32" r="20"/><ellipse cx="32" cy="32" rx="9" ry="20"/><path d="M13 25H51M13 39H51"/><path d="M8 18C18 10 46 10 56 18" stroke-dasharray="4 3"/><circle cx="52" cy="15" r="3" fill="currentColor"/></svg>`,
  },
  {
    id: 'spatial-web',
    index: '04',
    kanji: '空',
    jpNum: '肆',
    accent: '#FF479F',
    title: 'AR/VR & 3D Web',
    tagline: 'Spatial computing, WebGL/WebGPU worlds, and interactive visual storytelling.',
    description:
      'Push browser-native 3D rendering, custom GLSL/TSL shaders, and spatial UX into memorable, high-framerate interactive experiences that run smoothly on everyday hardware.',
    deliverables: 'Live interactive 3D/XR web experience running smoothly at 60 FPS with responsive controls and polished visual direction.',
    judgingFocus: 'Visual craft, real-time frame-rate optimization, spatial interaction intuition, and creative shader engineering.',
    prompts: [
      'Interactive 3D product configurators, virtual campuses, or cultural preservation twins',
      'Browser-based WebXR training simulators and collaborative spatial whiteboards',
      'Custom GLSL shaders, procedural worlds, or expressive audiovisual playgrounds',
    ],
    tags: ['Three.js', 'WebXR', 'GLSL Shaders', 'Spatial UI'],
    // Original stylized anime-inspired geometric figure wearing a sleek VR visor
    icon: `<svg width="46" height="46" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="miter" aria-hidden="true"><path d="M20 26C20 17 25 12 32 12C39 12 44 17 44 26V36L37 44H27L20 36V26Z"/><rect x="16" y="23" width="32" height="11" rx="2" fill="currentColor" fill-opacity="0.22"/><path d="M21 28.5H43" stroke-width="2.4"/><path d="M16 54C18 47 24 44 32 44C40 44 46 47 48 54"/><path d="M12 20L18 24M52 20L46 24"/></svg>`,
  },
  {
    id: 'fintech-healthtech',
    index: '05',
    kanji: '脈',
    jpNum: '伍',
    accent: '#FFB830',
    title: 'FinTech & HealthTech',
    tagline: 'Trusted financial rails, fraud defense, and preventive care workflows.',
    description:
      'Design high-trust, privacy-first software for personal finance, micro-commerce, real-time fraud defense, clinical triage, and patient-centered preventive care.',
    deliverables: 'End-to-end interactive workflow with clear data privacy model, anomaly/triage logic, and resilient error handling.',
    judgingFocus: 'Trust & security architecture, regulatory/privacy awareness, clinical or financial accuracy, and clarity of UX.',
    prompts: [
      'Real-time UPI/payment anomaly detection and vernacular financial literacy copilots',
      'Preventive health screening, medication adherence, and streamlined clinic intake',
      'Privacy-safe health records or transparent micro-insurance claims automation',
    ],
    tags: ['FinTech', 'HealthTech', 'Security', 'Digital Public Infra'],
    // Stylized geometric pulse-shield illustration
    icon: `<svg width="46" height="46" viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="miter" aria-hidden="true"><path d="M32 8L52 16V33C52 45 43 52 32 56C21 52 12 45 12 33V16L32 8Z"/><path d="M18 32H25L29 22L35 42L39 32H46" stroke-width="2.6"/></svg>`,
  },
];

export const PRIZES_DATA = {
  totalLabel: `${EVENT_CONFIG.prizePool.shortLabel} Prize Pool`,
  totalFormatted: EVENT_CONFIG.prizePool.totalFormatted,
  podium: EVENT_CONFIG.prizePool.podium,
  bounties: EVENT_CONFIG.prizePool.bounties,
};

export const GUIDELINES_DATA = [
  {
    id: 'team-size',
    category: 'eligibility',
    categoryLabel: 'Teams & Eligibility',
    title: 'Team Size: 2–4 Builders',
    body: 'Form a squad of 2 to 4 participants. Cross-college and interdisciplinary teams pairing engineering, design, and product thinking are encouraged.',
  },
  {
    id: 'single-team',
    category: 'eligibility',
    categoryLabel: 'Teams & Eligibility',
    title: 'One Team Per Participant',
    body: 'Each hacker may belong to only one registered team and submit one primary project. Team rosters lock before the build sprint begins.',
  },
  {
    id: 'fresh-build',
    category: 'build',
    categoryLabel: 'Build & Conduct',
    title: 'Build Fresh During Genesis',
    body: 'All core code, UI designs, and custom models must be created during the hackathon window. Open-source libraries, APIs, and public datasets are welcome with credit.',
  },
  {
    id: 'conduct-ai',
    category: 'build',
    categoryLabel: 'Build & Conduct',
    title: 'Fair Play & AI Transparency',
    body: 'Respect fellow builders, mentors, and organizers. Zero tolerance for plagiarism or pre-built project recycling; clearly disclose any AI tools used.',
  },
  {
    id: 'submission-pack',
    category: 'submission',
    categoryLabel: 'Submission & Judging',
    title: 'Required Deliverables',
    body: 'Submit a public Git repository with a clear README, architecture overview, live working demo (or walkthrough video), and selected domain/bounty tags before freeze.',
  },
  {
    id: 'judging-rubric',
    category: 'submission',
    categoryLabel: 'Submission & Judging',
    title: 'Balanced 4-Pillar Judging',
    body: 'Jury scores weigh Innovation & Originality (25%), Technical Execution (25%), Real-World Impact (25%), and UI/UX & Pitch Clarity (25%).',
  },
];

export const CHECKLIST_DATA = [
  { id: 'repo', label: 'Public Git Repo & README' },
  { id: 'demo', label: 'Working Prototype / Video Demo' },
  { id: 'track', label: 'Primary Domain Selected' },
  { id: 'pitch', label: 'Architecture & Live Pitch Deck' },
];

export const TIMELINE_DATA = [
  {
    id: 'phase-1',
    phase: 'Phase 01',
    title: 'Registrations Open',
    status: 'Coming Soon',
    summary: 'Team sign-ups, domain interest selection, and early builder community onboarding go live.',
  },
  {
    id: 'phase-2',
    phase: 'Phase 02',
    title: 'Shortlist & Pre-Hack Briefing',
    status: 'Coming Soon',
    summary: 'Confirmed team passes, domain primer packs, and pre-event orientation session.',
  },
  {
    id: 'phase-3',
    phase: 'Phase 03',
    title: 'Opening Ceremony & Build Kickoff',
    status: 'Coming Soon',
    summary: 'Official welcome, bounty briefings, and the start of the Genesis 1.0 hacking sprint.',
  },
  {
    id: 'phase-4',
    phase: 'Phase 04',
    title: 'Mentor Checkpoints & Mid-Review',
    status: 'Coming Soon',
    summary: '1-on-1 architecture guidance, UI/UX reviews, and technical unblock sessions with mentors.',
  },
  {
    id: 'phase-5',
    phase: 'Phase 05',
    title: 'Submissions & Grand Demo Day',
    status: 'Coming Soon',
    summary: 'Code freeze, live jury pitches, and winners announced for the ₹60K Prize Pool.',
  },
];

export const FAQ_DATA = [
  {
    id: 'who-can-join',
    question: 'Who can participate in Genesis 1.0?',
    answer:
      'Genesis 1.0 welcomes students, developers, UI/UX designers, and creative technologists eager to build working prototypes across our five frontier domains.',
  },
  {
    id: 'team-requirement',
    question: 'What is the team size requirement?',
    answer:
      'Teams must consist of 2 to 4 members. If you are looking for teammates, community matching channels will open alongside registrations.',
  },
  {
    id: 'dates-timeline',
    question: 'When do registrations open and when is the event?',
    answer:
      'Official dates and the full hour-by-hour schedule are Coming Soon. Check the Timeline section above for the upcoming rollout phases.',
  },
  {
    id: 'prize-breakdown',
    question: 'How is the ₹60K Prize Pool split?',
    answer:
      'Top podium winners receive ₹25K (1st), ₹15K (2nd), and ₹10K (3rd), alongside two ₹5K special track awards for Best Social Impact and Best UI/UX · Open Innovation.',
  },
  {
    id: 'start-fresh',
    question: 'Do we have to build everything from scratch during the hackathon?',
    answer:
      'Yes—your core implementation and prototype must be built during the official hackathon window. Brainstorming ideas and reading API docs beforehand is totally fine.',
  },
  {
    id: 'libraries-ai',
    question: 'Are open-source frameworks, external APIs, and AI coding tools allowed?',
    answer:
      'Yes. Open-source packages, public APIs, pre-trained models, and AI coding assistants are permitted as long as you cite external dependencies and disclose AI usage transparently.',
  },
  {
    id: 'registration-fee',
    question: 'Is there a registration fee?',
    answer:
      'Full participation details will be published with the official registration launch. Stay tuned for updates right here on the Genesis 1.0 portal.',
  },
  {
    id: 'sponsorship',
    question: 'How can companies or communities partner with Genesis 1.0?',
    answer:
      'Scroll to the Sponsors section (#sponsors) and click "Partner With Us" to reach our organizing team for sponsorship tiers, custom bounties, or mentorship.',
  },
];

export function renderDomainsSection() {
  const scrollsHtml = DOMAINS_DATA.map((domain, idx) => {
    const panelId = `v1-domain-panel-${domain.id}`;
    const promptsHtml = domain.prompts.map((p) => `<li>${escapeHtml(p)}</li>`).join('');
    const tagsHtml = domain.tags.map((t) => `<span class="kj-tag">${escapeHtml(t)}</span>`).join('');
    const washiIdx = idx % 4;

    return `
      <article
        class="kakejiku-scroll v1-domain-card"
        data-domain-id="${escapeHtml(domain.id)}"
        style="--kj-accent:${escapeHtml(domain.accent)};--kj-paper:url('/textures/washi_real_${washiIdx}.webp');"
        tabindex="0"
        role="button"
        aria-expanded="false"
        aria-controls="${panelId}"
      >
        <div class="kj-cord" aria-hidden="true"></div>
        <div class="kj-rod kj-rod-top" aria-hidden="true"><span></span><span></span></div>
        <div class="kj-sheet">
          <div class="kj-front">
            <div class="kj-meta-row">
              <span class="kj-num">${escapeHtml(domain.jpNum)} <em>${escapeHtml(domain.index)}</em></span>
              <span class="kj-seal" aria-hidden="true">${escapeHtml(domain.kanji)}</span>
            </div>
            <div class="kj-icon">${domain.icon}</div>
            <h3 class="kj-title">${escapeHtml(domain.title)}</h3>
            <p class="kj-tagline">${escapeHtml(domain.tagline)}</p>
            <div class="kj-inline-tags">${tagsHtml}</div>
            <span class="kj-cue" aria-hidden="true"><i class="kj-cue-dot"></i>View Track Details →</span>
          </div>
          <div id="${panelId}" class="kj-detail" aria-hidden="true">
            <div class="kj-detail-inner">
              <p class="kj-desc">${escapeHtml(domain.description)}</p>
              <span class="kj-sublabel">Challenge Prompts</span>
              <ul class="kj-prompts">${promptsHtml}</ul>
              <div class="kj-tags">${tagsHtml}</div>
            </div>
          </div>
        </div>
        <div class="kj-rod kj-rod-bottom" aria-hidden="true"><span></span><span></span></div>
      </article>
    `;
  }).join('');

  return `
    <section id="domains" class="kakejiku-stage" aria-labelledby="v1-domains-title">
      <header class="kakejiku-stage-head tokyo-poster-head">
        <div class="kj-head-kicker">
          <span class="kj-head-stamp" aria-hidden="true">革新</span>
          <span>GENESIS 1.0 · FIVE PATHS OF INNOVATION</span>
        </div>
        <h2 id="v1-domains-title" class="kj-head-title">BUILD TRACKS</h2>
        <p class="kj-head-hint kj-hint-desktop">SELECT ANY TRACK TO OPEN ITS FULL BRIEF &amp; PROMPTS</p>
        <p class="kj-head-hint kj-hint-mobile">TAP ANY TRACK TO OPEN FULL BRIEF</p>
      </header>
      <div class="kakejiku-rack">
        ${scrollsHtml}
      </div>
    </section>
  `;
}

export function renderPrizesSection() {
  const [first, second, third] = PRIZES_DATA.podium;
  const [bounty1, bounty2] = PRIZES_DATA.bounties;

  return `
    <section id="prizes" class="ed-prizes ed-prizes-bento" aria-labelledby="v1-prizes-title">
      <div class="ed-bento-grid">
        <article class="ed-bento-card is-hero-card">
          <div class="ed-bento-top">
            <span class="ed-bento-badge is-gold">01 · Grand Champion</span>
            <strong class="ed-bento-amt is-gold">${escapeHtml(first.amount)}</strong>
          </div>
          <h3 class="ed-bento-title">${escapeHtml(first.rank)}</h3>
          <p class="ed-bento-desc">${escapeHtml(first.spotlight)}</p>
        </article>

        <article class="ed-bento-card">
          <div class="ed-bento-top">
            <span class="ed-bento-badge">02 · Runner-Up</span>
            <strong class="ed-bento-amt">${escapeHtml(second.amount)}</strong>
          </div>
          <h3 class="ed-bento-title">${escapeHtml(second.rank)}</h3>
          <p class="ed-bento-desc">${escapeHtml(second.subtitle)}</p>
        </article>

        <article class="ed-bento-card">
          <div class="ed-bento-top">
            <span class="ed-bento-badge">03 · Second Runner-Up</span>
            <strong class="ed-bento-amt">${escapeHtml(third.amount)}</strong>
          </div>
          <h3 class="ed-bento-title">${escapeHtml(third.rank)}</h3>
          <p class="ed-bento-desc">${escapeHtml(third.subtitle)}</p>
        </article>

        <article class="ed-bento-card is-bounty-card">
          <div class="ed-bento-top">
            <span class="ed-bento-badge is-bounty">Special Bounty</span>
            <strong class="ed-bento-amt is-bounty">${escapeHtml(bounty1.amount)}</strong>
          </div>
          <h3 class="ed-bento-title">${escapeHtml(bounty1.title)}</h3>
          <p class="ed-bento-desc">${escapeHtml(bounty1.subtitle)}</p>
        </article>

        <article class="ed-bento-card is-bounty-card">
          <div class="ed-bento-top">
            <span class="ed-bento-badge is-bounty">Special Bounty</span>
            <strong class="ed-bento-amt is-bounty">${escapeHtml(bounty2.amount)}</strong>
          </div>
          <h3 class="ed-bento-title">${escapeHtml(bounty2.title)}</h3>
          <p class="ed-bento-desc">${escapeHtml(bounty2.subtitle)}</p>
        </article>
      </div>
    </section>
  `;
}

export function renderGuidelinesSection() {
  const tabs = [
    { id: 'all', label: 'All Rules' },
    { id: 'eligibility', label: 'Teams & Eligibility' },
    { id: 'build', label: 'Build & Conduct' },
    { id: 'submission', label: 'Submission & Judging' },
  ];

  const tabsHtml = tabs
    .map(
      (tab, idx) => `
      <button
        type="button"
        role="tab"
        id="v1-rule-tab-${escapeHtml(tab.id)}"
        class="v1-tab"
        data-rule-filter="${escapeHtml(tab.id)}"
        aria-controls="v1-rules-panel"
        aria-selected="${idx === 0 ? 'true' : 'false'}"
        tabindex="${idx === 0 ? '0' : '-1'}"
      >
        ${escapeHtml(tab.label)}
      </button>
    `
    )
    .join('');

  const rulesHtml = GUIDELINES_DATA.map(
    (rule, idx) => `
    <article class="v1-glow-card v1-rule-card" data-rule-cat="${escapeHtml(rule.category)}">
      <span class="v1-rule-num">${String(idx + 1).padStart(2, '0')}</span>
      <div>
        <span class="v1-rule-cat">${escapeHtml(rule.categoryLabel)}</span>
        <h3>${escapeHtml(rule.title)}</h3>
        <p>${escapeHtml(rule.body)}</p>
      </div>
    </article>
  `
  ).join('');

  const checklistHtml = CHECKLIST_DATA.map(
    (item) => `
    <button type="button" class="v1-check-item" data-check-id="${escapeHtml(item.id)}" aria-pressed="false">
      <span class="v1-check-box" aria-hidden="true"></span>
      <span>${escapeHtml(item.label)}</span>
    </button>
  `
  ).join('');

  return `
    <section id="guidelines" class="panel v1-section v1-guidelines" aria-labelledby="v1-guidelines-title">
      <div class="v1-head">
        <div class="v1-head-copy">
          <span class="v1-eyebrow"><span class="v1-eyebrow-dot" aria-hidden="true"></span>Protocol &amp; Fair Play</span>
          <h2 id="v1-guidelines-title">Guidelines</h2>
          <p class="v1-lead">Everything your team needs to build cleanly, collaborate fairly, and ship on demo day.</p>
        </div>
        <span class="v1-tag" data-rule-count aria-live="polite">6 / 6 Rules Shown</span>
      </div>

      <div class="v1-tabs" role="tablist" aria-label="Guideline categories">
        ${tabsHtml}
      </div>

      <div id="v1-rules-panel" class="v1-rules-grid" role="tabpanel" aria-labelledby="v1-rule-tab-all">
        ${rulesHtml}
      </div>

      <div class="v1-checklist-box" aria-label="Pre-flight submission checklist">
        <div class="v1-checklist-head">
          <strong>Pre-Flight Submission Checklist</strong>
          <span class="v1-checklist-status" data-checklist-status aria-live="polite">0 / ${CHECKLIST_DATA.length} Ready</span>
        </div>
        <div class="v1-progress-track" aria-hidden="true">
          <div class="v1-progress-bar" data-checklist-bar></div>
        </div>
        <div class="v1-checklist-items">
          ${checklistHtml}
        </div>
      </div>
    </section>
  `;
}

export function renderTimelineSection() {
  const milestonesHtml = TIMELINE_DATA.map(
    (item, idx) => `
    <button
      type="button"
      class="v1-glow-card v1-milestone ${idx === 0 ? 'is-active' : ''}"
      data-milestone-id="${escapeHtml(item.id)}"
      aria-current="${idx === 0 ? 'step' : 'false'}"
    >
      <span class="v1-milestone-top">
        <span class="v1-phase">${escapeHtml(item.phase)}</span>
        <span class="v1-tba-pill">${escapeHtml(item.status)}</span>
      </span>
      <span class="v1-milestone-title">${escapeHtml(item.title)}</span>
      <span class="v1-milestone-summary">${escapeHtml(item.summary)}</span>
    </button>
  `
  ).join('');

  return `
    <section id="timeline" class="panel v1-section v1-timeline" aria-labelledby="v1-timeline-title">
      <div class="v1-head">
        <div class="v1-head-copy">
          <span class="v1-eyebrow"><span class="v1-eyebrow-dot" aria-hidden="true"></span>Schedule &amp; Milestones</span>
          <h2 id="v1-timeline-title">Timeline</h2>
          <p class="v1-lead">Official dates and round timings are being finalized—preview the five-phase Genesis 1.0 journey below.</p>
        </div>
      </div>

      <div class="v1-coming-soon-banner" role="status">
        <div class="v1-cs-left">
          <span class="v1-cs-badge"><span class="v1-eyebrow-dot" style="background:#0b1b3a;box-shadow:none;" aria-hidden="true"></span>Coming Soon</span>
          <div class="v1-cs-copy">
            <strong>Full Event Schedule — Coming Soon</strong>
            <p>Exact dates, check-in hours, and demo day slots will drop with the registration launch.</p>
          </div>
        </div>
        <span class="v1-tag">Dates TBA</span>
      </div>

      <div class="v1-rail">
        ${milestonesHtml}
      </div>
    </section>
  `;
}

export function renderFaqSection() {
  const faqHtml = FAQ_DATA.map((item, idx) => {
    const isOpen = idx === 0;
    const panelId = `v1-faq-panel-${item.id}`;
    return `
      <article class="v1-glow-card v1-faq-item ${isOpen ? 'is-open' : ''}" data-faq-id="${escapeHtml(item.id)}">
        <h3 class="v1-faq-heading">
          <button
            type="button"
            class="v1-faq-trigger"
            aria-expanded="${isOpen ? 'true' : 'false'}"
            aria-controls="${panelId}"
          >
            <span>${escapeHtml(item.question)}</span>
            <span class="v1-faq-icon" aria-hidden="true">+</span>
          </button>
        </h3>
        <div id="${panelId}" class="v1-collapse ${isOpen ? 'is-open' : ''}" aria-hidden="${isOpen ? 'false' : 'true'}">
          <div class="v1-collapse-inner">
            <div class="v1-faq-answer">
              <p>${escapeHtml(item.answer)}</p>
            </div>
          </div>
        </div>
      </article>
    `;
  }).join('');

  return `
    <section id="faq" class="panel v1-section v1-faq" aria-labelledby="v1-faq-title">
      <div class="v1-head">
        <div class="v1-head-copy">
          <span class="v1-eyebrow"><span class="v1-eyebrow-dot" aria-hidden="true"></span>Intel &amp; Answers</span>
          <h2 id="v1-faq-title">FAQ</h2>
          <p class="v1-lead">Quick answers on teams, tracks, rules, and the ₹60K Prize Pool.</p>
        </div>
        <button type="button" class="v1-pill-btn" data-v1-faq-toggle aria-pressed="false">
          Expand All
        </button>
      </div>

      <div class="v1-faq-list">
        ${faqHtml}
      </div>
    </section>
  `;
}

export function renderV1Sections() {
  return [
    renderDomainsSection(),
    renderPrizesSection(),
    renderGuidelinesSection(),
    renderTimelineSection(),
    renderFaqSection(),
  ].join('\n');
}

const SECTION_MAP = [
  ['domains', renderDomainsSection],
  ['prizes', renderPrizesSection],
  ['guidelines', renderGuidelinesSection],
  ['timeline', renderTimelineSection],
  ['faq', renderFaqSection],
];

const activeControllers = new WeakMap();

function resolveContainer(container) {
  if (typeof document === 'undefined') return null;
  if (container === undefined) return document.querySelector('main') || document.body;
  if (!container) return null;
  if (container === document || container.nodeType === 9) {
    return container.querySelector('main') || container.body || null;
  }
  if (typeof container === 'string') return document.querySelector(container);
  if (typeof container.querySelector === 'function' && typeof container.insertAdjacentHTML === 'function') {
    return container;
  }
  return null;
}

function setDomainExpanded(card, expanded) {
  const detail = card.querySelector('.kj-detail');
  card.classList.toggle('is-open', expanded);
  card.setAttribute('aria-expanded', String(expanded));
  if (detail) {
    detail.setAttribute('aria-hidden', String(!expanded));
  }
}

function setFaqExpanded(item, expanded) {
  const trigger = item.querySelector('.v1-faq-trigger');
  const collapse = item.querySelector('.v1-collapse');
  item.classList.toggle('is-open', expanded);
  if (trigger) trigger.setAttribute('aria-expanded', String(expanded));
  if (collapse) {
    collapse.classList.toggle('is-open', expanded);
    collapse.setAttribute('aria-hidden', String(!expanded));
  }
}

function bindDomains(section, signal) {
  if (!section) return;
  const rack = section.querySelector('.kakejiku-rack');
  const cards = [...section.querySelectorAll('.kakejiku-scroll')];
  if (!rack || cards.length === 0) return;

  // Create reusable wider pop-up modal on document.body with top-right × button + click-outside close!
  let modalBackdrop = document.getElementById('track-detail-modal');
  if (!modalBackdrop) {
    modalBackdrop = document.createElement('div');
    modalBackdrop.id = 'track-detail-modal';
    modalBackdrop.className = 'track-modal-backdrop';
    modalBackdrop.hidden = true;
    modalBackdrop.setAttribute('role', 'dialog');
    modalBackdrop.setAttribute('aria-modal', 'true');
    modalBackdrop.innerHTML = `
      <div class="track-modal-card">
        <button type="button" class="track-modal-close" aria-label="Close track details">×</button>
        <div class="track-modal-content"></div>
      </div>
    `;
    document.body.appendChild(modalBackdrop);
  }
  const modalCard = modalBackdrop.querySelector('.track-modal-card');
  const modalContent = modalBackdrop.querySelector('.track-modal-content');
  const modalCloseBtn = modalBackdrop.querySelector('.track-modal-close');

  let modalOpenedAt = 0;

  const closeModal = () => {
    modalBackdrop.classList.remove('is-open');
    modalBackdrop.hidden = true;
  };

  const openModalForDomain = (domainId) => {
    const domain = DOMAINS_DATA.find((d) => d.id === domainId);
    if (!domain || !modalContent) return;
    const promptsHtml = domain.prompts.map((p) => `<li>${escapeHtml(p)}</li>`).join('');
    const tagsHtml = domain.tags.map((t) => `<span class="track-modal-tag">${escapeHtml(t)}</span>`).join('');
    modalContent.innerHTML = `
      <div class="track-modal-head">
        <span class="track-modal-seal" style="--tm-accent:${escapeHtml(domain.accent)}">${escapeHtml(domain.kanji)}</span>
        <div>
          <span class="track-modal-num">${escapeHtml(domain.jpNum)} · Track ${escapeHtml(domain.index)} · ₹60K Pool Eligible</span>
          <h3 class="track-modal-title">${escapeHtml(domain.title)}</h3>
        </div>
      </div>
      <p class="track-modal-desc">${escapeHtml(domain.description)}</p>
      <div class="track-modal-meta-grid">
        <div class="track-modal-meta-box">
          <span class="track-modal-label">Expected Deliverable</span>
          <p>${escapeHtml(domain.deliverables)}</p>
        </div>
        <div class="track-modal-meta-box">
          <span class="track-modal-label">Judging Focus</span>
          <p>${escapeHtml(domain.judgingFocus)}</p>
        </div>
      </div>
      <span class="track-modal-label">Challenge Prompts &amp; Problem Spaces</span>
      <ul class="track-modal-prompts">${promptsHtml}</ul>
      <span class="track-modal-label">Key Technologies &amp; Themes</span>
      <div class="track-modal-tags">${tagsHtml}</div>
    `;
    modalOpenedAt = performance.now();
    modalBackdrop.hidden = false;
    void modalBackdrop.offsetWidth;
    modalBackdrop.classList.add('is-open');
  };

  modalCloseBtn?.addEventListener('click', (e) => {
    e.stopPropagation();
    closeModal();
  }, { signal });
  modalBackdrop.addEventListener(
    'pointerdown',
    (e) => {
      // Ignore synthetic/same-tap events within 220ms of opening so the opening tap NEVER closes the modal!
      if (performance.now() - modalOpenedAt < 220) return;
      if (!modalCard.contains(e.target)) closeModal();
    },
    { signal }
  );
  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key === 'Escape' && !modalBackdrop.hidden) closeModal();
    },
    { signal }
  );

  let touchDragMoved = false;
  let touchStartX = 0;
  let touchStartY = 0;
  let touchStartTs = 0;
  let touchStartedOnDomains = false;

  const isDomainsPanelActive = () => {
    const wp = section.closest('.world-panel');
    return Boolean(wp && wp.classList.contains('is-active') && parseFloat(getComputedStyle(wp).opacity) > 0.6);
  };

  // Screen-space bounding-rect lookup: works 100% reliably even when Blink's 3D matrix3d hit-tester misses
  // rotated CSS3DObject planes and reports <canvas id="scene"> as e.target!
  const findCardAtPoint = (clientX, clientY) => {
    if (!isDomainsPanelActive() || !modalBackdrop.hidden) return null;
    for (const card of cards) {
      const r = card.getBoundingClientRect();
      if (r.width > 10 && r.height > 10 && clientX >= r.left && clientX <= r.right && clientY >= r.top && clientY <= r.bottom) {
        return card;
      }
    }
    return null;
  };

  // Document-level delegation ensures clicks/taps work 100% reliably inside CSS3DRenderer on BOTH Mobile & PC!
  document.addEventListener(
    'touchstart',
    (e) => {
      const t = e.touches[0];
      if (!t) return;
      const card = e.target?.closest?.('.kakejiku-scroll') || findCardAtPoint(t.clientX, t.clientY);
      touchStartedOnDomains = Boolean(card);
      if (!card) return;
      touchStartX = t.clientX;
      touchStartY = t.clientY;
      touchStartTs = performance.now();
      touchDragMoved = false;
    },
    { signal, passive: true }
  );

  document.addEventListener(
    'touchmove',
    (e) => {
      if (!touchStartedOnDomains || touchDragMoved) return;
      const t = e.touches[0];
      if (!t) return;
      if (Math.abs(t.clientX - touchStartX) >= 12 || Math.abs(t.clientY - touchStartY) >= 12) {
        touchDragMoved = true;
      }
    },
    { signal, passive: true }
  );

  document.addEventListener(
    'touchend',
    (e) => {
      if (!touchStartedOnDomains) return;
      touchStartedOnDomains = false;
      const t = e.changedTouches?.[0];
      const card =
        e.target?.closest?.('.kakejiku-scroll') ||
        (t ? findCardAtPoint(t.clientX, t.clientY) : null);
      if (!card || touchDragMoved || performance.now() - touchStartTs > 420) return;
      openModalForDomain(card.dataset.domainId);
    },
    { signal, passive: true }
  );

  // Direct per-card click binding + screen-space coordinate fallback on <canvas> ensures clicking ANY track card ALWAYS opens the modal!
  cards.forEach((card) => {
    card.addEventListener(
      'click',
      (e) => {
        e.stopPropagation();
        if (performance.now() - modalOpenedAt < 280) return;
        openModalForDomain(card.dataset.domainId);
      },
      { signal }
    );
  });

  document.addEventListener(
    'click',
    (e) => {
      if (e.target?.closest?.('.nav, .overview-layer, .quality-popover, .admin-console-overlay, .track-modal-backdrop')) return;
      const card = e.target?.closest?.('.kakejiku-scroll') || findCardAtPoint(e.clientX, e.clientY);
      if (!card) return;
      if (performance.now() - modalOpenedAt < 280) return;
      openModalForDomain(card.dataset.domainId);
    },
    { signal }
  );

  document.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const card = e.target?.closest?.('.kakejiku-scroll');
      if (!card) return;
      e.preventDefault();
      openModalForDomain(card.dataset.domainId);
    },
    { signal }
  );
}

function bindPrizes(section, signal) {
  if (!section) return;
  const rows = [...section.querySelectorAll('.ed-prize-row')];
  const toggleRow = (row) => {
    const willOpen = !row.classList.contains('is-selected');
    rows.forEach((r) => {
      const on = r === row && willOpen;
      r.classList.toggle('is-selected', on);
      r.setAttribute('aria-expanded', String(on));
    });
  };
  section.addEventListener(
    'click',
    (e) => {
      const row = e.target.closest('.ed-prize-row');
      if (row && section.contains(row)) toggleRow(row);
    },
    { signal }
  );
  section.addEventListener(
    'keydown',
    (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      const row = e.target.closest('.ed-prize-row');
      if (row && section.contains(row)) {
        e.preventDefault();
        toggleRow(row);
      }
    },
    { signal }
  );
}

function bindGuidelines(section, signal) {
  if (!section) return;
  const tabs = [...section.querySelectorAll('.v1-tab')];
  const rulesPanel = section.querySelector('#v1-rules-panel');
  const rules = [...section.querySelectorAll('.v1-rule-card')];
  const countEl = section.querySelector('[data-rule-count]');
  const checks = [...section.querySelectorAll('.v1-check-item')];
  const statusEl = section.querySelector('[data-checklist-status]');
  const barEl = section.querySelector('[data-checklist-bar]');

  const activateTab = (targetTab, moveFocus = false) => {
    const filter = targetTab.dataset.ruleFilter || 'all';
    tabs.forEach((t) => {
      const selected = t === targetTab;
      t.setAttribute('aria-selected', String(selected));
      t.tabIndex = selected ? 0 : -1;
    });

    if (rulesPanel && targetTab.id) {
      rulesPanel.setAttribute('aria-labelledby', targetTab.id);
    }

    let visibleCount = 0;
    rules.forEach((rule) => {
      const match = filter === 'all' || rule.dataset.ruleCat === filter;
      rule.hidden = !match;
      if (match) visibleCount += 1;
    });

    if (countEl) {
      countEl.textContent = `${visibleCount} / ${rules.length} Rules Shown`;
    }
    if (moveFocus) targetTab.focus();
  };

  const syncChecklist = () => {
    const done = checks.filter((c) => c.getAttribute('aria-pressed') === 'true').length;
    const total = checks.length;
    const pct = total ? Math.round((done / total) * 100) : 0;
    if (barEl) barEl.style.width = `${pct}%`;
    if (statusEl) {
      statusEl.textContent =
        done === total && total > 0 ? `${done} / ${total} Ready · Launch Cleared` : `${done} / ${total} Ready`;
    }
  };

  section.addEventListener(
    'click',
    (e) => {
      const tab = e.target.closest('.v1-tab');
      if (tab && section.contains(tab)) {
        activateTab(tab);
        return;
      }

      const check = e.target.closest('.v1-check-item');
      if (check && section.contains(check)) {
        const next = check.getAttribute('aria-pressed') !== 'true';
        check.setAttribute('aria-pressed', String(next));
        const box = check.querySelector('.v1-check-box');
        if (box) box.textContent = next ? '✓' : '';
        syncChecklist();
      }
    },
    { signal }
  );

  section.addEventListener(
    'keydown',
    (e) => {
      const tab = e.target.closest('.v1-tab');
      if (!tab || !section.contains(tab)) return;
      const idx = tabs.indexOf(tab);
      if (idx < 0) return;

      let nextIdx = -1;
      if (e.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
      else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
      else if (e.key === 'Home') nextIdx = 0;
      else if (e.key === 'End') nextIdx = tabs.length - 1;

      if (nextIdx >= 0) {
        e.preventDefault();
        activateTab(tabs[nextIdx], true);
      }
    },
    { signal }
  );

  syncChecklist();
}

function bindTimeline(section, signal) {
  if (!section) return;
  const milestones = [...section.querySelectorAll('.v1-milestone')];

  section.addEventListener(
    'click',
    (e) => {
      const card = e.target.closest('.v1-milestone');
      if (!card || !section.contains(card)) return;

      milestones.forEach((m) => {
        const active = m === card;
        m.classList.toggle('is-active', active);
        m.setAttribute('aria-current', active ? 'step' : 'false');
      });
    },
    { signal }
  );
}

function bindFaq(section, signal) {
  if (!section) return;
  const items = [...section.querySelectorAll('.v1-faq-item')];
  const toggleAllBtn = section.querySelector('[data-v1-faq-toggle]');

  const syncToggleAll = () => {
    if (!toggleAllBtn) return;
    const allOpen = items.length > 0 && items.every((i) => i.classList.contains('is-open'));
    toggleAllBtn.setAttribute('aria-pressed', String(allOpen));
    toggleAllBtn.textContent = allOpen ? 'Collapse All' : 'Expand All';
  };

  section.addEventListener(
    'click',
    (e) => {
      const trigger = e.target.closest('.v1-faq-trigger');
      if (trigger && section.contains(trigger)) {
        const item = trigger.closest('.v1-faq-item');
        if (!item) return;
        setFaqExpanded(item, !item.classList.contains('is-open'));
        syncToggleAll();
        return;
      }

      if (toggleAllBtn && e.target.closest('[data-v1-faq-toggle]')) {
        const shouldOpen = !items.every((i) => i.classList.contains('is-open'));
        items.forEach((item) => setFaqExpanded(item, shouldOpen));
        syncToggleAll();
      }
    },
    { signal }
  );

  syncToggleAll();
}

function bindPointerGlow(section, signal) {
  if (!section) return;
  section.addEventListener(
    'pointermove',
    (e) => {
      const card = e.target.closest('.v1-glow-card');
      if (!card || !section.contains(card)) return;
      const rect = card.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      card.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      card.style.setProperty('--my', `${e.clientY - rect.top}px`);
    },
    { signal, passive: true }
  );
}

export function initV1Sections(container) {
  const root = resolveContainer(container);
  if (!root) return null;

  const prevController = activeControllers.get(root);
  if (prevController) prevController.abort();

  const controller = new AbortController();
  activeControllers.set(root, controller);

  const hasAnyExisting = SECTION_MAP.some(([id]) => Boolean(root.querySelector(`#${id}`)));

  if (!hasAnyExisting) {
    root.insertAdjacentHTML('beforeend', renderV1Sections());
  } else {
    for (const [id, renderFn] of SECTION_MAP) {
      const existing = root.querySelector(`#${id}`);
      if (existing) {
        if (!existing.classList.contains('v1-section')) {
          existing.outerHTML = renderFn();
        }
      } else {
        root.insertAdjacentHTML('beforeend', renderFn());
      }
    }
  }

  const sections = {
    domains: root.querySelector('#domains'),
    prizes: root.querySelector('#prizes'),
    guidelines: root.querySelector('#guidelines'),
    timeline: root.querySelector('#timeline'),
    faq: root.querySelector('#faq'),
  };

  bindDomains(sections.domains, controller.signal);
  bindPrizes(sections.prizes, controller.signal);
  bindGuidelines(sections.guidelines, controller.signal);
  bindTimeline(sections.timeline, controller.signal);
  bindFaq(sections.faq, controller.signal);

  Object.values(sections).forEach((sec) => bindPointerGlow(sec, controller.signal));

  return {
    container: root,
    sections,
    destroy() {
      controller.abort();
      if (activeControllers.get(root) === controller) {
        activeControllers.delete(root);
      }
    },
  };
}
