import * as THREE from 'three';
import {
  createGhibliMaterial,
  createShogunateWaterMaterial,
  createMountainMaterial,
  createSunbeamMaterial,
  createSakuraPetalMaterial,
  createCloudWispMaterial,
  createBirdMaterial,
} from '../shaders/ghibliMaterials.js';

/**
 * Splits a huge map-spanning indexed mesh into tight X/Z spatial chunks sharing the
 * same vertex attributes (zero extra vertex RAM). Each chunk gets an exact tight
 * bounding sphere + frustumCulled = true so Three.js automatically culls everything
 * BEHIND the camera and outside the LEFT/RIGHT view cone — while NEVER clipping the
 * majestic front vista!
 *
 * Optionally attaches a 50%-thinned distance LOD (>55m) for dense tiny foliage blades.
 */
function splitMeshForFrustumCulling(mesh, gridX, gridZ, { withFoliageLod = false, lodDist = 55 } = {}) {
  const geo = mesh.geometry;
  const pos = geo.attributes.position;
  if (!pos || !geo.index) return null;

  geo.computeBoundingBox();
  const bb = geo.boundingBox;
  if (!bb) return null;

  const sizeX = Math.max(0.001, bb.max.x - bb.min.x);
  const sizeZ = Math.max(0.001, bb.max.z - bb.min.z);
  const idxArr = geo.index.array;
  const buckets = Array.from({ length: gridX * gridZ }, () => []);

  for (let i = 0; i < idxArr.length; i += 3) {
    const a = idxArr[i];
    const b = idxArr[i + 1];
    const c = idxArr[i + 2];
    const cx = (pos.getX(a) + pos.getX(b) + pos.getX(c)) / 3;
    const cz = (pos.getZ(a) + pos.getZ(b) + pos.getZ(c)) / 3;
    const gx = Math.min(gridX - 1, Math.max(0, Math.floor(((cx - bb.min.x) / sizeX) * gridX)));
    const gz = Math.min(gridZ - 1, Math.max(0, Math.floor(((cz - bb.min.z) / sizeZ) * gridZ)));
    buckets[gz * gridX + gx].push(a, b, c);
  }

  const group = new THREE.Group();
  group.name = `${mesh.name}_chunks`;
  group.position.copy(mesh.position);
  group.rotation.copy(mesh.rotation);
  group.scale.copy(mesh.scale);

  const IndexArrayCtor = pos.count > 65535 ? Uint32Array : Uint16Array;

  for (let cell = 0; cell < buckets.length; cell++) {
    const triList = buckets[cell];
    if (triList.length === 0) continue;

    // Build tight chunk geometry sharing the original attribute buffers
    const chunkGeo = new THREE.BufferGeometry();
    for (const [attrName, attr] of Object.entries(geo.attributes)) {
      chunkGeo.setAttribute(attrName, attr);
    }
    chunkGeo.setIndex(new THREE.BufferAttribute(new IndexArrayCtor(triList), 1));

    // Compute exact tight bounding box & sphere over ONLY the vertices referenced by this chunk
    const cBox = new THREE.Box3();
    const tmpV = new THREE.Vector3();
    for (let i = 0; i < triList.length; i++) {
      tmpV.fromBufferAttribute(pos, triList[i]);
      cBox.expandByPoint(tmpV);
    }
    chunkGeo.boundingBox = cBox;
    chunkGeo.boundingSphere = cBox.getBoundingSphere(new THREE.Sphere());

    const chunkMesh = new THREE.Mesh(chunkGeo, mesh.material);
    chunkMesh.name = `${mesh.name}_c${cell}`;
    chunkMesh.castShadow = mesh.castShadow;
    chunkMesh.receiveShadow = mesh.receiveShadow;
    chunkMesh.frustumCulled = true;

    if (withFoliageLod && triList.length >= 180) {
      // Lightweight 50% blade-stride LOD beyond 55m (never hides foliage, just halves distant micro-blade tris)
      const lodList = [];
      for (let i = 0; i < triList.length; i += 6) {
        lodList.push(triList[i], triList[i + 1], triList[i + 2]);
      }
      const lodGeo = new THREE.BufferGeometry();
      for (const [attrName, attr] of Object.entries(geo.attributes)) {
        lodGeo.setAttribute(attrName, attr);
      }
      lodGeo.setIndex(new THREE.BufferAttribute(new IndexArrayCtor(lodList), 1));
      lodGeo.boundingBox = cBox.clone();
      lodGeo.boundingSphere = chunkGeo.boundingSphere.clone();

      const lodMesh = new THREE.Mesh(lodGeo, mesh.material);
      lodMesh.castShadow = false;
      lodMesh.receiveShadow = mesh.receiveShadow;
      lodMesh.frustumCulled = true;

      const lod = new THREE.LOD();
      lod.addLevel(chunkMesh, 0);
      lod.addLevel(lodMesh, lodDist);
      group.add(lod);
    } else {
      group.add(chunkMesh);
    }
  }

  return group;
}

