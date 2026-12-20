import * as THREE from 'three';
import {
  createGhibliMaterial,
  createSakuraPetalMaterial,
  createSunMoteMaterial,
  createCloudWispMaterial,
  createBirdMaterial,
  createMountainMaterial,
} from '../shaders/ghibliMaterials.js';

/**
 * Crossed two-quad leaf cluster geometry (4 triangles) so foliage puffs
 * never look flat or vanish edge-on from any camera angle.
 */
function createCrossedLeafGeometry() {
  const p1 = new THREE.PlaneGeometry(1, 1);
  const p2 = new THREE.PlaneGeometry(1, 1);
  p2.rotateY(Math.PI * 0.42);
  p2.rotateX(0.28);

  const g = new THREE.BufferGeometry();
  const pos1 = p1.attributes.position.array;
  const pos2 = p2.attributes.position.array;
  const nrm1 = p1.attributes.normal.array;
  const nrm2 = p2.attributes.normal.array;
  const uv1 = p1.attributes.uv.array;
  const uv2 = p2.attributes.uv.array;
  const idx1 = p1.index.array;
  const idx2 = p2.index.array;

  const positions = new Float32Array(pos1.length + pos2.length);
  positions.set(pos1, 0);
  positions.set(pos2, pos1.length);

  const normals = new Float32Array(nrm1.length + nrm2.length);
  normals.set(nrm1, 0);
  normals.set(nrm2, nrm1.length);

  const uvs = new Float32Array(uv1.length + uv2.length);
  uvs.set(uv1, 0);
  uvs.set(uv2, uv1.length);

  const vOffset = pos1.length / 3;
  const indices = new Uint16Array(idx1.length + idx2.length);
  indices.set(idx1, 0);
  for (let i = 0; i < idx2.length; i++) indices[idx1.length + i] = idx2[i] + vOffset;

  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normals, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  g.setIndex(new THREE.BufferAttribute(indices, 1));
  return g;
}

/**
 * 3-blade sculpted Ghibli grass clump geometry (15 triangles total per clump).
 * Each blade is tapered & arched naturally so meadows look dense and organic
 * from every camera angle with zero alpha-discard overdraw.
 */
function createGrassClumpGeometry() {
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  const rootCol = new THREE.Color(0x3a6940);
  const midCol = new THREE.Color(0x6fb04c);
  const tipCol = new THREE.Color(0xd5ee74);
  const tmpCol = new THREE.Color();

  const blades = [
    { ox: 0.0, oz: 0.0, yaw: 0.0, h: 0.78, w: 0.068, curve: 0.22 },
    { ox: -0.08, oz: 0.05, yaw: 1.72, h: 0.64, w: 0.062, curve: 0.20 },
    { ox: 0.08, oz: -0.04, yaw: 3.45, h: 0.60, w: 0.058, curve: 0.19 },
    { ox: -0.03, oz: -0.08, yaw: 5.12, h: 0.52, w: 0.056, curve: 0.18 },
  ];

  const segs = 3;
  let vBase = 0;

  for (const b of blades) {
    const cy = Math.cos(b.yaw);
    const sy = Math.sin(b.yaw);

    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const hw = b.w * (1.0 - t * 0.88);
      const y = t * b.h;
      const bend = t * t * b.curve;

      if (t < 0.5) tmpCol.lerpColors(rootCol, midCol, t * 2.0);
      else tmpCol.lerpColors(midCol, tipCol, (t - 0.5) * 2.0);

      // Left and right edge vertices rotated by blade yaw
      for (const side of [-1, 1]) {
        const lx = side * hw;
        const lz = bend;
        const rx = lx * cy + lz * sy + b.ox;
        const rz = -lx * sy + lz * cy + b.oz;
        positions.push(rx, y, rz);
        normals.push(sy * 0.25, 0.92, cy * 0.25);
        colors.push(tmpCol.r, tmpCol.g, tmpCol.b);
      }
    }

    for (let i = 0; i < segs; i++) {
      const a = vBase + i * 2;
      const p = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, p, c, p, d, c);
    }
    vBase += (segs + 1) * 2;
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  return g;
}

/**
 * Sculpted 3D curved cherry-blossom petal geometry (not a flat paper rectangle!).
 * Includes tapered stem, wide belly, iconic notched tip, and longitudinal/lateral cupping.
 */
