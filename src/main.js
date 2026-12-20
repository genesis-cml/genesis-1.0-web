import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { CSS3DRenderer, CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import { LightProbeGenerator } from 'three/examples/jsm/lights/LightProbeGenerator.js';

import {
  sharedGhibliUniforms,
  createSkyDomeMaterial,
} from './shaders/ghibliMaterials.js';
import {
  styleShogunateCastle,
  buildHorizonMountains,
  buildSunbeams,
  buildShogunatePetals,
  buildSkyLife,
} from './scene/shogunateScene.js';
import { soundEngine } from './utils/soundEngine.js';
import { DotFieldManager } from './utils/dotFieldUi.js';
import { decorateWashiPaper } from './utils/washiBotanicals.js';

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
}
mountPages();

// ---- 11 Ceremonial Human-Scale Stations through the Shogunate Castle ----
// Smooth, non-zigzag forward & upward pilgrimage at human eye-level (y ≈ 2.0m in lower grounds,
// climbing the grand stone staircase to y ≈ 13m on the upper terrace, then rising to the
// monumental 36m Shogunate Castle summit). Wide 56° cinematic lens + upward gaze makes
// the Torii gate, pavilions, trees, and castle loom massive instead of miniature.
const STATIONS = [
  {
    id: 'hero',
    label: '01 · The Crimson Torii',
    camPos: [0, 2.55, 83.2],
    camLook: [0, 4.35, 68.0],
    panelPos: [0, 3.82, 74.05],
    panelLook: [0, 2.55, 83.2],
    width: 400,
  },
  {
    id: 'domains',
    label: '02 · Outer Courtyard',
    camPos: [-1.4, 2.0, 65],
    camLook: [-6.5, 4.4, 46],
    panelPos: [-4.6, 3.6, 54.0],
    panelLook: [-1.4, 2.0, 65],
    width: 980,
  },
  {
    id: 'prizes',
    label: '03 · Inner Stone Avenue',
    camPos: [1.4, 2.0, 56],
    camLook: [6.2, 4.2, 38],
    panelPos: [4.5, 3.5, 45.2],
    panelLook: [1.4, 2.0, 56],
    width: 980,
  },
  {
    id: 'guidelines',
    label: '04 · Pavilion Square',
    camPos: [0.2, 2.1, 47],
    camLook: [-1.5, 4.8, 26],
    panelPos: [-0.8, 3.8, 36.2],
    panelLook: [0.2, 2.1, 47],
    width: 980,
  },
  {
    id: 'timeline',
    label: '05 · Sakura Crossing',
    camPos: [-2.4, 2.3, 39],
    camLook: [-5.5, 5.8, 19],
    panelPos: [-4.2, 4.3, 28.4],
    panelLook: [-2.4, 2.3, 39],
    width: 940,
  },
  {
    id: 'faq',
    label: '06 · Foot of the Grand Steps',
    camPos: [-3.8, 3.4, 33],
    camLook: [-3.2, 8.2, 14],
    panelPos: [-3.4, 6.2, 22.8],
    panelLook: [-3.8, 3.4, 33],
    width: 940,
  },
  {
    id: 'sponsors',
    label: '07 · Ascending the Bastion',
    camPos: [-3.4, 7.6, 26.5],
    camLook: [-2.0, 12.6, 8],
    panelPos: [-2.6, 10.4, 16.5],
    panelLook: [-3.4, 7.6, 26.5],
    width: 1000,
  },
  {
    id: 'registration',
    label: '08 · Upper Castle Gate',
    camPos: [-1.2, 12.6, 21.5],
    camLook: [3.0, 15.8, 5],
    panelPos: [1.2, 14.5, 11.8],
    panelLook: [-1.2, 12.6, 21.5],
    width: 940,
  },
  {
    id: 'jury',
    label: '09 · East Keep Terrace',
    camPos: [3.2, 13.0, 17.5],
    camLook: [7.5, 16.4, 2],
    panelPos: [5.6, 15.0, 8.2],
    panelLook: [3.2, 13.0, 17.5],
    width: 960,
  },
  {
    id: 'dashboard',
    label: '10 · Upper Sakura Court',
    camPos: [2.2, 13.4, 13.5],
    camLook: [-3.5, 20.5, -6],
    panelPos: [-0.8, 17.0, 3.8],
    panelLook: [2.2, 13.4, 13.5],
    width: 1020,
  },
  {
    id: 'organizers',
    label: '11 · The Shogunate Summit',
    camPos: [5.5, 22.5, 20.5],
    camLook: [-3.5, 25.5, -5],
    panelPos: [0.8, 24.4, 9.2],
    panelLook: [5.5, 22.5, 20.5],
    width: 1020,
  },
];

