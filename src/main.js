import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { CSS3DRenderer, CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';

import {
  sharedGhibliUniforms,
  createSkyDomeMaterial,
} from './shaders/ghibliMaterials.js';
import {
  parseCastleGIAO,
  styleShogunateCastle,
  buildHorizonMountains,
  buildSunbeams,
  buildShogunatePetals,
  buildSkyLife,
  buildShrineLanterns,
  buildAmbientDustMotes,
  buildContactShadows,
  buildValleyMist,
  buildTempleBanners,
  buildOverviewBeacon,
  disposeSceneObject,
} from './scene/shogunateScene.js';
import { buildPrizePotExperience } from './scene/prizePotScene.js';
import { buildScrollStandSystem } from './scene/scrollStandScene.js';
import { EVENT_CONFIG } from './data/eventConfig.js';
import { CinematicPostPipeline } from './shaders/cinematicPost.js';
import { QualityManager } from './utils/qualityManager.js';
import { soundEngine } from './utils/soundEngine.js';
import { DotFieldManager } from './utils/dotFieldUi.js';
import { decorateWashiPaper } from './utils/washiBotanicals.js';
import './styles/editorialOverhaul.css';
import './styles/tokyoEditorial.css';

const dotFields = new DotFieldManager();

// ---- Mount Modular Pages under src/pages/ safely via Vite glob ----
const pageModules = import.meta.glob('./pages/*.js', { eager: true });

function mountPages() {
  const mainEl = document.getElementById('world-source');
  const v1Mod = pageModules['./pages/v1Sections.js'];
  const srjMod = pageModules['./pages/sponsorsRegJury.js'];
  const pqMod = pageModules['./pages/portalsQr.js'];

  if (v1Mod?.initV1Sections && mainEl) {
    v1Mod.initV1Sections(mainEl);
  }
  const srjMount = document.getElementById('srj-mount');
  if (srjMod?.renderSponsorsRegJury && srjMount) {
    srjMount.innerHTML = srjMod.renderSponsorsRegJury();
    srjMod.initSponsorsRegJury?.(srjMount);
  }
  const pqMount = document.getElementById('portals-mount');
  if (pqMod?.initPortalsQr && pqMount) {
    pqMod.initPortalsQr(pqMount);
  }

  // Additional chapters from the event blueprint share the existing castle hubs.
  mainEl.insertAdjacentHTML('beforeend', `
    <section id="about" class="panel blueprint-chapter"><p class="blueprint-kicker">THE GATHERING · 01</p><h2>24 hours to make an idea real.</h2><p>GENESIS 1.0 brings students from across India to Global Academy of Technology for a national hackathon. Choose a domain, meet your team, and turn an on-campus challenge into a working prototype.</p><div class="blueprint-stats"><span><b>80</b> team capacity</span><span><b>2–4</b> students per team</span><span><b>₹1,000</b> per team</span><span><b>₹60,000</b> prize pool</span></div><p>13–14 March 2027 · Bengaluru · Start time to be confirmed</p></section>
    <section id="crew" class="panel blueprint-chapter"><p class="blueprint-kicker">THE PEOPLE BEHIND GENESIS</p><h2>Meet the crew.</h2><p>Faculty and student organisers bring together technical work, registration, logistics, hospitality, sponsorship, media and more.</p><div class="blueprint-stats"><span><b>Dr. Chandramma R</b> Head of Department</span><span><b>Jagadeesh B N</b> Faculty Convener</span><span><b>Jayashri Badiger</b> Faculty Co-Convener</span></div><p>More crew profiles will be shared when confirmed.</p></section>
    <section id="contact" class="panel blueprint-chapter"><p class="blueprint-kicker">FIND YOUR WAY</p><h2>Come build with us.</h2><p>Global Academy of Technology<br>Ideal Homes Township, RR Nagar<br>Bengaluru 560098</p><p><a href="https://maps.google.com/?q=Global+Academy+of+Technology+Bengaluru" target="_blank" rel="noopener">Get directions ↗</a></p><p>Questions about the event or registration?<br><a href="mailto:genesis.cml@gat.ac.in">genesis.cml@gat.ac.in</a></p></section>
  `);

  // ---- Build 6-Station Merged Washi Hubs (keeps all existing event listeners & JS state intact!) ----
  function createMergedHub(hubId, tabs) {
    const hub = document.createElement('section');
    hub.id = hubId;
    hub.className = 'panel merged-hub';
    const tabBar = document.createElement('div');
    tabBar.className = 'merged-hub-tabs';
    tabBar.setAttribute('role', 'tablist');
    const panes = [];

    tabs.forEach(({ id, label }, i) => {
      const src = document.getElementById(id);
      if (!src) return;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `merged-hub-tab${i === 0 ? ' is-active' : ''}`;
      btn.dataset.hubTab = id;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(i === 0));
      btn.textContent = label;
      tabBar.appendChild(btn);

      const pane = document.createElement('div');
      pane.className = `merged-hub-pane${i === 0 ? ' is-active' : ''}`;
      pane.dataset.hubPane = id;
      pane.appendChild(src);
      panes.push(pane);
    });

    const body = document.createElement('div');
    body.className = 'merged-hub-body';
    panes.forEach((p) => body.appendChild(p));

    hub.appendChild(tabBar);
    hub.appendChild(body);

    const activateTab = (targetId) => {
      tabBar.querySelectorAll('.merged-hub-tab').forEach((b) => {
        const on = b.dataset.hubTab === targetId;
        b.classList.toggle('is-active', on);
        b.setAttribute('aria-selected', String(on));
      });
      panes.forEach((p) => p.classList.toggle('is-active', p.dataset.hubPane === targetId));
      body.scrollTop = 0;
    };

    tabBar.addEventListener('click', (e) => {
      const btn = e.target.closest('.merged-hub-tab');
      if (btn) activateTab(btn.dataset.hubTab);
    });

    hub._activateTab = activateTab;
    mainEl?.appendChild(hub);
    return hub;
  }

  // Merge #prizes directly into #prize-pot (Station 03) so scrolling at the Treasury Pot reveals Prize Pool details right there!
  const prizePotSec = document.getElementById('prize-pot');
  const prizesSec = document.getElementById('prizes');
  if (prizePotSec && prizesSec) {
    const wrap = document.createElement('div');
    wrap.className = 'treasury-prizes-wrap';
    wrap.innerHTML =
      '<div class="treasury-back-bar"><button type="button" id="treasury-back-pot-btn" class="treasury-back-btn">← Back to treasure pot</button><span class="treasury-bar-label">Prize breakdown</span></div>';
    const prizesBody = document.createElement('div');
    prizesBody.className = 'treasury-prizes-body';
    prizesBody.appendChild(prizesSec);
    wrap.appendChild(prizesBody);
    prizePotSec.appendChild(wrap);
  }

  createMergedHub('handbook', [
    { id: 'about', label: 'About' },
    { id: 'guidelines', label: 'Guidelines' },
    { id: 'timeline', label: 'Timeline' },
    { id: 'faq', label: 'FAQ' },
  ]);
  createMergedHub('sponsors-hub', [
    { id: 'sponsors', label: 'Sponsors & Partners' },
    { id: 'jury', label: 'Judges & Jury' },
    { id: 'crew', label: 'Crew' },
    { id: 'contact', label: 'Contact' },
  ]);
  // Station 06 — The Shogun's Keep: Primary Registration experience + Team Portal shortcut!
  createMergedHub('portal-hub', [
    { id: 'registration', label: 'Register Your Team' },
    { id: 'dashboard', label: 'Team Portal' },
  ]);

  // Move Organizers Console into its own dedicated authenticated route (#admin) while preserving 100% functionality!
  const organizersEl = document.getElementById('organizers');
  const adminMount = document.getElementById('admin-console-mount');
  if (organizersEl && adminMount) {
    adminMount.appendChild(organizersEl);
  }
}
mountPages();

// ---- Separate Authenticated Organizer Console (#admin) ----
const adminOverlay = document.getElementById('admin-console-overlay');
const adminAuthGate = document.getElementById('admin-auth-gate');
const adminAuthForm = document.getElementById('admin-auth-form');
const adminPassInput = document.getElementById('admin-passcode-input');
const adminAuthErr = document.getElementById('admin-auth-error');
const adminConsoleMount = document.getElementById('admin-console-mount');
const adminCloseBtn = document.getElementById('admin-close-btn');
const footerAdminLink = document.getElementById('footer-admin-link');
let adminUnlocked = sessionStorage.getItem('genesis_admin_auth') === '1';

function openAdminConsole() {
  if (!adminOverlay) return;
  adminOverlay.hidden = false;
  if (adminAuthGate) adminAuthGate.hidden = adminUnlocked;
  if (adminConsoleMount) adminConsoleMount.hidden = !adminUnlocked;
  if (!adminUnlocked) adminPassInput?.focus();
}

function closeAdminConsole() {
  if (!adminOverlay) return;
  adminOverlay.hidden = true;
  if (location.hash === '#admin') {
    history.replaceState(null, '', `#${STATIONS[activeStationIdx]?.id || 'hero'}`);
  }
}

footerAdminLink?.addEventListener('click', (e) => {
  e.preventDefault();
  history.pushState(null, '', '#admin');
  openAdminConsole();
});
adminCloseBtn?.addEventListener('click', closeAdminConsole);
adminOverlay?.addEventListener('pointerdown', (e) => {
  if (e.target === adminOverlay) closeAdminConsole();
});
adminAuthForm?.addEventListener('submit', (e) => {
  e.preventDefault();
  const val = (adminPassInput?.value || '').trim().toUpperCase();
  if (val === 'GENESIS-ADMIN' || val === 'SHOGUN2026') {
    adminUnlocked = true;
    try {
      sessionStorage.setItem('genesis_admin_auth', '1');
    } catch {}
    if (adminAuthErr) adminAuthErr.hidden = true;
    if (adminAuthGate) adminAuthGate.hidden = true;
    if (adminConsoleMount) adminConsoleMount.hidden = false;
  } else if (adminAuthErr) {
    adminAuthErr.hidden = false;
  }
});

const PRIZE_POOL_TOTAL = EVENT_CONFIG.prizePool.totalAmount;
const potCounterEl = document.getElementById('pot-counter');
const potReplayBtn = document.getElementById('pot-replay-btn');
const treasuryOpenPrizesBtn = document.getElementById('treasury-open-prizes-btn');
const treasuryBackPotBtn = document.getElementById('treasury-back-pot-btn');
const heroEnterCastleBtn = document.getElementById('hero-enter-castle-btn');

const isMobileDevice =
  window.innerWidth <= 820 ||
  Boolean(window.matchMedia?.('(pointer: coarse)')?.matches) ||
  /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
document.documentElement.classList.toggle('is-mobile', isMobileDevice);

// ---- 6 High-Impact Shogunate Castle Stations Following the Exact IRL Footpath & Diagonal White Stairs ----
// Raycast-verified stone heights:
//   - Lower courtyard footpath: ground Y = 0.0m -> human eye-level camY = 2.0m
//   - REAL diagonal white stone staircase: along Z = 23.0, climbing X = -12.0 (Y=0.0) -> X = +1.0 (Y=7.6)
//   - Upper terrace courtyard: ground Y = 7.6m -> human eye-level camY = 9.6m
const STATIONS = [
  {
    id: 'hero',
    title: 'Genesis 1.0',
    sub: 'The Crimson Torii',
    label: '01 · The Crimson Torii',
    camPos: [0, 2.55, 83.2],
    camLook: [0, 4.35, 68.0],
    panelPos: [0, 3.82, 74.05],
    panelLook: [0, 2.55, 83.2],
    width: 460,
    // Cinematic passage directly underneath the Crimson Torii gate into the Dojo of Innovation!
    walkToNext: [
      { pos: [0, 2.35, 74.2], look: [0, 3.2, 62.0] },
    ],
  },
  {
    id: 'domains',
    title: 'Dojo of Innovation',
    sub: 'Tracks · Prompts · Judging',
    label: '02 · The Dojo of Innovation',
    camPos: [0.0, 2.0, 62.5],
    camLook: [-8.2, 3.2, 60.3],
    panelPos: [-7.9, 3.05, 60.4],
    panelLook: [0.0, 2.0, 62.5],
    groundY: 0.0,
    scrollStand: true,
    mountStyle: 'pillar',
    structure: 'makimono',
    width: 1040,
  },
  {
    id: 'prize-pot',
    title: `Treasury · ${EVENT_CONFIG.prizePool.shortLabel}`,
    sub: 'The Shogunate Treasury',
    label: '03 · The Shogunate Treasury',
    // Framed so the giant 1.24x frameless glass vault spans ~91% width on mobile (both glass edges visible!) & looks huge on PC!
    camPos: isMobileDevice ? [0.0, 2.75, 62.6] : [0.0, 2.65, 59.6],
    camLook: [0.0, 3.05, 52.0],
    panelPos: [0.0, 5.85, 52.0],
    panelLook: isMobileDevice ? [0.0, 2.75, 62.6] : [0.0, 2.65, 59.6],
    width: 480,
    // Exact stone courtyard footpath bend when walking from Station 03 -> Station 04
    walkToNext: [
      { pos: [0.0, 2.0, 49.0], look: [-10.5, 2.6, 47.8] },
      { pos: [-10.5, 2.0, 47.8], look: [-15.8, 2.8, 36.0] },
    ],
  },
  {
    id: 'handbook',
    title: 'Imperial Archives',
    sub: 'Guidelines · Timeline · FAQ',
    label: '04 · The Imperial Archives',
    camPos: [-15.8, 2.0, 36.0],
    camLook: [-14.9, 3.2, 27.9],
    panelPos: [-14.7, 3.05, 27.9],
    panelLook: [-15.8, 2.0, 36.0],
    groundY: 0.0,
    scrollStand: true,
    mountStyle: 'pillar',
    structure: 'kosatsuba',
    width: 1040,
    // Exact IRL approach & climb up the REAL diagonal white stone staircase (04 -> 05)!
    walkToNext: [
      { pos: [-13.2, 2.05, 23.6], look: [-3.5, 5.8, 23.0] },
      { pos: [-6.2, 5.55, 23.0], look: [2.8, 9.6, 22.4] },
    ],
  },
  {
    id: 'sponsors-hub',
    title: 'Hall of Alliances',
    sub: 'Sponsors · Judges · Jury',
    label: '05 · The Hall of Alliances',
    // Placed on the open sunlit upper stone plaza LEFT of the terrace Sakura tree so ZERO branches clip the scroll!
    camPos: [-2.6, 9.75, 20.8],
    camLook: [-4.2, 10.75, 14.0],
    panelPos: [-4.2, 10.75, 14.0],
    panelLook: [-2.6, 9.75, 20.8],
    groundY: 7.6,
    scrollStand: true,
    mountStyle: 'beam',
    structure: 'ema-beam',
    width: 1040,
    // Upper terrace stroll from Hall of Alliances -> Main Shogunate Keep (05 -> 06)
    walkToNext: [
      { pos: [-5.6, 9.95, 12.6], look: [-8.6, 11.4, 5.2] },
    ],
  },
  {
    id: 'portal-hub',
    title: "Shogun's Keep",
    sub: 'Register · Team Portal',
    label: "06 · The Shogun's Keep",
    // Seated SOLIDLY at the exact raycast TOP of the Keep entrance stairs (z = 1.45, groundY = 9.30 — ZERO floating!)
    // Camera positioned at z = 6.95 (past the overhanging Sakura tree canopy for 100% clear view of the Keep doors!)
    camPos: [-8.6, 11.15, 6.95],
    camLook: [-8.6, 11.82, 1.45],
    panelPos: [-8.6, 11.78, 1.45],
    panelLook: [-8.6, 11.15, 6.95],
    groundY: 9.3,
    scrollStand: true,
    mountStyle: 'beam',
    structure: 'keep-doors',
    width: 1040,
  },
];