/**
 * Applies tailored Ghibli stylized toon materials to all 20 meshes of the
 * Japanese Shogunate Castle GLB map, preserving crisp textures while adding
 * warm/cool stepped toon lighting, brushstroke terminators, rim highlights,
 * backlit sakura foliage, animated stylized moat water, and spatial chunking
 * for accurate behind-camera & side-cone frustum culling.
 */
export function styleShogunateCastle(gltfScene, sunDir, { isMobile = false } = {}) {
  let waterNormalTex = null;
  const meshesToSplit = [];

  gltfScene.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const name = (o.name || '').toLowerCase();
    const srcMat = o.material;
    const map = srcMat.map || null;
    if (map) {
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = isMobile ? 1 : 4;
    }

    // Ensure accurate bounding sphere for Three.js frustum culling (behind camera & left/right sides)
    o.frustumCulled = true;

    // mesh_11: surrounding moat / ocean water
    if (name === 'mesh_11') {
      waterNormalTex = srcMat.normalMap || null;
      o.material = createShogunateWaterMaterial(sunDir, waterNormalTex);
      // Expand water plane cleanly to the distant horizon mountains
      o.scale.set(3.0, 1.0, 3.0);
      o.receiveShadow = false;
      o.castShadow = false;
      o.frustumCulled = false; // Horizon ocean spans entire view
      return;
    }

    // mesh_01: Sakura tree foliage canopies (alphaTest cutout avoids transparent sorting overdraw)
    if (name === 'mesh_1') {
      o.material = createGhibliMaterial({
        map,
        color: 0xffe4ee,
        alphaTest: 0.42,
        side: THREE.DoubleSide,
        warmTint: 0xfff0e6,
        shadowTint: 0x9b669e,
        rimColor: 0xffe0eb,
        rimStrength: 0.56,
        translucency: 0.48,
        backlitColor: 0xffb8d4,
        terminator: 0.34,
        softness: 0.22,
        windStrength: 0.34,
      });
      o.castShadow = true;
      o.receiveShadow = false;
      meshesToSplit.push({ mesh: o, gx: 3, gz: 2, withFoliageLod: false });
      return;
    }

    // mesh_19: Courtyard ground foliage & grass tufts (cutout + spatial chunks + 55m LOD)
    if (name === 'mesh_19') {
      o.material = createGhibliMaterial({
        map,
        color: 0xdff2b2,
        alphaTest: 0.38,
        side: THREE.DoubleSide,
        warmTint: 0xf7ffca,
        shadowTint: 0x56826c,
        rimColor: 0xeaff9e,
        rimStrength: 0.34,
        translucency: 0.36,
        backlitColor: 0xd9ff8c,
        terminator: 0.36,
        softness: 0.20,
        windStrength: 0.38,
      });
      o.castShadow = false;
      o.receiveShadow = !isMobile;
      meshesToSplit.push({ mesh: o, gx: 2, gz: 2, withFoliageLod: true });
      return;
    }

    // mesh_05: Golden rice stalks in front fields (28.7k tris -> split so culled once behind camera!)
    if (name === 'mesh_5') {
      o.material = createGhibliMaterial({
        color: 0xe6cf58,
        side: THREE.DoubleSide,
        warmTint: 0xfff4b0,
        shadowTint: 0x7b804e,
        rimColor: 0xfff0a3,
        rimStrength: 0.38,
        translucency: 0.30,
        backlitColor: 0xffe985,
        terminator: 0.38,
        softness: 0.18,
        windStrength: 0.36,
      });
      o.castShadow = false;
      o.receiveShadow = !isMobile;
      meshesToSplit.push({ mesh: o, gx: 3, gz: 2, withFoliageLod: true });
      return;
    }

    // mesh_03: Flat courtyard ground plane
    if (name === 'mesh_3') {
      o.material = createGhibliMaterial({
        map,
        color: 0xf4f8e8,
        warmTint: 0xfff6dc,
        shadowTint: 0x67838a,
        rimColor: 0xffe8b0,
        rimStrength: 0.14,
        terminator: 0.40,
        softness: 0.16,
      });
      o.castShadow = false;
      o.receiveShadow = true;
      return;
    }

    // mesh_18: Entrance Torii gate + front bridge/walls
    if (name === 'mesh_18') {
      o.material = createGhibliMaterial({
        map,
        color: 0xffece8,
        warmTint: 0xfff0d4,
        shadowTint: 0x746394,
        rimColor: 0xffd996,
        rimStrength: 0.44,
        terminator: 0.38,
        softness: 0.14,
        texFloor: 0.08,
      });
      o.castShadow = true;
      o.receiveShadow = true;
      return;
    }

    // Castle main keep, elevated hall, pagodas & roofs (lift dark tiles slightly for Ghibli clarity)
    const isCastleArch =
      name === 'mesh_8' ||
      name === 'mesh_10' ||
      name === 'mesh_12' ||
      name === 'mesh_13' ||
      name === 'mesh_14' ||
      name === 'mesh_15' ||
      name === 'mesh_16' ||
      name === 'mesh_17';

    if (isCastleArch) {
      o.material = createGhibliMaterial({
        map,
        color: 0xffffff,
        warmTint: 0xfff2d6,
        shadowTint: 0x6c6e9e,
        rimColor: 0xffe09e,
        rimStrength: 0.52,
        terminator: 0.37,
        softness: 0.14,
        texFloor: 0.10,
      });
      o.castShadow = true;
      o.receiveShadow = true;
      if (name === 'mesh_14') {
        // Left & right wing roofs combined -> split left/right so off-angle side is frustum-culled
        meshesToSplit.push({ mesh: o, gx: 2, gz: 1, withFoliageLod: false });
      }
      return;
    }

    // Stone walls, trunks, village storehouses, props
    o.material = createGhibliMaterial({
      map,
      color: 0xfbf8f2,
      warmTint: 0xfff2d8,
      shadowTint: 0x6a7199,
      rimColor: 0xffdf9e,
      rimStrength: 0.32,
      terminator: 0.40,
      softness: 0.14,
      texFloor: 0.06,
    });
    o.castShadow = true;
    o.receiveShadow = true;
    if (name === 'mesh_0' || name === 'mesh_7') {
      // Map-wide tree trunks & courtyard walls -> split into 2x2 spatial cells
      meshesToSplit.push({ mesh: o, gx: 2, gz: 2, withFoliageLod: false });
    }
  });

  // Perform spatial splitting after traversal so parent hierarchies stay clean
  const lodDist = isMobile ? 28 : 55;
  for (const { mesh, gx, gz, withFoliageLod } of meshesToSplit) {
    const parent = mesh.parent;
    if (!parent) continue;
    const chunkGroup = splitMeshForFrustumCulling(mesh, gx, gz, { withFoliageLod, lodDist });
    if (chunkGroup) {
      parent.add(chunkGroup);
      parent.remove(mesh);
    }
  }

  return gltfScene;
}

