import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader.js';
import { LightProbeGenerator } from 'three/examples/jsm/lights/LightProbeGenerator.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';

import {
  sharedGhibliUniforms,
  createGhibliMaterial,
  createSkyDomeMaterial,
  createSunbeamMaterial,
  createPondReflector,
} from './shaders/ghibliMaterials.js';
import { buildGhibliForest, buildGhibliGrass } from './scene/foliageBuilder.js';

const canvas = document.getElementById('scene');
const getSize = () => ({
  w: canvas.clientWidth || document.documentElement.clientWidth || innerWidth,
  h: canvas.clientHeight || document.documentElement.clientHeight || innerHeight,
});

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const initSize = getSize();
renderer.setSize(initSize.w, initSize.h, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.98;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(46, initSize.w / initSize.h, 0.1, 420);
const camBase = new THREE.Vector3(0, 3.2, 21.0);
const lookBase = new THREE.Vector3(0, 5.4, -4);
camera.position.copy(camBase);

// Warm golden-peach Ghibli valley mist + distance fog
scene.fog = new THREE.FogExp2(0xf2cb9c, 0.0085);

// ---- Sun & Ghibli Three-Point / Sky Lighting ----
const SKY_ROT_Y = 2.68;
// 3/4 golden-hour upper-left side-front sun so Torii, trunks & grass catch warm light
const sunPos = new THREE.Vector3(-24, 20.0, 9.0);
const sunDir = sunPos.clone().normalize();

const hemi = new THREE.HemisphereLight(0xa8cbff, 0x7ea16f, 0.92);
scene.add(hemi);

const sun = new THREE.DirectionalLight(0xffdfa8, 1.95);
sun.position.copy(sunPos);
sun.target.position.set(0, 0, -4);
scene.add(sun.target);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -36;
sun.shadow.camera.right = 36;
sun.shadow.camera.top = 32;
sun.shadow.camera.bottom = -24;
sun.shadow.camera.near = 2;
sun.shadow.camera.far = 85;
sun.shadow.bias = -0.0004;
sun.shadow.normalBias = 0.035;
scene.add(sun);

// ---- Terrain & Layered Distant Hills ----
const pondConfig = { x: 4.2, z: 1.8, rx: 8.6, rz: 4.8 };

const hill = (x, z) => {
  const d = Math.hypot(x, z - 2);
  const flat = THREE.MathUtils.smoothstep(d, 15, 42);
  const rolling =
    flat * (Math.sin(x * 0.065) * 2.6 + Math.cos(z * 0.055) * 2.9 + 3.8) +
    THREE.MathUtils.smoothstep(d, 46, 120) * (13.5 + Math.sin(x * 0.04 + 1.1) * 5.8 + Math.cos(z * 0.03) * 3.5);

  // Basin rises cleanly above pond level (y = 0.04) inside pd = 0.95 so shore meets grass naturally
  const pd = Math.hypot((x - pondConfig.x) / pondConfig.rx, (z - pondConfig.z) / pondConfig.rz);
  const basin = (1.0 - THREE.MathUtils.smoothstep(pd, 0.46, 0.95)) * 0.36;
  return rolling - basin;
};

const groundGeo = new THREE.PlaneGeometry(290, 290, 140, 140);
groundGeo.rotateX(-Math.PI / 2);
const posAttr = groundGeo.attributes.position;
const groundColors = new Float32Array(posAttr.count * 3);
const cMeadow = new THREE.Color(0x88c75e);
const cPath = new THREE.Color(0xcfb482);
const cSlope = new THREE.Color(0x639964);
const cTmp = new THREE.Color();

for (let i = 0; i < posAttr.count; i++) {
  const x = posAttr.getX(i);
  const z = posAttr.getZ(i);
  const y = hill(x, z);
  posAttr.setY(i, y);

  // Subtle warm mossy pathway leading through the Torii gate + cool distant slopes
  const pathDist = Math.abs(x + Math.sin(z * 0.14) * 1.1);
  const onPath = (1.0 - THREE.MathUtils.smoothstep(pathDist, 1.2, 4.2)) * (1.0 - THREE.MathUtils.smoothstep(Math.abs(z + 2), 14, 24));
  const distMix = THREE.MathUtils.smoothstep(Math.hypot(x, z), 24, 78);

  cTmp.copy(cMeadow).lerp(cPath, onPath * 0.55).lerp(cSlope, distMix * 0.72);
  groundColors[i * 3] = cTmp.r;
  groundColors[i * 3 + 1] = cTmp.g;
  groundColors[i * 3 + 2] = cTmp.b;
}
groundGeo.setAttribute('color', new THREE.BufferAttribute(groundColors, 3));
groundGeo.computeVertexNormals();

const groundMat = createGhibliMaterial({
  color: 0xffffff,
  vertexColors: true,
  warmTint: 0xffe9bd,
  shadowTint: 0x628082,
  rimColor: 0xffd796,
  rimStrength: 0.18,
  terminator: 0.40,
  softness: 0.16,
});
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.receiveShadow = true;
scene.add(ground);

// ---- Reflective Ghibli Pond ----
const pondGeo = new THREE.CircleGeometry(1, 56);
const pond = createPondReflector(pondGeo, sunDir);
pond.rotation.x = -Math.PI / 2;
pond.position.set(pondConfig.x, 0.04, pondConfig.z);
pond.scale.set(pondConfig.rx, pondConfig.rz, 1);
scene.add(pond);

// ---- Swaying Meadow Grass ----
const grass = buildGhibliGrass(hill, pondConfig);
scene.add(grass);

// ---- Diagonal Volumetric Sunbeams (low-compute additive quads) ----
const sunbeams = new THREE.Group();
const beamMat = createSunbeamMaterial();
const beamGeo = new THREE.PlaneGeometry(11.0, 42);
const beamConfigs = [
  [-15, 13.5, -13, -0.52, 0.18],
  [-7.5, 14.0, -11, -0.50, -0.08],
  [8.5, 13.0, -14, -0.52, 0.22],
  [14.0, 12.5, -6, -0.50, -0.15],
  [-18.5, 12.0, -4, -0.52, 0.28],
];
for (const [bx, by, bz, rz, ry] of beamConfigs) {
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.set(bx, by, bz);
  beam.rotation.set(0.14, ry, rz);
  sunbeams.add(beam);
}
scene.add(sunbeams);

// Skip heavy grass & additive sunbeams inside the planar pond reflection pass
const origPondBeforeRender = pond.onBeforeRender;
pond.onBeforeRender = function (r, s, c) {
  grass.visible = false;
  sunbeams.visible = false;
  origPondBeforeRender.call(this, r, s, c);
  grass.visible = true;
  sunbeams.visible = true;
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

// ---- Tree placements: hero Sakura framing + golden-green Ghibli background grove ----
const treeSpots = [
  [-11.5, -2.5, 14.8, 0.2, 'sakura'],
  [13.5, -4.5, 16.5, 2.1, 'sakura'],
  [-20.0, -13.0, 18.2, 4.0, 'sakura'],
  [23.0, -15.0, 17.6, 1.0, 'sakura'],
  [-7.5, -22.0, 20.5, 3.3, 'sakura'],
  [8.5, -24.5, 19.8, 5.1, 'sakura'],
  [-28.5, 2.5, 15.2, 2.6, 'sakura'],
  [29.5, 2.0, 15.4, 4.4, 'sakura'],
  // Midground/background warm golden-amber & sage grove (reference mood)
  [-17.5, -28.0, 17.0, 1.4, 'gold'],
  [19.0, -29.0, 18.2, 3.9, 'green'],
  [0.5, -35.0, 16.5, 2.5, 'amber'],
  [-31.0, -24.0, 19.2, 0.8, 'green'],
  [33.0, -21.0, 17.5, 4.8, 'amber'],
  [-24.0, -40.0, 21.0, 5.5, 'green'],
  [25.5, -42.0, 20.0, 1.9, 'gold'],
];

// ---- Load HDRI Sky, Leaf Cluster Texture, Sakura Tree & Torii Gate ----
const gltfLoader = new GLTFLoader();
const rgbeLoader = new RGBELoader();
const texLoader = new THREE.TextureLoader();

const loadGLTF = (url) => new Promise((res, rej) => gltfLoader.load(url, res, undefined, rej));
const loadHDR = (url) => new Promise((res, rej) => rgbeLoader.load(url, res, undefined, rej));
const loadTex = (url) => new Promise((res, rej) => texLoader.load(url, res, undefined, rej));

Promise.all([
  loadHDR('/sky_ghibli.hdr'),
  loadTex('/textures/leaf_cluster.png'),
  loadGLTF('/models/sakura_tree/scene.gltf'),
  loadGLTF('/models/torii.glb'),
])
  .then(async ([hdrTex, leafTex, tree, torii]) => {
    // 1. Setup HDRI Sky Dome (with soft horizon mist veil) + Spherical Harmonics LightProbe
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(220, 48, 24),
      createSkyDomeMaterial(hdrTex, sunDir)
    );
    sky.rotation.y = SKY_ROT_Y;

    const envScene = new THREE.Scene();
    envScene.add(sky);
    const cubeRT = new THREE.WebGLCubeRenderTarget(64, { type: THREE.HalfFloatType });
    const cubeCam = new THREE.CubeCamera(0.1, 300, cubeRT);
    cubeCam.update(renderer, envScene);

    const lightProbe = await LightProbeGenerator.fromCubeRenderTarget(renderer, cubeRT);
    lightProbe.intensity = 0.92;
    scene.add(lightProbe);
    cubeRT.dispose();

    // Move aligned sky dome into main scene
    scene.add(sky);

    // 2. Build painterly Ghibli forest (trunks + radial-normal instanced leaf puffs)
    leafTex.colorSpace = THREE.SRGBColorSpace;
    const forest = buildGhibliForest(tree, leafTex, hill, treeSpots);
    scene.add(forest);

    // 3. Style Torii Gate with warm/cool Ghibli toon shader & shadows
    torii.scene.traverse((o) => {
      if (!o.isMesh) return;
      const m = o.material;
      if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
      o.material = createGhibliMaterial({
        map: m.map || null,
        color: 0xffdcd2,
        warmTint: 0xffe8c8,
        shadowTint: 0x825e8c,
        rimColor: 0xffd28f,
        rimStrength: 0.50,
        terminator: 0.40,
        softness: 0.14,
      });
      o.castShadow = true;
      o.receiveShadow = true;
    });
    const gate = normalize(torii.scene, 7.2);
    gate.position.set(0, hill(0, -9), -9);
    scene.add(gate);

    document.getElementById('loader').classList.add('done');
  })
  .catch((err) => {
    console.error('Failed to load 3D scene assets:', err);
    document.getElementById('loader').classList.add('done');
  });

// ---- Drifting Sakura Petals + Glowing Golden Pollen Motes ----
const PET = 460;
const petalGeo = new THREE.PlaneGeometry(0.22, 0.16);
const petals = new THREE.InstancedMesh(
  petalGeo,
  new THREE.MeshBasicMaterial({ color: 0xffcadf, side: THREE.DoubleSide, fog: true }),
  PET
);
const pd = [];
for (let i = 0; i < PET; i++) {
  pd.push({
    x: (Math.random() - 0.5) * 58,
    y: Math.random() * 24,
    z: -16 + Math.random() * 34,
    s: 0.75 + Math.random() * 1.15,
    ph: Math.random() * 6.28,
    rs: 1 + Math.random() * 3,
  });
}
scene.add(petals);

// Soft glowing sun-motes (exceeds bloom threshold subtly for Ghibli halation)
const MOTES = 85;
const moteGeo = new THREE.OctahedronGeometry(0.055, 0);
const moteMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.85, 1.05), fog: false });
const motes = new THREE.InstancedMesh(moteGeo, moteMat, MOTES);
const md = [];
for (let i = 0; i < MOTES; i++) {
  md.push({
    x: (Math.random() - 0.5) * 34,
    y: 0.5 + Math.random() * 11,
    z: -16 + Math.random() * 28,
    ph: Math.random() * 6.28,
    sp: 0.35 + Math.random() * 0.55,
  });
}
scene.add(motes);

