import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const canvas = document.getElementById('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, 0.1, 400);
const camBase = new THREE.Vector3(0, 3.2, 18);
const lookBase = new THREE.Vector3(0, 8.6, 0);
camera.position.copy(camBase);

// ---- Sky (painted HDRI sky pack, baked to JPG) ----
const skyTex = new THREE.TextureLoader().load('/sky.jpg');
skyTex.colorSpace = THREE.SRGBColorSpace;
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(200, 48, 24),
  new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
);
sky.rotation.y = 1.4;
scene.add(sky);
scene.fog = new THREE.Fog(0xcfe9ff, 38, 120);

// ---- Cartoon lighting ----
scene.add(new THREE.HemisphereLight(0xdff2ff, 0x6fae6a, 1.4));
const sun = new THREE.DirectionalLight(0xfff1d6, 2.6);
sun.position.set(-12, 22, 14);
scene.add(sun);

// 4-step toon ramp
const ramp = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255, 150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]), 4, 1, THREE.RGBAFormat);
ramp.minFilter = ramp.magFilter = THREE.NearestFilter;
ramp.needsUpdate = true;
const toon = (color) => new THREE.MeshToonMaterial({ color, gradientMap: ramp });

function toonify(root, { alphaTest = 0 } = {}) {
  root.traverse((o) => {
    if (!o.isMesh) return;
    const m = o.material;
    const leafy = m.transparent || (m.name || '').toLowerCase().includes('leaves');
    const t = new THREE.MeshToonMaterial({
      map: m.map || null,
      color: m.map ? 0xffffff : m.color,
      gradientMap: ramp,
      side: leafy ? THREE.DoubleSide : THREE.FrontSide,
      alphaTest: leafy ? 0.45 : alphaTest,
    });
    if (m.map) m.map.colorSpace = THREE.SRGBColorSpace;
    o.material = t;
  });
}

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

// ---- Terrain ----
const groundGeo = new THREE.PlaneGeometry(260, 260, 120, 120);
groundGeo.rotateX(-Math.PI / 2);
const hill = (x, z) => {
  const d = Math.hypot(x, z - 2);
  const flat = THREE.MathUtils.smoothstep(d, 14, 40);
  return flat * (Math.sin(x * 0.07) * 2.2 + Math.cos(z * 0.06) * 2.6 + 3.2);
};
const pos = groundGeo.attributes.position;
for (let i = 0; i < pos.count; i++) pos.setY(i, hill(pos.getX(i), pos.getZ(i)));
groundGeo.computeVertexNormals();
const ground = new THREE.Mesh(groundGeo, toon(0x7fcf6e));
scene.add(ground);

// Pond
const pond = new THREE.Mesh(new THREE.CircleGeometry(8, 48), new THREE.MeshBasicMaterial({ color: 0x8fe3ff, transparent: true, opacity: 0.85 }));
pond.rotation.x = -Math.PI / 2;
pond.position.set(5.5, 0.06, 7.5);
pond.scale.set(1.35, 1, 0.6);
scene.add(pond);

// Grass tufts (instanced cartoon blades)
const bladeGeo = new THREE.ConeGeometry(0.08, 0.7, 4);
bladeGeo.translate(0, 0.35, 0);
const grass = new THREE.InstancedMesh(bladeGeo, toon(0x59b857), 6000);
const dummy = new THREE.Object3D();
for (let i = 0; i < grass.count; i++) {
  const x = (Math.random() - 0.5) * 70;
  const z = (Math.random() - 0.3) * 50;
  if (Math.hypot((x - 5.5) / 1.35, (z - 7.5) / 0.6) < 8.4) { dummy.scale.setScalar(0); }
  else { dummy.scale.set(1, 0.6 + Math.random() * 1.4, 1); }
  dummy.position.set(x, hill(x, z), z);
  dummy.rotation.set((Math.random() - 0.5) * 0.4, Math.random() * 6, (Math.random() - 0.5) * 0.4);
  dummy.updateMatrix();
  grass.setMatrixAt(i, dummy.matrix);
}
scene.add(grass);

