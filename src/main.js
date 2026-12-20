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

// ---- WebGL Renderer Setup (Native MSAA, No Heavy Multi-Pass Composer) ----
const canvas = document.getElementById('scene');
const getSize = () => ({
  w: canvas.clientWidth || document.documentElement.clientWidth || innerWidth,
  h: canvas.clientHeight || document.documentElement.clientHeight || innerHeight,
});

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  stencil: false,
});

const nativeDpr = window.devicePixelRatio || 1;
const maxDpr = nativeDpr >= 1.75 ? 1.25 : Math.min(nativeDpr, 1.35);
let currentDpr = maxDpr;
renderer.setPixelRatio(currentDpr);
const initSize = getSize();
renderer.setSize(initSize.w, initSize.h, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
// Shadows are baked once after static assets load (huge frame-time win!)
renderer.shadowMap.autoUpdate = false;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, initSize.w / initSize.h, 0.15, 420);

// Subtle crisp Ghibli sky-horizon fog (starts far out, zero pink smog)
scene.fog = new THREE.Fog(0x9fd3f2, 72, 230);

// ---- Sun & Ghibli Three-Point / Sky Lighting ----
const SKY_ROT_Y = -0.35;
const sunPos = new THREE.Vector3(-22, 24.0, 6.0);
const sunDir = sunPos.clone().normalize();
sharedGhibliUniforms.uSunDir.value.copy(sunDir);

const hemi = new THREE.HemisphereLight(0xa4d6ff, 0x6ea166, 1.02);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffe6b8, 2.05);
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

const groundGeo = new THREE.PlaneGeometry(300, 300, 128, 128);
groundGeo.rotateX(-Math.PI / 2);
const posAttr = groundGeo.attributes.position;
const groundColors = new Float32Array(posAttr.count * 3);
const cMeadow = new THREE.Color(0x9be06c);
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
const pondGeo = new THREE.CircleGeometry(1, 52);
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

// ---- Japanese Shrine Environment Props (Lanterns, Boulders, Lily Pads, Pavilion) ----
const shrineEnv = buildShrineEnvironment(hill, pondConfig);
scene.add(shrineEnv);

// ---- Distant Layered Ghibli Mountain Silhouettes, Clouds & Birds ----
const atmosphere = buildDistantAtmosphere();
scene.add(atmosphere);

// ---- 100% GPU Falling Curved Sakura Petals & Sunlit Motes ----
const petals = buildSakuraPetals(540);
scene.add(petals);

const motes = buildSunMotes(90);
scene.add(motes);

// ---- Optimized Pond Reflection Pass (frustum check + 2-frame cadence + cull heavy props) ----
let pondFrame = 0;
let lastReflCamPos = new THREE.Vector3(999, 999, 999);
let lastReflCamQuat = new THREE.Quaternion();
const camFrustum = new THREE.Frustum();
const projScreenMatrix = new THREE.Matrix4();
const origPondBeforeRender = pond.onBeforeRender;

pond.onBeforeRender = function (r, s, c) {
  pondFrame++;
  projScreenMatrix.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
  camFrustum.setFromProjectionMatrix(projScreenMatrix);
  if (!camFrustum.intersectsSphere(pondSphere)) return;

  const camMoved =
    lastReflCamPos.distanceToSquared(c.position) > 0.002 ||
    Math.abs(lastReflCamQuat.dot(c.quaternion)) < 0.99995;
  if (!camMoved && pondFrame % 2 !== 0) return;

  lastReflCamPos.copy(c.position);
  lastReflCamQuat.copy(c.quaternion);

  grass.visible = false;
  petals.visible = false;
  motes.visible = false;
  atmosphere.visible = false;
  origPondBeforeRender.call(this, r, s, c);
  grass.visible = true;
  petals.visible = true;
  motes.visible = true;
  atmosphere.visible = true;
};

// ---- Helper to normalize Torii ----
function normalize(obj, height) {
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
  // Perimeter & back-shrine grove for rich 360° camera turns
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
      new THREE.SphereGeometry(240, 44, 24),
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
        color: 0xffdcd2,
        warmTint: 0xffe8c8,
        shadowTint: 0x7a5c94,
        rimColor: 0xffd28f,
        rimStrength: 0.48,
        terminator: 0.40,
        softness: 0.14,
      });
      o.castShadow = true;
      o.receiveShadow = true;
    });
    const gate = normalize(torii.scene, 7.2);
    gate.position.set(0, hill(0, -9), -9);
    scene.add(gate);

    // One-shot static shadow bake + shader warmup before dismissing loader
    renderer.shadowMap.needsUpdate = true;
    renderer.compile(scene, camera);

    document.getElementById('loader')?.classList.add('done');
  })
  .catch((err) => {
    console.error('Failed to load 3D scene assets:', err);
    document.getElementById('loader')?.classList.add('done');
  });

