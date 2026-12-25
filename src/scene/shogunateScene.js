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
 * Parses the compact binary offline-baked GI/AO sidecar (`castle_giao.bin`) into a
 * Map<meshName, Uint8Array> where each vertex has 3 normalized bytes: (ao, warmBounce, skyVis).
 */
export function parseCastleGIAO(arrayBuffer) {
  if (!arrayBuffer || arrayBuffer.byteLength < 12) return null;
  const bytes = new Uint8Array(arrayBuffer);
  if (bytes[0] !== 0x47 || bytes[1] !== 0x49 || bytes[2] !== 0x41 || bytes[3] !== 0x4f) {
    return null;
  }
  const dv = new DataView(arrayBuffer);
  const meshCount = dv.getUint32(8, true);
  const map = new Map();
  let ptr = 12;
  for (let i = 0; i < meshCount; i++) {
    if (ptr + 8 > bytes.byteLength) break;
    const meshIndex = dv.getUint32(ptr, true);
    const vCount = dv.getUint32(ptr + 4, true);
    ptr += 8;
    const byteLen = vCount * 3;
    if (ptr + byteLen > bytes.byteLength) break;
    map.set(`mesh_${meshIndex}`, bytes.subarray(ptr, ptr + byteLen));
    ptr += (byteLen + 3) & ~3;
  }
  return map;
}

/**
 * Applies tailored Ghibli stylized toon materials to all 20 meshes of the
 * Japanese Shogunate Castle GLB map, preserving crisp textures while adding
 * warm/cool stepped toon lighting, brushstroke terminators, rim highlights,
 * backlit sakura foliage, animated stylized moat water, baked GI/AO, and
 * spatial chunking for accurate behind-camera & side-cone frustum culling.
 */