function createSakuraPetalGeometry() {
  const cols = 2;
  const rows = 3;
  const positions = [];
  const uvs = [];
  const indices = [];

  for (let r = 0; r <= rows; r++) {
    const v = r / rows; // 0 = stem base, 1 = notched petal tip
    // Organic sakura petal width envelope
    const envelope = Math.sin(Math.pow(v, 0.68) * Math.PI) * 0.14;
    // Longitudinal graceful arch
    const archZ = Math.sin(v * Math.PI) * 0.042;
    for (let c = 0; c <= cols; c++) {
      const u = c / cols; // 0, 0.5, 1
      const sx = (u - 0.5) * 2.0; // -1..1
      const x = sx * envelope;
      // Heart-like V-notch indentation at center tip
      const notch = v > 0.72 ? (1.0 - Math.abs(sx)) * (v - 0.72) * 0.18 : 0.0;
      const y = (v - 0.5) * 0.24 - notch;
      // Lateral cup + subtle tip curl
      const cupZ = archZ + sx * sx * 0.022;

      positions.push(x, y, cupZ);
      uvs.push(u, v);
    }
  }

  const stride = cols + 1;
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = r * stride + c;
      const b = a + 1;
      const d = a + stride;
      const e = d + 1;
      indices.push(a, b, d, b, e, d);
    }
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

const PALETTES = {
  sakura: [new THREE.Color(0xb85886), new THREE.Color(0xf296bc), new THREE.Color(0xffd6e6)],
  gold: [new THREE.Color(0xa6582c), new THREE.Color(0xe6a145), new THREE.Color(0xffd98a)],
  amber: [new THREE.Color(0x8f4337), new THREE.Color(0xd6733c), new THREE.Color(0xf7bd74)],
  green: [new THREE.Color(0x3f6e54), new THREE.Color(0x7ab052), new THREE.Color(0xc2d468)],
};

function samplePalette(type, t) {
  const [low, mid, high] = PALETTES[type] || PALETTES.sakura;
  const c = new THREE.Color();
  if (t < 0.52) c.lerpColors(low, mid, t / 0.52);
  else c.lerpColors(mid, high, (t - 0.52) / 0.48);
  return c;
}

/**
 * Extracts clean bark trunk + branch-tip leaf coordinates from sakura_tree/scene.gltf
 * and builds painterly Ghibli trunks + single InstancedMesh canopy.
 */