// ---- Awwwards 11-Waypoint 3D Camera Rail (Scroll + Nav + Explore Mode) ----
const WAYPOINTS = [
  { id: 'hero', label: '01 · Shrine Gate', pos: [0, 3.1, 21.5], look: [0, 4.5, -6.0] },
  { id: 'domains', label: '02 · Sakura Grove', pos: [-7.4, 2.8, 11.8], look: [-1.8, 4.2, -8.5] },
  { id: 'prizes', label: '03 · Mirror Pond', pos: [8.4, 2.0, 9.4], look: [1.8, 3.2, -6.5] },
  { id: 'guidelines', label: '04 · Through Gate', pos: [0.2, 2.8, -2.5], look: [0.0, 4.0, -18.0] },
  { id: 'timeline', label: '05 · Valley Ridge', pos: [-1.6, 3.7, -13.5], look: [3.2, 4.3, -27.5] },
  { id: 'faq', label: '06 · Ema Clearing', pos: [-10.2, 4.1, -16.5], look: [2.0, 3.4, -20.0] },
  { id: 'sponsors', label: '07 · Shrine Pavilion', pos: [1.8, 3.6, -18.0], look: [10.4, 3.1, -27.5] },
  { id: 'registration', label: '08 · North Turn', pos: [11.6, 3.7, -11.2], look: [-1.4, 4.3, -9.0] },
  { id: 'jury', label: '09 · Gate Reverse', pos: [4.2, 6.0, -26.0], look: [0.0, 3.2, -6.0] },
  { id: 'dashboard', label: '10 · Canopy Overlook', pos: [-12.5, 6.6, -6.5], look: [2.5, 3.2, -3.5] },
  { id: 'organizers', label: '11 · Valley Panorama', pos: [0.0, 8.2, 19.0], look: [0.0, 3.6, -10.0] },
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

// Build Right-Edge Waypoint Rail DOM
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

const wpButtons = Array.from(document.querySelectorAll('.wp-item'));
const navAnchors = Array.from(document.querySelectorAll('[data-nav-section]'));
let activeWaypointId = 'hero';

function setActiveWaypointUi(id) {
  if (id === activeWaypointId) return;
  activeWaypointId = id;
  wpButtons.forEach((b) => b.classList.toggle('is-active', b.dataset.wp === id));
  navAnchors.forEach((a) => a.classList.toggle('is-active', a.dataset.navSection === id));
}

function getNormalizedScrollT() {
  if (!sectionAnchors.length) return 0;
  const focusY = window.scrollY + window.innerHeight * 0.22;
  const firstTop = sectionAnchors[0].top;
  const lastTop = sectionAnchors[sectionAnchors.length - 1].top;
  if (focusY <= firstTop) return 0;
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

let targetScrollT = getNormalizedScrollT();
let smoothScrollT = targetScrollT;

function scrollToSectionId(id) {
  const target = document.getElementById(id);
  if (!target) return;
  target.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

document.addEventListener('click', (e) => {
  const wpBtn = e.target.closest('[data-wp]');
  if (wpBtn) {
    scrollToSectionId(wpBtn.dataset.wp);
    return;
  }
  const navLink = e.target.closest('[data-nav-section]');
  if (navLink) {
    e.preventDefault();
    if (exploreMode) setExploreMode(false);
    scrollToSectionId(navLink.dataset.navSection);
  }
});

window.addEventListener(
  'scroll',
  () => {
    if (!exploreMode) {
      targetScrollT = getNormalizedScrollT();
    }
  },
  { passive: true }
);

// ---- Interactive Explore 3D Mode + Pointer Breeze Raycasting ----
let exploreMode = false;
let isDragging = false;
let dragStartX = 0;
let dragStartY = 0;
let orbitYaw = 0;
let orbitPitch = 0;
let targetOrbitYaw = 0;
let targetOrbitPitch = 0;
let exploreZoom = 0;
let targetExploreZoom = 0;

const exploreToggleBtn = document.getElementById('explore-toggle');
const heroExploreBtn = document.getElementById('hero-explore-btn');
const exploreExitBtn = document.getElementById('explore-exit');
const exploreHud = document.getElementById('explore-hud');

function setExploreMode(enabled) {
  exploreMode = Boolean(enabled);
  document.documentElement.classList.toggle('explore-3d', exploreMode);
  if (exploreToggleBtn) exploreToggleBtn.setAttribute('aria-pressed', String(exploreMode));
  if (exploreHud) exploreHud.hidden = !exploreMode;
  if (!exploreMode) {
    targetOrbitYaw = 0;
    targetOrbitPitch = 0;
    targetExploreZoom = 0;
    targetScrollT = getNormalizedScrollT();
  }
}

exploreToggleBtn?.addEventListener('click', () => setExploreMode(!exploreMode));
heroExploreBtn?.addEventListener('click', () => setExploreMode(true));
exploreExitBtn?.addEventListener('click', () => setExploreMode(false));

window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && exploreMode) setExploreMode(false);
});