const posCurve = new THREE.CatmullRomCurve3(
  STATIONS.map((s) => new THREE.Vector3(...s.camPos)),
  false,
  'centripetal',
  0.45
);
const lookCurve = new THREE.CatmullRomCurve3(
  STATIONS.map((s) => new THREE.Vector3(...s.camLook)),
  false,
  'centripetal',
  0.45
);

// Virtual scroll track is disabled in 3D mode (wheel/touch/keyboard/nav drive 1-by-1 stations deterministically)
const scrollTrack = document.getElementById('scroll-track');
if (scrollTrack) {
  scrollTrack.style.display = 'none';
}

const isMobileDevice =
  window.innerWidth <= 820 ||
  Boolean(window.matchMedia?.('(pointer: coarse)')?.matches) ||
  /Mobi|Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
document.documentElement.classList.toggle('is-mobile', isMobileDevice);

// Disable audio completely on phones to prevent touch-audio bugs
if (isMobileDevice) {
  soundEngine.setEnabled(false);
}

const canvas = document.getElementById('scene');
const css3dContainer = document.getElementById('css3d-layer');
const loaderEl = document.getElementById('loader');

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
  console.warn('WebGL unavailable, using static HTML fallback:', err);
  document.documentElement.classList.add('no-webgl');
  loaderEl?.classList.add('done');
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

function getPanelCssWidth(station, w) {
  if (w <= 760) {
    return station.id === 'hero' ? 340 : 390;
  }
  return station.width;
}

function computePanelScale(station, w, h) {
  const camV = new THREE.Vector3(...station.camPos);
  const panV = new THREE.Vector3(...station.panelPos);
  const dist = camV.distanceTo(panV) * CSS_UNIT;
  const aspect = w / Math.max(1, h);
  const visH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const visW = visH * aspect;

  // Responsive fill: fixed in 3D space on BOTH desktop & mobile with generous castle vista visible around each panel
  const isMobile = w <= 760;
  const cssW = getPanelCssWidth(station, w);
  const desktopFill = station.id === 'hero' ? Math.min(visW * 0.205, visH * 0.36) : Math.min(visW * 0.56, visH * 0.96);
  const mobileFill = station.id === 'hero' ? Math.min(visW * 0.62, visH * 0.44) : Math.min(visW * 0.78, visH * 0.62);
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

    // Ensure reveal-pending classes from sponsorsRegJury don't hide sections inside 3D space
    secEl.classList.remove('srj-reveal-pending');

    const wrapper = document.createElement('div');
    wrapper.className = `world-panel${station.id === 'hero' ? ' is-hero' : ''}`;
    wrapper.dataset.stationId = station.id;
    wrapper.style.width = `${getPanelCssWidth(station, initSize.w)}px`;

    if (station.id !== 'hero') {
      const badge = document.createElement('div');
      badge.className = 'world-panel-badge';
      badge.textContent = station.label;
      wrapper.appendChild(badge);
    }

    const scrollBox = document.createElement('div');
    scrollBox.className = 'world-panel-scroll';
    scrollBox.appendChild(secEl);
    wrapper.appendChild(scrollBox);

    // Apply thick Japanese Khadi/Washi handmade paper texture + unique botanical variety per page
    const paperHost =
      station.id === 'hero'
        ? secEl.querySelector('.hero-editorial')
        : secEl.matches('.panel, #dashboard, #organizers')
          ? secEl
          : secEl.querySelector('.panel, #dashboard, #organizers');
    if (paperHost) {
      decorateWashiPaper(paperHost, idx);
      // Desktop only: mount interactive parting-dot halftone canvas (disabled on phones to avoid touch bugs)
      if (!isMobileDevice) {
        dotFields.attach(station.id, paperHost, {
          variant: station.id === 'hero' ? 'hero' : 'panel',
          isMobile: false,
        });
      }
    }

    const obj = new CSS3DObject(wrapper);
    obj.position.set(
      station.panelPos[0] * CSS_UNIT,
      station.panelPos[1] * CSS_UNIT,
      station.panelPos[2] * CSS_UNIT
    );
    obj.lookAt(
      station.panelLook[0] * CSS_UNIT,
      station.panelLook[1] * CSS_UNIT,
      station.panelLook[2] * CSS_UNIT
    );
    const baseScale = computePanelScale(station, initSize.w, initSize.h);
    obj.scale.setScalar(baseScale);
    cssScene.add(obj);

    worldPanels.push({
      idx,
      station,
      wrapper,
      scrollBox,
      obj,
      baseY: station.panelPos[1] * CSS_UNIT,
      baseScale,
    });
  });

  if (worldSource) {
    worldSource.style.display = 'none';
  }
}

