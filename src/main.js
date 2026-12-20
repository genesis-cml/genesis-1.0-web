import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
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

// ---- 11 World-Space Stations inside the Japanese Shogunate Castle Map ----
// Each station anchors its UI panel directly in 3D space beside its landmark building.
// As you scroll, the current panel comes towards you and glides past while the camera
// flies through the Torii gate, courtyards, pavilions, pagodas, staircase, and up to
// the huge elevated Shogunate Castle summit.
const STATIONS = [
  {
    id: 'hero',
    label: '01 · Crimson Torii Entrance',
    camPos: [0, 8.2, 95],
    camLook: [0, 9.2, 65],
    panelPos: [0, 8.9, 80.5],
    panelLook: [0, 8.2, 95],
    width: 860,
  },
  {
    id: 'domains',
    label: '02 · West Timber Hall',
    camPos: [-5.5, 5.4, 65],
    camLook: [-18.5, 5.2, 52],
    panelPos: [-14.2, 5.3, 56.2],
    panelLook: [-5.5, 5.4, 65],
    width: 1020,
  },
  {
    id: 'prizes',
    label: '03 · East Shrine Courtyard',
    camPos: [6.0, 5.4, 60],
    camLook: [19.5, 5.2, 48],
    panelPos: [14.6, 5.4, 52.0],
    panelLook: [6.0, 5.4, 60],
    width: 1020,
  },
  {
    id: 'guidelines',
    label: '04 · West Sakura Pavilion',
    camPos: [-4.5, 5.6, 49],
    camLook: [-21.0, 5.5, 36],
    panelPos: [-15.2, 5.6, 40.5],
    panelLook: [-4.5, 5.6, 49],
    width: 1020,
  },
  {
    id: 'timeline',
    label: '05 · Three-Pavilion Plaza',
    camPos: [2.5, 6.2, 48],
    camLook: [4.5, 6.6, 30],
    panelPos: [3.8, 6.4, 36.2],
    panelLook: [2.5, 6.2, 48],
    width: 960,
  },
  {
    id: 'faq',
    label: '06 · East Blossom Garden',
    camPos: [12.5, 6.5, 45],
    camLook: [24.0, 6.6, 30],
    panelPos: [20.2, 6.6, 35.2],
    panelLook: [12.5, 6.5, 45],
    width: 960,
  },
  {
    id: 'sponsors',
    label: '07 · West 5-Story Pagoda',
    camPos: [-16.0, 12.2, 34],
    camLook: [-28.0, 13.0, 14],
    panelPos: [-22.6, 12.6, 23.0],
    panelLook: [-16.0, 12.2, 34],
    width: 1040,
  },
  {
    id: 'registration',
    label: '08 · Grand Castle Staircase',
    camPos: [-4.5, 9.6, 36],
    camLook: [-2.5, 11.4, 18],
    panelPos: [-3.2, 10.6, 24.4],
    panelLook: [-4.5, 9.6, 36],
    width: 960,
  },
  {
    id: 'jury',
    label: '09 · East Elevated Keep',
    camPos: [10.5, 16.5, 32],
    camLook: [16.5, 17.4, 12],
    panelPos: [14.2, 17.0, 20.6],
    panelLook: [10.5, 16.5, 32],
    width: 980,
  },
  {
    id: 'dashboard',
    label: '10 · Upper Sakura Terrace',
    camPos: [5.5, 16.8, 22],
    camLook: [-5.0, 17.5, 4],
    panelPos: [-1.2, 17.2, 11.2],
    panelLook: [5.5, 16.8, 22],
    width: 1060,
  },
  {
    id: 'organizers',
    label: '11 · Shogunate Castle Summit',
    camPos: [10.5, 27.5, 25],
    camLook: [-4.5, 26.8, -4],
    panelPos: [2.2, 27.0, 12.8],
    panelLook: [10.5, 27.5, 25],
    width: 1060,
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

// Build virtual scroll track spacers (100vh per station)
const scrollTrack = document.getElementById('scroll-track');
if (scrollTrack) {
  scrollTrack.innerHTML = STATIONS.map(
    (s, idx) => `<div class="station-spacer" data-station-idx="${idx}" data-station-id="${s.id}"></div>`
  ).join('');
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
    antialias: true,
    powerPreference: 'high-performance',
  });
} catch (err) {
  console.warn('WebGL unavailable, using static HTML fallback:', err);
  document.documentElement.classList.add('no-webgl');
  loaderEl?.classList.add('done');
}

const initSize = getSize();
const camera = new THREE.PerspectiveCamera(46, initSize.w / initSize.h, 0.2, 520);
camera.position.set(...STATIONS[0].camPos);