/**
 * 3 layered Ghibli distant mountain ridge rings surrounding the Shogunate ocean horizon.
 */
export function buildHorizonMountains({ isMobile = false } = {}) {
  const group = new THREE.Group();
  const rings = [
    { radius: 175, baseH: -5, peakH: 38, baseCol: 0x5c8fb8, peakCol: 0x8bbde0, seed: 1.2 },
    { radius: 225, baseH: -4, peakH: 54, baseCol: 0x76a8cf, peakCol: 0xa6d2ed, seed: 2.9 },
    { radius: 278, baseH: -2, peakH: 72, baseCol: 0x95c3e0, peakCol: 0xc2e4f7, seed: 4.7 },
  ];

  for (const ring of rings) {
    const segs = isMobile ? 48 : 120;
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];

    for (let i = 0; i <= segs; i++) {
      const u = i / segs;
      const a = u * Math.PI * 2;
      const ridge =
        Math.sin(a * 4.0 + ring.seed) * 0.38 +
        Math.sin(a * 9.0 - ring.seed * 1.6) * 0.24 +
        Math.cos(a * 17.0 + ring.seed * 2.1) * 0.11 +
        0.55;
      const h = ring.baseH + Math.max(0.15, ridge) * ring.peakH;
      const x = Math.cos(a) * ring.radius;
      const z = 24 + Math.sin(a) * ring.radius;
      const nx = -Math.cos(a);
      const nz = -Math.sin(a);

      positions.push(x, ring.baseH - 8, z, x, h, z);
      normals.push(nx, 0.25, nz, nx, 0.55, nz);
      uvs.push(u, 0, u, 1);
    }

    for (let i = 0; i < segs; i++) {
      const b = i * 2;
      indices.push(b, b + 2, b + 1, b + 1, b + 2, b + 3);
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
    geo.setIndex(indices);

    const mesh = new THREE.Mesh(geo, createMountainMaterial(ring.baseCol, ring.peakCol));
    mesh.frustumCulled = false;
    group.add(mesh);
  }
  return group;
}