// ---- Navigation, Waypoint Rail & Explore 3D Controls ----
const waypointRail = document.getElementById('waypoint-rail');
const navLinks = [...document.querySelectorAll('[data-nav-section]')];
const exploreToggleBtn = document.getElementById('explore-toggle');
const soundToggleBtn = document.getElementById('sound-toggle');
const heroExploreBtn = document.getElementById('hero-explore-btn');
const exploreExitBtn = document.getElementById('explore-exit');
const explorePrevBtn = document.getElementById('explore-prev');
const exploreNextBtn = document.getElementById('explore-next');
const exploreHud = document.getElementById('explore-hud');
const exploreZoneLabel = document.getElementById('explore-zone-label');
const stationLabelEl = document.getElementById('station-label');
const stationPrevBtn = document.getElementById('station-prev');
const stationNextBtn = document.getElementById('station-next');
const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
const mobileNavDrawer = document.getElementById('mobile-nav-drawer');

let exploreMode = false;
let activeStationIdx = 0;
let orbitYaw = 0;
let orbitPitch = 0;
let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;
let dragBaseYaw = 0;
let dragBasePitch = 0;

function closeMobileMenu() {
  if (!mobileNavDrawer || !mobileMenuToggle) return;
  mobileNavDrawer.hidden = true;
  mobileMenuToggle.setAttribute('aria-expanded', 'false');
}

mobileMenuToggle?.addEventListener('click', () => {
  if (!mobileNavDrawer) return;
  const willOpen = mobileNavDrawer.hidden;
  mobileNavDrawer.hidden = !willOpen;
  mobileMenuToggle.setAttribute('aria-expanded', String(willOpen));
});

let targetScrollT = 0;
let smoothScrollT = 0;
let scrollLockUntil = 0;
let wheelGestureConsumed = false;
let lastWheelTs = 0;
let wheelAccum = 0;
let wheelAccumDir = 0;
const SCROLL_STEP_COOLDOWN_MS = 1250;
const WHEEL_GESTURE_END_MS = 380;
const WHEEL_ACCUM_RESET_MS = 900;
const WHEEL_TRIGGER_DELTA = 180;

function scrollToStation(idx) {
  const clamped = Math.max(0, Math.min(STATIONS.length - 1, idx));
  const dir = Math.sign(clamped - activeStationIdx);
  setActiveStationUi(clamped);
  targetScrollT = clamped / (STATIONS.length - 1);
  if (dir !== 0) soundEngine.playStep(dir);
}