export function styleShogunateCastle(gltfScene, sunDir, { isMobile = false, bakedGIAO = null } = {}) {
  let waterNormalTex = null;
  const meshesToSplit = [];

  const attachBakedGI = (mesh, name) => {
    if (!bakedGIAO) return false;
    const data = bakedGIAO.get(name);
    const pos = mesh.geometry?.attributes?.position;
    if (!data || !pos || data.length !== pos.count * 3) return false;
    mesh.geometry.setAttribute('aBakedGI', new THREE.BufferAttribute(data, 3, true));
    return true;
  };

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

    // mesh_01: Sakura tree foliage canopies (balanced luminous cherry-blossom pink)
    if (name === 'mesh_1') {
      o.material = createGhibliMaterial({
        map,
        color: 0xffe2ee,
        alphaTest: 0.44,
        side: THREE.DoubleSide,
        warmTint: 0xfff3f6,
        shadowTint: 0x9e607e,
        rimColor: 0xffe0ee,
        rimStrength: 0.48,
        translucency: 0.48,
        backlitColor: 0xffa6ca,
        terminator: 0.33,
        softness: 0.23,
        windStrength: 0.26,
        detailMode: 4,
      });
      o.castShadow = true;
      o.receiveShadow = false;
      meshesToSplit.push({ mesh: o, gx: 3, gz: 2, withFoliageLod: false });
      return;
    }

    // mesh_19: Courtyard ground foliage & meadow grass tufts (natural fresh Japanese garden green)
    if (name === 'mesh_19') {
      o.material = createGhibliMaterial({
        map,
        color: 0x629648,
        alphaTest: 0.44,
        side: THREE.DoubleSide,
        warmTint: 0xbad686,
        shadowTint: 0x3b643c,
        rimColor: 0xb6d284,
        rimStrength: 0.18,
        translucency: 0.22,
        backlitColor: 0x92be62,
        terminator: 0.36,
        softness: 0.21,
        windStrength: 0.28,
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

    // mesh_03: Flat courtyard ground plane (natural sunlit garden meadow, open soft shadows)
    if (name === 'mesh_3') {
      const hasBakedGI = attachBakedGI(o, name);
      o.material = createGhibliMaterial({
        map,
        color: 0xf0f6e2,
        warmTint: 0xfff8e6,
        shadowTint: 0x6a8068,
        rimColor: 0xfff0cc,
        rimStrength: 0.12,
        terminator: 0.40,
        softness: 0.20,
        detailMode: 1,
        eaveBounce: 0.0,
        hasBakedGI,
      });
      o.castShadow = false;
      o.receiveShadow = true;
      return;
    }

    // mesh_18: Entrance Torii gate + front bridge/walls (refined Japanese vermilion red + readable dark plinths + warm stone eave bounce)
    if (name === 'mesh_18') {
      const hasBakedGI = attachBakedGI(o, name);
      o.material = createGhibliMaterial({
        map,
        color: 0xfff2ec,
        warmTint: 0xfff5e8,
        shadowTint: 0x8a6864,
        rimColor: 0xffe8c6,
        rimStrength: 0.28,
        terminator: 0.38,
        softness: 0.21,
        texFloor: 0.08,
        detailMode: 2,
        eaveBounce: 1.0,
        hasBakedGI,
      });
      o.castShadow = true;
      o.receiveShadow = true;
      return;
    }

    // Castle main keep, elevated hall, pagodas & roofs (diffused wrap + under-eave warm stone bounce + baked GI/AO!)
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
      const hasBakedGI = attachBakedGI(o, name);
      o.material = createGhibliMaterial({
        map,
        color: 0xffffff,
        warmTint: 0xfff6e8,
        shadowTint: 0x7c7672,
        rimColor: 0xffedd2,
        rimStrength: 0.30,
        terminator: 0.37,
        softness: 0.22,
        texFloor: 0.10,
        detailMode: 3,
        eaveBounce: 1.0,
        hasBakedGI,
      });
      o.castShadow = true;
      o.receiveShadow = true;
      if (name === 'mesh_14') {
        // Left & right wing roofs combined -> split left/right so off-angle side is frustum-culled
        meshesToSplit.push({ mesh: o, gx: 2, gz: 1, withFoliageLod: false });
      }
      return;
    }

    // Stone walls, footpaths, trunks, village storehouses, props (readable wood eaves & warm beige stone)
    const isStoneOrPath = name === 'mesh_4' || name === 'mesh_7';
    const hasBakedGI = attachBakedGI(o, name);
    o.material = createGhibliMaterial({
      map,
      color: 0xffffff,
      warmTint: 0xfff7ec,
      shadowTint: 0x807a76,
      rimColor: 0xffefd6,
      rimStrength: 0.24,
      terminator: 0.39,
      softness: 0.20,
      texFloor: isStoneOrPath ? 0.07 : 0.10,
      detailMode: isStoneOrPath ? 2 : 3,
      eaveBounce: isStoneOrPath ? 0.55 : 0.90,
      hasBakedGI,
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
        // Natural Japanese garden meadow root -> soft sunlit green blade tips
        vec3 rootCol = vec3(0.068, 0.142, 0.052);
        vec3 midCol  = vec3(0.118, 0.225, 0.074);
        vec3 tipCol  = mix(vec3(0.235, 0.355, 0.105), vec3(0.330, 0.415, 0.130), vTint);
        vec3 col = mix(rootCol, midCol, smoothstep(0.0, 0.55, vH));
        col = mix(col, tipCol, smoothstep(0.45, 1.0, vH));

        // Zero fog inside castle grounds & aerial overview
        float aerialClear = 1.0 - smoothstep(26.0, 54.0, cameraPosition.y);
        float dist = length(vWorldPos - cameraPosition);
        float fogF = smoothstep(uFogNear, uFogFar, dist) * 0.35 * aerialClear;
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
    { radius: 175, baseH: -5, peakH: 38, baseCol: 0x5c8ab8, peakCol: 0x82b2dc, seed: 1.2 },
    { radius: 225, baseH: -4, peakH: 54, baseCol: 0x7aa9d6, peakCol: 0xa2ccf0, seed: 2.9 },
    { radius: 278, baseH: -2, peakH: 72, baseCol: 0x9cc7ea, peakCol: 0xc2e2fc, seed: 4.7 },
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
    cOrigins[i * 3] = (Math.random() - 0.5) * 280;
    cOrigins[i * 3 + 1] = 30 + Math.random() * 22;
    cOrigins[i * 3 + 2] = -125 + Math.random() * 175;
    cData[i * 3] = 42 + Math.random() * 44;
    cData[i * 3 + 1] = 14 + Math.random() * 14;
    cData[i * 3 + 2] = 0.45 + Math.random() * 0.75;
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

  // Each entry: [lanternX, lanternY, lanternZ, groundY, armDirX]
  // EVERY single lantern hangs from a grounded Japanese cedar timber lantern post (ZERO floating lamps!)
  const placements = [
    // Flanking the Crimson Torii Gate
    [-4.3, 4.9, 74.1, 0.0, 1],
    [4.3, 4.9, 74.1, 0.0, -1],
    // Along the center stone road & crossroads (clear of Station 02 Build Tracks scroll sightline)
    [-4.6, 3.1, 67.5, 0.0, 1],
    [4.2, 3.1, 61.5, 0.0, -1],
    [-4.2, 3.1, 49.0, 0.0, 1],
    [4.2, 3.1, 49.0, 0.0, -1],
    // West stone footpath leading to the grand stairs
    [-13.5, 3.1, 47.0, 0.0, 1],
    [-18.2, 3.1, 36.5, 0.0, 1],
    // Ascending the real diagonal white stone staircase (Z = 23.0, Y = 0 -> 7.6)
    [-12.2, 3.0, 24.4, 0.0, 1],
    [-6.2, 6.5, 24.4, 3.5, 1],
    [3.8, 10.4, 22.8, 7.6, -1],
    // Upper terrace & Main Shogunate Keep approach (flanking sides, clear of Stations 05 & 06 scrolls)
    [5.8, 10.6, 14.5, 7.6, -1],
    [-4.8, 10.6, 12.2, 7.6, 1],
    [-13.4, 11.4, 4.6, 7.6, 1],
  ];

  // 0. Grounded Japanese Cedar Lantern Posts + Stone Bases + Hanging Arms (Instanced — 3 tiny draw calls!)
  const woodPostMat = createGhibliMaterial({
    color: 0x5d3926,
    warmTint: 0x9a6444,
    shadowTint: 0x3b263d,
    rimColor: 0xff9a6e,
    rimStrength: 0.38,
  });
  const stonePlinthMat = createGhibliMaterial({
    color: 0x928a84,
    warmTint: 0xd4b6a0,
    shadowTint: 0x5e5078,
    rimColor: 0xffa67e,
    rimStrength: 0.28,
  });

  const postGeo = new THREE.BoxGeometry(0.16, 1.0, 0.16);
  const armGeo = new THREE.BoxGeometry(0.72, 0.11, 0.12);
  const baseGeo = new THREE.CylinderGeometry(0.16, 0.24, 0.34, 4);
  baseGeo.rotateY(Math.PI * 0.25);

  const postsInst = new THREE.InstancedMesh(postGeo, woodPostMat, placements.length);
  const armsInst = new THREE.InstancedMesh(armGeo, woodPostMat, placements.length);
  const basesInst = new THREE.InstancedMesh(baseGeo, stonePlinthMat, placements.length);
  const pDummy = new THREE.Object3D();

  placements.forEach(([x, y, z, gY, armDir], i) => {
    const postX = x - armDir * 0.56;
    const armY = y + 0.44;
    const postH = Math.max(1.2, armY - gY + 0.18);

    pDummy.position.set(postX, gY + postH * 0.5, z);
    pDummy.rotation.set(0, 0, 0);
    pDummy.scale.set(1, postH, 1);
    pDummy.updateMatrix();
    postsInst.setMatrixAt(i, pDummy.matrix);

    pDummy.position.set(postX + armDir * 0.30, armY, z);
    pDummy.scale.set(1, 1, 1);
    pDummy.updateMatrix();
    armsInst.setMatrixAt(i, pDummy.matrix);

    pDummy.position.set(postX, gY + 0.17, z);
    pDummy.scale.set(1, 1, 1);
    pDummy.updateMatrix();
    basesInst.setMatrixAt(i, pDummy.matrix);
  });
  postsInst.instanceMatrix.needsUpdate = true;
  armsInst.instanceMatrix.needsUpdate = true;
  basesInst.instanceMatrix.needsUpdate = true;
  postsInst.frustumCulled = false;
  armsInst.frustumCulled = false;
  basesInst.frustumCulled = false;
  group.add(postsInst, armsInst, basesInst);

  // 1. Lantern body (warm glowing amber-gold paper cylinder with dark top/bottom caps)
  const bodyGeo = new THREE.CylinderGeometry(0.24, 0.22, 0.62, 10);
  const bodyMat = new THREE.MeshBasicMaterial({
    color: 0xffb85c,
  });
  bodyMat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sharedGhibliUniforms.uTime;
    shader.uniforms.uScanOrigin = sharedGhibliUniforms.uScanOrigin;
    shader.uniforms.uScanRadius = sharedGhibliUniforms.uScanRadius;
    shader.uniforms.uScanActive = sharedGhibliUniforms.uScanActive;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nuniform float uTime;\nvarying float vLanternY;\nvarying vec3 vLanternWorldPos;')
      .replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        vLanternY = uv.y;
        vec3 instPos = vec3(instanceMatrix[3].xyz);
        vLanternWorldPos = instPos;
        float sway = sin(uTime * 1.65 + instPos.x * 0.7 + instPos.z * 0.5) * 0.055 * (1.0 - uv.y);
        transformed.x += sway;
        `
      );
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        '#include <common>\nuniform vec3 uScanOrigin;\nuniform float uScanRadius;\nuniform float uScanActive;\nvarying float vLanternY;\nvarying vec3 vLanternWorldPos;'
      )
      .replace(
        '#include <color_fragment>',
        /* glsl */ `
        #include <color_fragment>
        if (uScanActive > 0.5 && length(vLanternWorldPos - uScanOrigin) > uScanRadius) discard;
        // Dark lacquer top & bottom caps + rich warm amber-gold paper ribs (stays warm golden under ACES, never flat white)
        float isCap = step(0.86, vLanternY) + step(vLanternY, 0.14);
        float ribs = 0.90 + 0.10 * sin(vLanternY * 28.0);
        vec3 glowCore = mix(vec3(1.12, 0.42, 0.12), vec3(1.42, 0.78, 0.28), sin(vLanternY * 3.14159)) * ribs;
        diffuseColor.rgb = mix(glowCore, vec3(0.16, 0.11, 0.12), clamp(isCap, 0.0, 1.0));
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
      uMoodWarmth: sharedGhibliUniforms.uMoodWarmth,
      uScanOrigin: sharedGhibliUniforms.uScanOrigin,
      uScanRadius: sharedGhibliUniforms.uScanRadius,
      uScanActive: sharedGhibliUniforms.uScanActive,
    },
    vertexShader: /* glsl */ `
      attribute vec3 aCenter;
      uniform float uTime;
      varying vec2 vUv;
      varying float vPulse;
      varying vec3 vCenter;
      void main() {
        vUv = uv;
        vCenter = aCenter;
        vPulse = 0.88 + 0.12 * sin(uTime * 2.4 + aCenter.x * 1.3 + aCenter.z * 0.9);
        vec3 right = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]);
        vec3 up    = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
        vec3 wp = aCenter + (right * position.x + up * position.y) * vPulse;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uMoodWarmth;
      uniform vec3 uScanOrigin;
      uniform float uScanRadius;
      uniform float uScanActive;
      varying vec2 vUv;
      varying float vPulse;
      varying vec3 vCenter;
      void main() {
        if (uScanActive > 0.5 && length(vCenter - uScanOrigin) > uScanRadius) discard;
        float d = length(vUv - 0.5) * 2.0;
        float glow = exp(-d * d * 3.6) * (1.0 - smoothstep(0.65, 1.0, d));
        vec3 col = mix(vec3(1.0, 0.44, 0.12), vec3(1.0, 0.76, 0.34), glow);
        float moodBoost = 0.92 + uMoodWarmth * 0.38;
        gl_FragColor = vec4(col * moodBoost, glow * (0.36 + uMoodWarmth * 0.22) * vPulse);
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
      uScanOrigin: sharedGhibliUniforms.uScanOrigin,
      uScanRadius: sharedGhibliUniforms.uScanRadius,
      uScanActive: sharedGhibliUniforms.uScanActive,
    },
    vertexShader: /* glsl */ `
      attribute vec3 aSeed;
      uniform float uTime;
      varying float vAlpha;
      varying vec3 vWorldPos;
      void main() {
        vec3 p = position;
        p.x += sin(uTime * 0.45 * aSeed.y + aSeed.x) * 1.4;
        p.y += sin(uTime * 0.62 * aSeed.y + aSeed.x * 1.7) * 0.65;
        p.z += cos(uTime * 0.38 * aSeed.y + aSeed.x) * 1.2;
        vWorldPos = p;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((16.0 * aSeed.z) / max(2.0, -mv.z), 1.5, 6.5);
        vAlpha = (0.35 + 0.45 * sin(uTime * 1.4 * aSeed.y + aSeed.x)) * smoothstep(95.0, 12.0, -mv.z);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uScanOrigin;
      uniform float uScanRadius;
      uniform float uScanActive;
      varying float vAlpha;
      varying vec3 vWorldPos;
      void main() {
        if (uScanActive > 0.5 && length(vWorldPos - uScanOrigin) > uScanRadius) discard;
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        float soft = exp(-d * d * 3.4);
        gl_FragColor = vec4(1.0, 0.96, 0.84, soft * vAlpha * 0.48);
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


/**
 * 1-draw-call GPU-instanced soft dark-moss contact grounding shadows beneath the
 * Torii pillars, courtyard pavilions & sakura tree trunks (grounds 3D models cleanly!).
 */
export function buildContactShadows() {
  const spots = [
    // Entrance Torii gate pillars
    [-4.3, 0.04, 59.5, 4.2],
    [ 4.3, 0.04, 59.5, 4.2],
    // Lower courtyard pavilions & sakura trunks
    [-19.0, 0.04, 50.0, 9.5],
    [ 19.5, 0.04, 50.0, 9.5],
    [-14.5, 0.04, 41.0, 6.2],
    [ 14.5, 0.04, 41.0, 6.2],
    [ -8.2, 0.04, 29.5, 7.2],
    [  0.0, 0.04, 29.5, 7.2],
    [  8.2, 0.04, 29.5, 7.2],
    // Upper terrace structures
    [-8.6, 7.64, -1.5, 16.0],
    [ 8.0, 7.64, 14.5, 11.0],
  ];
  const base = new THREE.PlaneGeometry(1, 1);
  base.rotateX(-Math.PI / 2);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = base.index;
  geo.attributes.position = base.attributes.position;
  geo.attributes.uv = base.attributes.uv;
  geo.instanceCount = spots.length;

  const data = new Float32Array(spots.length * 4);
  spots.forEach(([x, y, z, s], i) => {
    data[i * 4] = x;
    data[i * 4 + 1] = y;
    data[i * 4 + 2] = z;
    data[i * 4 + 3] = s;
  });
  geo.setAttribute('aSpot', new THREE.InstancedBufferAttribute(data, 4));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uScanOrigin: sharedGhibliUniforms.uScanOrigin,
      uScanRadius: sharedGhibliUniforms.uScanRadius,
      uScanActive: sharedGhibliUniforms.uScanActive,
    },
    vertexShader: /* glsl */ `
      attribute vec4 aSpot;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec3 wp = position * aSpot.w + aSpot.xyz;
        vWorldPos = wp;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uScanOrigin;
      uniform float uScanRadius;
      uniform float uScanActive;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        if (uScanActive > 0.5 && length(vWorldPos - uScanOrigin) > uScanRadius) discard;
        float d = length(vUv - 0.5) * 2.0;
        float alpha = smoothstep(1.0, 0.15, d) * 0.22;
        if (alpha < 0.01) discard;
        gl_FragColor = vec4(0.06, 0.06, 0.07, alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'contact_shadows';
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * 1-draw-call GPU-instanced low-lying drifting Ghibli valley mist ribbons over the moat & distant horizon.
 */
export function buildValleyMist({ isMobile = false } = {}) {
  const count = isMobile ? 10 : 18;
  const base = new THREE.PlaneGeometry(1, 1);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = base.index;
  geo.attributes.position = base.attributes.position;
  geo.attributes.uv = base.attributes.uv;
  geo.instanceCount = count;

  const origins = new Float32Array(count * 3);
  const params = new Float32Array(count * 3); // width, height, speed
  for (let i = 0; i < count; i++) {
    const ang = (i / count) * Math.PI * 2 + (i % 2) * 0.18;
    const rad = 64 + (i % 3) * 24;
    origins[i * 3] = Math.cos(ang) * rad;
    origins[i * 3 + 1] = 2.4 + (i % 4) * 1.4;
    origins[i * 3 + 2] = 22 + Math.sin(ang) * rad * 0.85;
    params[i * 3] = 36 + (i % 3) * 16;
    params[i * 3 + 1] = 7.5 + (i % 2) * 3.5;
    params[i * 3 + 2] = (i % 2 === 0 ? 1 : -1) * (0.45 + (i % 4) * 0.18);
  }
  geo.setAttribute('aOrigin', new THREE.InstancedBufferAttribute(origins, 3));
  geo.setAttribute('aParam', new THREE.InstancedBufferAttribute(params, 3));

  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: sharedGhibliUniforms.uTime,
      uFogColor: sharedGhibliUniforms.uFogColor,
      uScanProgress: sharedGhibliUniforms.uScanProgress,
      uScanActive: sharedGhibliUniforms.uScanActive,
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      attribute vec3 aOrigin;
      attribute vec3 aParam;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vec3 center = aOrigin + vec3(sin(uTime * 0.12 * aParam.z + aOrigin.z) * 10.0, 0.0, 0.0);
        vec4 mv = viewMatrix * vec4(center, 1.0);
        mv.xy += vec2(position.x * aParam.x, position.y * aParam.y);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uFogColor;
      uniform float uScanProgress;
      uniform float uScanActive;
      varying vec2 vUv;
      void main() {
        float scanMask = uScanActive > 0.5 ? smoothstep(0.25, 0.85, uScanProgress) : 1.0;
        // Keep valley mist extremely light and fade out completely in aerial overview
        float aerialFade = 1.0 - smoothstep(18.0, 42.0, cameraPosition.y);
        vec2 p = vUv * 2.0 - 1.0;
        float soft = exp(-dot(p * vec2(1.1, 1.8), p * vec2(1.1, 1.8)) * 2.4);
        float alpha = soft * 0.07 * scanMask * aerialFade;
        if (alpha < 0.008) discard;
        gl_FragColor = vec4(mix(uFogColor, vec3(1.0, 0.99, 1.0), 0.42), alpha);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'valley_mist';
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * 1-draw-call GPU-animated fluttering Japanese temple banners (nobori / noren curtains)
 * flanking the entrance courtyard & grand stairs with vertex-shader cloth ripple!
 */
export function buildTempleBanners() {
  const spots = [
    [-7.6, 2.3, 56.2, 0.0, 0],
    [ 7.6, 2.3, 56.2, 0.0, 1],
    [-9.5, 2.3, 35.5, 0.25, 1],
    [ 9.5, 2.3, 35.5, -0.25, 0],
    [-12.2, 2.5, 25.0, 1.2, 0],
    [  2.4, 9.8, 21.8, 0.0, 1],
  ];
  const base = new THREE.PlaneGeometry(0.95, 2.5, 2, 10);
  const geo = new THREE.InstancedBufferGeometry();
  geo.index = base.index;
  geo.attributes.position = base.attributes.position;
  geo.attributes.uv = base.attributes.uv;
  geo.instanceCount = spots.length;

  const posAttr = new Float32Array(spots.length * 4); // x, y, z, rotY
  const styleAttr = new Float32Array(spots.length);
  spots.forEach(([x, y, z, ry, st], i) => {
    posAttr[i * 4] = x;
    posAttr[i * 4 + 1] = y;
    posAttr[i * 4 + 2] = z;
    posAttr[i * 4 + 3] = ry;
    styleAttr[i] = st;
  });
  geo.setAttribute('aAnchor', new THREE.InstancedBufferAttribute(posAttr, 4));
  geo.setAttribute('aStyle', new THREE.InstancedBufferAttribute(styleAttr, 1));

  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: sharedGhibliUniforms.uTime,
      uGustPulse: sharedGhibliUniforms.uGustPulse,
      uScanOrigin: sharedGhibliUniforms.uScanOrigin,
      uScanRadius: sharedGhibliUniforms.uScanRadius,
      uScanActive: sharedGhibliUniforms.uScanActive,
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform float uGustPulse;
      attribute vec4 aAnchor;
      attribute float aStyle;
      varying vec2 vUv;
      varying float vStyle;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vStyle = aStyle;
        // Cloth pinned at top (uv.y == 1.0), flutters smoothly toward bottom hem!
        float looseness = pow(1.0 - uv.y, 1.35);
        float wave = sin(uTime * 2.8 - uv.y * 5.2 + aAnchor.x * 0.7) * (0.14 + uGustPulse * 0.22) * looseness;
        float swayX = cos(uTime * 1.9 + aAnchor.z * 0.5) * 0.06 * looseness;
        vec3 p = position + vec3(swayX, 0.0, wave);
        float c = cos(aAnchor.w), s = sin(aAnchor.w);
        vec3 rot = vec3(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
        vec3 wp = rot + aAnchor.xyz;
        vWorldPos = wp;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uScanOrigin;
      uniform float uScanRadius;
      uniform float uScanActive;
      varying vec2 vUv;
      varying float vStyle;
      varying vec3 vWorldPos;
      void main() {
        if (uScanActive > 0.5 && length(vWorldPos - uScanOrigin) > uScanRadius) discard;
        // Vermilion crimson banner vs warm ivory banner with crimson mon crest circle
        vec3 crimson = vec3(0.58, 0.11, 0.09);
        vec3 ivory = vec3(0.92, 0.87, 0.76);
        vec3 gold = vec3(0.84, 0.66, 0.26);
        vec3 col = vStyle < 0.5 ? crimson : ivory;

        // Top & bottom trim bands
        float border = step(0.90, vUv.y) + step(vUv.y, 0.08);
        col = mix(col, vStyle < 0.5 ? gold : crimson, clamp(border, 0.0, 1.0) * 0.85);

        // Center circular Japanese mon crest
        float dCrest = length((vUv - vec2(0.5, 0.58)) * vec2(1.0, 2.2));
        float crest = smoothstep(0.24, 0.21, dCrest);
        col = mix(col, vStyle < 0.5 ? gold : crimson, crest * 0.9);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'temple_banners';
  mesh.frustumCulled = false;
  return mesh;
}

/**
 * Interactive 3D Landmark Beacon Ring + Soft Vertical Light Pillar for Overview / Menu card hover!
 */
export function buildOverviewBeacon() {
  const group = new THREE.Group();
  group.name = 'overview_beacon';
  group.visible = false;

  const ringGeo = new THREE.RingGeometry(2.6, 3.8, 36);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uTime: sharedGhibliUniforms.uTime },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float pulse = 0.72 + 0.28 * sin(uTime * 4.5);
        gl_FragColor = vec4(1.0, 0.78, 0.34, 0.82 * pulse);
      }
    `,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.position.y = 0.25;
  group.add(ring);

  const pillarGeo = new THREE.CylinderGeometry(1.1, 2.8, 22, 24, 1, true);
  pillarGeo.translate(0, 11, 0);
  const pillarMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: { uTime: sharedGhibliUniforms.uTime },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      void main() {
        float fadeY = smoothstep(0.0, 0.14, vUv.y) * smoothstep(1.0, 0.08, vUv.y);
        float pulse = 0.75 + 0.25 * sin(uTime * 3.8 - vUv.y * 4.0);
        vec3 col = mix(vec3(0.95, 0.32, 0.22), vec3(1.0, 0.86, 0.45), vUv.y);
        gl_FragColor = vec4(col, fadeY * 0.28 * pulse);
      }
    `,
  });
  group.add(new THREE.Mesh(pillarGeo, pillarMat));

  return group;
}