export function buildGhibliForest(treeGltf, leafTex, hillFn, treeSpots) {
  const root = treeGltf.scene;
  root.updateMatrixWorld(true);

  const barkMeshes = [];
  const rawLeafCenters = [];

  root.traverse((o) => {
    if (!o.isMesh) return;
    const name = (o.name || '').toLowerCase();
    const matName = (o.material?.name || '').toLowerCase();

    if (name.includes('box002') || name.includes('sandals') || matName.includes('46') || matName.includes('0.001')) {
      o.visible = false;
      return;
    }

    if (name.includes('leaves') || matName.includes('leaves') || o.material?.transparent) {
      const box = new THREE.Box3().setFromObject(o);
      if (!box.isEmpty()) rawLeafCenters.push(box.getCenter(new THREE.Vector3()));
      o.visible = false;
      return;
    }

    const origMap = o.material?.map || null;
    if (origMap) origMap.colorSpace = THREE.SRGBColorSpace;
    o.material = createGhibliMaterial({
      map: origMap,
      color: 0xd4afa0,
      warmTint: 0xffe6c9,
      shadowTint: 0x7b6a96,
      rimColor: 0xffd399,
      rimStrength: 0.36,
      terminator: 0.40,
      softness: 0.16,
      textureMix: 0.42,
    });
    o.castShadow = true;
    o.receiveShadow = true;
    barkMeshes.push(o);
  });

  const treeBox = new THREE.Box3();
  for (const m of barkMeshes) treeBox.expandByObject(m);
  for (const p of rawLeafCenters) treeBox.expandByPoint(p);

  const size = treeBox.getSize(new THREE.Vector3());
  const center = treeBox.getCenter(new THREE.Vector3());
  const normScale = 1.0 / size.y;
  const minY = treeBox.min.y;

  const trunkProto = new THREE.Group();
  root.scale.multiplyScalar(normScale);
  root.position.set(-center.x * normScale, -minY * normScale, -center.z * normScale);
  trunkProto.add(root);

  const normLeaves = rawLeafCenters.map(
    (p) => new THREE.Vector3((p.x - center.x) * normScale, (p.y - minY) * normScale, (p.z - center.z) * normScale)
  );

  const step = Math.max(1, Math.floor(normLeaves.length / 320));
  const sampledLeaves = [];
  for (let i = 0; i < normLeaves.length; i += step) sampledLeaves.push(normLeaves[i]);

  const subPuffs = [];
  const mainCanopyCenter = new THREE.Vector3(0, 0.68, 0);
  const octBuckets = Array.from({ length: 8 }, () => ({ sum: new THREE.Vector3(), count: 0 }));
  for (const p of sampledLeaves) {
    const idx = (p.x >= 0 ? 1 : 0) | (p.y >= 0.72 ? 2 : 0) | (p.z >= 0 ? 4 : 0);
    octBuckets[idx].sum.add(p);
    octBuckets[idx].count++;
  }
  for (const b of octBuckets) {
    if (b.count > 0) subPuffs.push(b.sum.divideScalar(b.count));
  }
  if (subPuffs.length === 0) subPuffs.push(mainCanopyCenter.clone());

  const leafPuffLocal = sampledLeaves.map((p) => {
    let best = subPuffs[0];
    let bestD = Infinity;
    for (const sp of subPuffs) {
      const d = p.distanceToSquared(sp);
      if (d < bestD) {
        bestD = d;
        best = sp;
      }
    }
    return best.clone().lerp(mainCanopyCenter, 0.28);
  });

  const forestGroup = new THREE.Group();
  const totalInstances = treeSpots.length * sampledLeaves.length;

  const leafGeo = createCrossedLeafGeometry();
  const puffAttr = new Float32Array(totalInstances * 3);
  const leafMat = createGhibliMaterial({
    map: leafTex,
    color: 0xffffff,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    warmTint: 0xffebd1,
    shadowTint: 0x7e72ab,
    rimColor: 0xffd9a1,
    rimStrength: 0.38,
    translucency: 0.45,
    backlitColor: 0xffcfa6,
    terminator: 0.44,
    softness: 0.14,
    windStrength: 0.85,
    isFoliage: true,
  });

  const foliageMesh = new THREE.InstancedMesh(leafGeo, leafMat, totalInstances);
  foliageMesh.castShadow = true;
  foliageMesh.receiveShadow = false;
  foliageMesh.customDepthMaterial = new THREE.MeshDepthMaterial({
    depthPacking: THREE.RGBADepthPacking,
    map: leafTex,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
  });

  const dummy = new THREE.Object3D();
  const worldPos = new THREE.Vector3();
  const worldPuff = new THREE.Vector3();
  const treeMatrix = new THREE.Matrix4();
  const treeQuat = new THREE.Quaternion();
  const treePos = new THREE.Vector3();
  const treeScale = new THREE.Vector3();
  const upAxis = new THREE.Vector3(0, 1, 0);

  let instIdx = 0;
  for (const [x, z, h, rotY, paletteType = 'sakura'] of treeSpots) {
    const y = hillFn(x, z);
    const trunk = trunkProto.clone(true);
    trunk.scale.setScalar(h);
    trunk.position.set(x, y, z);
    trunk.rotation.y = rotY;
    forestGroup.add(trunk);

    treePos.set(x, y, z);
    treeQuat.setFromAxisAngle(upAxis, rotY);
    treeScale.setScalar(h);
    treeMatrix.compose(treePos, treeQuat, treeScale);

    for (let j = 0; j < sampledLeaves.length; j++) {
      const lp = sampledLeaves[j];
      worldPos.copy(lp).applyMatrix4(treeMatrix);
      worldPuff.copy(leafPuffLocal[j]).applyMatrix4(treeMatrix);

      const cardSize = h * (0.175 + (j % 5) * 0.016);
      dummy.position.copy(worldPos);
      dummy.rotation.set(
        ((j * 1.37) % 1.2) - 0.6,
        rotY + j * 2.39996,
        ((j * 0.83) % 0.9) - 0.45
      );
      dummy.scale.setScalar(cardSize);
      dummy.updateMatrix();

      foliageMesh.setMatrixAt(instIdx, dummy.matrix);
      puffAttr[instIdx * 3] = worldPuff.x;
      puffAttr[instIdx * 3 + 1] = worldPuff.y;
      puffAttr[instIdx * 3 + 2] = worldPuff.z;

      const relY = THREE.MathUtils.clamp((lp.y - 0.42) / 0.56, 0, 1);
      const jitter = ((j % 7) - 3) * 0.025;
      foliageMesh.setColorAt(instIdx, samplePalette(paletteType, THREE.MathUtils.clamp(relY + jitter, 0, 1)));

      instIdx++;
    }
  }

  leafGeo.setAttribute('aPuffCenter', new THREE.InstancedBufferAttribute(puffAttr, 3));
  foliageMesh.instanceMatrix.needsUpdate = true;
  if (foliageMesh.instanceColor) foliageMesh.instanceColor.needsUpdate = true;
  forestGroup.add(foliageMesh);

  return forestGroup;
}

/**
 * Builds dense, chunked, frustum-culled 3D Ghibli meadow grass clumps (~21,600 sculpted blades)
 * + delicate meadow wildflowers, seamlessly matching the painted ground texture below.
 */