const mouse = { x: 0, y: 0 };
const ndc = new THREE.Vector2();
const raycaster = new THREE.Raycaster();
const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const rayHit = new THREE.Vector3();
let targetCursorStrength = 0;
let gustImpulse = 0;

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
  },
  { passive: false }
);

// Public integration handle for pages / external inspection
window.__GENESIS_3D__ = {
  focusSection: (id) => scrollToSectionId(id),
  setExploreMode,
  triggerPetalGust: () => { gustImpulse = 1.0; },
  getState: () => ({ activeWaypointId, smoothScrollT, exploreMode, currentDpr }),
};

// ---- Resize Handling ----
function handleResize() {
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
let slowFrameCounter = 0;
let fastFrameCounter = 0;

function frame() {
  const now = performance.now();
  const dtMs = now - prevNow;
  prevNow = now;

  // Self-healing Adaptive DPR monitor (keeps 60fps smooth on weaker GPUs)
  if (dtMs < 150) {
    if (dtMs > 22 && currentDpr > 1.05) {
      slowFrameCounter++;
      fastFrameCounter = 0;
      if (slowFrameCounter > 24) {
        currentDpr = Math.max(1.0, +(currentDpr - 0.25).toFixed(2));
        renderer.setPixelRatio(currentDpr);
        slowFrameCounter = 0;
      }
    } else if (dtMs < 12 && currentDpr < maxDpr) {
      fastFrameCounter++;
      slowFrameCounter = 0;
      if (fastFrameCounter > 90) {
        currentDpr = maxDpr;
        renderer.setPixelRatio(currentDpr);
        fastFrameCounter = 0;
      }
    }
  }

  const t = clock.getElapsedTime();
  sharedGhibliUniforms.uTime.value = t;

  // Update interactive cursor world raycast onto meadow plane
  sharedGhibliUniforms.uCursorStrength.value = THREE.MathUtils.lerp(
    sharedGhibliUniforms.uCursorStrength.value,
    targetCursorStrength,
    0.08
  );
  if (sharedGhibliUniforms.uCursorStrength.value > 0.02) {
    raycaster.setFromCamera(ndc, camera);
    if (raycaster.ray.intersectPlane(groundPlane, rayHit)) {
      sharedGhibliUniforms.uCursorWorld.value.lerp(rayHit, 0.25);
    }
  }
  gustImpulse = Math.max(0, gustImpulse * 0.94);
  sharedGhibliUniforms.uGustPulse.value = gustImpulse;

  // Smooth inertial spline progression
  smoothScrollT = THREE.MathUtils.lerp(smoothScrollT, targetScrollT, 0.065);
  posCurve.getPointAt(smoothScrollT, curvePos);
  lookCurve.getPointAt(smoothScrollT, curveLook);

  // Parallax + Explore 3D orbit offset
  orbitYaw = THREE.MathUtils.lerp(orbitYaw, targetOrbitYaw, 0.08);
  orbitPitch = THREE.MathUtils.lerp(orbitPitch, targetOrbitPitch, 0.08);
  exploreZoom = THREE.MathUtils.lerp(exploreZoom, targetExploreZoom, 0.08);

  lookDir.subVectors(curveLook, curvePos).normalize();
  rightVec.crossVectors(lookDir, upVec).normalize();

  const parallaxX = exploreMode ? 0 : mouse.x * 1.15;
  const parallaxY = exploreMode ? 0 : -mouse.y * 0.48;

  targetCam
    .copy(curvePos)
    .addScaledVector(rightVec, parallaxX)
    .addScaledVector(upVec, parallaxY + Math.sin(t * 0.5) * 0.06);

  targetLook.copy(curveLook);
  if (exploreMode) {
    lookDir.subVectors(curveLook, curvePos);
    lookDir.applyAxisAngle(upVec, orbitYaw);
    lookDir.applyAxisAngle(rightVec, orbitPitch);
    targetLook.copy(targetCam).add(lookDir);
  } else {
    targetLook.addScaledVector(rightVec, mouse.x * 0.6).addScaledVector(upVec, -mouse.y * 0.28);
  }

  camera.position.lerp(targetCam, 0.09);
  currentLook.lerp(targetLook, 0.09);
  camera.lookAt(currentLook);

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
frame();