function stepStation(delta) {
  const now = performance.now();
  if (now < scrollLockUntil) return false;
  const next = Math.max(0, Math.min(STATIONS.length - 1, activeStationIdx + delta));
  if (next === activeStationIdx) return false;
  scrollLockUntil = now + SCROLL_STEP_COOLDOWN_MS;
  scrollToStation(next);
  return true;
}

// Strict low-sensitivity 1-gesture = 1-page wheel handler:
// Holding/continuously scrolling WITHOUT pausing will only move 1 page and then lock
// until the user pauses scrolling (>= 240ms gap) AND cooldown (1150ms) finishes.
addEventListener(
  'wheel',
  (e) => {
    const rawDy = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * 320 : e.deltaY;
    if (Math.abs(rawDy) < 2) return;

    // Allow internal scrolling inside a tall 3D panel before advancing to next station
    const scrollBox = e.target?.closest?.('.world-panel-scroll');
    if (scrollBox && scrollBox.scrollHeight > scrollBox.clientHeight + 2) {
      const atTop = scrollBox.scrollTop <= 1;
      const atBottom = scrollBox.scrollTop + scrollBox.clientHeight >= scrollBox.scrollHeight - 2;
      if ((rawDy < 0 && !atTop) || (rawDy > 0 && !atBottom)) {
        return; // let panel scroll naturally
      }
    }

    e.preventDefault();
    const now = performance.now();
    const gap = now - lastWheelTs;
    lastWheelTs = now;

    // If a step already fired, keep swallowing events until user pauses scrolling AND cooldown expires
    if (wheelGestureConsumed) {
      if (gap >= WHEEL_GESTURE_END_MS && now >= scrollLockUntil) {
        wheelGestureConsumed = false;
        wheelAccum = 0;
        wheelAccumDir = 0;
      } else {
        return;
      }
    }

    if (now < scrollLockUntil) return;

    // Reset accumulated scroll if user paused for ~0.9s or reversed direction
    const dir = Math.sign(rawDy);
    if (gap > WHEEL_ACCUM_RESET_MS || (wheelAccumDir !== 0 && dir !== wheelAccumDir)) {
      wheelAccum = 0;
    }
    wheelAccumDir = dir;
    wheelAccum += rawDy;

    // Require deliberate scroll travel before advancing 1 single station
    if (Math.abs(wheelAccum) >= WHEEL_TRIGGER_DELTA) {
      const moved = stepStation(dir);
      wheelAccum = 0;
      wheelAccumDir = 0;
      if (moved) {
        wheelGestureConsumed = true;
      }
    }
  },
  { passive: false }
);

// Touch swipe 1-gesture = 1-page on mobile (zero cursor/dot interaction on phones)
let touchStartX = 0;
let touchStartY = 0;
let touchStartScrollTop = 0;
let touchScrollBox = null;

addEventListener(
  'touchstart',
  (e) => {
    const t = e.touches[0];
    if (!t) return;
    touchStartX = t.clientX;
    touchStartY = t.clientY;
    touchScrollBox = e.target?.closest?.('.world-panel-scroll') || null;
    touchStartScrollTop = touchScrollBox ? touchScrollBox.scrollTop : 0;
  },
  { passive: true }
);