// ---- Build World-Space CSS3DRenderer & 3D Panels ----
// Scale CSS3D space by CSS_UNIT (1 world meter = 100 CSS px) so CSS3DObject panels
// render at crisp ~1.0–1.3 native browser scale with zero sub-pixel matrix3d collapse.
const CSS_UNIT = 100;
const cssScene = new THREE.Scene();
const cssCamera = new THREE.PerspectiveCamera(46, initSize.w / initSize.h, 1, 52000);
let cssRenderer = null;
const worldPanels = [];

function getPanelCssWidth(station, w) {
  return w <= 760 ? Math.max(320, Math.min(Math.round(w * 0.94), 420)) : station.width;
}

function computePanelScale(station, w, h) {
  const camV = new THREE.Vector3(...station.camPos);
  const panV = new THREE.Vector3(...station.panelPos);
  const dist = camV.distanceTo(panV) * CSS_UNIT;
  const aspect = w / Math.max(1, h);
  const visH = 2 * dist * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5));
  const visW = visH * aspect;

  // Responsive fill: ~70% width on desktop (leaves 3D buildings framing it), ~92% on mobile
  const isMobile = w <= 760;
  const cssW = getPanelCssWidth(station, w);
  const targetCssW = isMobile ? visW * 0.92 : Math.min(visW * 0.70, visH * 1.15);
  return targetCssW / cssW;
}

if (renderer && css3dContainer) {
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

function scrollToStation(idx, smooth = true) {
  const clamped = Math.max(0, Math.min(STATIONS.length - 1, idx));
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  const targetY = (clamped / (STATIONS.length - 1)) * maxScroll;
  window.scrollTo({ top: targetY, behavior: smooth ? 'smooth' : 'auto' });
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
  }
});

// ---- Scroll Progress ----
let targetScrollT = 0;
let smoothScrollT = 0;

function updateScrollTarget() {
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - innerHeight);
  targetScrollT = THREE.MathUtils.clamp(window.scrollY / maxScroll, 0, 1);
  const nearest = Math.round(targetScrollT * (STATIONS.length - 1));
  if (nearest !== activeStationIdx) setActiveStationUi(nearest);
}
addEventListener('scroll', updateScrollTarget, { passive: true });
setActiveStationUi(0);

