import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { LightProbeGenerator } from 'three/examples/jsm/lights/LightProbeGenerator.js';

import {
  sharedGhibliUniforms,
  createPainterlyGroundTextures,
  createGhibliMaterial,
  createSkyDomeMaterial,
  createPondReflector,
} from './shaders/ghibliMaterials.js';
import {
  buildGhibliForest,
  buildGhibliGrass,
  buildSakuraPetals,
  buildSunMotes,
  buildDistantAtmosphere,
  buildShrineEnvironment,
} from './scene/foliageBuilder.js';

// ---- Mount Modular Pages under src/pages/ safely via Vite glob ----
const pageModules = import.meta.glob('./pages/*.js', { eager: true });

function mountPages() {
  const mainEl = document.querySelector('main');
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

// ---- Awwwards 11-Waypoint 3D Camera Rail ----
const WAYPOINTS = [
  { id: 'hero', label: '01 · Shrine Gate', pos: [0, 3.1, 21.5], look: [0, 4.4, -6.5] },
  { id: 'domains', label: '02 · Sakura Grove', pos: [-7.6, 2.8, 12.2], look: [-1.8, 4.1, -8.5] },
  { id: 'prizes', label: '03 · Mirror Pond', pos: [8.6, 2.1, 9.6], look: [1.8, 3.1, -6.5] },
  { id: 'guidelines', label: '04 · Through Torii', pos: [0.0, 2.8, -2.2], look: [0.0, 3.5, -20.0] },
  { id: 'timeline', label: '05 · Ema Wish Stand', pos: [-1.8, 3.2, -14.2], look: [-8.4, 2.2, -21.5] },
  { id: 'faq', label: '06 · Valley Turn', pos: [-4.5, 3.9, -18.5], look: [6.0, 3.4, -25.0] },
  { id: 'sponsors', label: '07 · Shrine Pavilion', pos: [-1.2, 3.8, -15.2], look: [10.4, 3.2, -27.5] },
  { id: 'registration', label: '08 · Blossom Canopy', pos: [12.0, 3.8, -11.4], look: [-1.2, 4.1, -9.0] },
  { id: 'jury', label: '09 · Gate Reverse', pos: [4.2, 5.2, -24.5], look: [0.0, 3.0, -6.0] },
  { id: 'dashboard', label: '10 · Meadow Overlook', pos: [-12.2, 6.2, -5.8], look: [2.5, 3.1, -3.0] },
  { id: 'organizers', label: '11 · Sanctuary Summit', pos: [0.5, 11.8, 28.0], look: [0.5, 2.5, -10.5] },
];

const posCurve = new THREE.CatmullRomCurve3(
  WAYPOINTS.map((w) => new THREE.Vector3(...w.pos)),
  false,
  'centripetal',
  0.5
);
const lookCurve = new THREE.CatmullRomCurve3(
  WAYPOINTS.map((w) => new THREE.Vector3(...w.look)),
  false,
  'centripetal',
  0.5
);

// ---- Build Right-Edge Waypoint Rail + Mobile Drawer + Explore Controls ----
const railEl = document.getElementById('waypoint-rail');
if (railEl) {
  railEl.innerHTML = WAYPOINTS.map(
    (w, i) => `
    <button type="button" class="wp-item${i === 0 ? ' is-active' : ''}" data-wp="${w.id}">
      <span class="wp-label">${w.label}</span>
      <span class="wp-dot" aria-hidden="true"></span>
    </button>
  `
  ).join('');
}

let sectionAnchors = [];
function refreshSectionAnchors() {
  sectionAnchors = WAYPOINTS.map((w, idx) => {
    const el = document.getElementById(w.id);
    const top = el ? el.getBoundingClientRect().top + window.scrollY : idx * window.innerHeight;
    return { id: w.id, el, top, idx };
  });
}
refreshSectionAnchors();
setTimeout(refreshSectionAnchors, 450);
window.addEventListener('load', refreshSectionAnchors);
if (document.fonts?.ready) {
  document.fonts.ready.then(refreshSectionAnchors);
}

// Keep section anchors accurate whenever accordions, tabs, or forms resize the page
const mainContainer = document.querySelector('main');
if (mainContainer && typeof ResizeObserver !== 'undefined') {
  let resizeRaf = 0;
  const ro = new ResizeObserver(() => {
    if (resizeRaf) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = 0;
      refreshSectionAnchors();
      if (!exploreMode) targetScrollT = getNormalizedScrollT();
    });
  });
  ro.observe(mainContainer);
}