// Map any section ID (including direct URL hashes!) to its exact station & tab!
const SECTION_ROUTE_MAP = {
  hero: { stationId: 'hero' },
  domains: { stationId: 'domains' },
  'prize-pot': { stationId: 'prize-pot', prizesOpen: false },
  prizes: { stationId: 'prize-pot', prizesOpen: true },
  handbook: { stationId: 'handbook' },
  about: { stationId: 'handbook', tab: 'about' },
  guidelines: { stationId: 'handbook', tab: 'guidelines' },
  timeline: { stationId: 'handbook', tab: 'timeline' },
  faq: { stationId: 'handbook', tab: 'faq' },
  'sponsors-hub': { stationId: 'sponsors-hub' },
  sponsors: { stationId: 'sponsors-hub', tab: 'sponsors' },
  jury: { stationId: 'sponsors-hub', tab: 'jury' },
  crew: { stationId: 'sponsors-hub', tab: 'crew' },
  contact: { stationId: 'sponsors-hub', tab: 'contact' },
  'portal-hub': { stationId: 'portal-hub' },
  registration: { stationId: 'portal-hub', tab: 'registration' },
  dashboard: { stationId: 'portal-hub', tab: 'dashboard' },
};

function computeYawPitch(pos, look) {
  const dx = look[0] - pos[0];
  const dy = look[1] - pos[1];
  const dz = look[2] - pos[2];
  const horiz = Math.hypot(dx, dz) || 0.001;
  return { yaw: Math.atan2(dx, dz), pitch: Math.atan2(dy, horiz) };
}

// Precompute exact (yaw, pitch) at every station for pure horizontal IRL head-turns (zero vertical wobble!)
const STATION_ANGLES = STATIONS.map((s) => computeYawPitch(s.camPos, s.camLook));

// Precompute smooth centripetal CatmullRomCurve3 splines for EVERY adjacent station segment!
// Eliminates sharp Nokia-snake 90° corners while staying cleanly on the stone footpath & diagonal stairs!
const SEGMENT_CURVES = [];
for (let i = 0; i < STATIONS.length - 1; i++) {
  const st0 = STATIONS[i];
  const st1 = STATIONS[i + 1];
  const mids = st0.walkToNext || [];
  const posPts = [
    new THREE.Vector3(...st0.camPos),
    ...mids.map((m) => new THREE.Vector3(...m.pos)),
    new THREE.Vector3(...st1.camPos),
  ];
  const lookPts = [
    new THREE.Vector3(...st0.camLook),
    ...mids.map((m) => new THREE.Vector3(...m.look)),
    new THREE.Vector3(...st1.camLook),
  ];
  SEGMENT_CURVES.push({
    posCurve: new THREE.CatmullRomCurve3(posPts, false, 'centripetal', 0.5),
    lookCurve: new THREE.CatmullRomCurve3(lookPts, false, 'centripetal', 0.5),
  });
}

// Evaluate smooth spline camera position & horizon-level look target along the footpath & stairs
function sampleFootpathPose(smoothStation, outPos, outLook) {
  const maxIdx = STATIONS.length - 1;
  const clamped = THREE.MathUtils.clamp(smoothStation, 0, maxIdx);
  const i0 = Math.floor(clamped);
  if (i0 >= maxIdx) {
    outPos.set(...STATIONS[maxIdx].camPos);
    outLook.set(...STATIONS[maxIdx].camLook);
    return;
  }
  const frac = clamped - i0;
  const seg = SEGMENT_CURVES[i0];
  seg.posCurve.getPoint(frac, outPos);
  seg.lookCurve.getPoint(frac, outLook);
}

// Virtual scroll track is disabled in 3D mode (wheel/touch/keyboard/nav drive 1-by-1 stations deterministically)
const scrollTrack = document.getElementById('scroll-track');
if (scrollTrack) {
  scrollTrack.style.display = 'none';
}

// Audio is always enabled on both PC & Mobile (auto-unlocks on first user gesture)

const canvas = document.getElementById('scene');
const css3dContainer = document.getElementById('css3d-layer');
const loaderEl = document.getElementById('loader');
const loaderStatusEl = document.getElementById('loader-status');
const loaderPctEl = document.getElementById('loader-pct');
const loaderBarFill = document.getElementById('loader-bar-fill');
const loaderSlides = [
  document.getElementById('loader-slide-0'),
  document.getElementById('loader-slide-1'),
  document.getElementById('loader-slide-2'),
];
const posterBackdrop = document.getElementById('poster-backdrop');
const posterToriiLayer = document.getElementById('poster-layer-torii');
const posterCastleLayer = document.getElementById('poster-layer-castle');

const getSize = () => ({
  w: Math.max(1, canvas.clientWidth || document.documentElement.clientWidth || innerWidth),
  h: Math.max(1, canvas.clientHeight || document.documentElement.clientHeight || innerHeight),
});

let renderer;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    // Disable MSAA on mobile tiled GPUs (cuts memory bandwidth ~40% with negligible visual diff on high-PPI screens)
    antialias: !isMobileDevice,
    powerPreference: 'high-performance',
  });
} catch (err) {
  console.warn('WebGL unavailable, falling back to Ultra Lite 2.5D parallax:', err);
  loaderEl?.classList.add('done');
}

// Adaptive 4-tier Quality Manager (auto GPU/network/FPS detection + manual override)
const qualityManager = new QualityManager({
  isMobile: isMobileDevice,
  gl: renderer?.getContext?.() || null,
});
if (!renderer) {
  qualityManager.forceFallbackUltraLite('no-webgl');
}

// Intro sequence state:
//   'waiting'  -> Waiting screen showing GENESIS -> Global Academy of Technology -> Dept of CSE (AI & ML) + download bar
//   'scanning' -> Empty sky -> Assassin's Creed 3D white scan wave sweeps outward revealing the Shogunate Castle
//   'done'     -> Front-page Hero UI, navbar & HUD pop in cleanly!
// Always play the 3-title loader + 3D scan on load (users can click "Skip Intro ->" anytime);
// only auto-skip for Ultra Lite 2.5D, OS reduced-motion, or direct Organizer Console (#admin).
const isAdminHash = location.hash === '#admin';
const skipIntroScan =
  qualityManager.tier === 'ultra-lite' || qualityManager.reducedMotion || isAdminHash;
let introPhase = skipIntroScan ? 'done' : 'waiting';
let scanStartTs = 0;
let scanElapsed = 0;
const SCAN_DURATION_SEC = 2.6;

if (skipIntroScan) {
  sharedGhibliUniforms.uScanActive.value = 0.0;
  sharedGhibliUniforms.uScanProgress.value = 1.0;
  sharedGhibliUniforms.uScanRadius.value = 300.0;
  loaderEl?.classList.add('done');
} else {
  document.documentElement.classList.add('intro-locked');
  // Keep 2.5D poster hidden so after waiting screen clears, the user sees pitch-black void -> unified 3D scan wave!
  posterBackdrop?.classList.add('is-hidden');
  sharedGhibliUniforms.uScanActive.value = 1.0;
  sharedGhibliUniforms.uScanProgress.value = 0.0;
  sharedGhibliUniforms.uScanRadius.value = -8.0;
}

// Cycle the 3 waiting-screen credits smoothly (~1.85s each) while the map downloads
let introSlideIdx = 0;
let introCreditsCompleted = skipIntroScan;
let introSlideTimer = null;
if (!skipIntroScan) {
  introSlideTimer = setInterval(() => {
    introSlideIdx++;
    if (introSlideIdx >= loaderSlides.length) {
      introCreditsCompleted = true;
      // Keep cycling gently if slow network is still downloading
      introSlideIdx = loaderSlides.length - 1;
      return;
    }
    loaderSlides.forEach((el, i) => el?.classList.toggle('is-active', i === introSlideIdx));
  }, 1850);
}

const initSize = getSize();
const baseFov = isMobileDevice ? 66 : 56;
const camera = new THREE.PerspectiveCamera(baseFov, initSize.w / initSize.h, 0.2, 520);
camera.position.set(...STATIONS[0].camPos);

// ---- Build World-Space CSS3DRenderer (Desktop) OR Native GPU-Composited Sheets (Mobile) ----
// Scale CSS3D space by CSS_UNIT (1 world meter = 100 CSS px) on desktop.
// On mobile, skip CSS3DRenderer completely to avoid matrix3d touch-scroll jank & DOM thrashing!
const CSS_UNIT = 100;
const cssScene = new THREE.Scene();
const cssCamera = new THREE.PerspectiveCamera(baseFov, initSize.w / initSize.h, 1, 52000);
let cssRenderer = null;
const worldPanels = [];

// Physical 3D Scroll Stand parchment dimensions (wider panoramic scroll on PC, portrait-tailored on Mobile)
const SCROLL_PAPER_W = isMobileDevice ? 3.55 : 7.8;
const SCROLL_PAPER_H = isMobileDevice ? 4.85 : 4.35;
const SCROLL_PRINT_MARGIN = 0.87; // Printable inner area inside the painted Japanese corner fretwork

function getPanelCssWidth(station, w) {
  if (station.scrollStand) {
    return isMobileDevice || w <= 760 ? 360 : 1040;
  }
  if (w <= 760) {
    if (station.id === 'hero') return 330;
    if (station.id === 'prize-pot') return 350;
    return 376;
  }
  return station.width;
}

function getScrollCssHeight(cssW) {
  const innerW = SCROLL_PAPER_W * SCROLL_PRINT_MARGIN;
  const innerH = SCROLL_PAPER_H * SCROLL_PRINT_MARGIN;
  return Math.round(cssW * (innerH / innerW));
}

function computePanelScale(station, w, h) {
  if (station.scrollStand) {
    const cssW = getPanelCssWidth(station, w);
    const innerWorldW = SCROLL_PAPER_W * SCROLL_PRINT_MARGIN;
    return (innerWorldW * CSS_UNIT) / cssW;
  }
  const camV = new THREE.Vector3(...station.camPos);
  const panV = new THREE.Vector3(...station.panelPos);
  const dist = camV.distanceTo(panV) * CSS_UNIT;
  const aspect = w / Math.max(1, h);
  const visH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const visW = visH * aspect;

  const isMobile = w <= 760;
  const cssW = getPanelCssWidth(station, w);
  const desktopFill =
    station.id === 'hero'
      ? Math.min(visW * 0.285, visH * 0.48)
      : Math.min(visW * 0.34, visH * 0.56);
  const mobileFill =
    station.id === 'hero'
      ? Math.min(visW * 0.78, visH * 0.50)
      : Math.min(visW * 0.78, visH * 0.50);
  const targetCssW = isMobile ? mobileFill : desktopFill;
  return targetCssW / cssW;
}

if (renderer && css3dContainer) {
  // Always use real world-space CSS3DRenderer on BOTH Desktop and Mobile so panels stay
  // physically bolted to their 3D landmarks while only the camera travels between them!
  cssRenderer = new CSS3DRenderer();
  cssRenderer.setSize(initSize.w, initSize.h);
  cssRenderer.domElement.style.position = 'absolute';
  cssRenderer.domElement.style.inset = '0';
  cssRenderer.domElement.style.pointerEvents = 'none';
  css3dContainer.appendChild(cssRenderer.domElement);

  const worldSource = document.getElementById('world-source');

  STATIONS.forEach((station, idx) => {
    const secEl = document.getElementById(station.id);
    if (!secEl) return;

    // Ensure reveal-pending classes from sponsorsRegJury NEVER hide outer OR nested sections inside 3D scrolls!
    secEl.classList.remove('srj-reveal-pending');
    secEl.querySelectorAll('.srj-reveal-pending').forEach((n) => {
      n.classList.remove('srj-reveal-pending');
      n.classList.add('is-visible');
    });

    const wrapper = document.createElement('div');
    wrapper.className = `world-panel${station.id === 'hero' ? ' is-hero' : ''}${station.id === 'prize-pot' ? ' is-prize-pot' : ''}${station.id === 'domains' ? ' is-domains' : ''}${station.scrollStand ? ' is-scroll-stand' : ''}`;
    wrapper.dataset.stationId = station.id;
    const initCssW = getPanelCssWidth(station, initSize.w);
    wrapper.style.width = `${initCssW}px`;
    if (station.scrollStand) {
      wrapper.style.height = `${getScrollCssHeight(initCssW)}px`;
    }

    if (station.id !== 'hero' && station.id !== 'prize-pot' && station.id !== 'domains' && !station.scrollStand) {
      const badge = document.createElement('div');
      badge.className = 'world-panel-badge';
      badge.textContent = station.label;
      wrapper.appendChild(badge);
    }

    const scrollBox = document.createElement('div');
    scrollBox.className = 'world-panel-scroll';
    scrollBox.appendChild(secEl);
    wrapper.appendChild(scrollBox);

    // Scroll-stand stations print directly onto the physical 3D ivory washi parchment mesh (no separate paper box!)
    const paperHost =
      station.scrollStand || station.id === 'domains' || station.id === 'hero' || station.id === 'prize-pot'
        ? null
        : secEl.matches('.panel, #dashboard, #organizers')
          ? secEl
          : secEl.querySelector('.panel, #dashboard, #organizers');

    // Mount sleek integrated 4px RED scroll progress line directly on the TOP EDGE of the parchment or page box
    let edgeBar = null;
    let edgeFill = null;
    const lineHost = station.scrollStand
      ? wrapper
      : station.id === 'prize-pot'
        ? secEl.querySelector('.treasury-prizes-wrap') || scrollBox
        : paperHost || scrollBox;
    if (lineHost) {
      edgeBar = document.createElement('div');
      edgeBar.className = 'page-top-progress';
      edgeBar.innerHTML = '<i class="page-top-progress-fill"></i>';
      edgeFill = edgeBar.querySelector('.page-top-progress-fill');
      lineHost.appendChild(edgeBar);
    }

    if (paperHost) {
      decorateWashiPaper(paperHost, idx);
      if (!isMobileDevice) {
        dotFields.attach(station.id, paperHost, {
          variant: station.id === 'hero' ? 'hero' : 'panel',
          isMobile: false,
        });
      }
    }

    const obj = new CSS3DObject(wrapper);
    if (station.scrollStand) {
      // Exact upright orientation facing horizontally toward the camera — matches the 3D wooden scroll stand 1:1!
      const lookDx = station.panelLook[0] - station.panelPos[0];
      const lookDz = station.panelLook[2] - station.panelPos[2];
      const standYaw = Math.atan2(lookDx, lookDz);
      const frontNormal = new THREE.Vector3(Math.sin(standYaw), 0, Math.cos(standYaw));
      obj.position.set(
        (station.panelPos[0] + frontNormal.x * 0.072) * CSS_UNIT,
        station.panelPos[1] * CSS_UNIT,
        (station.panelPos[2] + frontNormal.z * 0.072) * CSS_UNIT
      );
      obj.rotation.set(0, standYaw, 0);
    } else {
      obj.position.set(
        station.panelPos[0] * CSS_UNIT,
        station.panelPos[1] * CSS_UNIT,
        station.panelPos[2] * CSS_UNIT
      );
      if (station.id === 'prize-pot') {
        obj.rotation.set(0, 0, 0);
      } else {
        obj.lookAt(
          station.panelLook[0] * CSS_UNIT,
          station.panelLook[1] * CSS_UNIT,
          station.panelLook[2] * CSS_UNIT
        );
      }
    }
    const baseScale = computePanelScale(station, initSize.w, initSize.h);
    obj.scale.setScalar(baseScale);
    cssScene.add(obj);

    worldPanels.push({
      idx,
      station,
      wrapper,
      scrollBox,
      edgeBar,
      edgeFill,
      obj,
      baseY: station.panelPos[1] * CSS_UNIT,
      baseScale,
      scrollOpen: 0,
    });
  });

  if (worldSource) {
    worldSource.style.display = 'none';
  }
}

