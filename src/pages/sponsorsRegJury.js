import './sponsorsRegJury.css';

const SPONSOR_TIERS = [
  {
    id: 'Title Patron',
    badge: 'Flagship Tier',
    slotsLabel: '2 Slots Open',
    slotCount: 2,
    isGold: true,
    perks: [
      'Co-title branding across stage, web & kits',
      'Dedicated problem track & keynote spotlight',
      'Direct jury seat & priority talent access',
    ],
  },
  {
    id: 'Gold Vanguard',
    badge: 'Premier Tier',
    slotsLabel: '4 Slots Open',
    slotCount: 4,
    isGold: false,
    perks: [
      'Stage & digital shrine showcase placement',
      'Interactive API / product workshop slot',
      'Branded merch distribution & resume book',
    ],
  },
  {
    id: 'Community & Swag',
    badge: 'Ally Tier',
    slotsLabel: '4 Slots Open',
    slotCount: 4,
    isGold: false,
    perks: [
      'Cloud credits, dev tools, swag or meal backing',
      'Partner showcase card & social shoutouts',
      'Mentor lounge & closing ceremony mention',
    ],
  },
];

const TEAM_CONFIGS = {
  2: {
    label: '2 Members · Rapid Duo',
    synergy: 'Lean high-velocity pair — ideal for Product Engineer + UX / Pitch Lead.',
  },
  3: {
    label: '3 Members · Balanced Trio',
    synergy: 'Core hackathon triad — Systems/Backend + Frontend/Design + AI/Integration.',
  },
  4: {
    label: '4 Members · Full Squad',
    synergy: 'Maximum squad capacity — full-stack architecture, ML, craft & storytelling.',
  },
};

const JURY_PANEL = [
  {
    id: 'ind-1',
    category: 'industry',
    sigil: 'IND·01',
    trackLabel: 'Industry Judge',
    title: 'Principal Systems Architect',
    summary: 'Profile unlocking soon — evaluating production resilience, clean architecture, and scalable engineering.',
    criteria: ['System Architecture', 'Latency & Scale', 'Code Craft'],
  },
  {
    id: 'ind-2',
    category: 'industry',
    sigil: 'IND·02',
    trackLabel: 'Industry Judge',
    title: 'AI & Applied Research Lead',
    summary: 'Profile unlocking soon — evaluating model grounding, real-world feasibility, and novel problem framing.',
    criteria: ['Applied AI Depth', 'Data Rigor', 'Real-World Utility'],
  },
  {
    id: 'ind-3',
    category: 'industry',
    sigil: 'IND·03',
    trackLabel: 'Industry Judge',
    title: 'Staff Product & Design Director',
    summary: 'Profile unlocking soon — evaluating user empathy, interaction polish, and clarity of live demo storytelling.',
    criteria: ['UX & Interaction', 'Product Viability', 'Demo Polish'],
  },
  {
    id: 'fac-1',
    category: 'faculty',
    sigil: 'FAC·01',
    trackLabel: 'Faculty Evaluator',
    title: 'Computer Science Faculty Chair',
    summary: 'Profile unlocking soon — evaluating algorithmic soundness, technical originality, and problem decomposition.',
    criteria: ['Algorithmic Rigor', 'Originality', 'Technical Clarity'],
  },
  {
    id: 'fac-2',
    category: 'faculty',
    sigil: 'FAC·02',
    trackLabel: 'Faculty Evaluator',
    title: 'Distributed Systems & Security Mentor',
    summary: 'Profile unlocking soon — evaluating security posture, reliability under load, and edge-case handling.',
    criteria: ['Security & Trust', 'Edge-Case Defense', 'Engineering Discipline'],
  },
  {
    id: 'fac-3',
    category: 'faculty',
    sigil: 'FAC·03',
    trackLabel: 'Faculty Evaluator',
    title: 'Innovation & Social Impact Advisor',
    summary: 'Profile unlocking soon — evaluating accessibility, societal relevance, and sustainable deployment potential.',
    criteria: ['Social Impact', 'Accessibility', 'Execution Scope'],
  },
];

const EMAIL_RE = /^[^\s@]+@(?:[^\s@.]+\.)+[^\s@.]{2,}$/;

const activeControllers = new WeakMap();

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderSponsorTiers() {
  return SPONSOR_TIERS.map((tier) => {
    const slots = Array.from({ length: tier.slotCount }, (_, idx) => `
      <div class="srj-slot-placeholder">
        <strong>SLOT ${String(idx + 1).padStart(2, '0')}</strong>
        <span>Your Brand</span>
      </div>
    `).join('');

    const perks = tier.perks.map((perk) => `<li>${escapeHtml(perk)}</li>`).join('');

    return `
      <article class="srj-tier-card ${tier.isGold ? 'is-gold' : ''}" data-spotlight-card>
        <div class="srj-tier-top">
          <span class="srj-tier-badge">${escapeHtml(tier.badge)}</span>
          <span class="srj-tier-slots-count">${escapeHtml(tier.slotsLabel)}</span>
        </div>
        <h3 class="srj-tier-name">${escapeHtml(tier.id)}</h3>
        <ul class="srj-tier-perks">${perks}</ul>
        <div class="srj-slot-grid" aria-label="${escapeHtml(tier.id)} placeholder slots">
          ${slots}
        </div>
        <button
          type="button"
          class="srj-tier-cta"
          data-select-tier="${escapeHtml(tier.id)}"
        >
          Inquire · ${escapeHtml(tier.id)}
        </button>
      </article>
    `;
  }).join('');
}