const wpButtons = Array.from(document.querySelectorAll('.wp-item'));
const navAnchors = Array.from(document.querySelectorAll('[data-nav-section]'));
const exploreZoneLabel = document.getElementById('explore-zone-label');
let activeWaypointId = 'hero';

function setActiveWaypointUi(id) {
  if (id === activeWaypointId) return;
  activeWaypointId = id;
  wpButtons.forEach((b) => b.classList.toggle('is-active', b.dataset.wp === id));
  navAnchors.forEach((a) => a.classList.toggle('is-active', a.dataset.navSection === id));
  if (exploreZoneLabel) {
    const wp = WAYPOINTS.find((w) => w.id === id);
    if (wp) exploreZoneLabel.textContent = wp.label;
  }
}

function syncWaypointFromT(t) {
  const idx = Math.min(
    WAYPOINTS.length - 1,
    Math.max(0, Math.round(t * (WAYPOINTS.length - 1)))
  );
  setActiveWaypointUi(WAYPOINTS[idx].id);
}

function getNormalizedScrollT() {
  if (!sectionAnchors.length) return 0;
  const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
  if (window.scrollY <= 4) {
    setActiveWaypointUi(sectionAnchors[0].id);
    return 0;
  }
  if (window.scrollY >= maxScroll - 6) {
    setActiveWaypointUi(sectionAnchors[sectionAnchors.length - 1].id);
    return 1;
  }

  const focusY = window.scrollY + Math.min(110, window.innerHeight * 0.14);
  const firstTop = sectionAnchors[0].top;
  const lastTop = sectionAnchors[sectionAnchors.length - 1].top;
  if (focusY <= firstTop) {
    setActiveWaypointUi(sectionAnchors[0].id);
    return 0;
  }
  if (focusY >= lastTop) {
    setActiveWaypointUi(sectionAnchors[sectionAnchors.length - 1].id);
    return 1;
  }

  for (let i = 0; i < sectionAnchors.length - 1; i++) {
    const a = sectionAnchors[i];
    const b = sectionAnchors[i + 1];
    if (focusY >= a.top && focusY <= b.top) {
      const span = Math.max(1, b.top - a.top);
      const localT = (focusY - a.top) / span;
      setActiveWaypointUi(localT < 0.55 ? a.id : b.id);
      return (i + localT) / (sectionAnchors.length - 1);
    }
  }
  return 0;
}

let exploreMode = false;
let targetScrollT = getNormalizedScrollT();
let smoothScrollT = targetScrollT;
let currentDpr = 1;

function syncScrolledClass() {
  document.documentElement.classList.toggle('is-scrolled', window.scrollY > 24);
}
syncScrolledClass();