// ---- Models ----
const loader = new GLTFLoader();
const load = (url) => new Promise((res, rej) => loader.load(url, res, undefined, rej));

const treeSpots = [
  [-12, -3, 15, 0.2], [13, -5, 17, 2.1], [-22, -14, 19, 4.0], [24, -16, 18, 1.0],
  [-6, -22, 21, 3.3], [8, -26, 20, 5.1], [-30, 2, 16, 2.6], [31, 0, 15, 4.4],
];

Promise.all([load('/models/sakura_tree/scene.gltf'), load('/models/torii.glb')]).then(([tree, torii]) => {
  const treeRoot = tree.scene;
  toonify(treeRoot);
  const base = normalize(treeRoot, 1);
  for (const [x, z, h, r] of treeSpots) {
    const t = base.clone(true);
    t.scale.setScalar(h);
    t.position.set(x, hill(x, z), z);
    t.rotation.y = r;
    scene.add(t);
  }

  toonify(torii.scene);
  const gate = normalize(torii.scene, 7.5);
  gate.position.set(0, 0, -9);
  scene.add(gate);

  document.getElementById('loader').classList.add('done');
});

// ---- Falling sakura petals ----
const PET = 520;
const petalGeo = new THREE.PlaneGeometry(0.22, 0.16);
const petals = new THREE.InstancedMesh(petalGeo, new THREE.MeshBasicMaterial({ color: 0xffb7d5, side: THREE.DoubleSide, fog: false }), PET);
const pd = [];
for (let i = 0; i < PET; i++) {
  pd.push({
    x: (Math.random() - 0.5) * 60, y: Math.random() * 26, z: -10 + Math.random() * 34,
    s: 0.8 + Math.random() * 1.2, ph: Math.random() * 6.28, rs: 1 + Math.random() * 3,
  });
}
scene.add(petals);

// ---- Camera: mouse parallax + scroll dolly ----
const mouse = { x: 0, y: 0 };
addEventListener('pointermove', (e) => {
  mouse.x = (e.clientX / innerWidth - 0.5) * 2;
  mouse.y = (e.clientY / innerHeight - 0.5) * 2;
});
let scrollT = 0;
addEventListener('scroll', () => { scrollT = Math.min(scrollY / (innerHeight * 0.9), 1); });
addEventListener('resize', () => {
  renderer.setSize(innerWidth, innerHeight);
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
});

const look = lookBase.clone();
const clock = new THREE.Clock();
function frame() {
  const t = clock.getElapsedTime();

  // petals
  for (let i = 0; i < PET; i++) {
    const p = pd[i];
    p.y -= 0.018 * p.s;
    p.x += Math.sin(t * 0.7 + p.ph) * 0.012 + 0.006;
    if (p.y < 0) { p.y = 24 + Math.random() * 4; p.x = (Math.random() - 0.5) * 60; }
    dummy.position.set(p.x, p.y, p.z);
    dummy.rotation.set(t * p.rs * 0.4 + p.ph, t * p.rs * 0.3, p.ph);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    petals.setMatrixAt(i, dummy.matrix);
  }
  petals.instanceMatrix.needsUpdate = true;

  // camera
  const tx = camBase.x + mouse.x * 1.8;
  const ty = camBase.y + 4.5 * scrollT - mouse.y * 0.8;
  const tz = camBase.z - 13 * scrollT;
  camera.position.lerp(new THREE.Vector3(tx, ty, tz), 0.05);
  look.lerp(new THREE.Vector3(mouse.x * 0.8, lookBase.y + 3 * scrollT, 0), 0.05);
  camera.lookAt(look);

  renderer.render(scene, camera);
  requestAnimationFrame(frame);
}
frame();