// ---- Post-Processing: MSAA RenderTarget + Soft Dreamy Bloom + ACES Output ----
const msaaTarget = new THREE.WebGLRenderTarget(initSize.w, initSize.h, {
  type: THREE.HalfFloatType,
  samples: Math.min(4, renderer.capabilities.maxSamples || 0),
});
const composer = new EffectComposer(renderer, msaaTarget);
composer.setPixelRatio(Math.min(devicePixelRatio, 2));
composer.setSize(initSize.w, initSize.h);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(new THREE.Vector2(initSize.w, initSize.h), 0.22, 0.7, 0.96);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// ---- Camera: mouse parallax + scroll dolly ----
const mouse = { x: 0, y: 0 };
addEventListener('pointermove', (e) => {
  mouse.x = (e.clientX / innerWidth - 0.5) * 2;
  mouse.y = (e.clientY / innerHeight - 0.5) * 2;
});
let scrollT = 0;
addEventListener('scroll', () => {
  scrollT = Math.min(scrollY / (innerHeight * 0.9), 1);
});

function handleResize() {
  const { w, h } = getSize();
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
}
addEventListener('resize', handleResize);

const dummy = new THREE.Object3D();
const look = lookBase.clone();
const targetCam = new THREE.Vector3();
const targetLook = new THREE.Vector3();
const clock = new THREE.Clock();