function scrollToSectionId(id) {
  const target = document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

const mobileMenuToggle = document.getElementById('mobile-menu-toggle');
const mobileNavDrawer = document.getElementById('mobile-nav-drawer');

function setMobileDrawer(open) {
  if (!mobileMenuToggle || !mobileNavDrawer) return;
  const next = Boolean(open);
  mobileNavDrawer.hidden = !next;
  mobileMenuToggle.setAttribute('aria-expanded', String(next));
}

mobileMenuToggle?.addEventListener('click', () => {
  setMobileDrawer(mobileNavDrawer?.hidden);
});

document.addEventListener('click', (e) => {
  const wpBtn = e.target.closest('[data-wp]');
  if (wpBtn) {
    setMobileDrawer(false);
    scrollToSectionId(wpBtn.dataset.wp);
    return;
  }
  const navLink = e.target.closest('[data-nav-section]');
  if (navLink) {
    e.preventDefault();
    setMobileDrawer(false);
    if (exploreMode) setExploreMode(false);
    scrollToSectionId(navLink.dataset.navSection);
    return;
  }
  if (mobileNavDrawer && !mobileNavDrawer.hidden && !e.target.closest('.nav')) {
    setMobileDrawer(false);
  }
});

window.addEventListener(
  'scroll',
  () => {
    syncScrolledClass();
    if (!exploreMode) {
      targetScrollT = getNormalizedScrollT();
    }
  },
  { passive: true }
);

// ---- Interactive Explore 3D Mode + Pointer Breeze Raycasting ----
let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;
let orbitYaw = 0;
let orbitPitch = 0;
let targetOrbitYaw = 0;
let targetOrbitPitch = 0;

const exploreToggleBtn = document.getElementById('explore-toggle');
const heroExploreBtn = document.getElementById('hero-explore-btn');
const exploreExitBtn = document.getElementById('explore-exit');
const explorePrevBtn = document.getElementById('explore-prev');
const exploreNextBtn = document.getElementById('explore-next');
const exploreHud = document.getElementById('explore-hud');

function setExploreMode(enabled) {
  exploreMode = Boolean(enabled);
  setMobileDrawer(false);
  document.documentElement.classList.toggle('explore-3d', exploreMode);
  if (exploreToggleBtn) exploreToggleBtn.setAttribute('aria-pressed', String(exploreMode));
  if (exploreHud) exploreHud.hidden = !exploreMode;
  if (exploreMode) {
    syncWaypointFromT(targetScrollT);
  } else {
    targetOrbitYaw = 0;
    targetOrbitPitch = 0;
    targetScrollT = getNormalizedScrollT();
  }
}

function stepExploreWaypoint(delta) {
  const curIdx = WAYPOINTS.findIndex((w) => w.id === activeWaypointId);
  const baseIdx = curIdx >= 0 ? curIdx : Math.round(targetScrollT * (WAYPOINTS.length - 1));
  const nextIdx = THREE.MathUtils.clamp(baseIdx + delta, 0, WAYPOINTS.length - 1);
  targetScrollT = nextIdx / (WAYPOINTS.length - 1);
  targetOrbitYaw = 0;
  targetOrbitPitch = 0;
  setActiveWaypointUi(WAYPOINTS[nextIdx].id);
}

exploreToggleBtn?.addEventListener('click', () => setExploreMode(!exploreMode));
heroExploreBtn?.addEventListener('click', () => setExploreMode(true));
exploreExitBtn?.addEventListener('click', () => setExploreMode(false));
explorePrevBtn?.addEventListener('click', () => stepExploreWaypoint(-1));
exploreNextBtn?.addEventListener('click', () => stepExploreWaypoint(1));

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    setMobileDrawer(false);
    if (exploreMode) setExploreMode(false);
  }
});

let gustImpulse = 0;
window.__GENESIS_3D__ = {
  focusSection: (id) => scrollToSectionId(id),
  setExploreMode,
  stepExploreWaypoint,
  triggerPetalGust: () => { gustImpulse = 1.0; },
  getState: () => ({ activeWaypointId, smoothScrollT, targetScrollT, exploreMode, currentDpr }),
};

// ---- WebGL Renderer Setup (Graceful Fallback + Native MSAA) ----
const canvas = document.getElementById('scene');
const getSize = () => ({
  w: canvas.clientWidth || document.documentElement.clientWidth || innerWidth,
  h: canvas.clientHeight || document.documentElement.clientHeight || innerHeight,
});

let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    powerPreference: 'high-performance',
    stencil: false,
  });
} catch (err) {
  console.warn('WebGL unavailable, falling back to 2D theme:', err);
  document.documentElement.classList.add('no-webgl');
  document.getElementById('loader')?.classList.add('done');
}