/**
 * Subtle warm diagonal Ghibli sunbeams slanting across the Shogunate courtyards.
 */
export function buildSunbeams() {
  const group = new THREE.Group();
  const mat = createSunbeamMaterial();
  const geo = new THREE.PlaneGeometry(18, 62);
  const specs = [
    [-26, 28, 42, -0.45, 0.22],
    [16, 26, 48, -0.42, -0.18],
    [-12, 34, 16, -0.44, 0.15],
    [22, 36, 12, -0.40, -0.25],
    [2, 42, -4, -0.42, 0.08],
  ];
  for (const [x, y, z, rz, ry] of specs) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.rotation.set(0.12, ry, rz);
    group.add(m);
  }
  return group;
}

/**
 * 100% GPU-animated S-cupped drifting sakura petals across the entire Shogunate Castle island.
 */
export function buildShogunatePetals(count = 360, { isMobile = false } = {}) {
  const baseGeo = new THREE.PlaneGeometry(0.46, 0.34, isMobile ? 2 : 4, isMobile ? 2 : 4);
  const pos = baseGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const cup = (x * x * 1.15 - y * y * 0.65) * 0.55;
    pos.setZ(i, cup);
  }
  baseGeo.computeVertexNormals();

  const instGeo = new THREE.InstancedBufferGeometry();
  instGeo.index = baseGeo.index;
  instGeo.attributes.position = baseGeo.attributes.position;
  instGeo.attributes.normal = baseGeo.attributes.normal;
  instGeo.attributes.uv = baseGeo.attributes.uv;
  instGeo.instanceCount = count;

  const origins = new Float32Array(count * 3);
  const params = new Float32Array(count * 4);
  const spins = new Float32Array(count * 3);
  const tints = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    origins[i * 3] = (Math.random() - 0.5) * 96;
    origins[i * 3 + 1] = 4 + Math.random() * 24;
    origins[i * 3 + 2] = -14 + Math.random() * 106;

    params[i * 4] = Math.random() * Math.PI * 2; // phase
    params[i * 4 + 1] = 0.65 + Math.random() * 0.75; // fallSpeed
    params[i * 4 + 2] = 0.8 + Math.random() * 1.4; // swayAmp
    params[i * 4 + 3] = 0.75 + Math.random() * 0.75; // scale

    spins[i * 3] = (Math.random() - 0.5) * 2.2;
    spins[i * 3 + 1] = (Math.random() - 0.5) * 2.6;
    spins[i * 3 + 2] = (Math.random() - 0.5) * 2.0;

    tints[i] = Math.random();
  }

  instGeo.setAttribute('aOrigin', new THREE.InstancedBufferAttribute(origins, 3));
  instGeo.setAttribute('aParams', new THREE.InstancedBufferAttribute(params, 4));
  instGeo.setAttribute('aSpin', new THREE.InstancedBufferAttribute(spins, 3));
  instGeo.setAttribute('aTint', new THREE.InstancedBufferAttribute(tints, 1));

  const mesh = new THREE.Mesh(instGeo, createSakuraPetalMaterial());
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * Drifting painterly clouds & soaring Ghibli swallows high above the Shogunate Castle.
 */