addEventListener(
  'touchend',
  (e) => {
    const t = e.changedTouches[0];
    if (!t) return;
    const dx = touchStartX - t.clientX;
    const dy = touchStartY - t.clientY;
    if (exploreMode) return;
    // Require deliberate vertical swipe (ignore horizontal swipes & taps)
    if (Math.abs(dy) < 54 || Math.abs(dy) < Math.abs(dx) * 1.25) return;

    if (touchScrollBox && touchScrollBox.scrollHeight > touchScrollBox.clientHeight + 4) {
      const movedInsidePanel = Math.abs(touchScrollBox.scrollTop - touchStartScrollTop) > 6;
      const atTop = touchScrollBox.scrollTop <= 2;
      const atBottom = touchScrollBox.scrollTop + touchScrollBox.clientHeight >= touchScrollBox.scrollHeight - 4;
      if (movedInsidePanel || (dy < 0 && !atTop) || (dy > 0 && !atBottom)) return;
    }
    stepStation(dy > 0 ? 1 : -1);
  },
  { passive: true }
);

// Sound toggle + global UI hover/click Japanese koto audio (Desktop ONLY — disabled on phones)
if (isMobileDevice) {
  if (soundToggleBtn) soundToggleBtn.style.display = 'none';
} else {
  soundEngine.onUnlock(() => {
    if (soundToggleBtn) {
      soundToggleBtn.classList.remove('is-locked');
      soundToggleBtn.textContent = soundEngine.enabled ? 'SFX · KOTO' : 'SFX · OFF';
    }
  });

  soundToggleBtn?.addEventListener('click', () => {
    const on = soundEngine.toggle();
    soundToggleBtn.classList.remove('is-locked');
    soundToggleBtn.setAttribute('aria-pressed', String(on));
    soundToggleBtn.textContent = on ? 'SFX · KOTO' : 'SFX · OFF';
  });

  document.addEventListener('pointerover', (e) => {
    if (e.target?.closest?.('a, button, .v1-domain-card, .v1-prize-card, .v1-bounty-card, .pq-team-btn')) {
      soundEngine.playHover();
    }
  });

  document.addEventListener('click', (e) => {
    if (e.target?.closest?.('a, button')) {
      soundEngine.playClick();
    }
  });
}

function scrollToSectionId(id) {
  const idx = STATIONS.findIndex((s) => s.id === id);
  if (idx >= 0) scrollToStation(idx, true);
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
    if (exploreMode) setExploreMode(false);
    scrollToSectionId(targetId);
  });
});

// Also intercept internal hash links like Partner With Us / Scan in Organizers
document.addEventListener('click', (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a || a.hasAttribute('data-nav-section')) return;
  const id = a.getAttribute('href').slice(1);
  if (STATIONS.some((s) => s.id === id)) {
    e.preventDefault();
    scrollToSectionId(id);
  }
});

stationPrevBtn?.addEventListener('click', () => scrollToStation(activeStationIdx - 1));
stationNextBtn?.addEventListener('click', () => scrollToStation(activeStationIdx + 1));

function setActiveStationUi(idx) {
  activeStationIdx = idx;
  const st = STATIONS[idx];
  if (!st) return;

  dotFields.setActiveStation(st.id);

  waypointRail?.querySelectorAll('.wp-dot').forEach((d) => {
    d.classList.toggle('is-active', d.dataset.wp === st.id);
  });
  navLinks.forEach((a) => {
    a.classList.toggle('is-current', a.getAttribute('data-nav-section') === st.id);
  });
  if (stationLabelEl) stationLabelEl.textContent = st.label;
  if (exploreZoneLabel) exploreZoneLabel.textContent = st.label;
  if (stationPrevBtn) stationPrevBtn.disabled = idx === 0;
  if (stationNextBtn) stationNextBtn.disabled = idx === STATIONS.length - 1;
}

function setExploreMode(enabled) {
  exploreMode = enabled;
  document.documentElement.classList.toggle('explore-mode', enabled);
  exploreToggleBtn?.setAttribute('aria-pressed', String(enabled));
  if (exploreHud) exploreHud.hidden = !enabled;
  if (!enabled) {
    orbitYaw = 0;
    orbitPitch = 0;
  }
  closeMobileMenu();
}