// ---- Navigation, Waypoint Rail, Quality Controls & Top-Down Castle Overview ----
const waypointRail = document.getElementById('waypoint-rail');
const navLinks = [...document.querySelectorAll('[data-nav-section]')];
const exploreToggleBtn = document.getElementById('explore-toggle');
const qualityToggleBtn = document.getElementById('quality-toggle');
const qualityPopover = document.getElementById('quality-popover');
const qualityTelemetryEl = document.getElementById('qp-telemetry');
const qualityOptionBtns = [...document.querySelectorAll('[data-quality-opt]')];
const heroExploreBtn = document.getElementById('hero-explore-btn');
const overviewLayer = document.getElementById('overview-layer');
const overviewCardsEl = document.getElementById('overview-cards');
const stationLabelEl = document.getElementById('station-label');
const stationPrevBtn = document.getElementById('station-prev');
const stationNextBtn = document.getElementById('station-next');
const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
const mobileNavDrawer = document.getElementById('mobile-nav-drawer');

let exploreMode = false; // Top-down Aerial Castle Overview mode
let overviewBlend = 0;
let overviewYaw = 0;
let overviewYawTarget = 0;
let overviewYawVel = 0;
let overviewDragActive = false;
let overviewDragPointerId = null;
let overviewDragLastX = 0;
let activeStationIdx = 0;
let prevStationIdx = 0;
const visitedStations = new Set([0]);
const overviewRouteSvg = document.getElementById('overview-route-svg');

function closeMobileMenu() {
  if (!mobileNavDrawer || !mobileMenuToggle) return;
  mobileNavDrawer.hidden = true;
  mobileMenuToggle.setAttribute('aria-expanded', 'false');
}

function closeQualityPopover() {
  if (!qualityPopover || !qualityToggleBtn) return;
  qualityPopover.hidden = true;
  qualityToggleBtn.setAttribute('aria-expanded', 'false');
}

qualityToggleBtn?.addEventListener('click', (e) => {
  e.stopPropagation();
  if (!qualityPopover) return;
  const willOpen = qualityPopover.hidden;
  closeMobileMenu();
  qualityPopover.hidden = !willOpen;
  qualityToggleBtn.setAttribute('aria-expanded', String(willOpen));
});

document.addEventListener('click', (e) => {
  if (qualityPopover && !qualityPopover.hidden && !e.target.closest('#quality-popover, #quality-toggle')) {
    closeQualityPopover();
  }
});

qualityOptionBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const mode = btn.getAttribute('data-quality-opt');
    if (mode) qualityManager.setMode(mode);
    closeQualityPopover();
  });
});

function syncQualityUi(status) {
  const narrowPhone = window.innerWidth <= 460;
  const shortLabel = narrowPhone
    ? status.tier === 'ultra-lite'
      ? '2.5D'
      : 'GFX'
    : status.mode === 'auto'
      ? `GFX · AUTO`
      : status.tier === 'ultra-lite'
        ? 'GFX · 2.5D'
        : `GFX · ${status.tier.toUpperCase()}`;
  if (qualityToggleBtn) qualityToggleBtn.textContent = shortLabel;
  if (exploreToggleBtn) exploreToggleBtn.textContent = 'Overview';
  if (qualityTelemetryEl) {
    qualityTelemetryEl.textContent =
      status.tier === 'ultra-lite'
        ? `${status.mode === 'auto' ? 'Auto' : 'Manual'} · Ultra Lite 2.5D`
        : `${status.mode === 'auto' ? 'Auto' : 'Manual'} · ${status.preset.label} · ${status.fps} FPS (${status.avgMs}ms)`;
  }
  qualityOptionBtns.forEach((b) => {
    b.classList.toggle('is-selected', b.getAttribute('data-quality-opt') === status.mode);
  });
  document.documentElement.classList.toggle('is-ultra-lite', status.tier === 'ultra-lite');
}
syncQualityUi(qualityManager.getStatus());

mobileMenuToggle?.addEventListener('click', () => {
  if (!mobileNavDrawer) return;
  closeQualityPopover();
  const willOpen = mobileNavDrawer.hidden;
  mobileNavDrawer.hidden = !willOpen;
  mobileMenuToggle.setAttribute('aria-expanded', String(willOpen));
});

let targetScrollT = 0;
let smoothScrollT = 0;

// ---- 3-Phase Choreographed Page Transition State Machine ----
//   'idle'       -> current page visible (opacity 1)
//   'fading-out' -> camera STILL while current page fades out over 0.48s
//   'moving'     -> ZERO pages visible while camera glides on a symmetric S-curve (Slow -> Fast -> Slow)
//   'fading-in'  -> camera ARRIVED, next page smoothly fades in over 0.48s
const FADE_DURATION_SEC = 0.48;
let transitionPhase = 'idle';
let phaseElapsed = 0;
let phaseStartTs = performance.now();
let pendingStationIdx = 0;
let moveFromStation = 0;
let moveToStation = 0;
let moveElapsed = 0;
let moveStartTs = performance.now();
let moveDuration = 1.65;
let isDirectJump = false;
const jumpStartPos = new THREE.Vector3(...STATIONS[0].camPos);
const jumpStartLook = new THREE.Vector3(...STATIONS[0].camLook);
const jumpTargetPos = new THREE.Vector3(...STATIONS[0].camPos);
const jumpTargetLook = new THREE.Vector3(...STATIONS[0].camLook);
const walkOriginPos = new THREE.Vector3(...STATIONS[0].camPos);
const walkOriginLook = new THREE.Vector3(...STATIONS[0].camLook);
let hasWalkOriginBlend = false;
let jumpArcHeight = 0;
let gustTarget = 0;
let hoveredOverviewIdx = -1;

function beginCameraMove(fromIdx, toIdx, { fromCurrentPose = false } = {}) {
  prevStationIdx = activeStationIdx;
  moveFromStation = fromIdx;
  moveToStation = toIdx;
  moveElapsed = 0;
  moveStartTs = performance.now();
  // Capture exact live camera pose (including zoomed-in mobile scroll pose!) so we glide DIRECTLY forward without backing up!
  walkOriginPos.copy(camera.position);
  const liveFwd = new THREE.Vector3(0, 0, -10).applyQuaternion(camera.quaternion);
  walkOriginLook.copy(camera.position).add(liveFwd);
  hasWalkOriginBlend = !fromCurrentPose;
  // Interactive sakura petal & temple banner wind-gust whenever the camera starts moving!
  gustTarget = 1.0;
  const hopCount = Math.abs(toIdx - fromIdx);
  // Adjacent steps (1 hop) walk along the exact IRL stone footpath & stairs.
  // Non-adjacent jumps (>1 hop) or jumps from Overview fly DIRECTLY in a clean cinematic arc!
  isDirectJump = fromCurrentPose || hopCount > 1;
  if (isDirectJump) {
    if (fromCurrentPose) {
      jumpStartPos.copy(camera.position);
      const fwd = new THREE.Vector3(0, 0, -14).applyQuaternion(camera.quaternion);
      jumpStartLook.copy(camera.position).add(fwd);
    } else {
      const fSt = STATIONS[Math.round(THREE.MathUtils.clamp(fromIdx, 0, STATIONS.length - 1))];
      jumpStartPos.set(...fSt.camPos);
      jumpStartLook.set(...fSt.camLook);
    }
    const tSt = STATIONS[toIdx];
    jumpTargetPos.set(...tSt.camPos);
    jumpTargetLook.set(...tSt.camLook);
    const dist = jumpStartPos.distanceTo(jumpTargetPos);
    // Gentle arc over courtyards/roofs when jumping across the map (no extra lift when descending from high overview)
    jumpArcHeight = fromCurrentPose ? 0 : Math.min(11.0, Math.max(2.2, dist * 0.16));
    moveDuration = THREE.MathUtils.clamp(1.35 + dist * 0.012, 1.45, 2.25);
  } else {
    // Give multi-segment footpath walks (e.g., climbing the real diagonal white stairs 04->05) natural pacing!
    const fromSt = STATIONS[Math.min(Math.round(fromIdx), Math.round(toIdx))];
    const extraSegs = fromSt?.walkToNext?.length || 0;
    moveDuration = 1.65 + extraSegs * 0.65;
  }
  setActiveStationUi(toIdx);
  targetScrollT = toIdx / (STATIONS.length - 1);
  transitionPhase = 'moving';
  phaseElapsed = 0;
  phaseStartTs = performance.now();
  soundEngine.playCameraBreeze(moveDuration);
}

// ---- Boundary Scroll-Resistance Progress Bar (Deliberate on PC trackpads/wheels, ~2.5 swipes Mobile) ----
const EDGE_SCROLL_REQUIRED = isMobileDevice ? 340 : 2600;
let edgeProgress = 0; // -1 (prev) .. 0 .. +1 (next)
let lastEdgeWheelTs = 0;

function resetEdgeBars() {
  edgeProgress = 0;
  for (const wp of worldPanels) {
    wp.edgeBar?.classList.remove('is-reverse', 'is-visible');
    if (wp.edgeFill) wp.edgeFill.style.width = '0%';
  }
}

function renderActiveEdgeBar() {
  const wp = worldPanels[activeStationIdx];
  const goingNext = edgeProgress > 0.005 && activeStationIdx < STATIONS.length - 1;
  const goingPrev = edgeProgress < -0.005 && activeStationIdx > 0;
  const active = goingNext || goingPrev;
  const pct = active ? Math.min(1, Math.abs(edgeProgress)) * 100 : 0;

  if (wp && wp.edgeBar && wp.edgeFill) {
    wp.edgeBar.classList.toggle('is-reverse', goingPrev);
    wp.edgeBar.classList.toggle('is-visible', active);
    wp.edgeFill.style.width = `${pct.toFixed(1)}%`;
  }
}

function scrollToStation(idx, { fromOverview = false } = {}) {
  const clamped = Math.max(0, Math.min(STATIONS.length - 1, idx));
  resetEdgeBars();

  // If already idle at target and not coming from Overview, nothing to do
  if (!fromOverview && transitionPhase === 'idle' && clamped === activeStationIdx) return;

  // In Ultra Lite 2.5D mode, switch cleanly without waiting for 3D camera travel
  if (qualityManager.tier === 'ultra-lite') {
    prevStationIdx = activeStationIdx;
    setActiveStationUi(clamped);
    targetScrollT = clamped / (STATIONS.length - 1);
    transitionPhase = 'idle';
    return;
  }

  pendingStationIdx = clamped;

  if (fromOverview) {
    // Coming from Overview: no page is currently visible -> fly DIRECTLY down to the chosen station!
    overviewBlend = 0;
    beginCameraMove(activeStationIdx, clamped, { fromCurrentPose: true });
    if (!isMobileDevice) soundEngine.playStep(1);
    return;
  }

  if (transitionPhase === 'idle') {
    // Phase 1: Start fading out the current page FIRST while camera stays still!
    transitionPhase = 'fading-out';
    phaseElapsed = 0;
    phaseStartTs = performance.now();
    const dir = Math.sign(clamped - activeStationIdx);
    if (dir !== 0 && !isMobileDevice) soundEngine.playStep(dir);
  } else if (transitionPhase === 'moving') {
    // Redirect camera directly from its current live pose if user clicks another link mid-travel
    beginCameraMove(smoothScrollT * (STATIONS.length - 1), clamped, { fromCurrentPose: true });
  } else if (transitionPhase === 'fading-in') {
    // Fade back out before moving to the newly requested station
    transitionPhase = 'fading-out';
    phaseElapsed = 0;
    phaseStartTs = performance.now();
  }
}

let treasuryPrizesOpen = false;

function setTreasuryPrizesOpen(open) {
  treasuryPrizesOpen = Boolean(open);
  const sec = document.getElementById('prize-pot');
  const wp = worldPanels.find((p) => p.station.id === 'prize-pot');
  sec?.classList.toggle('is-prizes-open', treasuryPrizesOpen);
  if (wp) {
    wp.wrapper.classList.toggle('is-prizes-open', treasuryPrizesOpen);
    const { w, h } = getSize();
    const isMob = w <= 760;
    const cssW = isMob ? (treasuryPrizesOpen ? 360 : 350) : treasuryPrizesOpen ? 820 : wp.station.width;
    wp.wrapper.style.width = `${cssW}px`;
    const camV = new THREE.Vector3(...wp.station.camPos);
    const panV = new THREE.Vector3(
      wp.station.panelPos[0],
      treasuryPrizesOpen ? 3.55 : wp.station.panelPos[1],
      wp.station.panelPos[2]
    );
    const dist = camV.distanceTo(panV) * CSS_UNIT;
    const aspect = w / Math.max(1, h);
    const visH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
    const visW = visH * aspect;
    const targetW = isMob
      ? treasuryPrizesOpen
        ? visW * 0.88
        : Math.min(visW * 0.78, visH * 0.50)
      : treasuryPrizesOpen
        ? Math.min(visW * 0.54, visH * 0.88)
        : Math.min(visW * 0.34, visH * 0.56);
    wp.baseScale = targetW / cssW;
    // Center upright in front of the blurred vault when breakdown is open (ZERO tilt, ZERO navbar overlap!)
    wp.baseY = (treasuryPrizesOpen ? 3.55 : wp.station.panelPos[1]) * CSS_UNIT;
    if (wp.obj) {
      wp.obj.position.y = wp.baseY;
      wp.obj.rotation.set(0, 0, 0);
      wp.obj.scale.setScalar(wp.baseScale);
    }
    const innerScroll = wp.wrapper.querySelector('.treasury-prizes-body') || wp.scrollBox;
    if (innerScroll) innerScroll.scrollTop = 0;
  }
  resetEdgeBars();
}

treasuryOpenPrizesBtn?.addEventListener('click', () => setTreasuryPrizesOpen(true));
treasuryBackPotBtn?.addEventListener('click', () => setTreasuryPrizesOpen(false));

function stepStation(delta) {
  if (transitionPhase !== 'idle') return false;
  // At Station 03 (Shogunate Treasury): scrolling down reveals full Prize Pool right here instead of walking to another building!
  if (STATIONS[activeStationIdx]?.id === 'prize-pot') {
    if (delta > 0 && !treasuryPrizesOpen) {
      setTreasuryPrizesOpen(true);
      if (!isMobileDevice) soundEngine.playStep(1);
      return true;
    }
    if (delta < 0 && treasuryPrizesOpen) {
      setTreasuryPrizesOpen(false);
      if (!isMobileDevice) soundEngine.playStep(-1);
      return true;
    }
  }
  const next = Math.max(0, Math.min(STATIONS.length - 1, activeStationIdx + delta));
  if (next === activeStationIdx) return false;
  if (STATIONS[activeStationIdx]?.id === 'prize-pot' && treasuryPrizesOpen) {
    setTreasuryPrizesOpen(false);
  }
  scrollToStation(next);
  return true;
}

