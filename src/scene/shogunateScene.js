import * as THREE from 'three';
import {
  sharedGhibliUniforms,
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
      map.generateMipmaps = true;
      map.minFilter = THREE.LinearMipmapLinearFilter;
      map.magFilter = THREE.LinearFilter;
      map.anisotropy = isMobile ? 4 : 8;
      map.needsUpdate = true;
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

    // mesh_19: Courtyard ground foliage & meadow grass tufts (lush natural emerald-sage Japanese garden green)
    if (name === 'mesh_19') {
      o.material = createGhibliMaterial({
        map,
        color: 0x5c8f4c,
        alphaTest: 0.44,
        side: THREE.DoubleSide,
        warmTint: 0xbfe296,
        shadowTint: 0x2c5942,
        rimColor: 0xbde088,
        rimStrength: 0.24,
        translucency: 0.28,
        backlitColor: 0x9cd16a,
        terminator: 0.36,
        softness: 0.22,
        windStrength: 0.34,
      });
      o.castShadow = false;
      o.receiveShadow = !isMobile;
      meshesToSplit.push({ mesh: o, gx: 2, gz: 2, withFoliageLod: true });
      return;
    }

    // mesh_05: Hide the original ugly spiky 2.4m yellow sticks and replace with 1-draw-call lush Ghibli meadow grass!
    if (name === 'mesh_5') {
      o.visible = false;
      return;
    }

    // mesh_03: Flat courtyard ground plane (hand-painted Ghibli meadow texture + world-space brushwork)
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
        detailMode: 1,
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
        detailMode: 2,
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
        shadowTint: 0x767ca8,
        rimColor: 0xffe09e,
        rimStrength: 0.48,
        terminator: 0.37,
        softness: 0.15,
        texFloor: 0.13,
        detailMode: 3,
      });
      o.castShadow = true;
      o.receiveShadow = true;
      if (name === 'mesh_14') {
        // Left & right wing roofs combined -> split left/right so off-angle side is frustum-culled
        meshesToSplit.push({ mesh: o, gx: 2, gz: 1, withFoliageLod: false });
      }
      return;
    }

    // Stone walls, footpaths, trunks, village storehouses, props
    const isStoneOrPath = name === 'mesh_4' || name === 'mesh_7';
    o.material = createGhibliMaterial({
      map,
      color: 0xfbf8f2,
      warmTint: 0xfff2d8,
      shadowTint: 0x767ea6,
      rimColor: 0xffdf9e,
      rimStrength: 0.32,
      terminator: 0.40,
      softness: 0.15,
      texFloor: isStoneOrPath ? 0.08 : 0.14,
      detailMode: isStoneOrPath ? 2 : 3,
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

  // Add lush, soft, curved GPU-instanced Japanese garden meadow grass (replaces the ugly spiky mesh_5 sticks in 1 draw call!)
  gltfScene.add(buildLushMeadowGrass({ isMobile }));

  return gltfScene;
}

/**
 * 1-draw-call GPU-instanced soft curved Studio Ghibli meadow grass tufts placed neatly
 * across the Shogunate front garden beds (replaces the ugly tall yellow mesh_5 spikes).
 */
function buildLushMeadowGrass({ isMobile = false } = {}) {
  const count = isMobile ? 650 : 1400;

  // Tapered curved grass blade cluster (3 crossed curved blades per tuft)
  const positions = [];
  const uvs = [];
  const indices = [];
  const bladeAngles = [0, 2.094, 4.188];
  let vBase = 0;

  for (const ang of bladeAngles) {
    const c = Math.cos(ang);
    const s = Math.sin(ang);
    const w0 = 0.072;
    const w1 = 0.040;
    const h1 = 0.18;
    const h2 = 0.36;
    const bend = 0.15;

    // 5 vertices per curved tapered blade (bottom-L, bottom-R, mid-L, mid-R, tip)
    const pts = [
      [-w0 * c, 0, -w0 * s, 0, 0],
      [ w0 * c, 0,  w0 * s, 1, 0],
      [-w1 * c + bend * 0.4 * s, h1, -w1 * s - bend * 0.4 * c, 0, 0.52],
      [ w1 * c + bend * 0.4 * s, h1,  w1 * s - bend * 0.4 * c, 1, 0.52],
      [ bend * s, h2, -bend * c, 0.5, 1.0],
    ];
    for (const [x, y, z, u, v] of pts) {
      positions.push(x, y, z);
      uvs.push(u, v);
    }
    indices.push(
      vBase, vBase + 1, vBase + 2,
      vBase + 1, vBase + 3, vBase + 2,
      vBase + 2, vBase + 3, vBase + 4
    );
    vBase += 5;
  }

  const baseGeo = new THREE.BufferGeometry();
  baseGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  baseGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  baseGeo.setIndex(indices);
  baseGeo.computeVertexNormals();

  const instGeo = new THREE.InstancedBufferGeometry();
  instGeo.index = baseGeo.index;
  instGeo.attributes.position = baseGeo.attributes.position;
  instGeo.attributes.normal = baseGeo.attributes.normal;
  instGeo.attributes.uv = baseGeo.attributes.uv;
  instGeo.instanceCount = count;

  const offsets = new Float32Array(count * 4); // x, z, scale, rotY
  // Deterministic placement across the left & right front garden beds (avoiding the center stone avenue X ∈ [-5.2, 5.2])
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const x = side * (5.6 + rand() * 27.0);
    const z = 47.8 + rand() * 18.8;
    const sc = 0.72 + rand() * 0.78;
    const ry = rand() * Math.PI * 2;
    offsets[i * 4] = x;
    offsets[i * 4 + 1] = z;
    offsets[i * 4 + 2] = sc;
    offsets[i * 4 + 3] = ry;
  }
  instGeo.setAttribute('aOffset', new THREE.InstancedBufferAttribute(offsets, 4));

  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: sharedGhibliUniforms.uTime,
      uFogColor: sharedGhibliUniforms.uFogColor,
      uFogNear: sharedGhibliUniforms.uFogNear,
      uFogFar: sharedGhibliUniforms.uFogFar,
      uScanOrigin: sharedGhibliUniforms.uScanOrigin,
      uScanRadius: sharedGhibliUniforms.uScanRadius,
      uScanActive: sharedGhibliUniforms.uScanActive,
    },
    vertexShader: /* glsl */ `
      attribute vec4 aOffset;
      uniform float uTime;
      varying float vH;
      varying float vTint;
      varying vec3 vWorldPos;
      void main() {
        vH = uv.y;
        float x0 = aOffset.x;
        float z0 = aOffset.y;
        float sc = aOffset.z;
        float ry = aOffset.w;
        vTint = fract(sin(dot(vec2(x0, z0), vec2(12.9898, 78.233))) * 43758.5453);

        float cr = cos(ry);
        float sr = sin(ry);
        vec3 p = position * sc;
        vec3 rotP = vec3(p.x * cr - p.z * sr, p.y, p.x * sr + p.z * cr);

        // Soft organic per-tuft Ghibli breeze sway
        float phase = vTint * 6.2831;
        float sway = sin(uTime * 1.15 + x0 * 0.16 + z0 * 0.13 + phase) * 0.085 * vH * vH;
        rotP.x += sway;
        rotP.z += sway * 0.55;

        vec3 wp = rotP + vec3(x0, 0.0, z0);
        vWorldPos = wp;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform vec3 uScanOrigin;
      uniform float uScanRadius;
      uniform float uScanActive;
      varying float vH;
      varying float vTint;
      varying vec3 vWorldPos;
      void main() {
        if (uScanActive > 0.5) {
          float sd = length(vWorldPos - uScanOrigin);
          if (sd > uScanRadius) discard;
        }
        // Linear-space lush Studio Ghibli moss-emerald root -> rich sunlit meadow-green blade tips
        vec3 rootCol = vec3(0.032, 0.105, 0.034);
        vec3 midCol  = vec3(0.078, 0.215, 0.058);
        vec3 tipCol  = mix(vec3(0.165, 0.345, 0.088), vec3(0.245, 0.415, 0.105), vTint);
        vec3 col = mix(rootCol, midCol, smoothstep(0.0, 0.55, vH));
        col = mix(col, tipCol, smoothstep(0.45, 1.0, vH));

        // Gentle atmospheric distance blend
        float dist = length(vWorldPos - cameraPosition);
        float fogF = smoothstep(uFogNear, uFogFar, dist) * 0.65;
        col = mix(col, uFogColor, fogF);

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(instGeo, mat);
  mesh.name = 'lush_meadow_grass';
  mesh.frustumCulled = false;
  return mesh;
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

/**
 * 14 GPU-instanced swaying Japanese Shrine Lanterns (Chōchin) with inexpensive
 * additive radial glow halos placed along the Crimson Torii, footpath & diagonal stairs.
 * Only 2 draw calls total; luminous highlights feed the half-res selective bloom pass!
 */
export function buildShrineLanterns() {
  const group = new THREE.Group();
  group.name = 'shrine_lanterns';

  const placements = [
    // Flanking the Crimson Torii Gate
    [-4.3, 4.9, 74.1],
    [4.3, 4.9, 74.1],
    // Along the center stone road & crossroads
    [-3.6, 3.1, 61.5],
    [3.6, 3.1, 61.5],
    [-4.2, 3.1, 49.0],
    [4.2, 3.1, 49.0],
    // West stone footpath leading to the grand stairs
    [-13.5, 3.1, 47.0],
    [-16.8, 3.1, 36.5],
    // Ascending the real diagonal white stone staircase (Z = 23.0, Y = 0 -> 7.6)
    [-12.2, 3.0, 24.4],
    [-6.2, 6.5, 24.4],
    [0.8, 10.4, 22.8],
    // Upper terrace & Main Shogunate Keep approach
    [1.6, 10.6, 14.5],
    [-6.2, 10.6, 11.2],
    [-8.6, 11.2, 4.2],
  ];

  // 1. Lantern body (warm glowing paper cylinder with dark top/bottom caps)
  const bodyGeo = new THREE.CylinderGeometry(0.24, 0.22, 0.62, 10);
  const bodyMat = new THREE.MeshBasicMaterial({
    color: 0xffc972,
  });
  bodyMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sharedGhibliUniforms.uTime;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying float vLanternY;')
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        vLanternY = uv.y;
        vec3 instPos = vec3(instanceMatrix[3].xyz);
        float sway = sin(uTime * 1.65 + instPos.x * 0.7 + instPos.z * 0.5) * 0.055 * (1.0 - uv.y);
        transformed.x += sway;
        `
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vLanternY;')
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        // Dark lacquer top & bottom caps + warm glowing vermilion-gold paper core
        float isCap = step(0.86, vLanternY) + step(vLanternY, 0.14);
        vec3 glowCore = mix(vec3(1.15, 0.42, 0.20), vec3(1.38, 0.96, 0.52), sin(vLanternY * 3.14159));
        diffuseColor.rgb = mix(glowCore, vec3(0.16, 0.11, 0.09), clamp(isCap, 0.0, 1.0));
        `
      );
  };

  const bodies = new THREE.InstancedMesh(bodyGeo, bodyMat, placements.length);
  const dummy = new THREE.Object3D();
  placements.forEach(([x, y, z], i) => {
    dummy.position.set(x, y, z);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    bodies.setMatrixAt(i, dummy.matrix);
  });
  bodies.instanceMatrix.needsUpdate = true;
  bodies.frustumCulled = false;
  group.add(bodies);

  // 2. Soft inexpensive radial glow sprites (billboarded in vertex shader, 1 draw call!)
  const glowPlane = new THREE.PlaneGeometry(2.4, 2.4);
  const glowGeo = new THREE.InstancedBufferGeometry();
  glowGeo.index = glowPlane.index;
  glowGeo.attributes.position = glowPlane.attributes.position;
  glowGeo.attributes.uv = glowPlane.attributes.uv;
  glowGeo.instanceCount = placements.length;

  const centers = new Float32Array(placements.length * 3);
  placements.forEach(([x, y, z], i) => {
    centers[i * 3] = x;
    centers[i * 3 + 1] = y;
    centers[i * 3 + 2] = z;
  });
  glowGeo.setAttribute('aCenter', new THREE.InstancedBufferAttribute(centers, 3));

  const glowMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: sharedGhibliUniforms.uTime,
    },
    vertexShader: /* glsl */ `
      attribute vec3 aCenter;
      uniform float uTime;
      varying vec2 vUv;
      varying float vPulse;
      void main() {
        vUv = uv;
        vPulse = 0.88 + 0.12 * sin(uTime * 2.4 + aCenter.x * 1.3 + aCenter.z * 0.9);
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 up    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 wp = aCenter + (right * position.x + up * position.y) * vPulse;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying float vPulse;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float glow = exp(-d * d * 4.2) * (1.0 - smoothstep(0.65, 1.0, d));
        vec3 col = mix(vec3(1.0, 0.45, 0.16), vec3(1.0, 0.90, 0.58), glow);
        gl_FragColor = vec4(col, glow * 0.42 * vPulse);
      }
    `,
  });
  const glows = new THREE.Mesh(glowGeo, glowMat);
  glows.frustumCulled = false;
  group.add(glows);

  return group;
}

/**
 * Lightweight GPU-animated sunlit golden pollen / dust motes (1 Points draw call).
 */
export function buildAmbientDustMotes(count = 160) {
  const geo = new THREE.BufferGeometry();
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 64;
    positions[i * 3 + 1] = 1.2 + Math.random() * 19;
    positions[i * 3 + 2] = -6 + Math.random() * 88;
    seeds[i * 3] = Math.random() * 6.283;
    seeds[i * 3 + 1] = 0.5 + Math.random() * 1.2;
    seeds[i * 3 + 2] = 0.6 + Math.random() * 1.0;
  }
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 3));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: sharedGhibliUniforms.uTime,
    },
    vertexShader: /* glsl */ `
      attribute vec3 aSeed;
      uniform float uTime;
      varying float vAlpha;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.45 * aSeed.y + aSeed.x) * 1.4;
        p.y += sin(uTime * 0.62 * aSeed.y + aSeed.x * 1.7) * 0.65;
        p.z += cos(uTime * 0.38 * aSeed.y + aSeed.x) * 1.2;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((16.0 * aSeed.z) / max(2.0, -mv.z), 1.5, 6.5);
        vAlpha = (0.35 + 0.45 * sin(uTime * 1.4 * aSeed.y + aSeed.x)) * smoothstep(95.0, 12.0, -mv.z);
      }
    `,
    fragmentShader: /* glsl */ `
      varying float vAlpha;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float soft = exp(-d * d * 3.4);
        gl_FragColor = vec4(1.0, 0.94, 0.72, soft * vAlpha * 0.62);
      }
    `,
  });

  const pts = new THREE.Points(geo, mat);
  pts.name = 'ambient_dust_motes';
  pts.frustumCulled = false;
  return pts;
}

/**
 * Clean GPU resource disposal helper for lifecycle management (prevents VRAM leaks).
 */
export function disposeSceneObject(obj) {
  if (!obj) return;
  obj.traverse?.((node) => {
    if (node.geometry) node.geometry.dispose();
    const mats = Array.isArray(node.material) ? node.material : node.material ? [node.material] : [];
    for (const m of mats) {
      for (const val of Object.values(m)) {
        if (val && typeof val === 'object' && val.isTexture) {
          val.dispose();
        }
      }
      m.dispose?.();
    }
  });
}