exploreToggleBtn?.addEventListener('click', () => setExploreMode(!exploreMode));
heroExploreBtn?.addEventListener('click', () => setExploreMode(true));
exploreExitBtn?.addEventListener('click', () => setExploreMode(false));
explorePrevBtn?.addEventListener('click', () => scrollToStation(activeStationIdx - 1));
exploreNextBtn?.addEventListener('click', () => scrollToStation(activeStationIdx + 1));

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
  const maxDpr = isMobileDevice ? 1.15 : Math.min(devicePixelRatio || 1, 1.5);
  const minDpr = isMobileDevice ? 0.72 : 0.85;
  let currentDpr = isMobileDevice ? 0.95 : Math.min(maxDpr, 1.25);
  renderer.setPixelRatio(currentDpr);
  renderer.setSize(initSize.w, initSize.h, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Static shadow baking: Shogunate buildings & sun are static, so bake once after load (0ms/frame shadow cost!)
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.needsUpdate = false;

  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    document.documentElement.classList.add('no-webgl');
    loaderEl?.classList.add('done');
  });

  const scene = new THREE.Scene();

  // ---- Crisp Daytime Ghibli Lighting for the Shogunate Castle ----
  const sunPos = new THREE.Vector3(54, 72, 58);
  const sunDir = sunPos.clone().normalize();

  const hemi = new THREE.HemisphereLight(0xbce2ff, 0x849e72, 1.05);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xfff1cf, 2.15);
  sun.position.copy(sunPos);
  sun.target.position.set(0, 6, 22);
  scene.add(sun.target);
  sun.castShadow = true;
  const shadowRes = isMobileDevice ? 1024 : 2048;
  sun.shadow.mapSize.set(shadowRes, shadowRes);
  sun.shadow.camera.left = -64;
  sun.shadow.camera.right = 64;
  sun.shadow.camera.top = 64;
  sun.shadow.camera.bottom = -64;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 210;
  sun.shadow.bias = -0.00045;
  sun.shadow.normalBias = 0.04;
  scene.add(sun);

  // ---- Atmosphere: Mountains, Sunbeams (Desktop), Drifting Petals, Clouds & Birds ----
  scene.add(buildHorizonMountains({ isMobile: isMobileDevice }));
  if (!isMobileDevice) {
    scene.add(buildSunbeams());
  }
  scene.add(buildShogunatePetals(isMobileDevice ? 95 : 360, { isMobile: isMobileDevice }));
  scene.add(buildSkyLife({ isMobile: isMobileDevice }));

  // ---- Load Ghibli Sky & Meshopt-Compressed Japanese Shogunate Castle GLB ----
  const gltfLoader = new GLTFLoader();
  gltfLoader.setMeshoptDecoder(MeshoptDecoder);
  const texLoader = new THREE.TextureLoader();

  const loadGLTF = (url) => new Promise((res, rej) => gltfLoader.load(url, res, undefined, rej));
  const loadTex = (url) => new Promise((res, rej) => texLoader.load(url, res, undefined, rej));

  Promise.all([loadTex('/textures/sky_ghibli.webp'), loadGLTF('/models/shogunate/castle.glb')])
    .then(async ([skyTex, castleGltf]) => {
      skyTex.colorSpace = THREE.SRGBColorSpace;
      const sky = new THREE.Mesh(
        new THREE.SphereGeometry(340, 44, 24),
        createSkyDomeMaterial(skyTex, sunDir)
      );
      sky.rotation.y = 2.4;

      // Bake spherical-harmonics LightProbe from sky dome
      const envScene = new THREE.Scene();
      envScene.add(sky);
      const cubeRT = new THREE.WebGLCubeRenderTarget(64, { type: THREE.HalfFloatType });
      const cubeCam = new THREE.CubeCamera(0.1, 400, cubeRT);
      cubeCam.update(renderer, envScene);
      const lightProbe = await LightProbeGenerator.fromCubeRenderTarget(renderer, cubeRT);
      lightProbe.intensity = 0.92;
      scene.add(lightProbe);
      cubeRT.dispose();

      scene.add(sky);

      // Style, spatially split for behind/side frustum culling, and add the Shogunate Castle map
      const castle = styleShogunateCastle(castleGltf.scene, sunDir, { isMobile: isMobileDevice });
      scene.add(castle);

      // Bake the static 2048x2048 directional shadow map ONCE now that the castle is in the scene
      renderer.shadowMap.needsUpdate = true;

      loaderEl?.classList.add('done');
    })
    .catch((err) => {
      console.error('Failed to load Shogunate Castle scene:', err);
      loaderEl?.classList.add('done');
    });

  // ---- Pointer Parallax + Explore 3D Free-Look ----
  const mouse = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => {
    if (!isMobileDevice) {
      mouse.x = (e.clientX / innerWidth - 0.5) * 2;
      mouse.y = (e.clientY / innerHeight - 0.5) * 2;
      soundEngine.playMoveTick(e.clientX, e.clientY);
      dotFields.onPointerMove(e.clientX, e.clientY);
    }
    if (exploreMode && isDragging) {
      orbitYaw = dragBaseYaw - (e.clientX - dragStartX) * 0.0055;
      orbitPitch = THREE.MathUtils.clamp(dragBasePitch - (e.clientY - dragStartY) * 0.004, -0.58, 0.72);
    }
  });

  canvas.addEventListener('pointerdown', (e) => {
    if (!exploreMode) return;
    isDragging = true;
    dragStartX = e.clientX;
    dragStartY = e.clientY;
    dragBaseYaw = orbitYaw;
    dragBasePitch = orbitPitch;
    canvas.setPointerCapture?.(e.pointerId);
  });

  const endDrag = () => { isDragging = false; };
  addEventListener('pointerup', endDrag);
  addEventListener('pointercancel', endDrag);

  function handleResize() {
    const { w, h } = getSize();
    renderer.setSize(w, h, false);
    cssRenderer?.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    for (const wp of worldPanels) {
      wp.wrapper.style.width = `${getPanelCssWidth(wp.station, w)}px`;
      wp.baseScale = computePanelScale(wp.station, w, h);
      if (wp.obj) {
        wp.obj.position.y = wp.baseY;
        wp.obj.scale.setScalar(wp.baseScale);
      }
    }
    if (!isMobileDevice) dotFields.onResize();
  }
  addEventListener('resize', handleResize);

  // ---- Main Render Loop (60 FPS Adaptive DPR + Fixed World-Space 3D Panels on PC & Mobile) ----
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  const lookDir = new THREE.Vector3();
  const rightVec = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);
  const clock = new THREE.Clock();

  let frameCount = 0;
  let slowFrames = 0;
  let fastFrames = 0;

  // Panels stay 100% FIXED at their 3D landmarks (position & scale NEVER move!).
  // Current AND upcoming panels ahead along the castle path remain physically visible in 3D space
  // so you watch the camera glide directly up to the next page already sitting at its spot.
  function updateWorldPanels(smoothStation) {
    if (exploreMode) {
      for (const wp of worldPanels) {
        if (wp.obj) wp.obj.visible = false;
        wp.wrapper.style.opacity = '0';
        wp.wrapper.classList.remove('is-active');
      }
      return;
    }

    for (const wp of worldPanels) {
      const delta = smoothStation - wp.idx; // <0 ahead of camera, 0 at landmark, >0 passed behind camera

      // Keep current station AND up to 3 upcoming stations ahead visibly standing in the 3D world!
      // Only hide once well behind the camera (delta > 0.42) or too far downrange (delta < -3.2).
      if (delta > 0.42 || delta < -3.2) {
        if (wp.obj) wp.obj.visible = false;
        wp.wrapper.classList.remove('is-active');
        continue;
      }

      if (wp.obj) {
        wp.obj.visible = true;
        // Strictly anchored to its exact 3D spot — zero vertical floating or artificial zoom!
        wp.obj.position.y = wp.baseY;
        wp.obj.scale.setScalar(wp.baseScale);
      }

      let alpha;
      if (delta < 0) {
        // Upcoming pages are ALREADY physically visible sitting further down the castle path
        alpha = THREE.MathUtils.smoothstep(delta, -3.2, -1.35) * 0.78 + 0.22 * THREE.MathUtils.smoothstep(delta, -1.1, -0.08);
      } else {
        // Smoothly fades only as the camera passes right through/past the panel
        alpha = 1.0 - THREE.MathUtils.smoothstep(delta, 0.14, 0.42);
      }

      wp.wrapper.style.opacity = alpha.toFixed(3);

      const isInteractive = Math.abs(delta) < 0.35 && alpha > 0.72;
      wp.wrapper.classList.toggle('is-active', isInteractive);
    }
  }

  let rafId = 0;
  function frame() {
    if (document.hidden) {
      rafId = 0;
      return;
    }
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.getElapsedTime();
    sharedGhibliUniforms.uTime.value = t;
    frameCount++;

    // Adaptive DPR (faster step-down on mobile GPUs to keep 60 FPS locked)
    if (frameCount > 18) {
      const dtMs = dt * 1000;
      const slowThreshold = isMobileDevice ? 22 : 24;
      if (dtMs > slowThreshold && currentDpr > minDpr) {
        slowFrames++;
        fastFrames = 0;
        if (slowFrames >= (isMobileDevice ? 16 : 24)) {
          currentDpr = Math.max(minDpr, currentDpr - 0.12);
          renderer.setPixelRatio(currentDpr);
          slowFrames = 0;
        }
      } else if (dtMs <= 18.5 && currentDpr < maxDpr) {
        fastFrames++;
        slowFrames = 0;
        if (fastFrames >= 75) {
          currentDpr = Math.min(maxDpr, currentDpr + 0.08);
          renderer.setPixelRatio(currentDpr);
          fastFrames = 0;
        }
      } else {
        slowFrames = Math.max(0, slowFrames - 1);
      }
    }

    // Time-independent silky cinema damping along the 11-station ceremonial castle path
    const damp = 1 - Math.exp(-4.0 * dt);
    smoothScrollT += (targetScrollT - smoothScrollT) * damp;
    const smoothStation = smoothScrollT * (STATIONS.length - 1);

    posCurve.getPoint(smoothScrollT, camPos);
    lookCurve.getPoint(smoothScrollT, camLook);

    // Subtle human-scale breathing + gentle mouse 3D parallax (disabled on touch mobile)
    const parallaxScale = exploreMode || isMobileDevice ? 0.0 : 0.42;
    camPos.x += mouse.x * parallaxScale;
    camPos.y += Math.sin(t * 0.5) * 0.05 - mouse.y * (parallaxScale * 0.3);
    camera.position.copy(camPos);

    if (exploreMode) {
      lookDir.subVectors(camLook, camPos).normalize();
      rightVec.crossVectors(lookDir, upVec).normalize();
      lookDir.applyAxisAngle(rightVec, orbitPitch);
      lookDir.applyAxisAngle(upVec, orbitYaw);
      camera.lookAt(camPos.x + lookDir.x * 16, camPos.y + lookDir.y * 16, camPos.z + lookDir.z * 16);
    } else {
      camera.lookAt(camLook.x + mouse.x * (isMobileDevice ? 0 : 0.35), camLook.y - mouse.y * (isMobileDevice ? 0 : 0.25), camLook.z);
    }

    updateWorldPanels(smoothStation);
    if (!exploreMode && !isMobileDevice) {
      dotFields.tick(t);
    }

    renderer.render(scene, camera);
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
  window.__GENESIS_3D__ = {
    stations: STATIONS,
    scrollToStation,
    setExploreMode,
    getState: () => ({
      activeStationIdx,
      activeId: STATIONS[activeStationIdx]?.id,
      targetScrollT,
      smoothScrollT,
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