export function buildGhibliGrass(hillFn, pondConfig) {
  const grassGroup = new THREE.Group();
  const clumpGeo = createGrassClumpGeometry();

  const grassMat = createGhibliMaterial({
    color: 0xffffff,
    vertexColors: true,
    side: THREE.DoubleSide,
    warmTint: 0xfff3d0,
    shadowTint: 0x5c8478,
    rimColor: 0xffe8a8,
    rimStrength: 0.30,
    translucency: 0.72,
    backlitColor: 0xffe69c,
    terminator: 0.38,
    softness: 0.16,
    windStrength: 1.0,
    isGrass: true,
  });

  // Spatial 4x4 grid bounds concentrated tightly across the visible shrine meadow
  const minX = -34;
  const maxX = 34;
  const minZ = -35;
  const maxZ = 25;
  const cols = 4;
  const rows = 4;
  const buckets = Array.from({ length: cols * rows }, () => []);

  const targetClumps = 9200;
  let attempts = 0;
  while (buckets.reduce((s, b) => s + b.length, 0) < targetClumps && attempts < targetClumps * 3) {
    attempts++;
    const x = minX + Math.random() * (maxX - minX);
    const z = minZ + Math.random() * (maxZ - minZ);

    const pd = Math.hypot((x - pondConfig.x) / pondConfig.rx, (z - pondConfig.z) / pondConfig.rz);
    if (pd < 1.05) continue;
    if (Math.abs(x) < 3.6 && Math.abs(z + 9) < 1.8) continue;
    // Exclude grass under Shrine Pavilion deck & Ema Wish Rack
    if (x > 6.2 && x < 14.6 && z > -31.5 && z < -23.5) continue;
    if (x > -10.6 && x < -6.2 && z > -23.2 && z < -19.8) continue;

    // Leave the center of the winding sandstone path lightly sparse, dense along edges
    const pathCurve = Math.sin(z * 0.13) * 1.25;
    const pathDist = Math.abs(x + pathCurve);
    if (z > -38 && z < 24 && pathDist < 1.45 && Math.random() < 0.88) continue;

    const shoreBoost = pd < 1.38 ? 1.22 : 1.0;
    const cx = Math.min(cols - 1, Math.max(0, Math.floor(((x - minX) / (maxX - minX)) * cols)));
    const cz = Math.min(rows - 1, Math.max(0, Math.floor(((z - minZ) / (maxZ - minZ)) * rows)));
    buckets[cz * cols + cx].push({ x, z, shoreBoost });
  }

  const dummy = new THREE.Object3D();
  const cWarm = new THREE.Color(0xe6f299);
  const cLush = new THREE.Color(0xaed976);
  const cSage = new THREE.Color(0x88c46c);
  const cCol = new THREE.Color();

  for (const list of buckets) {
    if (!list.length) continue;
    const chunk = new THREE.InstancedMesh(clumpGeo, grassMat, list.length);
    chunk.receiveShadow = true;

    for (let i = 0; i < list.length; i++) {
      const { x, z, shoreBoost } = list[i];
      const y = hillFn(x, z) - 0.03;
      const hScale = (0.58 + Math.random() * 0.95) * shoreBoost;
      const wScale = 0.85 + Math.random() * 0.55;

      dummy.position.set(x, y, z);
      dummy.rotation.set((Math.random() - 0.5) * 0.22, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.22);
      dummy.scale.set(wScale, hScale, wScale);
      dummy.updateMatrix();
      chunk.setMatrixAt(i, dummy.matrix);

      const mix = Math.random();
      if (mix < 0.35) cCol.lerpColors(cSage, cLush, mix / 0.35);
      else cCol.lerpColors(cLush, cWarm, (mix - 0.35) / 0.65);
      chunk.setColorAt(i, cCol);
    }

    chunk.instanceMatrix.needsUpdate = true;
    if (chunk.instanceColor) chunk.instanceColor.needsUpdate = true;
    chunk.computeBoundingBox();
    chunk.computeBoundingSphere();
    if (chunk.boundingBox) chunk.boundingBox.expandByScalar(1.2);
    if (chunk.boundingSphere) chunk.boundingSphere.radius += 1.2;
    grassGroup.add(chunk);
  }

  // Meadow wildflowers & clover blossoms nestled in grass
  const flowerGeo = new THREE.OctahedronGeometry(0.085, 0);
  flowerGeo.scale(1.1, 0.45, 1.1);
  flowerGeo.translate(0, 0.34, 0);
  const flowerMat = createGhibliMaterial({
    color: 0xffffff,
    warmTint: 0xfffbe6,
    shadowTint: 0x9aaec9,
    rimStrength: 0.2,
    terminator: 0.35,
    windStrength: 0.8,
    isGrass: true,
  });
  const FLOWER_COUNT = 460;
  const flowers = new THREE.InstancedMesh(flowerGeo, flowerMat, FLOWER_COUNT);
  const fWhite = new THREE.Color(0xfffaf0);
  const fButter = new THREE.Color(0xffe778);
  const fPink = new THREE.Color(0xffcadf);
  let placedFlowers = 0;
  let fTries = 0;
  while (placedFlowers < FLOWER_COUNT && fTries < FLOWER_COUNT * 4) {
    fTries++;
    const x = (Math.random() - 0.5) * 62;
    const z = -34 + Math.random() * 54;
    const pd = Math.hypot((x - pondConfig.x) / pondConfig.rx, (z - pondConfig.z) / pondConfig.rz);
    if (pd < 1.08) continue;
    const pathCurve = Math.sin(z * 0.13) * 1.25;
    if (Math.abs(x + pathCurve) < 1.8) continue;

    dummy.position.set(x, hillFn(x, z), z);
    dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
    dummy.scale.setScalar(0.75 + Math.random() * 0.7);
    dummy.updateMatrix();
    flowers.setMatrixAt(placedFlowers, dummy.matrix);
    const r = Math.random();
    flowers.setColorAt(placedFlowers, r < 0.45 ? fWhite : r < 0.8 ? fButter : fPink);
    placedFlowers++;
  }
  flowers.count = placedFlowers;
  flowers.instanceMatrix.needsUpdate = true;
  if (flowers.instanceColor) flowers.instanceColor.needsUpdate = true;
  grassGroup.add(flowers);

  return grassGroup;
}