// Per-page scroll handler with sleek reversible 2.5-scroll boundary progress bar:
// - Scrolls strictly INSIDE the current page until reaching its top/bottom end.
// - At the end, further scrolling smoothly fills the edge progress bar (~2.5 scrolls).
// - Scrolling the opposite direction smoothly reverses the progress bar back to 0!
addEventListener(
  'wheel',
  (e) => {
    if (exploreMode || introPhase !== 'done') return;
    const rawDy = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * 320 : e.deltaY;
    if (Math.abs(rawDy) < 2) return;

    // Ignore wheel while a 3-phase page transition is already running
    if (transitionPhase !== 'idle') {
      e.preventDefault();
      return;
    }

    const wp = worldPanels[activeStationIdx];
    const scrollBox =
      wp?.wrapper?.querySelector('.merged-hub-body') ||
      (treasuryPrizesOpen ? wp?.wrapper?.querySelector('.treasury-prizes-body') : null) ||
      wp?.scrollBox;
    const canScrollInner = scrollBox && scrollBox.scrollHeight > scrollBox.clientHeight + 3;

    // If user scrolls in the OPPOSITE direction while a threshold bar is partially filled,
    // immediately cancel/reset the threshold bar so the page itself scrolls back right away!
    if (Math.abs(edgeProgress) > 0.005 && Math.sign(rawDy) !== Math.sign(edgeProgress)) {
      resetEdgeBars();
      if (canScrollInner) {
        return; // immediately allow natural scroll inside the page!
      }
      e.preventDefault();
      return;
    }

    // Scroll inside the current page first whenever it has remaining content in that direction
    // (14px bottom tolerance prevents CSS3D subpixel rounding from trapping scroll-down at the bottom of Build Tracks!)
    if (canScrollInner) {
      const atTop = scrollBox.scrollTop <= 3;
      const atBottom = scrollBox.scrollTop + scrollBox.clientHeight >= scrollBox.scrollHeight - 14;
      if ((rawDy < 0 && !atTop) || (rawDy > 0 && !atBottom)) {
        if (edgeProgress !== 0) resetEdgeBars();
        return; // natural scroll inside current page
      }
    }

    e.preventDefault();

    // Prevent pulling past first or last station
    if (rawDy < 0 && activeStationIdx === 0) return;
    if (rawDy > 0 && activeStationIdx === STATIONS.length - 1) return;

    lastEdgeWheelTs = performance.now();
    // Clamp per-event delta so fast PC trackpad/mouse flicks stay controlled and deliberate
    const clampedStep = Math.sign(rawDy) * Math.min(Math.abs(rawDy), 90);
    edgeProgress = THREE.MathUtils.clamp(edgeProgress + clampedStep / EDGE_SCROLL_REQUIRED, -1, 1);
    renderActiveEdgeBar();

    if (edgeProgress >= 1) {
      stepStation(1);
    } else if (edgeProgress <= -1) {
      stepStation(-1);
    }
  },
  { passive: false }
);

// Mobile touch swipe handler with tactile bearing-style scroll inertia + TOP boundary progress bar
let touchStartX = 0;
let touchStartY = 0;
let touchLastY = 0;
let touchLastTs = 0;
let touchVelY = 0;
let touchStartScrollTop = 0;
let touchScrollBox = null;
let inertiaBox = null;
let inertiaVel = 0;
let inertiaRafId = 0;
let inertiaLastTs = 0;

function stopScrollInertia() {
  if (inertiaRafId) {
    cancelAnimationFrame(inertiaRafId);
    inertiaRafId = 0;
  }
  inertiaVel = 0;
  inertiaBox = null;
}

function stepScrollInertia(now) {
  if (!inertiaBox || Math.abs(inertiaVel) < 18) {
    stopScrollInertia();
    return;
  }
  const dtI = Math.min(0.05, Math.max(0.001, (now - inertiaLastTs) / 1000));
  inertiaLastTs = now;
  const maxScroll = Math.max(0, inertiaBox.scrollHeight - inertiaBox.clientHeight);
  const nextTop = THREE.MathUtils.clamp(inertiaBox.scrollTop + inertiaVel * dtI, 0, maxScroll);
  inertiaBox.scrollTop = nextTop;
  // Hit top or bottom stop cleanly
  if (nextTop <= 0.5 || nextTop >= maxScroll - 0.5) {
    stopScrollInertia();
    return;
  }
  // High-friction precision bearing decay: smooth short coast, settles crisply without floatiness
  inertiaVel *= Math.exp(-8.8 * dtI);
  inertiaRafId = requestAnimationFrame(stepScrollInertia);
}

addEventListener(
  'touchstart',
  (e) => {
    stopScrollInertia();
    const t = e.touches[0];
    if (!t) return;
    touchStartX = t.clientX;
    touchStartY = t.clientY;
    touchLastY = t.clientY;
    touchLastTs = performance.now();
    touchVelY = 0;
    const activeWp = worldPanels[activeStationIdx];
    touchScrollBox =
      e.target?.closest?.('.merged-hub-body, .treasury-prizes-body, .world-panel-scroll') ||
      activeWp?.wrapper?.querySelector('.merged-hub-body') ||
      (treasuryPrizesOpen ? activeWp?.wrapper?.querySelector('.treasury-prizes-body') : null) ||
      activeWp?.scrollBox ||
      null;
    touchStartScrollTop = touchScrollBox ? touchScrollBox.scrollTop : 0;
  },
  { passive: true }
);

addEventListener(
  'touchmove',
  (e) => {
    if (exploreMode || introPhase !== 'done' || transitionPhase !== 'idle') return;
    const t = e.touches[0];
    if (!t) return;
    const now = performance.now();
    const dyStep = touchLastY - t.clientY; // >0 = swiping up (scroll down)
    const dtMove = Math.max(0.004, (now - touchLastTs) / 1000);
    const dxTotal = Math.abs(touchStartX - t.clientX);
    const dyTotal = Math.abs(touchStartY - t.clientY);
    touchLastY = t.clientY;
    touchLastTs = now;

    // Smooth finger velocity estimate (px/s) for bearing-style release coast
    const instVel = THREE.MathUtils.clamp(dyStep / dtMove, -2200, 2200);
    touchVelY = touchVelY * 0.55 + instVel * 0.45;

    if (Math.abs(dyStep) < 1.5 || dyTotal < dxTotal * 1.1) return;

    const canScrollInner = touchScrollBox && touchScrollBox.scrollHeight > touchScrollBox.clientHeight + 4;
    // If user swipes in the OPPOSITE direction while the threshold bar is partially filled,
    // immediately cancel/reset the threshold bar so the page itself scrolls back right away!
    if (Math.abs(edgeProgress) > 0.005 && Math.sign(dyStep) !== Math.sign(edgeProgress)) {
      resetEdgeBars();
      // Fall through to canScrollInner below so the page immediately scrolls in the new direction!
    }

    if (canScrollInner) {
      const atTop = touchScrollBox.scrollTop <= 4;
      const atBottom = touchScrollBox.scrollTop + touchScrollBox.clientHeight >= touchScrollBox.scrollHeight - 16;
      if ((dyStep < 0 && !atTop) || (dyStep > 0 && !atBottom)) {
        if (edgeProgress !== 0) resetEdgeBars();
        // Guarantee smooth touch scrolling even inside CSS3DRenderer matrix3d on mobile browsers!
        const prevTop = touchScrollBox.scrollTop;
        requestAnimationFrame(() => {
          if (touchScrollBox && Math.abs(touchScrollBox.scrollTop - prevTop) < 0.5) {
            touchScrollBox.scrollTop = Math.max(
              0,
              Math.min(touchScrollBox.scrollHeight - touchScrollBox.clientHeight, prevTop + dyStep * 1.15)
            );
          }
        });
        return; // scroll inside current page
      }
    }

    if (dyStep < 0 && activeStationIdx === 0) return;
    if (dyStep > 0 && activeStationIdx === STATIONS.length - 1) return;

    // Prevent mobile Chrome/Safari pull-to-refresh or viewport bounce while pulling the station transition bar!
    if (e.cancelable) e.preventDefault();

    lastEdgeWheelTs = performance.now();
    // ~2.5 deliberate thumb swipes fill the top bar from 0% -> 100%
    edgeProgress = THREE.MathUtils.clamp(edgeProgress + (dyStep * 1.0) / EDGE_SCROLL_REQUIRED, -1, 1);
    renderActiveEdgeBar();

    if (edgeProgress >= 1) {
      stepStation(1);
    } else if (edgeProgress <= -1) {
      stepStation(-1);
    }
  },
  { passive: false }
);

addEventListener(
  'touchend',
  () => {
    // Launch subtle high-friction bearing inertia coast when releasing a scroll gesture inside a scrollable page
    if (
      touchScrollBox &&
      transitionPhase === 'idle' &&
      Math.abs(edgeProgress) < 0.02 &&
      Math.abs(touchVelY) > 95 &&
      performance.now() - touchLastTs < 90
    ) {
      const canScrollInner = touchScrollBox.scrollHeight > touchScrollBox.clientHeight + 4;
      if (canScrollInner) {
        inertiaBox = touchScrollBox;
        inertiaVel = THREE.MathUtils.clamp(touchVelY * 0.58, -1250, 1250);
        inertiaLastTs = performance.now();
        inertiaRafId = requestAnimationFrame(stepScrollInertia);
      }
    }
    touchVelY = 0;
  },
  { passive: true }
);

// Global ASMR wood/shoji UI foley (always active on both PC & Mobile)
if (!isMobileDevice) {
  document.addEventListener('pointerover', (e) => {
    if (e.target?.closest?.('a, button, .v1-domain-card, .v1-prize-card, .v1-bounty-card, .pq-team-btn')) {
      soundEngine.playHover();
    }
  });
}

document.addEventListener('click', (e) => {
  if (e.target?.closest?.('.v1-domain-card, .subtab-btn, .v1-modal-close')) {
    soundEngine.playShojiSlide(true);
  } else if (e.target?.closest?.('a, button')) {
    soundEngine.playClick();
  }
});

function scrollToSectionId(id, opts) {
  if (id === 'admin' || id === 'organizers') {
    openAdminConsole();
    return;
  }
  const route = SECTION_ROUTE_MAP[id] || { stationId: id };
  const idx = STATIONS.findIndex((s) => s.id === route.stationId);
  if (idx < 0) return;
  if (route.tab) {
    const hub = document.getElementById(route.stationId);
    hub?._activateTab?.(route.tab);
  }
  if (route.stationId === 'prize-pot' && typeof route.prizesOpen === 'boolean') {
    setTreasuryPrizesOpen(route.prizesOpen);
  }
  scrollToStation(idx, opts);
}

heroEnterCastleBtn?.addEventListener('click', () => scrollToStation(1));

// Direct URL hash & browser Back/Forward navigation support!
window.addEventListener('hashchange', () => {
  const hashId = location.hash.replace(/^#/, '');
  if (!hashId) return;
  if (hashId === 'admin') {
    openAdminConsole();
    return;
  }
  closeAdminConsole();
  scrollToSectionId(hashId);
});

// Handle initial deep link on page load:
// Only open #admin immediately; normal page reloads always start cleanly at the Crimson Torii (Station 0)
// so stale hashes from previous browsing never race with the 3-title loader & 3D scan wave!
if (location.hash === '#admin') {
  setTimeout(() => openAdminConsole(), 120);
} else if (location.hash && location.hash !== '#hero') {
  history.replaceState(null, '', '#hero');
}

if (waypointRail) {
  waypointRail.innerHTML = STATIONS.map(
    (s, i) =>
      `<button type="button" class="wp-dot${i === 0 ? ' is-active' : ''}" data-wp="${s.id}" aria-label="${s.label}"><span>${s.label}</span><i></i></button>`
  ).join('');
  waypointRail.addEventListener('click', (e) => {
    const btn = e.target.closest('.wp-dot');
    if (!btn) return;
    scrollToSectionId(btn.dataset.wp);
  });
}

navLinks.forEach((link) => {
  link.addEventListener('click', (e) => {
    const targetId = link.getAttribute('data-nav-section');
    if (!targetId) return;
    e.preventDefault();
    closeMobileMenu();
    const wasExplore = exploreMode;
    if (exploreMode) setExploreMode(false);
    scrollToSectionId(targetId, { fromOverview: wasExplore });
  });
});

// Also intercept internal hash links like Partner With Us / Scan in Organizers
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.hasAttribute('data-nav-section')) return;
  const id = a.getAttribute('href').slice(1);
  if (STATIONS.some((s) => s.id === id) || id in SECTION_ROUTE_MAP) {
    e.preventDefault();
    scrollToSectionId(id);
  }
});

stationPrevBtn?.addEventListener('click', () => scrollToStation(activeStationIdx - 1));
stationNextBtn?.addEventListener('click', () => scrollToStation(activeStationIdx + 1));

// Build clickable landmark title cards for the Aerial Top-Down Overview map
const overviewCardEls = [];
if (overviewCardsEl) {
  overviewCardsEl.innerHTML = STATIONS.map(
    (s, i) => `
      <button type="button" class="overview-card${i === 0 ? ' is-current' : ''}" data-overview-idx="${i}">
        <span class="overview-num">${String(i + 1).padStart(2, '0')}</span>
        <span class="overview-text">
          <strong>${s.title}</strong>
          <small>${s.sub}</small>
        </span>
      </button>`
  ).join('');
  overviewCardEls.push(...overviewCardsEl.querySelectorAll('.overview-card'));
  overviewCardsEl.addEventListener('click', (e) => {
    const btn = e.target.closest('.overview-card');
    if (!btn) return;
    const idx = Number(btn.dataset.overviewIdx);
    if (!Number.isNaN(idx)) {
      hoveredOverviewIdx = -1;
      setExploreMode(false);
      scrollToStation(idx, { fromOverview: true });
    }
  });
  overviewCardsEl.addEventListener('pointerover', (e) => {
    const btn = e.target.closest('.overview-card');
    if (!btn) return;
    const idx = Number(btn.dataset.overviewIdx);
    if (!Number.isNaN(idx)) hoveredOverviewIdx = idx;
  });
  overviewCardsEl.addEventListener('pointerleave', () => {
    hoveredOverviewIdx = -1;
  });
}

function setActiveStationUi(idx) {
  activeStationIdx = idx;
  visitedStations.add(idx);
  const st = STATIONS[idx];
  if (!st) return;

  if (location.hash !== '#admin' && location.hash !== `#${st.id}`) {
    history.replaceState(null, '', `#${st.id}`);
  }

  dotFields.setActiveStation(st.id);

  waypointRail?.querySelectorAll('.wp-dot').forEach((d, i) => {
    d.classList.toggle('is-active', d.dataset.wp === st.id);
    d.classList.toggle('is-visited', visitedStations.has(i));
    d.setAttribute('aria-current', d.dataset.wp === st.id ? 'step' : 'false');
  });
  navLinks.forEach((a) => {
    a.classList.toggle('is-current', a.getAttribute('data-nav-section') === st.id);
  });
  overviewCardEls.forEach((c, i) => {
    c.classList.toggle('is-current', i === idx);
    c.classList.toggle('is-visited', visitedStations.has(i));
  });
  if (stationLabelEl) stationLabelEl.textContent = st.label;
  if (stationPrevBtn) stationPrevBtn.disabled = idx === 0;
  if (stationNextBtn) stationNextBtn.disabled = idx === STATIONS.length - 1;
}

