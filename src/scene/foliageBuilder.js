import * as THREE from 'three';
import { createGhibliMaterial } from '../shaders/ghibliMaterials.js';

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
 * Curved tapered 3-segment grass blade geometry with vertex colors (cool root -> sunlit tip).
 */
function createGrassBladeGeometry() {
  const segs = 3;
  const positions = [];
  const normals = [];
  const colors = [];
  const indices = [];

  const rootCol = new THREE.Color(0x3f6b47);
  const midCol = new THREE.Color(0x78b556);
  const tipCol = new THREE.Color(0xd2eb78);
  const tmpCol = new THREE.Color();

  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const w = 0.065 * (1.0 - t * 0.85);
    const y = t * 0.85;
    const bendZ = t * t * 0.22;

    if (t < 0.5) tmpCol.lerpColors(rootCol, midCol, t * 2.0);
    else tmpCol.lerpColors(midCol, tipCol, (t - 0.5) * 2.0);

    // left & right vertices at height t
    positions.push(-w, y, bendZ, w, y, bendZ);
    normals.push(0, 0.35, 0.93, 0, 0.35, 0.93);
    colors.push(tmpCol.r, tmpCol.g, tmpCol.b, tmpCol.r, tmpCol.g, tmpCol.b);
  }

  for (let i = 0; i < segs; i++) {
    const a = i * 2;
    const b = a + 1;
    const c = a + 2;
    const d = a + 3;
    indices.push(a, b, c, b, d, c);
  }

  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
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
 * (stripping out the rogue Box002 bench and SM_Sandals objects) and builds:
 *  - Cloned Ghibli-shaded trunks
 *  - Single InstancedMesh of painterly radial-normal leaf clusters across all trees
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

    // Strip rogue bench & sandals bundled in the Sketchfab model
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

    // Trunk / bark mesh (softened bark texture for painterly Ghibli wood)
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

  // Compute combined normalized bounds using bark + leaf points
  const treeBox = new THREE.Box3();
  for (const m of barkMeshes) treeBox.expandByObject(m);
  for (const p of rawLeafCenters) treeBox.expandByPoint(p);

  const size = treeBox.getSize(new THREE.Vector3());
  const center = treeBox.getCenter(new THREE.Vector3());
  const normScale = 1.0 / size.y;
  const minY = treeBox.min.y;

  // Build normalized trunk prototype
  const trunkProto = new THREE.Group();
  root.scale.multiplyScalar(normScale);
  root.position.set(-center.x * normScale, -minY * normScale, -center.z * normScale);
  trunkProto.add(root);

  // Transform leaf cluster centers into normalized tree space (height = 1.0)
  const normLeaves = rawLeafCenters.map(
    (p) => new THREE.Vector3((p.x - center.x) * normScale, (p.y - minY) * normScale, (p.z - center.z) * normScale)
  );

  // Full lush canopy coverage (~340-437 leaf puffs per tree, still 1 draw call)
  const step = Math.max(1, Math.floor(normLeaves.length / 340));
  const sampledLeaves = [];
  for (let i = 0; i < normLeaves.length; i += step) sampledLeaves.push(normLeaves[i]);

  // Compute 9 local sub-puff centers per tree so radial normals form multi-lobed clouds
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

  // Pre-assign nearest sub-puff center for each sampled leaf point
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

  // Place trunks in scene & collect all foliage instances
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
  // Disable self-shadowing on leaf cards so radial-puff shading stays painterly & acne-free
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

  let instIdx = 0;
  for (const [x, z, h, rotY, paletteType = 'sakura'] of treeSpots) {
    const y = hillFn(x, z);
    const trunk = trunkProto.clone(true);
    trunk.scale.setScalar(h);
    trunk.position.set(x, y, z);
    trunk.rotation.y = rotY;
    forestGroup.add(trunk);

    treePos.set(x, y, z);
    treeQuat.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotY);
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
 * Builds instanced swaying Ghibli meadow grass blades with vertex color gradients,
 * avoiding the pond shoreline and Torii stone plinth bases.
 */
export function buildGhibliGrass(hillFn, pondConfig) {
  const bladeGeo = createGrassBladeGeometry();
  const grassMat = createGhibliMaterial({
    color: 0xffffff,
    vertexColors: true,
    side: THREE.DoubleSide,
    warmTint: 0xfff0c8,
    shadowTint: 0x678a78,
    rimColor: 0xffe3a3,
    rimStrength: 0.35,
    translucency: 0.78,
    backlitColor: 0xffe291,
    terminator: 0.40,
    softness: 0.16,
    windStrength: 1.0,
    isGrass: true,
  });

  const COUNT = 6500;
  const grass = new THREE.InstancedMesh(bladeGeo, grassMat, COUNT);
  grass.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const cWarm = new THREE.Color(0xdcf090);
  const cLush = new THREE.Color(0xb4db7b);
  const cCol = new THREE.Color();

  for (let i = 0; i < COUNT; i++) {
    const x = (Math.random() - 0.5) * 72;
    const z = (Math.random() - 0.42) * 56;

    const inPond =
      Math.hypot((x - pondConfig.x) / pondConfig.rx, (z - pondConfig.z) / pondConfig.rz) < 1.06;
    const inToriiBase = Math.abs(x) < 3.6 && Math.abs(z + 9) < 1.7;

    if (inPond || inToriiBase) {
      dummy.scale.setScalar(0);
    } else {
      const hScale = 0.65 + Math.random() * 1.15;
      dummy.scale.set(0.9 + Math.random() * 0.5, hScale, 1);
    }
    dummy.position.set(x, hillFn(x, z) - 0.02, z);
    dummy.rotation.set((Math.random() - 0.5) * 0.25, Math.random() * Math.PI * 2, (Math.random() - 0.5) * 0.25);
    dummy.updateMatrix();
    grass.setMatrixAt(i, dummy.matrix);

    cCol.lerpColors(cLush, cWarm, Math.random());
    grass.setColorAt(i, cCol);
  }

  grass.instanceMatrix.needsUpdate = true;
  if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
  return grass;
}