if (renderer) {
  const maxDpr = Math.min(devicePixelRatio || 1, 1.5);
  let currentDpr = Math.min(maxDpr, 1.25);
  renderer.setPixelRatio(currentDpr);
  renderer.setSize(initSize.w, initSize.h, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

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
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -64;
  sun.shadow.camera.right = 64;
  sun.shadow.camera.top = 64;
  sun.shadow.camera.bottom = -64;
  sun.shadow.camera.near = 10;
  sun.shadow.camera.far = 210;
  sun.shadow.bias = -0.00045;
  sun.shadow.normalBias = 0.04;
  scene.add(sun);

  // ---- Atmosphere: Mountains, Sunbeams, Drifting Petals, Clouds & Birds ----
  scene.add(buildHorizonMountains(sunDir));
  scene.add(buildSunbeams());
  scene.add(buildShogunatePetals(360));
  scene.add(buildSkyLife());

  // ---- Load Ghibli Sky & Japanese Shogunate Castle GLB ----
  const gltfLoader = new GLTFLoader();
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

      // Style & add the Shogunate Castle map
      const castle = styleShogunateCastle(castleGltf.scene, sunDir);
      scene.add(castle);

      loaderEl?.classList.add('done');
    })
    .catch((err) => {
      console.error('Failed to load Shogunate Castle scene:', err);
      loaderEl?.classList.add('done');
    });

  // ---- Pointer Parallax + Explore 3D Free-Look ----
  const mouse = { x: 0, y: 0 };
  addEventListener('pointermove', (e) => {
    mouse.x = (e.clientX / innerWidth - 0.5) * 2;
    mouse.y = (e.clientY / innerHeight - 0.5) * 2;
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
    }
  }
  addEventListener('resize', handleResize);

  // ---- Main Render Loop (60 FPS Adaptive DPR + Synced WebGL & CSS3D) ----
  const camPos = new THREE.Vector3();
  const camLook = new THREE.Vector3();
  const lookDir = new THREE.Vector3();
  const rightVec = new THREE.Vector3();
  const upVec = new THREE.Vector3(0, 1, 0);
  const clock = new THREE.Clock();

  let frameCount = 0;
  let slowFrames = 0;
  let fastFrames = 0;

  function updateWorldPanels(smoothStation) {
    if (exploreMode) {
      for (const wp of worldPanels) {
        wp.obj.visible = false;
        wp.wrapper.style.opacity = '0';
        wp.wrapper.classList.remove('is-active');
      }
      return;
    }

    for (const wp of worldPanels) {
      const delta = smoothStation - wp.idx; // <0 approaching, 0 at building, >0 passing behind camera
      const absD = Math.abs(delta);

      if (absD > 0.92) {
        wp.obj.visible = false;
        wp.wrapper.classList.remove('is-active');
        continue;
      }

      wp.obj.visible = true;

      // Smooth fade-in as camera arrives at the building; fade-out as panel rushes past camera
      let alpha;
      if (delta < 0) {
        // Approaching: pops up smoothly from -0.82 -> -0.12
        alpha = THREE.MathUtils.smoothstep(delta, -0.82, -0.12);
      } else {
        // Scrolling past: panel comes towards camera and glides past cleanly
        alpha = 1.0 - THREE.MathUtils.smoothstep(delta, 0.12, 0.44);
      }

      // Subtle rise + pop-in scale as you approach each building
      const arriveT = THREE.MathUtils.smoothstep(delta, -0.85, 0.0);
      const scaleMul = delta < 0 ? 0.84 + 0.16 * arriveT : 1.0 + Math.min(delta, 0.5) * 0.06;
      const yLift = delta < 0 ? (1.0 - arriveT) * (-1.4 * CSS_UNIT) : 0;

      wp.obj.position.y = wp.baseY + yLift;
      wp.obj.scale.setScalar(wp.baseScale * scaleMul);
      wp.wrapper.style.opacity = alpha.toFixed(3);

      const isInteractive = absD < 0.35 && alpha > 0.65;
      wp.wrapper.classList.toggle('is-active', isInteractive);
    }
  }

  function frame() {
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.getElapsedTime();
    sharedGhibliUniforms.uTime.value = t;
    frameCount++;

    // Adaptive DPR (compatible with 60Hz vsync displays)
    if (frameCount > 18) {
      const dtMs = dt * 1000;
      if (dtMs > 24 && currentDpr > 0.9) {
        slowFrames++;
        fastFrames = 0;
        if (slowFrames >= 24) {
          currentDpr = Math.max(0.85, currentDpr - 0.15);
          renderer.setPixelRatio(currentDpr);
          slowFrames = 0;
        }
      } else if (dtMs <= 18.5 && currentDpr < maxDpr) {
        fastFrames++;
        slowFrames = 0;
        if (fastFrames >= 75) {
          currentDpr = Math.min(maxDpr, currentDpr + 0.1);
          renderer.setPixelRatio(currentDpr);
          fastFrames = 0;
        }
      } else {
        slowFrames = Math.max(0, slowFrames - 1);
      }
    }

    // Time-independent exponential smoothing along the 11-station castle rail
    const damp = 1 - Math.exp(-5.2 * dt);
    smoothScrollT += (targetScrollT - smoothScrollT) * damp;
    const smoothStation = smoothScrollT * (STATIONS.length - 1);

    posCurve.getPoint(smoothScrollT, camPos);
    lookCurve.getPoint(smoothScrollT, camLook);

    // Subtle organic breathing + mouse 3D parallax (moves both buildings & world-space UI together!)
    const parallaxScale = exploreMode ? 0.0 : 0.75;
    camPos.x += mouse.x * parallaxScale;
    camPos.y += Math.sin(t * 0.55) * 0.08 - mouse.y * (parallaxScale * 0.4);
    camera.position.copy(camPos);

    if (exploreMode) {
      lookDir.subVectors(camLook, camPos).normalize();
      rightVec.crossVectors(lookDir, upVec).normalize();
      lookDir.applyAxisAngle(rightVec, orbitPitch);
      lookDir.applyAxisAngle(upVec, orbitYaw);
      camera.lookAt(camPos.x + lookDir.x * 16, camPos.y + lookDir.y * 16, camPos.z + lookDir.z * 16);
    } else {
      camera.lookAt(camLook.x + mouse.x * 0.35, camLook.y - mouse.y * 0.25, camLook.z);
    }

    updateWorldPanels(smoothStation);

    renderer.render(scene, camera);
    if (cssRenderer) {
      cssCamera.position.copy(camera.position).multiplyScalar(CSS_UNIT);
      cssCamera.quaternion.copy(camera.quaternion);
      cssCamera.fov = camera.fov;
      cssCamera.aspect = camera.aspect;
      cssCamera.updateProjectionMatrix();
      cssRenderer.render(cssScene, cssCamera);
    }
    requestAnimationFrame(frame);
  }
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
    }),
  };
}