export function buildSkyLife({ isMobile = false } = {}) {
  const group = new THREE.Group();

  // Clouds
  const cloudCount = isMobile ? 8 : 16;
  const cPlane = new THREE.PlaneGeometry(1, 1);
  const cGeo = new THREE.InstancedBufferGeometry();
  cGeo.index = cPlane.index;
  cGeo.attributes.position = cPlane.attributes.position;
  cGeo.attributes.uv = cPlane.attributes.uv;
  cGeo.instanceCount = cloudCount;

  const cOrigins = new Float32Array(cloudCount * 3);
  const cData = new Float32Array(cloudCount * 3);
  for (let i = 0; i < cloudCount; i++) {
    cOrigins[i * 3] = (Math.random() - 0.5) * 260;
    cOrigins[i * 3 + 1] = 52 + Math.random() * 36;
    cOrigins[i * 3 + 2] = -110 + Math.random() * 190;
    cData[i * 3] = 36 + Math.random() * 44;
    cData[i * 3 + 1] = 14 + Math.random() * 16;
    cData[i * 3 + 2] = 0.7 + Math.random() * 1.3;
  }
  cGeo.setAttribute('aOrigin', new THREE.InstancedBufferAttribute(cOrigins, 3));
  cGeo.setAttribute('aCloudData', new THREE.InstancedBufferAttribute(cData, 3));
  const clouds = new THREE.Mesh(cGeo, createCloudWispMaterial());
  clouds.frustumCulled = false;
  group.add(clouds);

  // Birds
  const birdCount = isMobile ? 7 : 14;
  const bBase = new THREE.BufferGeometry();
  bBase.setAttribute(
    'position',
    new THREE.Float32BufferAttribute(
      [
        0, 0, 0.35, -0.85, 0.08, -0.25, 0, 0, -0.25,
        0, 0, 0.35, 0, 0, -0.25, 0.85, 0.08, -0.25,
      ],
      3
    )
  );
  const bGeo = new THREE.InstancedBufferGeometry();
  bGeo.attributes.position = bBase.attributes.position;
  bGeo.instanceCount = birdCount;
  const flights = new Float32Array(birdCount * 4);
  for (let i = 0; i < birdCount; i++) {
    flights[i * 4] = 44 + Math.random() * 52;
    flights[i * 4 + 1] = 34 + Math.random() * 22;
    flights[i * 4 + 2] = (i % 2 === 0 ? 1 : -1) * (0.09 + Math.random() * 0.08);
    flights[i * 4 + 3] = Math.random() * Math.PI * 2;
  }
  bGeo.setAttribute('aFlight', new THREE.InstancedBufferAttribute(flights, 4));
  const birds = new THREE.Mesh(bGeo, createBirdMaterial());
  birds.frustumCulled = false;
  group.add(birds);

  return group;
}
