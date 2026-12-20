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
 * Applies tailored Ghibli stylized toon materials to all 20 meshes of the
 * Japanese Shogunate Castle GLB map, preserving crisp textures while adding
 * warm/cool stepped toon lighting, brushstroke terminators, rim highlights,
 * backlit sakura foliage, and animated stylized moat water.
 */
export function styleShogunateCastle(gltfScene, sunDir) {
  let waterNormalTex = null;

  gltfScene.traverse((o) => {
    if (!o.isMesh || !o.material) return;
    const name = (o.name || '').toLowerCase();
    const srcMat = o.material;
    const map = srcMat.map || null;
    if (map) {
      map.colorSpace = THREE.SRGBColorSpace;
      map.anisotropy = 4;
    }

    // mesh_11: surrounding moat / ocean water
    if (name === 'mesh_11') {
      waterNormalTex = srcMat.normalMap || null;
      o.material = createShogunateWaterMaterial(sunDir, waterNormalTex);
      // Expand water plane cleanly to the distant horizon mountains
      o.scale.set(3.0, 1.0, 3.0);
      o.receiveShadow = false;
      o.castShadow = false;
      return;
    }

    // mesh_01: Sakura tree foliage canopies
    if (name === 'mesh_1') {
      o.material = createGhibliMaterial({
        map,
        color: 0xffe4ee,
        alphaTest: 0.36,
        side: THREE.DoubleSide,
        warmTint: 0xfff0e6,
        shadowTint: 0x9b669e,
        rimColor: 0xffe0eb,
        rimStrength: 0.56,
        translucency: 0.48,
        backlitColor: 0xffb8d4,
        terminator: 0.34,
        softness: 0.22,
        windStrength: 0.72,
      });
      o.castShadow = true;
      o.receiveShadow = false;
      return;
    }

    // mesh_19: Courtyard ground foliage & grass tufts
    if (name === 'mesh_19') {
      o.material = createGhibliMaterial({
        map,
        color: 0xdff2b2,
        alphaTest: 0.32,
        side: THREE.DoubleSide,
        warmTint: 0xf7ffca,
        shadowTint: 0x56826c,
        rimColor: 0xeaff9e,
        rimStrength: 0.34,
        translucency: 0.36,
        backlitColor: 0xd9ff8c,
        terminator: 0.36,
        softness: 0.20,
        windStrength: 0.65,
      });
      o.castShadow = false;
      o.receiveShadow = true;
      return;
    }

    // mesh_05: Golden rice stalks in front fields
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
        windStrength: 0.55,
      });
      o.castShadow = false;
      o.receiveShadow = true;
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
  });

  return gltfScene;
}

/**
 * 3 layered Ghibli distant mountain ridge rings surrounding the Shogunate ocean horizon.
 */
export function buildHorizonMountains() {
  const group = new THREE.Group();
  const rings = [
    { radius: 175, baseH: -5, peakH: 38, baseCol: 0x5c8fb8, peakCol: 0x8bbde0, seed: 1.2 },
    { radius: 225, baseH: -4, peakH: 54, baseCol: 0x76a8cf, peakCol: 0xa6d2ed, seed: 2.9 },
    { radius: 278, baseH: -2, peakH: 72, baseCol: 0x95c3e0, peakCol: 0xc2e4f7, seed: 4.7 },
  ];

  for (const ring of rings) {
    const segs = 120;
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
export function buildShogunatePetals(count = 360) {
  const baseGeo = new THREE.PlaneGeometry(0.46, 0.34, 4, 4);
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
export function buildSkyLife() {
  const group = new THREE.Group();

  // Clouds
  const cloudCount = 16;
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
  const birdCount = 14;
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