function frame() {
  const t = clock.getElapsedTime();
  sharedGhibliUniforms.uTime.value = t;

  // Drifting sakura petals
  for (let i = 0; i < PET; i++) {
    const p = pd[i];
    p.y -= 0.016 * p.s;
    p.x += Math.sin(t * 0.75 + p.ph) * 0.012 + 0.008;
    if (p.y < 0) {
      p.y = 22 + Math.random() * 4;
      p.x = (Math.random() - 0.5) * 58;
    }
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(t * p.rs * 0.4 + p.ph, t * p.rs * 0.3, p.ph);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    petals.setMatrixAt(i, dummy.matrix);
  }
  petals.instanceMatrix.needsUpdate = true;

  // Floating sunlit motes
  for (let i = 0; i < MOTES; i++) {
    const m = md[i];
    dummy.position.set(
      m.x + Math.sin(t * m.sp + m.ph) * 0.8,
      m.y + Math.cos(t * m.sp * 0.8 + m.ph) * 0.5,
      m.z + Math.sin(t * m.sp * 0.6 - m.ph) * 0.6
    );
    dummy.rotation.set(0, t + m.ph, 0);
    dummy.scale.setScalar(0.75 + 0.45 * Math.sin(t * 2.2 + m.ph));
    dummy.updateMatrix();
    motes.setMatrixAt(i, dummy.matrix);
  }
  motes.instanceMatrix.needsUpdate = true;

  // Smooth camera parallax + scroll dolly
  targetCam.set(
    camBase.x + mouse.x * 1.6,
    camBase.y + 3.4 * scrollT - mouse.y * 0.6,
    camBase.z - 13.5 * scrollT
  );
  targetLook.set(mouse.x * 0.75, lookBase.y + 2.2 * scrollT, lookBase.z);
  camera.position.lerp(targetCam, 0.05);
  look.lerp(targetLook, 0.05);
  camera.lookAt(look);

  composer.render();
  requestAnimationFrame(frame);
}
frame();