/**
 * 100% GPU-driven sculpted 3D falling sakura petals (curved notched cherry-blossom geometry).
 */
export function buildSakuraPetals(count = 540) {
  const geo = createSakuraPetalGeometry();
  const mat = createSakuraPetalMaterial();

  const origins = new Float32Array(count * 3);
  const params = new Float32Array(count * 4);
  const spins = new Float32Array(count * 3);
  const tints = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    origins[i * 3] = (Math.random() - 0.5) * 68;
    origins[i * 3 + 1] = Math.random() * 23;
    origins[i * 3 + 2] = -36 + Math.random() * 62;

    params[i * 4] = Math.random() * Math.PI * 2;
    params[i * 4 + 1] = 0.72 + Math.random() * 0.92;
    params[i * 4 + 2] = 0.45 + Math.random() * 1.15;
    params[i * 4 + 3] = 0.85 + Math.random() * 1.15;

    spins[i * 3] = (Math.random() - 0.5) * 2.2;
    spins[i * 3 + 1] = (Math.random() - 0.5) * 2.4;
    spins[i * 3 + 2] = (Math.random() - 0.5) * 1.8;

    tints[i] = Math.random();
  }

  geo.setAttribute('aOrigin', new THREE.InstancedBufferAttribute(origins, 3));
  geo.setAttribute('aParams', new THREE.InstancedBufferAttribute(params, 4));
  geo.setAttribute('aSpin', new THREE.InstancedBufferAttribute(spins, 3));
  geo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 1));

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * 100% GPU-driven glowing golden sunlit pollen motes.
 */