function renderJuryCards() {
  return JURY_PANEL.map((judge, idx) => `
    <button
      type="button"
      class="srj-jury-card ${idx === 0 ? 'is-selected' : ''}"
      data-jury-card="${escapeHtml(judge.id)}"
      data-category="${escapeHtml(judge.category)}"
      aria-pressed="${idx === 0 ? 'true' : 'false'}"
      data-spotlight-card
    >
      <div class="srj-jury-top">
        <span class="srj-avatar-sigil" aria-hidden="true">${escapeHtml(judge.sigil)}</span>
        <span class="srj-jury-track ${judge.category === 'faculty' ? 'is-faculty' : 'is-industry'}">
          ${escapeHtml(judge.trackLabel)}
        </span>
      </div>
      <h3>${escapeHtml(judge.title)}</h3>
      <p>${escapeHtml(judge.summary)}</p>
      <span class="srj-jury-reveal">Coming Soon · Click to Inspect Lens</span>
    </button>
  `).join('');
}

export function renderSponsorsRegJury() {
  const firstJudge = JURY_PANEL[0];
  const defaultTeam = TEAM_CONFIGS[3];

  return `
    <div class="srj-wrap">
      <!-- ==================== 01. SPONSORS ==================== -->
      <section id="sponsors" class="panel srj-section" data-reveal aria-labelledby="srj-sponsors-title">
        <header class="srj-head">
          <div class="srj-head-main">
            <div class="srj-eyebrow"><span class="srj-eyebrow-dot" aria-hidden="true"></span>01 // Alliance &amp; Patronage</div>
            <h2 id="srj-sponsors-title" class="srj-title">Sponsors &amp; Partners</h2>
            <p class="srj-subtitle">
              Back the builders shaping Genesis 1.0. Explore open sponsorship tiers and reserve your brand presence across the shrine &amp; stage.
            </p>
          </div>
          <span class="srj-status-pill">
            <span class="srj-pulse" aria-hidden="true"></span>
            2026 Deck Open
          </span>
        </header>

        <div class="srj-tiers">
          ${renderSponsorTiers()}
        </div>

        <div class="srj-sponsor-bar">
          <p>
            <strong>Want to empower Genesis 1.0?</strong> Open the partnership dossier to connect with our organizing team.
          </p>
          <button
            type="button"
            id="srj-partner-toggle"
            class="srj-btn srj-btn-primary"
            aria-expanded="false"
            aria-controls="srj-partner-drawer"
          >
            PARTNER US
          </button>
        </div>

        <div id="srj-partner-drawer" class="srj-drawer" aria-hidden="true" inert>
          <div class="srj-drawer-inner">
            <div class="srj-form-shell">
              <div class="srj-form-head">
                <div>
                  <h3>Partnership Inquiry Dossier</h3>
                  <p>Share your organization details and preferred sponsorship tier. All fields are validated before dispatch.</p>
                </div>
                <button
                  type="button"
                  id="srj-partner-close"
                  class="srj-close-btn"
                  aria-label="Close partnership form"
                >
                  &times;
                </button>
              </div>

              <form id="srj-partner-form" class="srj-form-grid" novalidate>
                <div class="srj-field" data-field="name">
                  <div class="srj-label-row">
                    <label for="srj-name">Name <span class="srj-req" aria-hidden="true">*</span></label>
                  </div>
                  <input
                    id="srj-name"
                    name="name"
                    type="text"
                    class="srj-input"
                    placeholder="e.g. Aarav Mehta"
                    autocomplete="name"
                    maxlength="100"
                    aria-describedby="srj-err-name"
                    required
                  />
                  <span id="srj-err-name" class="srj-error-msg" role="alert"></span>
                </div>

                <div class="srj-field" data-field="organization">
                  <div class="srj-label-row">
                    <label for="srj-org">Organization <span class="srj-req" aria-hidden="true">*</span></label>
                  </div>
                  <input
                    id="srj-org"
                    name="organization"
                    type="text"
                    class="srj-input"
                    placeholder="e.g. Nebula Cloud Labs"
                    autocomplete="organization"
                    maxlength="120"
                    aria-describedby="srj-err-organization"
                    required
                  />
                  <span id="srj-err-organization" class="srj-error-msg" role="alert"></span>
                </div>

                <div class="srj-field" data-field="email">
                  <div class="srj-label-row">
                    <label for="srj-email">Email <span class="srj-req" aria-hidden="true">*</span></label>
                  </div>
                  <input
                    id="srj-email"
                    name="email"
                    type="email"
                    class="srj-input"
                    placeholder="partnerships@company.com"
                    autocomplete="email"
                    maxlength="140"
                    aria-describedby="srj-err-email"
                    required
                  />
                  <span id="srj-err-email" class="srj-error-msg" role="alert"></span>
                </div>

                <div class="srj-field" data-field="tier">
                  <div class="srj-label-row">
                    <label for="srj-tier">Sponsorship Tier / Interest <span class="srj-req" aria-hidden="true">*</span></label>
                  </div>
                  <select
                    id="srj-tier"
                    name="tier"
                    class="srj-select"
                    aria-describedby="srj-err-tier"
                    required
                  >
                    <option value="">Select a tier or interest...</option>
                    <option value="Title Patron">Title Patron</option>
                    <option value="Gold Vanguard">Gold Vanguard</option>
                    <option value="Community & Swag">Community &amp; Swag</option>
                    <option value="Track / Challenge Partner">Track / Challenge Partner</option>
                    <option value="Custom Partnership">Custom Partnership</option>
                  </select>
                  <span id="srj-err-tier" class="srj-error-msg" role="alert"></span>
                </div>

                <div class="srj-field is-full" data-field="message">
                  <div class="srj-label-row">
                    <label for="srj-message">Message <span class="srj-req" aria-hidden="true">*</span></label>
                    <span id="srj-msg-count" class="srj-char-count">0 / 1000</span>
                  </div>
                  <textarea
                    id="srj-message"
                    name="message"
                    class="srj-textarea"
                    placeholder="Tell us about your goals, custom track ideas, API credits, or swag support..."
                    maxlength="1000"
                    aria-describedby="srj-err-message"
                    required
                  ></textarea>
                  <span id="srj-err-message" class="srj-error-msg" role="alert"></span>
                </div>

                <div class="srj-form-actions">
                  <span class="srj-form-note">Direct response within 24–48 hours with the Genesis 1.0 prospectus.</span>
                  <button type="submit" class="srj-btn srj-btn-primary">
                    Submit Partnership Inquiry
                  </button>
                </div>
              </form>

              <div id="srj-partner-feedback" class="srj-feedback-card" hidden aria-live="polite">
                <span class="srj-feedback-badge">INQUIRY LOGGED · READY</span>
                <h4>Partnership Dossier Received</h4>
                <p id="srj-fb-summary"></p>
                <div class="srj-receipt-grid">
                  <div class="srj-receipt-item">
                    <span>Reference ID</span>
                    <strong id="srj-fb-ref"></strong>
                  </div>
                  <div class="srj-receipt-item">
                    <span>Organization</span>
                    <strong id="srj-fb-org"></strong>
                  </div>
                  <div class="srj-receipt-item">
                    <span>Tier / Interest</span>
                    <strong id="srj-fb-tier"></strong>
                  </div>
                  <div class="srj-receipt-item">
                    <span>Contact Email</span>
                    <strong id="srj-fb-email"></strong>
                  </div>
                </div>
                <div class="srj-feedback-actions">
                  <button type="button" id="srj-fb-reset" class="srj-btn srj-btn-primary srj-btn-sm">
                    Send Another Inquiry
                  </button>
                  <button type="button" id="srj-fb-close" class="srj-btn srj-btn-ghost srj-btn-sm">
                    Close Panel
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <!-- ==================== 02. REGISTRATION ==================== -->
      <section id="registration" class="panel srj-section" data-reveal aria-labelledby="srj-reg-title">
        <header class="srj-head">
          <div class="srj-head-main">
            <div class="srj-eyebrow"><span class="srj-eyebrow-dot" aria-hidden="true"></span>02 // Hacker Entry Portal</div>
            <h2 id="srj-reg-title" class="srj-title">Registration</h2>
            <p class="srj-subtitle">
              Assemble your squad and preview the launch alert before the Genesis 1.0 gates open.
            </p>
          </div>
          <span class="srj-status-pill">
            <span class="srj-pulse" aria-hidden="true"></span>
            COMING SOON
          </span>
        </header>

        <div class="srj-reg-grid">
          <article class="srj-reg-card">
            <div class="srj-coming-banner">
              <strong>COMING SOON</strong>
              <span>Portal Opening Soon · ₹60K Prize Pool</span>
            </div>

            <div class="srj-team-box">
              <span class="srj-block-label">Team Size Info · 2–4 Members Per Squad</span>
              <div class="srj-chip-row" role="group" aria-label="Preview team size configuration">
                <button type="button" class="srj-chip" data-team-size="2" aria-pressed="false">2 Members</button>
                <button type="button" class="srj-chip is-active" data-team-size="3" aria-pressed="true">3 Members</button>
                <button type="button" class="srj-chip" data-team-size="4" aria-pressed="false">4 Members</button>
              </div>
              <div class="srj-team-detail">
                <div>
                  <p><strong id="srj-team-label">${escapeHtml(defaultTeam.label)}</strong></p>
                  <p id="srj-team-synergy">${escapeHtml(defaultTeam.synergy)}</p>
                </div>
                <div class="srj-squad-dots" id="srj-squad-dots" aria-hidden="true">
                  <i class="is-lit"></i>
                  <i class="is-lit"></i>
                  <i class="is-lit"></i>
                  <i></i>
                </div>
              </div>
            </div>

            <form id="srj-notify-form" class="srj-notify-form" novalidate>
              <label for="srj-notify-email" class="srj-block-label">Early-Access Email Notification Preview</label>
              <div class="srj-notify-row">
                <input
                  id="srj-notify-email"
                  name="notifyEmail"
                  type="email"
                  class="srj-input"
                  placeholder="Enter your email to preview alert..."
                  autocomplete="email"
                  aria-invalid="false"
                  aria-describedby="srj-notify-status"
                />
                <button type="submit" class="srj-btn srj-btn-primary srj-btn-sm">
                  Notify Me
                </button>
              </div>
              <div id="srj-notify-status" class="srj-notify-status" role="status" aria-live="polite">
                Type an email to personalize the launch dispatch preview on the right.
              </div>
            </form>
          </article>

          <aside class="srj-email-preview-card" aria-label="Email notification preview">
            <div class="srj-email-preview-head">
              <span class="srj-block-label">Email Notification Preview</span>
              <span id="srj-preview-state" class="srj-tier-badge">Draft Preview</span>
            </div>

            <div class="srj-email-mockup">
              <div class="srj-email-meta">
                <div><strong>From:</strong> Genesis 1.0 Dispatch &lt;genesis@hackathon.dev&gt;</div>
                <div><strong>To:</strong> <span id="srj-preview-recipient">builder@you.dev</span></div>
                <div><strong>Squad Format:</strong> <span id="srj-preview-team">3 Members (2–4 allowed)</span></div>
              </div>
              <h3 class="srj-email-subject">[GENESIS 1.0] Registration Portal Is Live</h3>
              <p class="srj-email-body">
                The gates to the Genesis 1.0 shrine are officially open. Gather your squad of 2–4 builders, select your domain track, and submit your team profile before seats lock.
              </p>
              <span class="srj-email-cta-ghost">Portal Status: Coming Soon</span>
            </div>
          </aside>
        </div>
      </section>

      <!-- ==================== 03. JURY ==================== -->
      <section id="jury" class="panel srj-section" data-reveal aria-labelledby="srj-jury-title">
        <header class="srj-head">
          <div class="srj-head-main">
            <div class="srj-eyebrow"><span class="srj-eyebrow-dot" aria-hidden="true"></span>03 // Evaluation Council</div>
            <h2 id="srj-jury-title" class="srj-title">Jury</h2>
            <p class="srj-subtitle">
              Industry practitioners and academic faculty will evaluate demos across engineering, design craft, and real-world impact. Full lineup coming soon.
            </p>
          </div>
          <span class="srj-status-pill">
            <span class="srj-pulse" aria-hidden="true"></span>
            COMING SOON
          </span>
        </header>

        <div class="srj-jury-controls">
          <div class="srj-tabs" role="tablist" aria-label="Filter jury panel by category">
            <button type="button" class="srj-tab is-active" role="tab" aria-selected="true" tabindex="0" aria-controls="srj-jury-grid" data-jury-filter="all">
              All Panelists (6)
            </button>
            <button type="button" class="srj-tab" role="tab" aria-selected="false" tabindex="-1" aria-controls="srj-jury-grid" data-jury-filter="industry">
              Industry Judges (3)
            </button>
            <button type="button" class="srj-tab" role="tab" aria-selected="false" tabindex="-1" aria-controls="srj-jury-grid" data-jury-filter="faculty">
              Faculty Judges (3)
            </button>
          </div>
          <span id="srj-jury-count" class="srj-jury-count">Showing 6 encrypted seats · Coming Soon</span>
        </div>

        <div id="srj-jury-grid" class="srj-jury-grid">
          ${renderJuryCards()}
        </div>

        <div id="srj-jury-spotlight" class="srj-jury-spotlight" aria-live="polite">
          <div class="srj-jury-spotlight-info">
            <h4 id="srj-spot-title">${escapeHtml(firstJudge.title)} · ${escapeHtml(firstJudge.trackLabel)}</h4>
            <p id="srj-spot-summary">${escapeHtml(firstJudge.summary)}</p>
          </div>
          <div id="srj-spot-criteria" class="srj-criteria-tags">
            ${firstJudge.criteria.map((c) => `<span>${escapeHtml(c)}</span>`).join('')}
          </div>
        </div>
      </section>
    </div>
  `;
}