if (renderer) {
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    document.documentElement.classList.add('no-webgl');
  });

  const nativeDpr = window.devicePixelRatio || 1;
  const maxDpr = nativeDpr >= 1.75 ? 1.25 : Math.min(nativeDpr, 1.35);
  currentDpr = maxDpr;
  renderer.setPixelRatio(currentDpr);
  const initSize = getSize();
  renderer.setSize(initSize.w, initSize.h, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.03;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(46, initSize.w / initSize.h, 0.15, 420);

  // Subtle crisp Ghibli sky-horizon fog (starts far out, zero pink smog)
  scene.fog = new THREE.Fog(0xb6e2fa, 74, 230);

  // ---- Sun & Ghibli Three-Point / Sky Lighting ----
  const SKY_ROT_Y = 0.72;
  const sunPos = new THREE.Vector3(-22, 24.0, 6.0);
  const sunDir = sunPos.clone().normalize();
  sharedGhibliUniforms.uSunDir.value.copy(sunDir);

  const hemi = new THREE.HemisphereLight(0xaad8ff, 0x72a568, 1.06);
  scene.add(hemi);

  const sun = new THREE.DirectionalLight(0xffe7ba, 2.02);
  sun.position.copy(sunPos);
  sun.target.position.set(0, 0, -10);
  scene.add(sun.target);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -34;
  sun.shadow.camera.right = 34;
  sun.shadow.camera.top = 34;
  sun.shadow.camera.bottom = -28;
  sun.shadow.camera.near = 2;
  sun.shadow.camera.far = 88;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.04;
  scene.add(sun);

  // ---- Terrain & Layered Valley Contour ----
  const pondConfig = { x: 4.2, z: 1.8, rx: 8.6, rz: 4.8 };

  const hill = (x, z) => {
    const d = Math.hypot(x, z - 2);
    const flat = THREE.MathUtils.smoothstep(d, 16, 46);
    const rolling =
      flat * (Math.sin(x * 0.062) * 2.5 + Math.cos(z * 0.052) * 2.8 + 3.6) +
      THREE.MathUtils.smoothstep(d, 50, 125) * (12.5 + Math.sin(x * 0.04 + 1.1) * 5.2 + Math.cos(z * 0.03) * 3.4);

    const pd = Math.hypot((x - pondConfig.x) / pondConfig.rx, (z - pondConfig.z) / pondConfig.rz);
    const basin = (1.0 - THREE.MathUtils.smoothstep(pd, 0.46, 0.96)) * 0.36;
    return rolling - basin;
  };

  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const { meadowTex, pathTex } = createPainterlyGroundTextures(maxAniso);

  const groundGeo = new THREE.PlaneGeometry(300, 300, 84, 84);
  groundGeo.rotateX(-Math.PI / 2);
  const posAttr = groundGeo.attributes.position;
  const groundColors = new Float32Array(posAttr.count * 3);
  const cMeadow = new THREE.Color(0x9ce26d);
  const cSlope = new THREE.Color(0x5fa66e);
  const cTmp = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    posAttr.setY(i, hill(x, z));

    const distMix = THREE.MathUtils.smoothstep(Math.hypot(x, z), 26, 86);
    cTmp.copy(cMeadow).lerp(cSlope, distMix * 0.72);
    groundColors[i * 3] = cTmp.r;
    groundColors[i * 3 + 1] = cTmp.g;
    groundColors[i * 3 + 2] = cTmp.b;
  }
  groundGeo.setAttribute('color', new THREE.BufferAttribute(groundColors, 3));
  groundGeo.computeVertexNormals();

  const groundMat = createGhibliMaterial({
    color: 0xffffff,
    vertexColors: true,
    warmTint: 0xfff3d4,
    shadowTint: 0x5d828c,
    rimColor: 0xffe4a8,
    rimStrength: 0.14,
    terminator: 0.39,
    softness: 0.16,
    isGround: true,
    meadowTex,
    pathTex,
    pondConfig,
  });
  const ground = new THREE.Mesh(groundGeo, groundMat);
  ground.receiveShadow = true;
  scene.add(ground);

  // ---- Reflective Ghibli Pond ----
  const pondGeo = new THREE.CircleGeometry(1, 48);
  const pond = createPondReflector(pondGeo, sunDir);
  pond.rotation.x = -Math.PI / 2;
  pond.position.set(pondConfig.x, 0.04, pondConfig.z);
  pond.scale.set(pondConfig.rx, pondConfig.rz, 1);
  scene.add(pond);

  const pondSphere = new THREE.Sphere(
    new THREE.Vector3(pondConfig.x, 0.04, pondConfig.z),
    Math.max(pondConfig.rx, pondConfig.rz) + 1.5
  );

  // ---- Lush Chunked 3D Meadow Grass + Wildflowers ----
  const grass = buildGhibliGrass(hill, pondConfig);
  scene.add(grass);

  // ---- Japanese Shrine Environment Props (Lanterns, Boulders, Lily Pads, Pavilion, Ema) ----
  const shrineEnv = buildShrineEnvironment(hill, pondConfig);
  scene.add(shrineEnv);

  // ---- Distant Layered Ghibli Mountain Silhouettes, Clouds, Birds & Sunbeams ----
  const atmosphere = buildDistantAtmosphere();
  scene.add(atmosphere);
  const sunbeams = atmosphere.getObjectByName('sunbeams');

  // ---- 100% GPU Falling Curved Sakura Petals & Sunlit Motes ----
  const petals = buildSakuraPetals(560);
  scene.add(petals);

  const motes = buildSunMotes(90);
  scene.add(motes);

  // ---- Optimized Pond Reflection Pass (frustum cull + zero static re-renders + 2-frame cadence while moving) ----
  let pondFrame = 0;
  let pondNeedsWarmup = true;
  const lastReflCamPos = new THREE.Vector3(999, 999, 999);
  const lastReflCamQuat = new THREE.Quaternion();
  const camFrustum = new THREE.Frustum();
  const projScreenMatrix = new THREE.Matrix4();
  const origPondBeforeRender = pond.onBeforeRender;

  pond.onBeforeRender = function (r, s, c) {
    pondFrame++;
    projScreenMatrix.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
    camFrustum.setFromProjectionMatrix(projScreenMatrix);
    if (!camFrustum.intersectsSphere(pondSphere)) return;

    const camMoved =
      lastReflCamPos.distanceToSquared(c.position) > 0.012 ||
      Math.abs(lastReflCamQuat.dot(c.quaternion)) < 0.9996;
    const isRapidTravel = Math.abs(targetScrollT - smoothScrollT) > 0.06;

    if (!pondNeedsWarmup && (isRapidTravel || !camMoved || pondFrame % 3 !== 0)) return;

    pondNeedsWarmup = false;
    lastReflCamPos.copy(c.position);
    lastReflCamQuat.copy(c.quaternion);

    grass.visible = false;
    petals.visible = false;
    motes.visible = false;
    if (sunbeams) sunbeams.visible = false;
    origPondBeforeRender.call(this, r, s, c);
    grass.visible = true;
    petals.visible = true;
    motes.visible = true;
    if (sunbeams) sunbeams.visible = true;
  };

  // ---- Helper to normalize Torii ----
  const normalize = (obj, height) => {
    const box = new THREE.Box3().setFromObject(obj);
    const size = box.getSize(new THREE.Vector3());
    const s = height / size.y;
    obj.scale.multiplyScalar(s);
    const b2 = new THREE.Box3().setFromObject(obj);
    const c = b2.getCenter(new THREE.Vector3());
    obj.position.x -= c.x;
    obj.position.z -= c.z;
    obj.position.y -= b2.min.y;
    const g = new THREE.Group();
    g.add(obj);
    return g;
  }

  // ---- 360° Sakura & Autumn Grove Tree Spots ----
  const treeSpots = [
    [-11.5, -2.5, 14.8, 0.2, 'sakura'],
    [13.5, -4.5, 16.5, 2.1, 'sakura'],
    [-20.0, -13.0, 18.2, 4.0, 'sakura'],
    [23.0, -15.0, 17.6, 1.0, 'sakura'],
    [-7.5, -22.0, 20.5, 3.3, 'sakura'],
    [16.8, -22.5, 18.8, 5.1, 'sakura'],
    [-28.5, 2.5, 15.2, 2.6, 'sakura'],
    [29.5, 2.0, 15.4, 4.4, 'sakura'],
    [-17.5, -28.0, 17.0, 1.4, 'gold'],
    [19.0, -29.0, 18.2, 3.9, 'green'],
    [0.5, -37.0, 17.2, 2.5, 'sakura'],
    [-31.0, -24.0, 19.2, 0.8, 'green'],
    [33.0, -21.0, 17.5, 4.8, 'amber'],
    [-24.0, -40.0, 21.0, 5.5, 'green'],
    [25.5, -42.0, 20.0, 1.9, 'gold'],
    [-14.5, 13.5, 15.0, 1.1, 'sakura'],
    [17.5, 11.5, 15.8, 3.7, 'sakura'],
    [-11.0, -34.0, 17.4, 4.2, 'amber'],
    [13.5, -36.5, 18.4, 0.6, 'sakura'],
  ];

  // ---- Load Sky Texture, Leaf Cluster Texture, Sakura Tree & Torii Gate ----
  const gltfLoader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  const loadGLTF = (url) => new Promise((res, rej) => gltfLoader.load(url, res, undefined, rej));
  const loadTex = (url) => new Promise((res, rej) => texLoader.load(url, res, undefined, rej));

  Promise.all([
    loadTex('/textures/sky_ghibli.webp'),
    loadTex('/textures/leaf_cluster.png'),
    loadGLTF('/models/sakura_tree/scene.gltf'),
    loadGLTF('/models/torii.glb'),
  ])
    .then(async ([skyTex, leafTex, tree, torii]) => {
      skyTex.colorSpace = THREE.SRGBColorSpace;
      const sky = new THREE.Mesh(
        new THREE.SphereGeometry(240, 40, 22),
        createSkyDomeMaterial(skyTex, sunDir)
      );
      sky.rotation.y = SKY_ROT_Y;

      const envScene = new THREE.Scene();
      envScene.add(sky);
      const cubeRT = new THREE.WebGLCubeRenderTarget(64, { type: THREE.HalfFloatType });
      const cubeCam = new THREE.CubeCamera(0.1, 300, cubeRT);
      cubeCam.update(renderer, envScene);

      const lightProbe = await LightProbeGenerator.fromCubeRenderTarget(renderer, cubeRT);
      lightProbe.intensity = 0.88;
      scene.add(lightProbe);
      cubeRT.dispose();

      scene.add(sky);

      leafTex.colorSpace = THREE.SRGBColorSpace;
      const forest = buildGhibliForest(tree, leafTex, hill, treeSpots);
      scene.add(forest);

      torii.scene.traverse((o) => {
        if (!o.isMesh) return;
        const m = o.material;
        if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
        o.material = createGhibliMaterial({
          map: m.map || null,
          color: 0xffb8aa,
          warmTint: 0xffe4c2,
          shadowTint: 0x6b4168,
          rimColor: 0xffd28f,
          rimStrength: 0.48,
          terminator: 0.40,
          softness: 0.14,
          textureMix: 0.72,
          texFloor: 0.14,
        });
        o.castShadow = true;
        o.receiveShadow = true;
      });
      const gate = normalize(torii.scene, 7.2);
      gate.position.set(0, hill(0, -9), -9);
      scene.add(gate);

      // One-shot static shadow bake + shader warmup + pond warmup before dismissing loader
      renderer.shadowMap.needsUpdate = true;
      pondNeedsWarmup = true;
      renderer.compile(scene, camera);

      document.getElementById('loader')?.classList.add('done');
    })
    .catch((err) => {
      console.error('Failed to load 3D scene assets:', err);
      document.getElementById('loader')?.classList.add('done');
    });

  // ---- Pointer Breeze Raycasting & Explore Drag ----
  const mouse = { x: 0, y: 0 };
  const ndc = new THREE.Vector2();
  const raycaster = new THREE.Raycaster();
  const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const rayHit = new THREE.Vector3();
  let targetCursorStrength = 0;

  window.addEventListener(
    'pointermove',
    (e) => {
      mouse.x = (e.clientX / innerWidth - 0.5) * 2;
      mouse.y = (e.clientY / innerHeight - 0.5) * 2;
      ndc.set(mouse.x, -mouse.y);
      targetCursorStrength = 1.0;

      if (exploreMode && isDragging) {
        const dx = e.clientX - dragStartX;
        const dy = e.clientY - dragStartY;
        dragStartX = e.clientX;
        dragStartY = e.clientY;
        targetOrbitYaw -= dx * 0.0055;
        targetOrbitPitch = THREE.MathUtils.clamp(targetOrbitPitch - dy * 0.0038, -0.45, 0.58);
      }
    },
    { passive: true }
  );

  canvas.addEventListener('pointerdown', (e) => {
    if (exploreMode) {
      isDragging = true;
      dragStartX = e.clientX;
      dragStartY = e.clientY;
    }
    gustImpulse = 1.0;
  });

  window.addEventListener('pointerup', () => {
    isDragging = false;
  });

  window.addEventListener(
    'wheel',
    (e) => {
      if (!exploreMode) return;
      e.preventDefault();
      targetScrollT = THREE.MathUtils.clamp(targetScrollT + e.deltaY * 0.00045, 0, 1);
      syncWaypointFromT(targetScrollT);
    },
    { passive: false }
  );

  // ---- Resize Handling ----
  const handleResize = () => {
    const { w, h } = getSize();
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    refreshSectionAnchors();
  }
  window.addEventListener('resize', handleResize);

  // ---- Pre-allocated Scratch Objects (Zero Per-Frame GC Allocations) ----
  const curvePos = new THREE.Vector3();
  const curveLook = new THREE.Vector3();
  const lookDir = new THREE.Vector3();
  const rightVec = new THREE.Vector3();
  const targetCam = new THREE.Vector3();
  const targetLook = new THREE.Vector3();
  const currentLook = new THREE.Vector3(...WAYPOINTS[0].look);
  camera.position.set(...WAYPOINTS[0].pos);
  const upVec = new THREE.Vector3(0, 1, 0);

  const clock = new THREE.Clock();
  let prevNow = performance.now();
  let frameCounter = 0;
  let slowFrameCounter = 0;
  let fastFrameCounter = 0;
  let avgFrameMs = 16.67;
  let dprCooldownFrames = 0;
  let lastRecoveryFrame = -1000;
  let dprOscillations = 0;

  const frame = () => {
    const now = performance.now();
    const dtMs = now - prevNow;
    prevNow = now;
    const dt = Math.min(Math.max(dtMs * 0.001, 0.001), 0.05);
    frameCounter++;

    // Self-healing Adaptive DPR monitor (skips initial warmup frames & tab-switch spikes)
    if (frameCounter > 15 && dtMs < 150) {
      avgFrameMs = avgFrameMs * 0.9 + dtMs * 0.1;

      if (dprCooldownFrames > 0) {
        dprCooldownFrames--;
      }

      if (dtMs > 23 && currentDpr > 1.05) {
        slowFrameCounter++;
        fastFrameCounter = 0;
        if (slowFrameCounter > 24 && dprCooldownFrames === 0) {
          currentDpr = Math.max(1.0, +(currentDpr - 0.25).toFixed(2));
          renderer.setPixelRatio(currentDpr);
          slowFrameCounter = 0;
          if (frameCounter - lastRecoveryFrame < 360) {
            dprOscillations = Math.min(dprOscillations + 1, 4);
          } else {
            dprOscillations = 0;
          }
          dprCooldownFrames = 180 * Math.pow(2, dprOscillations);
        }
      } else {
        if (dtMs <= 21 && slowFrameCounter > 0) {
          slowFrameCounter = Math.max(0, slowFrameCounter - 1);
        }
        if (currentDpr < maxDpr && dprCooldownFrames === 0) {
          if (avgFrameMs <= 18.2 && dtMs <= 20.5) {
            fastFrameCounter++;
            if (fastFrameCounter >= 90) {
              const stepped = +(currentDpr + 0.25).toFixed(2);
              currentDpr = maxDpr - stepped < 0.15 ? maxDpr : Math.min(maxDpr, stepped);
              renderer.setPixelRatio(currentDpr);
              fastFrameCounter = 0;
              lastRecoveryFrame = frameCounter;
              dprCooldownFrames = 60;
            }
          } else if (dtMs > 21) {
            fastFrameCounter = Math.max(0, fastFrameCounter - 4);
          }
        }
      }
    }

    const t = clock.getElapsedTime();
    sharedGhibliUniforms.uTime.value = t;

    const dampCursor = 1 - Math.exp(-5.0 * dt);
    const dampHit = 1 - Math.exp(-15.0 * dt);
    const dampSpline = 1 - Math.exp(-4.5 * dt);
    const dampCam = 1 - Math.exp(-6.0 * dt);
    const dampOrbit = 1 - Math.exp(-5.5 * dt);

    // Update interactive cursor world raycast onto meadow plane
    sharedGhibliUniforms.uCursorStrength.value = THREE.MathUtils.lerp(
      sharedGhibliUniforms.uCursorStrength.value,
      targetCursorStrength,
      dampCursor
    );
    if (sharedGhibliUniforms.uCursorStrength.value > 0.02) {
      raycaster.setFromCamera(ndc, camera);
      if (raycaster.ray.intersectPlane(groundPlane, rayHit)) {
        sharedGhibliUniforms.uCursorWorld.value.lerp(rayHit, dampHit);
      }
    }
    gustImpulse = Math.max(0, gustImpulse * Math.exp(-3.6 * dt));
    sharedGhibliUniforms.uGustPulse.value = gustImpulse;

    // Smooth time-independent spline progression (uniform waypoint parameterization)
    smoothScrollT = THREE.MathUtils.lerp(smoothScrollT, targetScrollT, dampSpline);
    posCurve.getPoint(smoothScrollT, curvePos);
    lookCurve.getPoint(smoothScrollT, curveLook);

    orbitYaw = THREE.MathUtils.lerp(orbitYaw, targetOrbitYaw, dampOrbit);
    orbitPitch = THREE.MathUtils.lerp(orbitPitch, targetOrbitPitch, dampOrbit);

    lookDir.subVectors(curveLook, curvePos).normalize();
    rightVec.crossVectors(lookDir, upVec).normalize();

    const parallaxX = exploreMode ? 0 : mouse.x * 1.1;
    const parallaxY = exploreMode ? 0 : -mouse.y * 0.45;

    targetCam
      .copy(curvePos)
      .addScaledVector(rightVec, parallaxX)
      .addScaledVector(upVec, parallaxY + Math.sin(t * 0.5) * 0.04);

    targetLook.copy(curveLook);
    if (exploreMode) {
      lookDir.subVectors(curveLook, curvePos);
      // Pitch around horizontal rightVec BEFORE yaw around world upVec to prevent 90°/180° gimbal roll!
      lookDir.applyAxisAngle(rightVec, orbitPitch);
      lookDir.applyAxisAngle(upVec, orbitYaw);
      targetLook.copy(targetCam).add(lookDir);
    } else {
      targetLook.addScaledVector(rightVec, mouse.x * 0.55).addScaledVector(upVec, -mouse.y * 0.25);
    }

    camera.position.lerp(targetCam, dampCam);
    currentLook.lerp(targetLook, dampCam);
    camera.lookAt(currentLook);

    renderer.render(scene, camera);
    requestAnimationFrame(frame);
  }
  frame();
}