export function buildSunMotes(count = 90) {
  const geo = new THREE.PlaneGeometry(0.18, 0.18);
  const mat = createSunMoteMaterial();

  const origins = new Float32Array(count * 3);
  const data = new Float32Array(count * 3);

  for (let i = 0; i < count; i++) {
    origins[i * 3] = (Math.random() - 0.5) * 44;
    origins[i * 3 + 1] = 0.7 + Math.random() * 10.5;
    origins[i * 3 + 2] = -32 + Math.random() * 52;

    data[i * 3] = Math.random() * Math.PI * 2;
    data[i * 3 + 1] = 0.35 + Math.random() * 0.55;
    data[i * 3 + 2] = 0.7 + Math.random() * 1.1;
  }

  geo.setAttribute('aOrigin', new THREE.InstancedBufferAttribute(origins, 3));
  geo.setAttribute('aMoteData', new THREE.InstancedBufferAttribute(data, 3));

  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * Low-compute Ghibli atmospheric distant elements:
 *  - Two layered blue-teal distant mountain ridge rings (aerial perspective)
 *  - Slow-drifting painted cumulus cloud wisps
 *  - Soaring wing-flapping swallows high in the sky
 */
export function buildDistantAtmosphere() {
  const group = new THREE.Group();

  // Layered distant mountain rings with smooth atmospheric Ghibli haze gradient
  const makeRidgeRing = (radius, heightBase, amp, segs, baseHex, peakHex, seed) => {
    const pos = [];
    const idx = [];
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const x = Math.cos(a) * radius;
      const z = Math.sin(a) * radius;
      const peak =
        heightBase +
        Math.sin(a * 5 + seed) * amp * 0.55 +
        Math.cos(a * 9 - seed * 1.7) * amp * 0.32 +
        Math.sin(a * 17 + seed * 0.5) * amp * 0.16;
      pos.push(x, -4, z, x, Math.max(2, peak), z);
    }
    for (let i = 0; i < segs; i++) {
      const k = i * 2;
      idx.push(k, k + 2, k + 1, k + 2, k + 3, k + 1);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    const mat = createMountainMaterial(baseHex, peakHex, 0xa8dff8);
    return new THREE.Mesh(geo, mat);
  };

  group.add(makeRidgeRing(142, 16, 10, 96, 0x5f94bd, 0x7ab4db, 0.7));
  group.add(makeRidgeRing(182, 24, 13, 96, 0x82b8de, 0xa6d8f5, 2.3));

  // Drifting painted cumulus cloud wisps behind ridges
  const CLOUD_COUNT = 22;
  const cGeo = new THREE.PlaneGeometry(1, 1);
  const cOrigins = new Float32Array(CLOUD_COUNT * 3);
  const cData = new Float32Array(CLOUD_COUNT * 3);
  for (let i = 0; i < CLOUD_COUNT; i++) {
    cOrigins[i * 3] = (Math.random() - 0.5) * 260;
    cOrigins[i * 3 + 1] = 24 + Math.random() * 24;
    cOrigins[i * 3 + 2] = -95 - Math.random() * 55;

    cData[i * 3] = 22 + Math.random() * 26;
    cData[i * 3 + 1] = 9 + Math.random() * 11;
    cData[i * 3 + 2] = 0.25 + Math.random() * 0.45;
  }
  cGeo.setAttribute('aOrigin', new THREE.InstancedBufferAttribute(cOrigins, 3));
  cGeo.setAttribute('aCloudData', new THREE.InstancedBufferAttribute(cData, 3));
  const clouds = new THREE.InstancedMesh(cGeo, createCloudWispMaterial(), CLOUD_COUNT);
  clouds.frustumCulled = false;
  group.add(clouds);

  // Soaring Ghibli sky birds (V-wing silhouette)
  const birdGeo = new THREE.BufferGeometry();
  birdGeo.setAttribute(
    'position',
    new THREE.Float32BufferAttribute([
      0, 0, 0.22,
      -0.42, 0.04, -0.14,
      0, 0, -0.05,
      0, 0, 0.22,
      0, 0, -0.05,
      0.42, 0.04, -0.14,
    ], 3)
  );
  const BIRD_COUNT = 14;
  const flights = new Float32Array(BIRD_COUNT * 4);
  for (let i = 0; i < BIRD_COUNT; i++) {
    flights[i * 4] = 24 + Math.random() * 34;
    flights[i * 4 + 1] = 20 + Math.random() * 14;
    flights[i * 4 + 2] = 0.06 + Math.random() * 0.05;
    flights[i * 4 + 3] = Math.random() * Math.PI * 2;
  }
  birdGeo.setAttribute('aFlight', new THREE.InstancedBufferAttribute(flights, 4));
  const birds = new THREE.InstancedMesh(birdGeo, createBirdMaterial(), BIRD_COUNT);
  birds.frustumCulled = false;
  group.add(birds);

  return group;
}

/**
 * Low-poly Ghibli shrine landmarks & natural pond/path details so turning the camera
 * 360° around the valley reveals rich Japanese shrine storytelling at every section.
 */
export function buildShrineEnvironment(hillFn, pondConfig) {
  const env = new THREE.Group();

  const stoneMat = createGhibliMaterial({
    color: 0xaab5ba,
    warmTint: 0xfff0d6,
    shadowTint: 0x5c6d8e,
    rimColor: 0xffe4b3,
    rimStrength: 0.34,
    terminator: 0.42,
    softness: 0.14,
  });

  const mossStoneMat = createGhibliMaterial({
    color: 0x7a967c,
    warmTint: 0xeeffd6,
    shadowTint: 0x4f687a,
    rimColor: 0xdff5ab,
    rimStrength: 0.3,
    terminator: 0.42,
    softness: 0.16,
  });

  const woodMat = createGhibliMaterial({
    color: 0x9e533e,
    warmTint: 0xffe2be,
    shadowTint: 0x624d78,
    rimColor: 0xffd092,
    rimStrength: 0.36,
    terminator: 0.4,
    softness: 0.14,
  });

  const roofMat = createGhibliMaterial({
    color: 0x3b4d63,
    warmTint: 0xd8ebff,
    shadowTint: 0x2f3b5e,
    rimColor: 0xffdb9c,
    rimStrength: 0.42,
    terminator: 0.4,
    softness: 0.12,
  });

  const lanternGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffe09c,
  });

  // ---- 1. Winding Shrine Stepping Stones ----
  const stepGeo = new THREE.CylinderGeometry(0.62, 0.72, 0.16, 7);
  const stepSpots = [];
  for (let z = 17.5; z >= -32.0; z -= 2.35) {
    const curveX = -Math.sin(z * 0.13) * 1.25 + (Math.sin(z * 1.7) * 0.25);
    stepSpots.push([curveX, z, 0.75 + (Math.abs(Math.sin(z)) * 0.45), z * 0.9]);
  }
  const stepMesh = new THREE.InstancedMesh(stepGeo, stoneMat, stepSpots.length);
  stepMesh.receiveShadow = true;
  const dummy = new THREE.Object3D();
  stepSpots.forEach(([x, z, s, ry], idx) => {
    dummy.position.set(x, hillFn(x, z) + 0.03, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.set(s * 1.25, 1, s * 0.92);
    dummy.updateMatrix();
    stepMesh.setMatrixAt(idx, dummy.matrix);
  });
  stepMesh.instanceMatrix.needsUpdate = true;
  env.add(stepMesh);

  // ---- 2. Mossy Stylized Pond Shoreline & Meadow Boulders ----
  const rockGeo = new THREE.DodecahedronGeometry(0.85, 1);
  // Slightly flatten & organicize boulder vertices once
  const rPos = rockGeo.attributes.position;
  for (let i = 0; i < rPos.count; i++) {
    const vx = rPos.getX(i);
    const vy = rPos.getY(i);
    const vz = rPos.getZ(i);
    const n = 1 + 0.16 * Math.sin(vx * 3.1 + vz * 2.4);
    rPos.setXYZ(i, vx * n, vy * 0.68 * n, vz * n);
  }
  rockGeo.computeVertexNormals();

  const rockCoords = [
    [pondConfig.x - pondConfig.rx * 0.96, pondConfig.z + 0.9, 0.95],
    [pondConfig.x - pondConfig.rx * 0.85, pondConfig.z + 2.5, 0.65],
    [pondConfig.x + pondConfig.rx * 0.88, pondConfig.z - 1.4, 1.1],
    [pondConfig.x + pondConfig.rx * 0.72, pondConfig.z + 2.9, 0.8],
    [pondConfig.x - 1.5, pondConfig.z - pondConfig.rz * 0.94, 0.75],
    [-4.8, -8.5, 1.25],
    [4.9, -9.4, 1.15],
    [-12.8, -4.0, 1.3],
    [14.2, -6.2, 1.15],
    [-8.4, -20.5, 1.4],
    [10.8, -22.0, 1.2],
  ];
  const rockMesh = new THREE.InstancedMesh(rockGeo, mossStoneMat, rockCoords.length);
  rockMesh.castShadow = true;
  rockMesh.receiveShadow = true;
  rockCoords.forEach(([x, z, s], idx) => {
    dummy.position.set(x, hillFn(x, z) + 0.15 * s, z);
    dummy.rotation.set(idx * 0.4, idx * 1.35, 0);
    dummy.scale.set(s * 1.2, s * 0.85, s);
    dummy.updateMatrix();
    rockMesh.setMatrixAt(idx, dummy.matrix);
  });
  rockMesh.instanceMatrix.needsUpdate = true;
  env.add(rockMesh);

  // ---- 3. Pond Water Lily Pads & Pink Lotus Blooms ----
  const padGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.03, 14, 1, false, 0.25, Math.PI * 1.82);
  const padMat = createGhibliMaterial({
    color: 0x5ca458,
    warmTint: 0xe6ffba,
    shadowTint: 0x3b6c5c,
    rimStrength: 0.22,
    terminator: 0.38,
  });
  const padSpots = [
    [pondConfig.x - 2.6, pondConfig.z + 1.4, 1.05, 0.6],
    [pondConfig.x - 1.9, pondConfig.z + 2.0, 0.78, 2.2],
    [pondConfig.x + 2.8, pondConfig.z + 0.5, 1.15, 4.1],
    [pondConfig.x + 3.5, pondConfig.z + 1.3, 0.82, 1.2],
    [pondConfig.x + 1.1, pondConfig.z - 2.1, 0.96, 3.4],
    [pondConfig.x - 4.4, pondConfig.z - 0.8, 0.88, 5.0],
  ];
  const padMesh = new THREE.InstancedMesh(padGeo, padMat, padSpots.length);
  const lotusGeo = new THREE.ConeGeometry(0.16, 0.2, 6);
  lotusGeo.rotateX(Math.PI);
  const lotusMat = createGhibliMaterial({
    color: 0xffb3cf,
    warmTint: 0xfff0f6,
    shadowTint: 0xb86694,
    rimStrength: 0.45,
  });
  const lotusMesh = new THREE.InstancedMesh(lotusGeo, lotusMat, 3);

  padSpots.forEach(([x, z, s, ry], i) => {
    dummy.position.set(x, 0.065, z);
    dummy.rotation.set(0, ry, 0);
    dummy.scale.setScalar(s);
    dummy.updateMatrix();
    padMesh.setMatrixAt(i, dummy.matrix);
    if (i < 3) {
      dummy.position.set(x + 0.04, 0.14, z);
      dummy.rotation.set(0, ry + 0.5, 0);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      lotusMesh.setMatrixAt(i, dummy.matrix);
    }
  });
  padMesh.instanceMatrix.needsUpdate = true;
  lotusMesh.instanceMatrix.needsUpdate = true;
  env.add(padMesh, lotusMesh);

  // ---- 4. Japanese Stone Lanterns (Tōrō) ----
  const buildLantern = (x, z) => {
    const g = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.28, 6), stoneMat);
    base.position.y = 0.14;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.18, 1.05, 6), stoneMat);
    post.position.y = 0.8;
    const platform = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.24, 0.2, 6), stoneMat);
    platform.position.y = 1.4;
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), lanternGlowMat);
    box.position.y = 1.66;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(0.62, 0.38, 6), stoneMat);
    roof.position.y = 2.02;
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.11, 6, 5), stoneMat);
    finial.position.y = 2.24;

    [base, post, platform, roof, finial].forEach((m) => {
      m.castShadow = true;
      m.receiveShadow = true;
    });
    g.add(base, post, platform, box, roof, finial);
    g.position.set(x, hillFn(x, z), z);
    return g;
  };

  const lanternPositions = [
    [-3.1, -4.8],
    [3.1, -4.8],
    [-3.2, -14.2],
    [3.2, -14.2],
    [5.8, -24.5],
  ];
  for (const [lx, lz] of lanternPositions) env.add(buildLantern(lx, lz));

  // ---- 5. Serene Ghibli Shrine Pavilion (clear sunlit terrace behind Torii) ----
  const pavilion = new THREE.Group();
  const px = 10.4;
  const pz = -27.5;
  const py = hillFn(px, pz);

  const deck = new THREE.Mesh(new THREE.BoxGeometry(6.2, 0.45, 5.2), stoneMat);
  deck.position.y = 0.22;
  deck.receiveShadow = true;
  deck.castShadow = true;
  pavilion.add(deck);

  const floor = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.22, 4.5), woodMat);
  floor.position.y = 0.54;
  floor.receiveShadow = true;
  pavilion.add(floor);

  const pillarGeo = new THREE.CylinderGeometry(0.15, 0.17, 3.1, 8);
  for (const ox of [-2.2, 2.2]) {
    for (const oz of [-1.7, 1.7]) {
      const col = new THREE.Mesh(pillarGeo, woodMat);
      col.position.set(ox, 2.1, oz);
      col.castShadow = true;
      col.receiveShadow = true;
      pavilion.add(col);
    }
  }

  const roofLower = new THREE.Mesh(new THREE.ConeGeometry(4.6, 1.5, 4), roofMat);
  roofLower.rotation.y = Math.PI / 4;
  roofLower.position.y = 4.25;
  roofLower.castShadow = true;
  pavilion.add(roofLower);

  const roofUpper = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.15, 4), roofMat);
  roofUpper.rotation.y = Math.PI / 4;
  roofUpper.position.y = 5.15;
  roofUpper.castShadow = true;
  pavilion.add(roofUpper);

  const shrineLantern = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 6), lanternGlowMat);
  shrineLantern.position.set(0, 2.85, 0);
  pavilion.add(shrineLantern);

  pavilion.position.set(px, py, pz);
  pavilion.rotation.y = -0.58;
  env.add(pavilion);

  // ---- 6. Ema Wooden Wish Plaque Stand (left shrine grove) ----
  const ema = new THREE.Group();
  const ex = -8.4;
  const ez = -21.5;
  const ey = hillFn(ex, ez);
  const ePost1 = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.6, 7), woodMat);
  ePost1.position.set(-1.3, 1.3, 0);
  const ePost2 = ePost1.clone();
  ePost2.position.set(1.3, 1.3, 0);
  const eRoof = new THREE.Mesh(new THREE.BoxGeometry(3.3, 0.2, 0.9), roofMat);
  eRoof.position.set(0, 2.65, 0);
  const eBoard = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.1, 0.12), woodMat);
  eBoard.position.set(0, 1.65, 0);
  [ePost1, ePost2, eRoof, eBoard].forEach((m) => { m.castShadow = true; m.receiveShadow = true; });
  ema.add(ePost1, ePost2, eRoof, eBoard);
  ema.position.set(ex, ey, ez);
  ema.rotation.y = 0.55;
  env.add(ema);

  return env;
}