function setExploreMode(enabled) {
  exploreMode = enabled;
  document.documentElement.classList.toggle('explore-mode', enabled);
  exploreToggleBtn?.setAttribute('aria-pressed', String(enabled));
  if (overviewLayer) overviewLayer.hidden = !enabled;
  if (!enabled) {
    overviewDragActive = false;
    overviewDragPointerId = null;
    overviewYawVel = 0;
    document.documentElement.classList.remove('is-overview-dragging');
  } else {
    overviewYaw = 0;
    overviewYawTarget = 0;
    overviewYawVel = 0;
  }
  soundEngine.playShojiSlide(enabled);
  closeMobileMenu();
}

exploreToggleBtn?.addEventListener('click', () => setExploreMode(!exploreMode));
heroExploreBtn?.addEventListener('click', () => setExploreMode(true));

// Single-axis (horizontal Y-orbit ONLY — zero pitch, zero zoom) drag rotation in Overview mode (PC mouse + Mobile finger)
window.addEventListener('pointerdown', (e) => {
  if (!exploreMode || overviewDragActive) return;
  if (e.pointerType === 'mouse' && e.button !== 0) return;
  if (e.target?.closest?.('.nav, .overview-cards, button, a, .quality-popover')) return;
  overviewDragActive = true;
  overviewDragPointerId = e.pointerId;
  overviewDragLastX = e.clientX;
  overviewYawVel = 0;
  document.documentElement.classList.add('is-overview-dragging');
});

window.addEventListener('pointermove', (e) => {
  if (!exploreMode || !overviewDragActive || e.pointerId !== overviewDragPointerId) return;
  const dx = e.clientX - overviewDragLastX;
  overviewDragLastX = e.clientX;
  const sens = isMobileDevice ? 0.0082 : 0.0062;
  const deltaYaw = -dx * sens;
  overviewYawTarget += deltaYaw;
  overviewYawVel = deltaYaw * 42;
});

const endOverviewDrag = (e) => {
  if (!overviewDragActive) return;
  if (e && e.pointerId !== overviewDragPointerId) return;
  overviewDragActive = false;
  overviewDragPointerId = null;
  document.documentElement.classList.remove('is-overview-dragging');
};
window.addEventListener('pointerup', endOverviewDrag);
window.addEventListener('pointercancel', endOverviewDrag);

addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    if (exploreMode) setExploreMode(false);
    closeMobileMenu();
  } else if (e.key === 'ArrowDown' || e.key === 'PageDown') {
    if (!e.target?.matches?.('input, textarea, select')) {
      e.preventDefault();
      stepStation(1);
    }
  } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
    if (!e.target?.matches?.('input, textarea, select')) {
      e.preventDefault();
      stepStation(-1);
    }
  }
});

setActiveStationUi(0);