function generateRefCode() {
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    const buf = new Uint32Array(1);
    crypto.getRandomValues(buf);
    return buf[0].toString(36).toUpperCase().slice(0, 4).padStart(4, '0');
  }
  return Math.random().toString(36).slice(2, 6).toUpperCase().padEnd(4, '0');
}

function resolveContainer(container) {
  if (typeof document === 'undefined') return null;
  if (container === undefined) return document.querySelector('main') || document.body;
  if (typeof container === 'string') return document.querySelector(container);
  if (!container || typeof container.querySelector !== 'function' || typeof container.querySelectorAll !== 'function') {
    return null;
  }
  return container;
}

export function initSponsorsRegJury(container) {
  const root = resolveContainer(container);
  if (!root) return null;

  let wrap = root.querySelector('.srj-wrap');
  if (!wrap && !root.querySelector('#srj-partner-toggle')) {
    const mountTarget = root === document ? (document.querySelector('main') || document.body) : root;
    if (mountTarget && typeof mountTarget.querySelector === 'function') {
      const placeholder = mountTarget.querySelector('#sponsors:not(.srj-section)');
      if (placeholder && 'outerHTML' in placeholder) {
        placeholder.outerHTML = renderSponsorsRegJury();
      } else if (typeof mountTarget.insertAdjacentHTML === 'function') {
        mountTarget.insertAdjacentHTML('beforeend', renderSponsorsRegJury());
      }
      wrap = root.querySelector('.srj-wrap');
    }
  } else {
    const stalePlaceholder = root.querySelector('#sponsors:not(.srj-section)');
    if (stalePlaceholder && typeof stalePlaceholder.remove === 'function') {
      stalePlaceholder.remove();
    }
  }

  wrap = wrap || root;
  if (wrap.dataset && wrap.dataset.srjBound === 'true') {
    return activeControllers.get(wrap) || null;
  }
  if (wrap.dataset) wrap.dataset.srjBound = 'true';

  const controller = typeof AbortController === 'function' ? new AbortController() : null;
  const signal = controller ? controller.signal : undefined;
  const listenerOpts = signal ? { signal } : undefined;

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // ---- Reveal Animation ----
  let observer = null;
  const revealEls = Array.from(root.querySelectorAll('.srj-section[data-reveal]'));
  if (!prefersReducedMotion && typeof IntersectionObserver !== 'undefined' && revealEls.length) {
    const vh = typeof window !== 'undefined' && window.innerHeight ? window.innerHeight : 900;
    const pendingEls = [];
    for (const el of revealEls) {
      const rect = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect() : null;
      if (rect && rect.height > 0 && rect.top <= vh * 0.96 && rect.bottom >= 0) {
        el.classList.add('is-visible');
      } else {
        el.classList.add('srj-reveal-pending');
        pendingEls.push(el);
      }
    }
    if (pendingEls.length) {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              entry.target.classList.remove('srj-reveal-pending');
              entry.target.classList.add('is-visible');
              observer.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.02, rootMargin: '0px 0px -24px 0px' }
      );
      pendingEls.forEach((el) => observer.observe(el));
    }
  } else {
    revealEls.forEach((el) => {
      el.classList.remove('srj-reveal-pending');
      el.classList.add('is-visible');
    });
  }

  // ---- Card Hover Radial Spotlight (delegated) ----
  if (!prefersReducedMotion && typeof wrap.addEventListener === 'function') {
    wrap.addEventListener(
      'pointermove',
      (e) => {
        const card = e.target && typeof e.target.closest === 'function'
          ? e.target.closest('[data-spotlight-card]')
          : null;
        if (!card || (typeof wrap.contains === 'function' && !wrap.contains(card))) return;
        const rect = card.getBoundingClientRect();
        if (!rect.width || !rect.height) return;
        const x = ((e.clientX - rect.left) / rect.width) * 100;
        const y = ((e.clientY - rect.top) / rect.height) * 100;
        card.style.setProperty('--mx', `${x.toFixed(1)}%`);
        card.style.setProperty('--my', `${y.toFixed(1)}%`);
      },
      signal ? { signal, passive: true } : { passive: true }
    );
  }

  // ---- 01. SPONSORS: Drawer, Tier Pre-select, Form Validation & Feedback ----
  const partnerToggle = root.querySelector('#srj-partner-toggle');
  const partnerDrawer = root.querySelector('#srj-partner-drawer');
  const partnerClose = root.querySelector('#srj-partner-close');
  const partnerForm = root.querySelector('#srj-partner-form');
  const partnerFeedback = root.querySelector('#srj-partner-feedback');

  const nameInput = root.querySelector('#srj-name');
  const orgInput = root.querySelector('#srj-org');
  const emailInput = root.querySelector('#srj-email');
  const tierSelect = root.querySelector('#srj-tier');
  const msgInput = root.querySelector('#srj-message');
  const msgCount = root.querySelector('#srj-msg-count');

  const fbSummary = root.querySelector('#srj-fb-summary');
  const fbRef = root.querySelector('#srj-fb-ref');
  const fbOrg = root.querySelector('#srj-fb-org');
  const fbTier = root.querySelector('#srj-fb-tier');
  const fbEmail = root.querySelector('#srj-fb-email');
  const fbReset = root.querySelector('#srj-fb-reset');
  const fbClose = root.querySelector('#srj-fb-close');

  let focusTimer = null;

  const setDrawerOpen = (open, focusTarget, { scrollIntoView = false } = {}) => {
    if (!partnerDrawer || !partnerToggle) return;
    if (focusTimer !== null) {
      clearTimeout(focusTimer);
      focusTimer = null;
    }

    partnerDrawer.classList.toggle('is-open', open);
    partnerDrawer.setAttribute('aria-hidden', String(!open));
    partnerToggle.setAttribute('aria-expanded', String(open));
    if (open) {
      partnerDrawer.removeAttribute('inert');
      if ('inert' in partnerDrawer) partnerDrawer.inert = false;
    } else {
      partnerDrawer.setAttribute('inert', '');
      if ('inert' in partnerDrawer) partnerDrawer.inert = true;
    }

    if (open && (focusTarget || scrollIntoView)) {
      focusTimer = setTimeout(() => {
        focusTimer = null;
        if (!partnerDrawer.classList.contains('is-open')) return;
        if (scrollIntoView && typeof partnerDrawer.scrollIntoView === 'function') {
          partnerDrawer.scrollIntoView({
            behavior: prefersReducedMotion ? 'auto' : 'smooth',
            block: 'nearest',
          });
        }
        if (focusTarget && typeof focusTarget.focus === 'function') {
          focusTarget.focus({ preventScroll: scrollIntoView });
        }
      }, prefersReducedMotion ? 0 : 140);
    } else if (!open && focusTarget && typeof focusTarget.focus === 'function') {
      focusTarget.focus();
    }
  };

  if (partnerToggle && partnerDrawer) {
    partnerToggle.addEventListener(
      'click',
      () => {
        const next = !partnerDrawer.classList.contains('is-open');
        const target = next
          ? (partnerFeedback && !partnerFeedback.hidden ? fbReset : nameInput)
          : partnerToggle;
        setDrawerOpen(next, target);
      },
      listenerOpts
    );
  }

  if (partnerClose) {
    partnerClose.addEventListener('click', () => setDrawerOpen(false, partnerToggle), listenerOpts);
  }

  if (fbClose) {
    fbClose.addEventListener('click', () => setDrawerOpen(false, partnerToggle), listenerOpts);
  }

  if (partnerDrawer) {
    partnerDrawer.addEventListener(
      'keydown',
      (e) => {
        if (e.key === 'Escape' && partnerDrawer.classList.contains('is-open')) {
          e.preventDefault();
          setDrawerOpen(false, partnerToggle);
        }
      },
      listenerOpts
    );
  }

  root.querySelectorAll('[data-select-tier]').forEach((btn) => {
    btn.addEventListener(
      'click',
      () => {
        const tier = btn.getAttribute('data-select-tier') || '';
        if (partnerFeedback && partnerForm) {
          partnerFeedback.hidden = true;
          partnerForm.hidden = false;
        }
        if (tierSelect && tier) {
          tierSelect.value = tier;
          validateField('tier');
        }
        setDrawerOpen(true, nameInput, { scrollIntoView: true });
      },
      listenerOpts
    );
  });

  const fieldValidators = {
    name: () => {
      const val = (nameInput?.value || '').trim();
      if (!val) return 'Please enter your full name.';
      if (val.length < 2) return 'Name must be at least 2 characters.';
      return '';
    },
    organization: () => {
      const val = (orgInput?.value || '').trim();
      if (!val) return 'Please enter your company, club, or organization.';
      if (val.length < 2) return 'Organization name must be at least 2 characters.';
      return '';
    },
    email: () => {
      const val = (emailInput?.value || '').trim();
      if (!val) return 'Please enter a valid work or contact email.';
      if (!EMAIL_RE.test(val)) return 'Enter a valid email address (e.g. name@domain.com).';
      return '';
    },
    tier: () => {
      const val = (tierSelect?.value || '').trim();
      if (!val) return 'Please select a sponsorship tier or interest.';
      return '';
    },
    message: () => {
      const val = (msgInput?.value || '').trim();
      if (!val) return 'Please share a brief note about your partnership interest.';
      if (val.length < 10) return 'Message should be at least 10 characters.';
      return '';
    },
  };

  const fieldInputs = {
    name: nameInput,
    organization: orgInput,
    email: emailInput,
    tier: tierSelect,
    message: msgInput,
  };

  const touchedFields = new Set();

  function validateField(key) {
    const validator = fieldValidators[key];
    const inputEl = fieldInputs[key];
    if (!validator || !inputEl) return true;

    const fieldWrap = inputEl.closest('.srj-field');
    const errEl = root.querySelector(`#srj-err-${key}`);
    const errorMsg = validator();

    if (fieldWrap) fieldWrap.classList.toggle('has-error', Boolean(errorMsg));
    if (errEl) errEl.textContent = errorMsg;
    inputEl.setAttribute('aria-invalid', errorMsg ? 'true' : 'false');

    return !errorMsg;
  }

  if (msgInput && msgCount) {
    const updateCount = () => {
      msgCount.textContent = `${msgInput.value.length} / 1000`;
    };
    msgInput.addEventListener('input', updateCount, listenerOpts);
    updateCount();
  }

  Object.entries(fieldInputs).forEach(([key, inputEl]) => {
    if (!inputEl) return;
    const evt = inputEl.tagName === 'SELECT' ? 'change' : 'input';
    inputEl.addEventListener(
      'blur',
      () => {
        touchedFields.add(key);
        validateField(key);
      },
      listenerOpts
    );
    inputEl.addEventListener(
      evt,
      () => {
        if (touchedFields.has(key) || inputEl.closest('.srj-field')?.classList.contains('has-error')) {
          validateField(key);
        }
      },
      listenerOpts
    );
  });

  if (partnerForm) {
    partnerForm.addEventListener(
      'submit',
      (e) => {
        e.preventDefault();
        let firstInvalid = null;
        let allValid = true;

        for (const key of Object.keys(fieldValidators)) {
          touchedFields.add(key);
          const ok = validateField(key);
          if (!ok) {
            allValid = false;
            if (!firstInvalid) firstInvalid = fieldInputs[key];
          }
        }

        if (!allValid) {
          if (firstInvalid && typeof firstInvalid.focus === 'function') {
            firstInvalid.focus();
          }
          return;
        }

        const payload = {
          name: nameInput.value.trim(),
          organization: orgInput.value.trim(),
          email: emailInput.value.trim(),
          tier: tierSelect.value.trim(),
          message: msgInput.value.trim(),
          submittedAt: new Date().toISOString(),
          referenceId: `GEN-PRT-${generateRefCode()}`,
        };

        if (fbSummary) {
          fbSummary.textContent = `Thank you, ${payload.name}. Your ${payload.tier} inquiry for ${payload.organization} is prepared for our organizing committee.`;
        }
        if (fbRef) fbRef.textContent = payload.referenceId;
        if (fbOrg) fbOrg.textContent = payload.organization;
        if (fbTier) fbTier.textContent = payload.tier;
        if (fbEmail) fbEmail.textContent = payload.email;

        partnerForm.hidden = true;
        if (partnerFeedback) partnerFeedback.hidden = false;

        if (typeof CustomEvent === 'function') {
          root.dispatchEvent(new CustomEvent('genesis:partner-submit', { bubbles: true, detail: payload }));
        }
      },
      listenerOpts
    );
  }

  if (fbReset && partnerForm && partnerFeedback) {
    fbReset.addEventListener(
      'click',
      () => {
        partnerForm.reset();
        touchedFields.clear();
        Object.entries(fieldInputs).forEach(([key, inputEl]) => {
          if (!inputEl) return;
          inputEl.setAttribute('aria-invalid', 'false');
          inputEl.closest('.srj-field')?.classList.remove('has-error');
          const errEl = root.querySelector(`#srj-err-${key}`);
          if (errEl) errEl.textContent = '';
        });
        if (msgCount) msgCount.textContent = '0 / 1000';
        partnerFeedback.hidden = true;
        partnerForm.hidden = false;
        nameInput?.focus();
      },
      listenerOpts
    );
  }

  // ---- 02. REGISTRATION: Interactive Team-Size & Email Notification Preview ----
  const teamChips = Array.from(root.querySelectorAll('[data-team-size]'));
  const teamLabelEl = root.querySelector('#srj-team-label');
  const teamSynergyEl = root.querySelector('#srj-team-synergy');
  const squadDots = Array.from(root.querySelectorAll('#srj-squad-dots i'));
  const previewTeamEl = root.querySelector('#srj-preview-team');

  teamChips.forEach((chip) => {
    chip.addEventListener(
      'click',
      () => {
        const size = Number(chip.getAttribute('data-team-size'));
        const cfg = TEAM_CONFIGS[size];
        if (!cfg) return;

        teamChips.forEach((c) => {
          const active = c === chip;
          c.classList.toggle('is-active', active);
          c.setAttribute('aria-pressed', String(active));
        });

        if (teamLabelEl) teamLabelEl.textContent = cfg.label;
        if (teamSynergyEl) teamSynergyEl.textContent = cfg.synergy;
        if (previewTeamEl) previewTeamEl.textContent = `${size} Members (2–4 allowed)`;
        squadDots.forEach((dot, idx) => dot.classList.toggle('is-lit', idx < size));
      },
      listenerOpts
    );
  });

  const notifyForm = root.querySelector('#srj-notify-form');
  const notifyInput = root.querySelector('#srj-notify-email');
  const notifyStatus = root.querySelector('#srj-notify-status');
  const previewRecipient = root.querySelector('#srj-preview-recipient');
  const previewState = root.querySelector('#srj-preview-state');

  let armedEmail = '';

  const setNotifyPreviewArmed = (armed) => {
    if (!previewState) return;
    previewState.textContent = armed ? 'Alert Armed' : 'Draft Preview';
    previewState.classList.toggle('is-armed', armed);
  };

  if (notifyInput) {
    notifyInput.addEventListener(
      'input',
      () => {
        const typed = notifyInput.value.trim();
        if (previewRecipient) {
          previewRecipient.textContent = typed || 'builder@you.dev';
        }
        if (typed !== armedEmail) {
          setNotifyPreviewArmed(false);
          if (notifyStatus && notifyStatus.classList.contains('is-ok')) {
            notifyStatus.classList.remove('is-ok');
            notifyStatus.textContent = 'Click Notify Me to arm the launch alert preview for this email.';
          }
        } else if (armedEmail) {
          setNotifyPreviewArmed(true);
        }

        if (notifyStatus && notifyStatus.classList.contains('is-error') && EMAIL_RE.test(typed)) {
          notifyInput.setAttribute('aria-invalid', 'false');
          notifyInput.classList.remove('is-invalid');
          notifyStatus.textContent = 'Email looks good — click Notify Me to arm your launch alert.';
          notifyStatus.classList.remove('is-error', 'is-ok');
        }
      },
      listenerOpts
    );
  }

  if (notifyForm && notifyInput && notifyStatus) {
    notifyForm.addEventListener(
      'submit',
      (e) => {
        e.preventDefault();
        const email = notifyInput.value.trim();
        if (!EMAIL_RE.test(email)) {
          armedEmail = '';
          setNotifyPreviewArmed(false);
          notifyInput.setAttribute('aria-invalid', 'true');
          notifyInput.classList.add('is-invalid');
          notifyStatus.textContent = 'Please enter a valid email address to preview your notification.';
          notifyStatus.classList.remove('is-ok');
          notifyStatus.classList.add('is-error');
          notifyInput.focus();
          return;
        }

        armedEmail = email;
        notifyInput.setAttribute('aria-invalid', 'false');
        notifyInput.classList.remove('is-invalid');
        if (previewRecipient) previewRecipient.textContent = email;
        setNotifyPreviewArmed(true);
        notifyStatus.textContent = `Launch alert preview armed for ${email}. Registration opens soon.`;
        notifyStatus.classList.remove('is-error');
        notifyStatus.classList.add('is-ok');
      },
      listenerOpts
    );
  }

  // ---- 03. JURY: Interactive Industry / Faculty Filter & Lens Preview ----
  const juryTablist = root.querySelector('.srj-tabs[role="tablist"]');
  const juryTabs = Array.from(root.querySelectorAll('[data-jury-filter]'));
  const juryCards = Array.from(root.querySelectorAll('[data-jury-card]'));
  const juryCountEl = root.querySelector('#srj-jury-count');
  const spotTitle = root.querySelector('#srj-spot-title');
  const spotSummary = root.querySelector('#srj-spot-summary');
  const spotCriteria = root.querySelector('#srj-spot-criteria');

  function selectJudge(judgeId) {
    const judge = JURY_PANEL.find((j) => j.id === judgeId);
    if (!judge) return;

    juryCards.forEach((card) => {
      const selected = card.getAttribute('data-jury-card') === judgeId;
      card.classList.toggle('is-selected', selected);
      card.setAttribute('aria-pressed', String(selected));
    });

    if (spotTitle) spotTitle.textContent = `${judge.title} · ${judge.trackLabel}`;
    if (spotSummary) spotSummary.textContent = judge.summary;
    if (spotCriteria) {
      spotCriteria.replaceChildren(
        ...judge.criteria.map((criterion) => {
          const span = document.createElement('span');
          span.textContent = criterion;
          return span;
        })
      );
    }
  }

  function activateJuryTab(tab, moveFocus = false) {
    const filter = tab.getAttribute('data-jury-filter') || 'all';

    juryTabs.forEach((t) => {
      const active = t === tab;
      t.classList.toggle('is-active', active);
      t.setAttribute('aria-selected', String(active));
      t.setAttribute('tabindex', active ? '0' : '-1');
    });

    if (moveFocus && typeof tab.focus === 'function') {
      tab.focus();
    }

    let visibleCount = 0;
    let firstVisibleId = null;
    let selectedStillVisible = false;

    juryCards.forEach((card) => {
      const cat = card.getAttribute('data-category');
      const show = filter === 'all' || cat === filter;
      card.hidden = !show;
      if (show) {
        visibleCount += 1;
        if (!firstVisibleId) firstVisibleId = card.getAttribute('data-jury-card');
        if (card.classList.contains('is-selected')) selectedStillVisible = true;
      }
    });

    if (juryCountEl) {
      juryCountEl.textContent = `Showing ${visibleCount} encrypted seat${visibleCount === 1 ? '' : 's'} · Coming Soon`;
    }

    if (!selectedStillVisible && firstVisibleId) {
      selectJudge(firstVisibleId);
    }
  }

  juryCards.forEach((card) => {
    card.addEventListener(
      'click',
      () => {
        selectJudge(card.getAttribute('data-jury-card'));
      },
      listenerOpts
    );
  });

  juryTabs.forEach((tab) => {
    tab.addEventListener('click', () => activateJuryTab(tab, false), listenerOpts);
  });

  if (juryTablist && juryTabs.length) {
    juryTablist.addEventListener(
      'keydown',
      (e) => {
        const currentIdx = juryTabs.findIndex((t) => t.classList.contains('is-active'));
        if (currentIdx === -1) return;
        let nextIdx = -1;
        if (e.key === 'ArrowRight') nextIdx = (currentIdx + 1) % juryTabs.length;
        else if (e.key === 'ArrowLeft') nextIdx = (currentIdx - 1 + juryTabs.length) % juryTabs.length;
        else if (e.key === 'Home') nextIdx = 0;
        else if (e.key === 'End') nextIdx = juryTabs.length - 1;

        if (nextIdx >= 0) {
          e.preventDefault();
          activateJuryTab(juryTabs[nextIdx], true);
        }
      },
      listenerOpts
    );
  }

  const handle = {
    container: root,
    wrap,
    destroy() {
      if (focusTimer !== null) {
        clearTimeout(focusTimer);
        focusTimer = null;
      }
      if (observer) {
        observer.disconnect();
        observer = null;
      }
      if (controller) controller.abort();
      if (wrap.dataset) delete wrap.dataset.srjBound;
      activeControllers.delete(wrap);
    },
  };

  activeControllers.set(wrap, handle);
  return handle;
}