if (renderer) {
  let activePreset = qualityManager.getPreset();
  let maxDpr = Math.min(devicePixelRatio || 1, activePreset.dprMax);
  let minDpr = activePreset.dprMin;
  let currentDpr = Math.min(maxDpr, Math.max(minDpr, isMobileDevice ? 1.2 : 1.4));
  renderer.setPixelRatio(currentDpr);
  renderer.setSize(initSize.w, initSize.h, false);
  renderer.setClearColor(0x040406, 1); // Pitch-black Animus void before the 3D scan wave sweeps in!
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // Static shadow baking: Shogunate buildings & sun are static, so bake once after load (0ms/frame shadow cost!)
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = false;

  // Lightweight Half-Res Selective Bloom + 4x Hardware MSAA + FXAA 3.11 + Smooth Page Blur (3D only)
  const postPipeline = new CinematicPostPipeline(renderer, initSize.w, initSize.h);
  postPipeline.setSize(initSize.w, initSize.h, currentDpr);

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    qualityManager.forceFallbackUltraLite('webgl-context-lost');
    posterBackdrop?.classList.remove('is-hidden');
  });

  const scene = new THREE.Scene();

  // ---- Balanced, Airy Natural Summer Daylight + Cinema Diffuser & Multi-Bounce GI Stack ----
  // Permanently locked sun angle: SUN 0° (Torii front / behind intro camera), EL 55°
  const SUN_TARGET = new THREE.Vector3(0, 6, 22);
  const SUN_ORBIT_RADIUS = 98;
  const SUN_AZIMUTH_DEG = 0;
  const SUN_ELEVATION_DEG = 55;
  const sunAzRad = (SUN_AZIMUTH_DEG * Math.PI) / 180;
  const sunElRad = (SUN_ELEVATION_DEG * Math.PI) / 180;
  const sunHoriz = SUN_ORBIT_RADIUS * Math.cos(sunElRad);
  const sunDx = Math.sin(sunAzRad) * sunHoriz;
  const sunDy = Math.sin(sunElRad) * SUN_ORBIT_RADIUS;
  const sunDz = Math.cos(sunAzRad) * sunHoriz;
  const sunPos = new THREE.Vector3(
    SUN_TARGET.x + sunDx,
    SUN_TARGET.y + sunDy,
    SUN_TARGET.z + sunDz
  );
  const sunDir = new THREE.Vector3(sunDx, sunDy, sunDz).normalize();
  sharedGhibliUniforms.uSunDir.value.copy(sunDir);

  // Neutral-white sky ambient + warm stone/wood bounce (balanced so real cast shadows remain clearly visible & soft!)
  const hemi = new THREE.HemisphereLight(0xf6f7f9, 0xa89b88, 0.40);
  scene.add(hemi);

  // Primary Key Sun (SUN 0°, EL 55°) — dominant shadow-caster with creamy soft feathered penumbra (radius 4.0)
  const sun = new THREE.DirectionalLight(0xfff6e8, 2.55);
  sun.position.copy(sunPos);
  sun.target.position.copy(SUN_TARGET);
  scene.add(sun.target);
  sun.castShadow = true;
  const shadowRes = isMobileDevice || activePreset.shadowSize <= 1024 ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowRes, shadowRes);
  sun.shadow.camera.left = -74;
  sun.shadow.camera.right = 74;
  sun.shadow.camera.top = 74;
  sun.shadow.camera.bottom = -74;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 235;
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.035;
  sun.shadow.radius = 4.0;
  scene.add(sun);

  // Layer 1: Subtle Virtual Bounce Cards (Shadowless Ground-Bounce + Opposite Sky Kicker — lifts deepest eaves without erasing shadows!)
  const groundBounceLight = new THREE.DirectionalLight(0xffe6c4, 0.16);
  groundBounceLight.position.set(0, -24, 58);
  groundBounceLight.target = sun.target;
  groundBounceLight.castShadow = false;
  scene.add(groundBounceLight);

  const skyKickerLight = new THREE.DirectionalLight(0xf0f6ff, 0.11);
  skyKickerLight.position.set(-58, 40, -44);
  skyKickerLight.target = sun.target;
  skyKickerLight.castShadow = false;
  scene.add(skyKickerLight);

  // Layer 4: Subtle Hero-Spot Bounce Cards (gentle warm courtyard bounce that never washes out cast shadows)
  const heroBounceGroup = new THREE.Group();
  heroBounceGroup.name = 'hero_bounce_cards';
  const heroBounceSpecs = [
    // Torii Plaza: subtle sunlit stone bounce under Crimson Torii eaves
    { pos: [0.0, 2.8, 72.8], color: 0xffebd0, intensity: 0.24, distance: 22, decay: 1.5 },
    // Treasury Courtyard: subtle warm stone reflection around Treasury & surrounding eaves
    { pos: [0.0, 3.2, 53.2], color: 0xffebd4, intensity: 0.26, distance: 24, decay: 1.5 },
    // Upper Shogun's Keep Terrace: subtle upper stone terrace bounce into Keep entrance
    { pos: [-6.8, 10.6, 9.2], color: 0xffeed8, intensity: 0.28, distance: 24, decay: 1.5 },
  ];
  for (const spec of heroBounceSpecs) {
    const pt = new THREE.PointLight(spec.color, spec.intensity, spec.distance, spec.decay);
    pt.position.set(...spec.pos);
    pt.castShadow = false;
    heroBounceGroup.add(pt);
  }
  scene.add(heroBounceGroup);

  // ---- Atmosphere: Mountains, Sunbeams, Drifting Petals, Clouds, Birds, Shrine Lanterns, Dust & Prize Pot ----
  scene.add(buildHorizonMountains({ isMobile: isMobileDevice }));
  const sunbeamsGroup = buildSunbeams();
  sunbeamsGroup.visible = activePreset.sunbeams;
  scene.add(sunbeamsGroup);

  const maxPetals = isMobileDevice ? 160 : 360;
  const petalsMesh = buildShogunatePetals(maxPetals, { isMobile: isMobileDevice });
  petalsMesh.geometry.instanceCount = Math.min(maxPetals, activePreset.petals);
  scene.add(petalsMesh);

  const skyLifeGroup = buildSkyLife({ isMobile: isMobileDevice });
  scene.add(skyLifeGroup);

  const shrineLanterns = buildShrineLanterns();
  shrineLanterns.visible = activePreset.lanternGlows;
  scene.add(shrineLanterns);

  const ambientDust = buildAmbientDustMotes(isMobileDevice ? 70 : 160);
  ambientDust.visible = activePreset.ambientDust;
  scene.add(ambientDust);

  const contactShadows = buildContactShadows();
  scene.add(contactShadows);

  const valleyMist = buildValleyMist({ isMobile: isMobileDevice });
  scene.add(valleyMist);

  const templeBanners = buildTempleBanners();
  scene.add(templeBanners);

  const overviewBeacon = buildOverviewBeacon();
  scene.add(overviewBeacon);

  const prizePot = buildPrizePotExperience({ isMobile: isMobileDevice });
  scene.add(prizePot.group);

  // Reusable Diegetic 3D Japanese Retractable Scroll Stands at every content station (except Hero & Prize Vault)
  const scrollStandConfigs = STATIONS.filter((s) => s.scrollStand).map((s) => ({
    id: s.id,
    centerPos: s.panelPos,
    lookPos: s.panelLook,
    groundY: s.groundY ?? 0.0,
    mountStyle: s.mountStyle || 'pillar',
    structure: s.structure || 'makimono',
    paperWidth: SCROLL_PAPER_W,
    paperHeight: SCROLL_PAPER_H,
  }));
  const scrollStands = buildScrollStandSystem(scrollStandConfigs, { isMobile: isMobileDevice });
  scene.add(scrollStands.group);

  let sceneLoaded = false;

  function applyQualityStatus(status) {
    syncQualityUi(status);
    activePreset = status.preset;
    maxDpr = Math.min(devicePixelRatio || 1, activePreset.dprMax);
    minDpr = activePreset.dprMin;
    currentDpr = Math.min(maxDpr, Math.max(minDpr, currentDpr));

    if (status.tier === 'ultra-lite') {
      posterBackdrop?.classList.remove('is-hidden');
      return;
    }

    if (sceneLoaded) {
      posterBackdrop?.classList.add('is-hidden');
    }
    const { w, h } = getSize();
    renderer.setPixelRatio(currentDpr);
    postPipeline.setSize(w, h, currentDpr);
    sunbeamsGroup.visible = activePreset.sunbeams;
    shrineLanterns.visible = activePreset.lanternGlows;
    ambientDust.visible = activePreset.ambientDust;
    heroBounceGroup.visible = status.tier !== 'low';
    petalsMesh.geometry.instanceCount = Math.min(maxPetals, activePreset.petals);
  }
  qualityManager.onChange(applyQualityStatus);
  applyQualityStatus(qualityManager.getStatus());

  let lastDisplayedPool = -1;
  potReplayBtn?.addEventListener('click', () => {
    prizePot.resetRain();
    lastDisplayedPool = -1;
    potCounterEl?.classList.remove('is-jackpot');
  });

  // ---- Load Meshopt-Compressed Japanese Shogunate Castle GLB with Real Progress Tracking ----
  const gltfLoader = new GLTFLoader();
  gltfLoader.setMeshoptDecoder(MeshoptDecoder);

  function setLoaderProgress(pct, label) {
    const clamped = Math.max(0, Math.min(100, Math.round(pct)));
    if (loaderBarFill) loaderBarFill.style.width = `${clamped}%`;
    if (loaderPctEl) loaderPctEl.textContent = `${clamped}%`;
    if (label && loaderStatusEl) loaderStatusEl.textContent = label;
  }

  const loadGLTFWithProgress = (url) =>
    new Promise((res, rej) => {
      gltfLoader.load(
        url,
        res,
        (xhr) => {
          if (xhr && xhr.total > 0) {
            setLoaderProgress((xhr.loaded / xhr.total) * 85, 'Downloading Shogunate World…');
          }
        },
        rej
      );
    });

  const assetLoadStart = performance.now();
  setLoaderProgress(8, 'Downloading Shogunate World…');

  function finishWaitingAndStartScan({ skipScanImmediately = false } = {}) {
    if (introSlideTimer) {
      clearInterval(introSlideTimer);
      introSlideTimer = null;
    }
    setLoaderProgress(100, 'Ready');
    loaderEl?.classList.add('done');
    try {
      localStorage.setItem('genesis_intro_seen', '1');
    } catch {}
    if (skipScanImmediately) {
      introPhase = 'done';
      sharedGhibliUniforms.uScanActive.value = 0.0;
      sharedGhibliUniforms.uScanProgress.value = 1.0;
      sharedGhibliUniforms.uScanRadius.value = 400.0;
      document.documentElement.classList.remove('intro-locked');
      transitionPhase = 'idle';
      return;
    }
    if (introPhase === 'waiting') {
      introPhase = 'scanning';
      scanStartTs = performance.now();
      scanElapsed = 0;
      sharedGhibliUniforms.uScanOrigin.value.set(...STATIONS[0].camPos);
      sharedGhibliUniforms.uScanActive.value = 1.0;
      sharedGhibliUniforms.uScanProgress.value = 0.0;
      sharedGhibliUniforms.uScanRadius.value = 0.0;
      soundEngine.playScanWave();
    }
  }

  const bakedGIAOPromise = fetch('/models/shogunate/castle_giao.bin')
    .then((res) => (res.ok ? res.arrayBuffer() : null))
    .then((buf) => (buf ? parseCastleGIAO(buf) : null))
    .catch(() => null);

  Promise.all([loadGLTFWithProgress('/models/shogunate/castle.glb'), bakedGIAOPromise])
    .then(async ([castleGltf, bakedGIAO]) => {
      qualityManager.recordAssetTransfer(3450000, Math.max(1, performance.now() - assetLoadStart));
      setLoaderProgress(92, 'Compiling Shaders & Lighting…');

      const sky = new THREE.Mesh(
        new THREE.SphereGeometry(340, 44, 24),
        createSkyDomeMaterial(null, sunDir)
      );

      // Layer 3: Upgraded Multi-Direction Sky/Ground LightProbe (IBL Bounce — analytical CPU SH, 0 GPU readbacks, 100% mobile-safe!)
      // Warm sunlit-stone lower hemisphere + neutral-white mid-horizon + soft sky zenith (zero blue wash!)
      const sh = new THREE.SphericalHarmonics3();
      const shCoeffs = sh.coefficients;
      const shBasis = new Array(9).fill(0);
      const sampleDir = new THREE.Vector3();
      const smoothstepJs = (e0, e1, x) => {
        const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
        return t * t * (3 - 2 * t);
      };
      const SH_SAMPLES = 256;
      const goldenAngle = Math.PI * (3 - Math.sqrt(5));
      for (let i = 0; i < SH_SAMPLES; i++) {
        const y = 1 - ((i + 0.5) / SH_SAMPLES) * 2;
        const radius = Math.sqrt(Math.max(0, 1 - y * y));
        const theta = goldenAngle * i;
        sampleDir.set(Math.cos(theta) * radius, y, Math.sin(theta) * radius);

        let r, g, b;
        if (y < 0) {
          const t = smoothstepJs(0.0, -0.75, y);
          // horizonWhite (0.97, 0.96, 0.94) -> stoneGround (0.84, 0.74, 0.59)
          r = 0.97 + (0.84 - 0.97) * t;
          g = 0.96 + (0.74 - 0.96) * t;
          b = 0.94 + (0.59 - 0.94) * t;
        } else {
          const t = smoothstepJs(0.0, 0.85, y);
          // horizonWhite (0.97, 0.96, 0.94) -> softZenith (0.86, 0.92, 0.99)
          r = 0.97 + (0.86 - 0.97) * t;
          g = 0.96 + (0.92 - 0.96) * t;
          b = 0.94 + (0.99 - 0.94) * t;
        }
        const sunLobe = Math.pow(Math.max(sampleDir.dot(sunDir), 0), 3.0) * 0.22;
        r += 1.0 * sunLobe;
        g += 0.95 * sunLobe;
        b += 0.86 * sunLobe;

        THREE.SphericalHarmonics3.getBasisAt(sampleDir, shBasis);
        for (let j = 0; j < 9; j++) {
          shCoeffs[j].x += shBasis[j] * r;
          shCoeffs[j].y += shBasis[j] * g;
          shCoeffs[j].z += shBasis[j] * b;
        }
      }
      const shNorm = (4 * Math.PI) / SH_SAMPLES;
      for (let j = 0; j < 9; j++) shCoeffs[j].multiplyScalar(shNorm);
      const lightProbe = new THREE.LightProbe(sh, 0.20);
      scene.add(lightProbe);

      scene.add(sky);

      // Style, attach offline-baked GI/AO, spatially split for behind/side frustum culling, and add the Shogunate Castle map
      const castle = styleShogunateCastle(castleGltf.scene, sunDir, { isMobile: isMobileDevice, bakedGIAO });
      castleRootRef = castle;
      scene.add(castle);

      // Bake the static directional shadow map ONCE now that the castle is in the scene
      renderer.shadowMap.needsUpdate = true;

      // Shader precompilation: eliminates first-scroll material compile stutters!
      try {
        renderer.compile(scene, camera);
      } catch {
        // ignore compile hint issues on legacy drivers
      }

      sceneLoaded = true;
      setLoaderProgress(100, 'Ready — Scanning Grounds…');

      if (introPhase === 'waiting') {
        // Wait until the 3-title sequence (GENESIS -> GAT -> CSE AI & ML) completes, then kick off 3D Scan Wave!
        const checkReady = () => {
          if (introCreditsCompleted) {
            finishWaitingAndStartScan();
          } else {
            setTimeout(checkReady, 180);
          }
        };
        checkReady();
      } else {
        loaderEl?.classList.add('done');
      }
    })
    .catch((err) => {
      console.error('Failed to load Shogunate Castle scene, switching to Ultra Lite 2.5D:', err);
      qualityManager.forceFallbackUltraLite('asset-load-failed');
      introPhase = 'done';
      document.documentElement.classList.remove('intro-locked');
      loaderEl?.classList.add('done');
    });

  // ---- Pointer Parallax (Desktop) & Bed-Safe Gimbal-Free Gyroscope Parallax (Mobile) ----
  // Uses phone-local `devicemotion` rotationRate (ZERO Euler gimbal lock even lying upside-down in bed!)
  // High sensitivity (responds to tiny wrist tilts) + Subtle refined amplitude (max ~0.34m — NEVER 5m!)
  const mouse = { x: 0, y: 0 };
  const gyroAccum = { x: 0, y: 0 };
  const gyroSmooth = { x: 0, y: 0 };
  let gyroActive = false;
  let gyroUsingMotion = false;
  let lastMotionTs = 0;

  // Quaternion fallback for rare Android browsers that only expose deviceorientation (still gimbal-safe!)
  const gyroQCur = new THREE.Quaternion();
  const gyroQBase = new THREE.Quaternion();
  const gyroQDelta = new THREE.Quaternion();
  const gyroEulerTmp = new THREE.Euler(0, 0, 0, 'YXZ');
  const gyroDeltaEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  let gyroHasQuatBase = false;

  const onDeviceMotion = (e) => {
    const r = e.rotationRate;
    if (!r || (r.alpha == null && r.beta == null && r.gamma == null)) return;
    const now = performance.now();
    const dtM = lastMotionTs ? Math.min(0.05, Math.max(0.001, (now - lastMotionTs) / 1000)) : 0.016;
    lastMotionTs = now;

    // Phone-local angular velocity (deg/s): works identically upright, sideways, or face-down in bed!
    const angle = Number(screen.orientation?.angle ?? window.orientation ?? 0);
    let rotYaw = r.beta || 0;   // rotating phone left/right around portrait vertical axis
    let rotPitch = r.alpha || 0; // tilting phone top/bottom around portrait horizontal axis
    if (angle === 90) {
      rotYaw = r.alpha || 0;
      rotPitch = -(r.beta || 0);
    } else if (angle === -90 || angle === 270) {
      rotYaw = -(r.alpha || 0);
      rotPitch = r.beta || 0;
    }

    // Dead-zone 1.8 deg/s filters micro hand tremor while keeping tiny intentional tilts razor-responsive
    if (Math.abs(rotYaw) < 1.8) rotYaw = 0;
    if (Math.abs(rotPitch) < 1.8) rotPitch = 0;

    // High sensitivity: just ~6–8° wrist tilt reaches full subtle parallax range [-1, 1]
    gyroAccum.x = THREE.MathUtils.clamp(gyroAccum.x + (rotYaw * dtM) / 7.5, -1.25, 1.25);
    gyroAccum.y = THREE.MathUtils.clamp(gyroAccum.y - (rotPitch * dtM) / 7.5, -1.25, 1.25);
    gyroUsingMotion = true;
    gyroActive = true;
  };

  const onDeviceOrientation = (e) => {
    if (gyroUsingMotion) return; // prefer zero-gimbal-lock rotationRate whenever available!
    if (e.alpha == null || e.beta == null || e.gamma == null) return;
    const deg2rad = Math.PI / 180;
    gyroEulerTmp.set(e.beta * deg2rad, e.alpha * deg2rad, -e.gamma * deg2rad, 'YXZ');
    gyroQCur.setFromEuler(gyroEulerTmp);
    if (!gyroHasQuatBase) {
      gyroQBase.copy(gyroQCur);
      gyroHasQuatBase = true;
      return;
    }
    gyroQDelta.copy(gyroQBase).invert().multiply(gyroQCur);
    gyroDeltaEuler.setFromQuaternion(gyroQDelta, 'YXZ');
    // Slowly re-center quaternion baseline so any holding posture stays centered
    gyroQBase.slerp(gyroQCur, 0.012);
    const nx = THREE.MathUtils.clamp(-gyroDeltaEuler.z / 0.14, -1, 1);
    const ny = THREE.MathUtils.clamp(gyroDeltaEuler.x / 0.14, -1, 1);
    gyroAccum.x = Math.abs(nx) < 0.04 ? 0 : nx;
    gyroAccum.y = Math.abs(ny) < 0.04 ? 0 : ny;
    gyroActive = true;
  };

  if (isMobileDevice && typeof window !== 'undefined') {
    const attachSensors = () => {
      if ('DeviceMotionEvent' in window) {
        window.addEventListener('devicemotion', onDeviceMotion, { passive: true });
      }
      if ('DeviceOrientationEvent' in window) {
        window.addEventListener('deviceorientation', onDeviceOrientation, { passive: true });
      }
    };
    const needsIosPerm =
      (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') ||
      (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function');
    if (needsIosPerm) {
      const requestIosGyro = () => {
        const reqs = [];
        if (typeof DeviceMotionEvent !== 'undefined' && typeof DeviceMotionEvent.requestPermission === 'function') {
          reqs.push(DeviceMotionEvent.requestPermission().catch(() => 'denied'));
        }
        if (typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission === 'function') {
          reqs.push(DeviceOrientationEvent.requestPermission().catch(() => 'denied'));
        }
        Promise.all(reqs).then((res) => {
          if (res.includes('granted')) attachSensors();
        });
        window.removeEventListener('touchend', requestIosGyro);
        window.removeEventListener('pointerdown', requestIosGyro);
      };
      window.addEventListener('touchend', requestIosGyro, { passive: true, once: true });
      window.addEventListener('pointerdown', requestIosGyro, { passive: true, once: true });
    } else {
      attachSensors();
    }
  }

  addEventListener('pointermove', (e) => {
    if (!isMobileDevice) {
      mouse.x = (e.clientX / innerWidth - 0.5) * 2;
      mouse.y = (e.clientY / innerHeight - 0.5) * 2;
      dotFields.onPointerMove(e.clientX, e.clientY);
    }
  });

  function handleResize() {
    const { w, h } = getSize();
    renderer.setSize(w, h, false);
    postPipeline.setSize(w, h, currentDpr);
    cssRenderer?.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    for (const wp of worldPanels) {
      const cssW = getPanelCssWidth(wp.station, w);
      wp.wrapper.style.width = `${cssW}px`;
      if (wp.station.scrollStand) {
        wp.wrapper.style.height = `${getScrollCssHeight(cssW)}px`;
      }
      wp.baseScale = computePanelScale(wp.station, w, h);
      if (wp.obj) {
        wp.obj.position.y = wp.baseY;
        wp.obj.scale.setScalar(wp.baseScale);
      }
    }
    if (!isMobileDevice) dotFields.onResize();
  }
  addEventListener('resize', handleResize);
  addEventListener('beforeunload', () => {
    postPipeline.dispose();
    disposeSceneObject(scene);
    renderer.dispose();
  });

  // ---- Main Render Loop (2x Slower Cinematic Glide + Strictly 1 Visible Fixed 3D Page + Aerial Overview) ----
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  const overviewCamPos = new THREE.Vector3(0, isMobileDevice ? 96 : 86, isMobileDevice ? 98 : 96);
  const overviewCamLook = new THREE.Vector3(0, 4, 24);
  const projVec = new THREE.Vector3();
  const clock = new THREE.Clock();

  let frameCount = 0;
  let slowFrames = 0;
  let fastFrames = 0;

  // Choreographed 3-Phase Page & Diegetic 3D Scroll Visibility:
  //   1. 'fading-out' : current scroll & UI smoothly FADE OUT (0.44s, ZERO scale/roll-up!) while camera stays STILL
  //   2. 'moving'     : camera glides along footpath/stairs; destination scroll begins unfurling on final approach
  //   3. 'fading-in'  : camera arrived -> destination scroll unfurls downward (0.85s) revealing printed HTML UI
  //   4. 'idle'       : ONLY activeStationIdx is open & interactive (on Mobile, camera smoothly zooms in on the parchment!)
  const SCROLL_FADE_OUT_SEC = 0.44;
  const SCROLL_UNFURL_SEC = 0.85;
  let currentPageAlpha = 1.0;
  let smoothDof = 0.0;
  let mobileZoomBlend = 0.0;

  function updateWorldPanels(smoothStation, dt, timeSec = 0, reducedMotion = false) {
    if (exploreMode || overviewBlend > 0.05 || introPhase !== 'done') {
      currentPageAlpha = 0.0;
      for (const wp of worldPanels) {
        if (wp.obj) wp.obj.visible = false;
        wp.wrapper.style.opacity = '0';
        wp.wrapper.classList.remove('is-active');
        if (wp.station.scrollStand) {
          wp.scrollOpen = 0;
          scrollStands.updateStand(wp.station.id, 0, timeSec, dt, reducedMotion, 1.0);
        }
      }
      return;
    }

    // Gently relax idle edge scroll bar back to 0 if user stops scrolling/swiping for > 2.2s
    if (transitionPhase === 'idle' && Math.abs(edgeProgress) > 0.005 && performance.now() - lastEdgeWheelTs > 2200) {
      edgeProgress *= Math.exp(-5.0 * dt);
      if (Math.abs(edgeProgress) < 0.01) edgeProgress = 0;
      renderActiveEdgeBar();
    }

    const activeStation = STATIONS[activeStationIdx];
    const isScrollActive = Boolean(activeStation?.scrollStand);
    let activeAlpha = 1.0;

    if (transitionPhase === 'fading-out') {
      phaseElapsed = Math.max(0, (performance.now() - phaseStartTs) / 1000);
      const dur = isScrollActive ? SCROLL_FADE_OUT_SEC : FADE_DURATION_SEC;
      const p = THREE.MathUtils.clamp(phaseElapsed / dur, 0, 1);
      activeAlpha = 1.0 - p * p * (3 - 2 * p);
      if (p >= 1) {
        // Current scroll has smoothly faded out -> silently reset it retracted and start gliding to next station!
        const prevWp = worldPanels[activeStationIdx];
        if (prevWp?.station?.scrollStand) {
          prevWp.scrollOpen = 0;
          scrollStands.updateStand(prevWp.station.id, 0, timeSec, dt, reducedMotion, 1.0);
        }
        beginCameraMove(activeStationIdx, pendingStationIdx);
        activeAlpha = 0;
      }
    } else if (transitionPhase === 'moving') {
      const mp = THREE.MathUtils.clamp(moveElapsed / Math.max(0.2, moveDuration), 0, 1);
      if (isScrollActive && mp > 0.86) {
        const approachFrac = (mp - 0.86) / 0.14;
        activeAlpha = approachFrac * approachFrac * 0.16;
      } else {
        activeAlpha = 0;
      }
      if (moveElapsed >= moveDuration) {
        smoothScrollT = targetScrollT;
        transitionPhase = 'fading-in';
        phaseElapsed = isScrollActive ? SCROLL_UNFURL_SEC * 0.08 : 0;
        phaseStartTs = performance.now() - phaseElapsed * 1000;
        if (isScrollActive && !isMobileDevice) {
          if (activeStation?.id === 'portal-hub') soundEngine.playCastleDoor();
          else soundEngine.playScrollUnfurl();
        }
      }
    } else if (transitionPhase === 'fading-in') {
      phaseElapsed = Math.max(0, (performance.now() - phaseStartTs) / 1000);
      const dur = isScrollActive ? SCROLL_UNFURL_SEC : FADE_DURATION_SEC;
      const p = THREE.MathUtils.clamp(phaseElapsed / dur, 0, 1);
      activeAlpha = isScrollActive ? 1 - Math.pow(1 - p, 3) : p * p * (3 - 2 * p);
      if (p >= 1) {
        transitionPhase = 'idle';
        phaseElapsed = 0;
        activeAlpha = 1.0;
      }
    }

    currentPageAlpha = activeAlpha;

    for (const wp of worldPanels) {
      const isCurrent = wp.idx === activeStationIdx;

      if (wp.station.scrollStand) {
        if (!isCurrent) {
          // Non-active stands remain cleanly retracted in the 3D village
          wp.scrollOpen = 0;
          scrollStands.updateStand(wp.station.id, 0, timeSec, dt, reducedMotion, 1.0);
          if (wp.obj) wp.obj.visible = false;
          wp.wrapper.style.opacity = '0';
          wp.wrapper.style.clipPath = 'inset(0 0 100% 0)';
          wp.wrapper.classList.remove('is-active');
          continue;
        }

        if (transitionPhase === 'fading-out') {
          // Smooth FADE OUT in place without rolling back up or scaling!
          const frozenOpen = Math.max(0.25, wp.scrollOpen || 1.0);
          scrollStands.updateStand(wp.station.id, frozenOpen, timeSec, dt, reducedMotion, activeAlpha);
          if (wp.obj) {
            wp.obj.visible = activeAlpha > 0.008;
            wp.obj.position.y = wp.baseY;
            wp.obj.scale.setScalar(wp.baseScale);
          }
          wp.wrapper.style.clipPath = `inset(0 0 ${Math.max(0, (1 - frozenOpen) * 100).toFixed(2)}% 0)`;
          wp.wrapper.style.opacity = activeAlpha.toFixed(3);
          wp.wrapper.classList.remove('is-active');
          continue;
        }

        // Entering / Idle: physical roller spin + downward parchment unfurl!
        wp.scrollOpen = activeAlpha;
        scrollStands.updateStand(wp.station.id, wp.scrollOpen, timeSec, dt, reducedMotion, 1.0);

        if (wp.scrollOpen <= 0.015) {
          if (wp.obj) wp.obj.visible = false;
          wp.wrapper.style.opacity = '0';
          wp.wrapper.style.clipPath = 'inset(0 0 100% 0)';
          wp.wrapper.classList.remove('is-active');
          continue;
        }

        if (wp.obj) {
          wp.obj.visible = true;
          wp.obj.position.y = wp.baseY;
          wp.obj.scale.setScalar(wp.baseScale);
        }
        const clipBottomPct = Math.max(0, (1 - wp.scrollOpen) * 100);
        // Clear clipPath completely once fully open so mobile Chrome touch-scroll hit-testing stays 100% native!
        wp.wrapper.style.clipPath = wp.scrollOpen >= 0.992 ? 'none' : `inset(0 0 ${clipBottomPct.toFixed(2)}% 0)`;
        const inkOpacity = Math.min(1, wp.scrollOpen / 0.14);
        wp.wrapper.style.opacity = inkOpacity.toFixed(3);
        wp.wrapper.classList.toggle('is-active', transitionPhase === 'idle' && wp.scrollOpen > 0.92);
        continue;
      }

      const alpha = isCurrent ? activeAlpha : 0;
      if (alpha <= 0.004) {
        if (wp.obj) wp.obj.visible = false;
        wp.wrapper.style.opacity = '0';
        wp.wrapper.classList.remove('is-active');
        continue;
      }

      if (wp.obj) {
        wp.obj.visible = true;
        wp.obj.position.y = wp.baseY;
        wp.obj.scale.setScalar(wp.baseScale);
      }
      wp.wrapper.style.opacity = alpha.toFixed(3);
      wp.wrapper.classList.toggle('is-active', isCurrent && transitionPhase === 'idle');
    }
  }

  // Project the 11 clickable landmark title cards onto the top-down Overview map (desktop, zero overlap)
  function updateOverviewCards() {
    if (!exploreMode || isMobileDevice || overviewCardEls.length === 0) return;
    const { w, h } = getSize();
    const placed = [];
    // 6 clean Overview cards spread cleanly across the castle map with zero overlap
    const xNudge = [0, -95, 105, -110, 95, 0];
    const yNudge = [10, 0, -6, 0, -12, -44];
    for (let i = 0; i < STATIONS.length; i++) {
      const st = STATIONS[i];
      const el = overviewCardEls[i];
      if (!el) continue;
      projVec.set(st.panelPos[0], st.panelPos[1] + 2.0, st.panelPos[2]);
      projVec.project(camera);
      let sx = (projVec.x * 0.5 + 0.5) * w + (xNudge[i] || 0);
      let sy = (-projVec.y * 0.5 + 0.5) * h + (yNudge[i] || 0);

      sx = THREE.MathUtils.clamp(sx, 115, w - 115);
      sy = THREE.MathUtils.clamp(sy, 86, h - 92);
      for (const prev of placed) {
        const dx = sx - prev.x;
        const dy = sy - prev.y;
        if (Math.abs(dx) < 176 && Math.abs(dy) < 48) {
          sy += dy >= 0 ? 48 : -48;
          sy = THREE.MathUtils.clamp(sy, 86, h - 92);
        }
      }
      placed.push({ x: sx, y: sy });
      el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
    }
    // Draw subtle ceremonial route path connecting all 6 landmarks on the Castle Map!
    if (overviewRouteSvg && placed.length > 1) {
      overviewRouteSvg.setAttribute('viewBox', `0 0 ${w} ${h}`);
      const pts = placed.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
      overviewRouteSvg.innerHTML = `<polyline points="${pts}" fill="none" stroke="rgba(181, 50, 38, 0.58)" stroke-width="2.5" stroke-dasharray="7 6" stroke-linecap="round" stroke-linejoin="round" />`;
    }
  }

  const prevCamPos = new THREE.Vector3(...STATIONS[0].camPos);
  const prevCamFwd = new THREE.Vector3(0, 0, -1);
  const curCamFwd = new THREE.Vector3(0, 0, -1);
  const camRightVec = new THREE.Vector3(1, 0, 0);
  const parallaxRightVec = new THREE.Vector3(1, 0, 0);
  const parallaxFwdVec = new THREE.Vector3(0, 0, -1);
  const worldUpVec = new THREE.Vector3(0, 1, 0);
  const camVelVec = new THREE.Vector3();
  const smoothMotionVec = new THREE.Vector3();
  const sunWorldTarget = new THREE.Vector3();
  const sunProjVec = new THREE.Vector3();
  const sunScreenPos = new THREE.Vector2(0.75, 0.85);
  const sunFlareTint = new THREE.Color(0xfff6e2);
  let smoothFov = baseFov;
  let smoothRoll = 0;
  let prevYaw = STATION_ANGLES[0].yaw;
  let walkCycle = 0;
  let lastHudSyncTs = 0;

  let rafId = 0;
  function frame() {
    if (document.hidden) {
      rafId = 0;
      return;
    }
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.getElapsedTime();
    const isReduced = qualityManager.reducedMotion;
    sharedGhibliUniforms.uTime.value = isReduced ? t * 0.25 : t;
    frameCount++;

    // Ultra Lite (2.5D Parallax) Mode: skip WebGL completely (0 GPU draw calls!)
    if (qualityManager.tier === 'ultra-lite') {
      const damp2d = 1 - Math.exp(-3.2 * dt);
      smoothScrollT += (targetScrollT - smoothScrollT) * damp2d;
      const smoothStation = smoothScrollT * (STATIONS.length - 1);
      updateWorldPanels(smoothStation, dt);

      if (posterBackdrop) {
        posterBackdrop.classList.toggle('is-deep', activeStationIdx >= 3);
        const inputX = isMobileDevice ? gyroSmooth.x : mouse.x;
        const inputY = isMobileDevice ? gyroSmooth.y : mouse.y;
        const px = isReduced ? 0 : inputX * (isMobileDevice ? -18 : -14);
        const py = isReduced ? 0 : inputY * (isMobileDevice ? -12 : -8);
        const zoom = 1.04 + smoothScrollT * 0.08;
        if (posterToriiLayer) {
          posterToriiLayer.style.transform = `translate3d(${px.toFixed(1)}px, ${py.toFixed(1)}px, 0) scale(${zoom.toFixed(3)})`;
        }
        if (posterCastleLayer) {
          posterCastleLayer.style.transform = `translate3d(${(px * 0.7).toFixed(1)}px, ${(py * 0.7).toFixed(1)}px, 0) scale(${(zoom + 0.02).toFixed(3)})`;
        }
      }

      // Ensure Prize Pot counter still works in Ultra Lite 2.5D mode (Official ₹60,000!)
      if (potCounterEl && STATIONS[activeStationIdx]?.id === 'prize-pot') {
        potCounterEl.textContent = EVENT_CONFIG.prizePool.totalFormatted;
        potCounterEl.classList.add('is-jackpot');
      }

      rafId = requestAnimationFrame(frame);
      return;
    }

    const dtMs = dt * 1000;
    // Only monitor real-time FPS once intro & transitions are settled (never penalize loading/shader compile!)
    if (introPhase === 'done' && transitionPhase === 'idle' && !exploreMode) {
      qualityManager.recordFrame(dtMs, dt);
    }

    // Update live telemetry in Quality Popover every 500ms while popover is open
    const nowPerf = performance.now();
    if (qualityPopover && !qualityPopover.hidden && nowPerf - lastHudSyncTs > 500) {
      lastHudSyncTs = nowPerf;
      syncQualityUi(qualityManager.getStatus());
    }

    // Dynamic render resolution (adjusts 3D DPR independently of crisp HTML UI)
    if (frameCount > 18) {
      const slowThreshold = isMobileDevice ? 22 : 24;
      if (dtMs > slowThreshold && currentDpr > minDpr) {
        slowFrames++;
        fastFrames = 0;
        if (slowFrames >= (isMobileDevice ? 16 : 24)) {
          currentDpr = Math.max(minDpr, currentDpr - 0.10);
          renderer.setPixelRatio(currentDpr);
          const { w, h } = getSize();
          postPipeline.setSize(w, h, currentDpr);
          slowFrames = 0;
        }
      } else if (dtMs <= 18.0 && currentDpr < maxDpr) {
        fastFrames++;
        slowFrames = 0;
        if (fastFrames >= 75) {
          currentDpr = Math.min(maxDpr, currentDpr + 0.06);
          renderer.setPixelRatio(currentDpr);
          const { w, h } = getSize();
          postPipeline.setSize(w, h, currentDpr);
          fastFrames = 0;
        }
      } else {
        slowFrames = Math.max(0, slowFrames - 1);
      }
    }

    // Advance Assassin's Creed–style 3D Castle Scan Wave (wall-clock 3.2s):
    // White scan wave sweeps ONLY across the 3D castle/land while the sky & mountains silently fade in behind it!
    if (introPhase === 'scanning') {
      scanElapsed = Math.max(0, (performance.now() - scanStartTs) / 1000);
      const sp = THREE.MathUtils.clamp(scanElapsed / SCAN_DURATION_SEC, 0, 1);
      const landEased = sp * sp * (3 - 2 * sp);
      sharedGhibliUniforms.uScanRadius.value = landEased * 122.0;
      sharedGhibliUniforms.uScanProgress.value = sp;
      // Shaders handle smooth synchronized reveal along the exact scan front — zero delay, zero pop!
      skyLifeGroup.visible = sp > 0.01;
      sunbeamsGroup.visible = activePreset.sunbeams && sp > 0.01;
      petalsMesh.visible = true;
      ambientDust.visible = activePreset.ambientDust;
      shrineLanterns.visible = activePreset.lanternGlows && sp > 0.22;
      if (sp >= 1) {
        sharedGhibliUniforms.uScanActive.value = 0.0;
        sharedGhibliUniforms.uScanProgress.value = 1.0;
        sharedGhibliUniforms.uScanRadius.value = 400.0;
        skyLifeGroup.visible = true;
        sunbeamsGroup.visible = activePreset.sunbeams;
        petalsMesh.visible = true;
        ambientDust.visible = activePreset.ambientDust;
        shrineLanterns.visible = activePreset.lanternGlows;
        introPhase = 'done';
        document.documentElement.classList.remove('intro-locked');
        // Smoothly fade in the opening Genesis Hero UI right after the scan wave completes!
        transitionPhase = 'fading-in';
        phaseElapsed = 0;
        phaseStartTs = performance.now();
      }
    } else if (introPhase === 'waiting') {
      skyLifeGroup.visible = false;
      sunbeamsGroup.visible = false;
      petalsMesh.visible = false;
      shrineLanterns.visible = false;
      ambientDust.visible = false;
    }

    // Symmetric S-Curve Camera Walk (adjacent 1-hop on footpath/stairs) OR Direct Jump Arc (>1 hop / Overview)!
    let smoothStation = activeStationIdx;
    let moveEased = 0;
    if (transitionPhase === 'moving') {
      moveElapsed = Math.max(0, (performance.now() - moveStartTs) / 1000);
      const mp = THREE.MathUtils.clamp(moveElapsed / Math.max(0.2, moveDuration), 0, 1);
      // Quintic smootherstep S-curve: velocity = 30 * p^2 * (1 - p)^2 (0 at start -> peak at 0.5 -> 0 at end)
      moveEased = mp * mp * mp * (mp * (mp * 6 - 15) + 10);
      smoothStation = THREE.MathUtils.lerp(moveFromStation, moveToStation, moveEased);
      smoothScrollT = smoothStation / (STATIONS.length - 1);
    } else {
      smoothScrollT = activeStationIdx / (STATIONS.length - 1);
      smoothStation = activeStationIdx;
    }

    // Smooth aerial lift blend when toggling Overview mode
    const targetOv = exploreMode ? 1 : 0;
    overviewBlend += (targetOv - overviewBlend) * (1 - Math.exp(-3.2 * dt));

    if (transitionPhase === 'moving' && isDirectJump) {
      // Direct jump straight from start pose to target pose with a gentle cinematic arc (never visits in-between pages!)
      camPos.lerpVectors(jumpStartPos, jumpTargetPos, moveEased);
      camPos.y += Math.sin(moveEased * Math.PI) * jumpArcHeight;
      camLook.lerpVectors(jumpStartLook, jumpTargetLook, moveEased);
    } else {
      sampleFootpathPose(smoothStation, camPos, camLook);
      if (transitionPhase === 'moving' && hasWalkOriginBlend) {
        // Seamlessly blend DIRECTLY from the live zoomed-in camera pose onto the forward footpath (ZERO zoom-out backoff!)
        const blendIn = THREE.MathUtils.smoothstep(moveEased, 0.0, 0.55);
        camPos.lerpVectors(walkOriginPos, camPos, blendIn);
        camLook.lerpVectors(walkOriginLook, camLook, blendIn);
      }
    }

    // Post-Unfurl Smooth Zoom-In (BOTH Mobile & PC — slightly less tight on PC so the wooden stand still frames the parchment!):
    //   - On 'idle': smoothly zoom in once the scroll finishes unfurling so the printed UI is large & crisp!
    //   - On 'fading-out': FREEZE zoom in place (NEVER back off or zoom out before leaving!).
    //   - On 'moving': walkOriginPos already captured the zoomed-in pose -> zero backoff, direct forward glide!
    const curStationObj = STATIONS[activeStationIdx];
    if (!exploreMode && introPhase === 'done') {
      if (transitionPhase === 'idle' && curStationObj?.scrollStand) {
        mobileZoomBlend += (1 - mobileZoomBlend) * (1 - Math.exp(-4.4 * dt));
      } else if (transitionPhase === 'fading-out') {
        // Hold exact zoomed-in pose steady while parchment smoothly fades out!
      } else {
        mobileZoomBlend = 0;
      }
    } else {
      mobileZoomBlend = 0;
    }

    if (mobileZoomBlend > 0.002 && curStationObj?.scrollStand) {
      const stand = scrollStands.standsById.get(curStationObj.id);
      if (stand) {
        // Mobile: 4.75m (tight full-screen reading); PC: 5.15m (rich close zoom filling frame cleanly!)
        const zoomDist = isMobileDevice ? 4.75 : 5.15;
        const zoomPosX = curStationObj.panelPos[0] + stand.frontNormal.x * zoomDist;
        const zoomPosY = curStationObj.panelPos[1] - (isMobileDevice ? 0.08 : 0.04);
        const zoomPosZ = curStationObj.panelPos[2] + stand.frontNormal.z * zoomDist;
        camPos.x = THREE.MathUtils.lerp(camPos.x, zoomPosX, mobileZoomBlend);
        camPos.y = THREE.MathUtils.lerp(camPos.y, zoomPosY, mobileZoomBlend);
        camPos.z = THREE.MathUtils.lerp(camPos.z, zoomPosZ, mobileZoomBlend);
        camLook.x = THREE.MathUtils.lerp(camLook.x, curStationObj.panelPos[0], mobileZoomBlend);
        camLook.y = THREE.MathUtils.lerp(camLook.y, curStationObj.panelPos[1], mobileZoomBlend);
        camLook.z = THREE.MathUtils.lerp(camLook.z, curStationObj.panelPos[2], mobileZoomBlend);
      }
    }

    // Movement-based quality regression + Camera-Velocity Motion Blur + Dynamic FOV + Banking Roll + Head-Bob!
    camVelVec.subVectors(camPos, prevCamPos).divideScalar(Math.max(0.004, dt));
    const camSpeed = camVelVec.length();
    prevCamPos.copy(camPos);
    const motionReg = qualityManager.updateMotionRegression(camSpeed, dt);

    // Interactive Sakura Petal & Banner Wind-Gust decay
    gustTarget *= Math.exp(-2.4 * dt);
    const windBoost = THREE.MathUtils.clamp(gustTarget + camSpeed * 0.035, 0, 1.4);
    sharedGhibliUniforms.uGustPulse.value += (windBoost - sharedGhibliUniforms.uGustPulse.value) * (1 - Math.exp(-5.0 * dt));

    // Organic walking head-bob ONLY while walking on footpath/stairs (never during aerial jump or Overview!)
    let headBobY = 0;
    if (!isReduced && transitionPhase === 'moving' && !isDirectJump && !exploreMode) {
      walkCycle += dt * 7.8;
      const moveBell = Math.sin(moveEased * Math.PI);
      headBobY = Math.sin(walkCycle) * 0.045 * moveBell;
    }

    // Bed-safe, high-sensitivity, subtle-amplitude Gyroscope spring settle (runs once per animation frame!)
    if (gyroActive) {
      if (gyroUsingMotion) {
        // Soft natural return-to-center so holding any angle never drifts off-screen!
        const decay = Math.exp(-2.6 * dt);
        gyroAccum.x *= decay;
        gyroAccum.y *= decay;
      }
      // Smooth soft-saturation tanh curve -> crisp response to tiny tilts, hard-bounded subtle amplitude!
      const tx = Math.tanh(gyroAccum.x * 1.15);
      const ty = Math.tanh(gyroAccum.y * 1.15);
      const gDamp = 1 - Math.exp(-12.5 * dt);
      gyroSmooth.x += (tx - gyroSmooth.x) * gDamp;
      gyroSmooth.y += (ty - gyroSmooth.y) * gDamp;
    }

    // Subtle human-scale breathing + True Camera-Local 3D Window Parallax (Mouse on Desktop, Gyro on Mobile!)
    // Refined subtle amplitude on mobile (max ~0.34m — noticeable & crisp, NEVER 5m!)
    const useGyro = isMobileDevice && gyroActive && !isReduced;
    const useMouse = !isMobileDevice && !exploreMode && !isReduced;
    const pInX = useGyro ? gyroSmooth.x : useMouse ? mouse.x : 0;
    const pInY = useGyro ? gyroSmooth.y : useMouse ? mouse.y : 0;
    const pScaleX = useGyro ? (exploreMode ? 0.95 : 0.34) : useMouse ? 0.38 : 0;
    const pScaleY = useGyro ? (exploreMode ? 0.50 : 0.16) : useMouse ? 0.10 : 0;

    if (pScaleX > 0.001) {
      parallaxFwdVec.subVectors(camLook, camPos);
      parallaxFwdVec.y = 0;
      if (parallaxFwdVec.lengthSq() < 0.0001) parallaxFwdVec.set(0, 0, -1);
      parallaxFwdVec.normalize();
      parallaxRightVec.crossVectors(parallaxFwdVec, worldUpVec).normalize();
      camPos.addScaledVector(parallaxRightVec, pInX * pScaleX);
    }
    camPos.y += (isReduced ? 0 : Math.sin(t * 0.5) * 0.04) + headBobY - pInY * pScaleY;

    if (overviewBlend > 0.002) {
      // Single-axis Y-orbit around castle center (constant height & radius, zero pitch/zoom, smooth inertia!)
      if (!overviewDragActive && Math.abs(overviewYawVel) > 0.0005) {
        overviewYawTarget += overviewYawVel * dt;
        overviewYawVel *= Math.exp(-5.8 * dt);
      }
      overviewYaw += (overviewYawTarget - overviewYaw) * (1 - Math.exp(-11.5 * dt));

      const orbitR = overviewCamPos.z - overviewCamLook.z;
      const ovTargetPos = new THREE.Vector3(
        overviewCamLook.x + Math.sin(overviewYaw) * orbitR,
        overviewCamPos.y,
        overviewCamLook.z + Math.cos(overviewYaw) * orbitR
      );
      camPos.lerp(ovTargetPos, overviewBlend);
      camLook.lerp(overviewCamLook, overviewBlend);
    }

    // Overview 3D Interactive Hover Landmark Beacon
    if (exploreMode && hoveredOverviewIdx >= 0 && STATIONS[hoveredOverviewIdx]) {
      const targetSt = STATIONS[hoveredOverviewIdx];
      overviewBeacon.visible = true;
      overviewBeacon.position.lerp(
        projVec.set(targetSt.panelPos[0], Math.max(0.1, targetSt.panelPos[1] - 2.6), targetSt.panelPos[2]),
        1 - Math.exp(-10.0 * dt)
      );
    } else {
      overviewBeacon.visible = false;
    }

    // Single Unified Balanced Natural Summer Daylight (Fixed configuration — open shadows, zero blue wash!)
    sharedGhibliUniforms.uMoodWarmth.value = 0.0;
    sun.color.setHex(0xfff6e8);
    hemi.color.setHex(0xf5f6f8);
    sharedGhibliUniforms.uFogColor.value.setHex(0xdcefff);
    // Keep castle grounds & aerial overview completely fog-free; light haze starts well beyond the castle island!
    sharedGhibliUniforms.uFogNear.value = THREE.MathUtils.lerp(145.0, 340.0, overviewBlend);
    sharedGhibliUniforms.uFogFar.value = THREE.MathUtils.lerp(360.0, 680.0, overviewBlend);
    sunFlareTint.setHex(0xfff6e2);

    // Dynamic FOV Speed-Dolly: gently widens at peak velocity and eases smoothly back on arrival!
    const speedFovBoost = isReduced || exploreMode ? 0 : Math.min(7.2, camSpeed * (isDirectJump ? 0.24 : 0.34));
    const targetFov = baseFov + speedFovBoost;
    if (Math.abs(targetFov - smoothFov) > 0.02) {
      smoothFov += (targetFov - smoothFov) * (1 - Math.exp(-6.0 * dt));
      camera.fov = smoothFov;
      camera.updateProjectionMatrix();
    }

    // Prize Pot MrBeast Cash-Rain triggers cleanly once camera arrives at the Treasury station!
    const isPotStation =
      !exploreMode &&
      STATIONS[activeStationIdx]?.id === 'prize-pot' &&
      (transitionPhase === 'fading-in' || transitionPhase === 'idle');
    prizePot.setActive(isPotStation);
    const potState = prizePot.update(dt, t);

    if (potState.shakeAmp > 0.001 && !exploreMode && !isReduced) {
      camPos.x += Math.sin(t * 47.0) * potState.shakeAmp;
      camPos.y += Math.cos(t * 53.0) * potState.shakeAmp * 0.75;
    }

    const potPlaqueEl = document.querySelector('#prize-pot .pot-jackpot-plaque');
    if (potPlaqueEl) {
      potPlaqueEl.style.opacity = isPotStation && !treasuryPrizesOpen ? potState.counterAlpha.toFixed(3) : '0';
    }
    if (potCounterEl && isPotStation) {
      // Exact 1:1 sync with 3-phase cash flow — Official ₹60,000 prize pool!
      const p = potState.fillProgress;
      const val = potState.isFinished ? PRIZE_POOL_TOTAL : Math.min(PRIZE_POOL_TOTAL - 50, Math.floor(p * PRIZE_POOL_TOTAL));
      if (val !== lastDisplayedPool) {
        const wasFinished = lastDisplayedPool === PRIZE_POOL_TOTAL;
        lastDisplayedPool = val;
        potCounterEl.textContent = `₹${val.toLocaleString('en-IN')}`;
        potCounterEl.classList.toggle('is-jackpot', potState.isFinished);
        if (potState.isFinished && !wasFinished) {
          soundEngine.playJackpotBell();
        }
      }
    } else if (!isPotStation && lastDisplayedPool !== -1) {
      lastDisplayedPool = -1;
      if (potCounterEl) {
        potCounterEl.textContent = '₹0';
        potCounterEl.classList.remove('is-jackpot');
      }
    }

    camera.position.copy(camPos);
    const lookShiftX = useGyro ? (exploreMode ? 0.55 : 0.28) : useMouse ? 0.32 : 0;
    const lookShiftY = useGyro ? (exploreMode ? 0.35 : 0.18) : useMouse ? 0.22 : 0;
    camera.lookAt(
      camLook.x + parallaxRightVec.x * (pInX * lookShiftX),
      camLook.y + potState.tiltBoost - pInY * lookShiftY,
      camLook.z + parallaxRightVec.z * (pInX * lookShiftX)
    );

    // Subtle Camera Banking Roll on turns (1°–2.4° smooth tilt) + refined subtle Gyro roll on mobile (~0.7°)!
    camera.getWorldDirection(curCamFwd);
    const curYaw = Math.atan2(curCamFwd.x, curCamFwd.z);
    const yawRate = Math.atan2(Math.sin(curYaw - prevYaw), Math.cos(curYaw - prevYaw)) / Math.max(0.004, dt);
    prevYaw = curYaw;

    const gyroRoll = useGyro && !exploreMode ? -gyroSmooth.x * 0.012 : 0;
    const targetRoll = isReduced || exploreMode ? 0 : THREE.MathUtils.clamp(-yawRate * 0.022 + gyroRoll, -0.045, 0.045);
    smoothRoll += (targetRoll - smoothRoll) * (1 - Math.exp(-7.5 * dt));
    if (Math.abs(smoothRoll) > 0.0004) {
      camera.rotateZ(smoothRoll);
    }

    // Compute restrained screen-space camera pan & forward-zoom velocity for crisp Motion Blur (reduced smearing)
    camRightVec.crossVectors(curCamFwd, camera.up).normalize();
    const fwdSpeed = camVelVec.dot(curCamFwd);
    const sideSpeed = camVelVec.dot(camRightVec);
    const turnPanX = THREE.MathUtils.clamp((yawRate * 0.016 - sideSpeed * 0.0012) * 0.55, -0.018, 0.018);
    const turnPanY = THREE.MathUtils.clamp(((curCamFwd.y - prevCamFwd.y) / Math.max(0.004, dt) * 0.014) * 0.55, -0.012, 0.012);
    const zoomBlur = THREE.MathUtils.clamp(fwdSpeed * 0.0009, -0.014, 0.016);
    prevCamFwd.copy(curCamFwd);

    const mbActive = !isReduced && introPhase === 'done' && (transitionPhase === 'moving' || overviewBlend > 0.05);
    smoothMotionVec.x += ((mbActive ? turnPanX : 0) - smoothMotionVec.x) * (1 - Math.exp(-10.0 * dt));
    smoothMotionVec.y += ((mbActive ? turnPanY : 0) - smoothMotionVec.y) * (1 - Math.exp(-10.0 * dt));
    smoothMotionVec.z += ((mbActive ? zoomBlur : 0) - smoothMotionVec.z) * (1 - Math.exp(-10.0 * dt));

    // Project Sun Direction into screen UV for soft Ghibli Sun Lens Flare
    sunWorldTarget.copy(camera.position).addScaledVector(sunDir, 260);
    sunProjVec.copy(sunWorldTarget).project(camera);
    const sunAlign = Math.max(0, curCamFwd.dot(sunDir));
    let sunFlare = 0;
    if (introPhase === 'done' && sunProjVec.z < 1.0 && sunAlign > 0.25) {
      sunScreenPos.set(sunProjVec.x * 0.5 + 0.5, sunProjVec.y * 0.5 + 0.5);
      const onScreen =
        sunScreenPos.x > -0.25 && sunScreenPos.x < 1.25 && sunScreenPos.y > -0.25 && sunScreenPos.y < 1.25;
      if (onScreen) {
        sunFlare = Math.pow(sunAlign, 2.6) * 0.34;
      }
    }

    updateWorldPanels(smoothStation, dt, t, isReduced);
    updateOverviewCards();
    if (!exploreMode && !isMobileDevice && !isReduced) {
      dotFields.tick(t);
    }

    // Keep the 3D scene razor-sharp on Hero, Prize Vault, and Diegetic 3D Scroll Stands
    // so the wooden stand, roller, sunlit washi parchment & surrounding Sakura village stay crystal clear!
    const activeId = STATIONS[activeStationIdx]?.id;
    const allowPageBlur = activeId === 'prize-pot' && treasuryPrizesOpen;
    const targetDof =
      allowPageBlur && introPhase === 'done' && !exploreMode && overviewBlend < 0.05
        ? currentPageAlpha
        : 0.0;
    smoothDof += (targetDof - smoothDof) * (1 - Math.exp(-6.0 * dt));
    if (smoothDof < 0.002 && targetDof === 0) smoothDof = 0;

    postPipeline.render(scene, camera, {
      timeSec: t,
      preset: activePreset,
      motionRegression: motionReg,
      dofStrength: smoothDof,
      reducedMotion: isReduced,
      motionVec: smoothMotionVec,
      sunScreenPos,
      sunFlareIntensity: sunFlare,
      sunTint: sunFlareTint,
      isMobile: isMobileDevice,
    });

    if (cssRenderer) {
      cssCamera.position.copy(camera.position).multiplyScalar(CSS_UNIT);
      cssCamera.quaternion.copy(camera.quaternion);
      cssCamera.fov = camera.fov;
      cssCamera.aspect = camera.aspect;
      cssCamera.updateProjectionMatrix();
      cssRenderer.render(cssScene, cssCamera);
    }
    rafId = requestAnimationFrame(frame);
  }
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && !rafId) {
      clock.getDelta();
      rafId = requestAnimationFrame(frame);
    }
  });
  frame();

  // Expose lightweight debug/verification handle
  let castleRootRef = null;
  window.__GENESIS_3D__ = {
    stations: STATIONS,
    scrollToStation,
    setExploreMode,
    setQualityMode: (mode) => qualityManager.setMode(mode),
    getQualityStatus: () => qualityManager.getStatus(),
    sampleY: (x, z) => {
      if (!castleRootRef) return null;
      const rc = new THREE.Raycaster(new THREE.Vector3(x, 45, z), new THREE.Vector3(0, -1, 0), 0, 60);
      const hits = rc.intersectObject(castleRootRef, true).filter((h) => !String(h.object.name).startsWith('mesh_1'));
      return hits.length ? Number(hits[0].point.y.toFixed(2)) : null;
    },
    getState: () => ({
      activeStationIdx,
      activeId: STATIONS[activeStationIdx]?.id,
      introPhase,
      transitionPhase,
      targetScrollT,
      smoothScrollT,
      camPos: [Number(camera.position.x.toFixed(2)), Number(camera.position.y.toFixed(2)), Number(camera.position.z.toFixed(2))],
      currentDpr,
      exploreMode,
      panelCount: worldPanels.length,
      drawCalls: renderer.info.render.calls,
      triangles: renderer.info.render.triangles,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
      shadowAutoUpdate: renderer.shadowMap.autoUpdate,
    }),
  };
}
