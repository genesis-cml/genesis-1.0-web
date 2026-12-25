import fs from 'node:fs';
import path from 'node:path';
import * as THREE from 'three';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

const GLB_PATH = path.resolve('public/models/shogunate/castle.glb');
const OUT_PATH = path.resolve('public/models/shogunate/castle_giao.bin');

// Locked-in permanent sun angle: SUN 0° (Torii front / behind intro camera), EL 55°
const SUN_AZ_DEG = 0;
const SUN_EL_DEG = 55;
const azRad = (SUN_AZ_DEG * Math.PI) / 180;
const elRad = (SUN_EL_DEG * Math.PI) / 180;
const SUN_DIR = new THREE.Vector3(
  Math.sin(azRad) * Math.cos(elRad),
  Math.sin(elRad),
  Math.cos(azRad) * Math.cos(elRad)
).normalize();

// Skip hidden spikes (5), ocean water (11), alpha-card foliage (1, 19)
const SKIP_MESHES = new Set([1, 5, 11, 19]);

const RAYS_PER_VERTEX = 24;
const AO_MAX_DIST = 5.8;
const BOUNCE_MAX_DIST = 12.0;
const SUN_SHADOW_MAX_DIST = 42.0;
const CELL_SIZE = 2.0;

function readGLB(filePath) {
  const buf = fs.readFileSync(filePath);
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  const magic = view.getUint32(0, true);
  if (magic !== 0x46546c67) throw new Error('Not a valid GLB');

  let offset = 12;
  let json = null;
  let bin = null;
  while (offset < buf.byteLength) {
    const chunkLen = view.getUint32(offset, true);
    const chunkType = view.getUint32(offset + 4, true);
    offset += 8;
    const chunkData = new Uint8Array(buf.buffer, buf.byteOffset + offset, chunkLen);
    if (chunkType === 0x4e4f534a) {
      json = JSON.parse(new TextDecoder().decode(chunkData));
    } else if (chunkType === 0x004e4942) {
      bin = chunkData;
    }
    offset += chunkLen;
  }
  return { json, bin };
}

function getComponentSize(componentType) {
  switch (componentType) {
    case 5120: // BYTE
    case 5121: // UNSIGNED_BYTE
      return 1;
    case 5122: // SHORT
    case 5123: // UNSIGNED_SHORT
      return 2;
    case 5125: // UNSIGNED_INT
    case 5126: // FLOAT
      return 4;
    default:
      throw new Error(`Unsupported componentType ${componentType}`);
  }
}

function getTypeCount(type) {
  switch (type) {
    case 'SCALAR': return 1;
    case 'VEC2': return 2;
    case 'VEC3': return 3;
    case 'VEC4': return 4;
    default: throw new Error(`Unsupported accessor type ${type}`);
  }
}

function readTypedValue(dv, byteOffset, componentType, normalized) {
  let v;
  switch (componentType) {
    case 5120: v = dv.getInt8(byteOffset); return normalized ? Math.max(v / 127, -1) : v;
    case 5121: v = dv.getUint8(byteOffset); return normalized ? v / 255 : v;
    case 5122: v = dv.getInt16(byteOffset, true); return normalized ? Math.max(v / 32767, -1) : v;
    case 5123: v = dv.getUint16(byteOffset, true); return normalized ? v / 65535 : v;
    case 5125: return dv.getUint32(byteOffset, true);
    case 5126: return dv.getFloat32(byteOffset, true);
    default: throw new Error(`Unsupported componentType ${componentType}`);
  }
}

async function decodeBufferView(json, bin, bvIndex, cache) {
  if (cache.has(bvIndex)) return cache.get(bvIndex);
  const bv = json.bufferViews[bvIndex];
  const ext = bv.extensions?.EXT_meshopt_compression;
  let out;
  if (ext) {
    const src = new Uint8Array(bin.buffer, bin.byteOffset + (ext.byteOffset || 0), ext.byteLength);
    out = new Uint8Array(ext.count * ext.byteStride);
    MeshoptDecoder.decodeGltfBuffer(out, ext.count, ext.byteStride, src, ext.mode, ext.filter || 'NONE');
  } else {
    out = new Uint8Array(bin.buffer, bin.byteOffset + (bv.byteOffset || 0), bv.byteLength);
  }
  cache.set(bvIndex, out);
  return out;
}

async function readAccessor(json, bin, accIndex, cache) {
  const acc = json.accessors[accIndex];
  const bv = json.bufferViews[acc.bufferView];
  const raw = await decodeBufferView(json, bin, acc.bufferView, cache);
  const dv = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
  const numComp = getTypeCount(acc.type);
  const compSize = getComponentSize(acc.componentType);
  const stride = bv.byteStride || numComp * compSize;
  const baseOffset = acc.byteOffset || 0;
  const normalized = Boolean(acc.normalized);

  const out = acc.type === 'SCALAR' && !normalized
    ? new Uint32Array(acc.count)
    : new Float32Array(acc.count * numComp);

  for (let i = 0; i < acc.count; i++) {
    const off = baseOffset + i * stride;
    for (let c = 0; c < numComp; c++) {
      out[i * numComp + c] = readTypedValue(dv, off + c * compSize, acc.componentType, normalized);
    }
  }
  return out;
}

function computeNodeWorldMatrices(json) {
  const nodes = json.nodes || [];
  const locals = nodes.map((n) => {
    const m = new THREE.Matrix4();
    if (n.matrix) {
      m.fromArray(n.matrix);
    } else {
      const t = n.translation ? new THREE.Vector3(...n.translation) : new THREE.Vector3();
      const q = n.rotation ? new THREE.Quaternion(...n.rotation) : new THREE.Quaternion();
      const s = n.scale ? new THREE.Vector3(...n.scale) : new THREE.Vector3(1, 1, 1);
      m.compose(t, q, s);
    }
    return m;
  });

  const worlds = nodes.map(() => new THREE.Matrix4());
  const visited = new Uint8Array(nodes.length);

  function visit(idx, parentMat) {
    if (visited[idx]) return;
    visited[idx] = 1;
    worlds[idx].multiplyMatrices(parentMat, locals[idx]);
    const children = nodes[idx].children || [];
    for (const c of children) visit(c, worlds[idx]);
  }

  const sceneNodes = json.scenes?.[json.scene || 0]?.nodes || [nodes.length - 1];
  const identity = new THREE.Matrix4();
  for (const r of sceneNodes) visit(r, identity);
  return worlds;
}

// Fast 3D Uniform Grid for Moller-Trumbore ray-triangle intersections
class UniformGrid {
  constructor(triangles, cellSize) {
    this.tris = triangles; // flat Float32Array: 12 floats per tri (ax,ay,az, e1x,e1y,e1z, e2x,e2y,e2z, nx,ny,nz)
    this.triCount = triangles.length / 12;
    this.cellSize = cellSize;
    this.invCell = 1 / cellSize;

    let minX = Infinity, minY = Infinity, minZ = Infinity;
    let maxX = -Infinity, maxY = -Infinity, maxZ = -Infinity;

    for (let i = 0; i < this.triCount; i++) {
      const o = i * 12;
      const ax = triangles[o], ay = triangles[o + 1], az = triangles[o + 2];
      const bx = ax + triangles[o + 3], by = ay + triangles[o + 4], bz = az + triangles[o + 5];
      const cx = ax + triangles[o + 6], cy = ay + triangles[o + 7], cz = az + triangles[o + 8];
      if (ax < minX) minX = ax; if (bx < minX) minX = bx; if (cx < minX) minX = cx;
      if (ay < minY) minY = ay; if (by < minY) minY = by; if (cy < minY) minY = cy;
      if (az < minZ) minZ = az; if (bz < minZ) minZ = bz; if (cz < minZ) minZ = cz;
      if (ax > maxX) maxX = ax; if (bx > maxX) maxX = bx; if (cx > maxX) maxX = cx;
      if (ay > maxY) maxY = ay; if (by > maxY) maxY = by; if (cy > maxY) maxY = cy;
      if (az > maxZ) maxZ = az; if (bz > maxZ) maxZ = bz; if (cz > maxZ) maxZ = cz;
    }

    this.minX = minX - 0.1;
    this.minY = minY - 0.1;
    this.minZ = minZ - 0.1;
    this.nx = Math.max(1, Math.ceil((maxX - this.minX + 0.2) * this.invCell));
    this.ny = Math.max(1, Math.ceil((maxY - this.minY + 0.2) * this.invCell));
    this.nz = Math.max(1, Math.ceil((maxZ - this.minZ + 0.2) * this.invCell));
    this.maxX = this.minX + this.nx * cellSize;
    this.maxY = this.minY + this.ny * cellSize;
    this.maxZ = this.minZ + this.nz * cellSize;

    const totalCells = this.nx * this.ny * this.nz;
    const counts = new Uint32Array(totalCells);

    // Pass 1: count triangles per cell
    for (let i = 0; i < this.triCount; i++) {
      const o = i * 12;
      const ax = triangles[o], ay = triangles[o + 1], az = triangles[o + 2];
      const bx = ax + triangles[o + 3], by = ay + triangles[o + 4], bz = az + triangles[o + 5];
      const cx = ax + triangles[o + 6], cy = ay + triangles[o + 7], cz = az + triangles[o + 8];

      const x0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - this.minX) * this.invCell));
      const y0 = Math.max(0, Math.floor((Math.min(ay, by, cy) - this.minY) * this.invCell));
      const z0 = Math.max(0, Math.floor((Math.min(az, bz, cz) - this.minZ) * this.invCell));
      const x1 = Math.min(this.nx - 1, Math.floor((Math.max(ax, bx, cx) - this.minX) * this.invCell));
      const y1 = Math.min(this.ny - 1, Math.floor((Math.max(ay, by, cy) - this.minY) * this.invCell));
      const z1 = Math.min(this.nz - 1, Math.floor((Math.max(az, bz, cz) - this.minZ) * this.invCell));

      for (let z = z0; z <= z1; z++) {
        const zOff = z * this.ny * this.nx;
        for (let y = y0; y <= y1; y++) {
          const yzOff = zOff + y * this.nx;
          for (let x = x0; x <= x1; x++) {
            counts[yzOff + x]++;
          }
        }
      }
    }

    // Prefix sum for CSR cell list
    this.cellStart = new Uint32Array(totalCells + 1);
    let sum = 0;
    for (let i = 0; i < totalCells; i++) {
      this.cellStart[i] = sum;
      sum += counts[i];
    }
    this.cellStart[totalCells] = sum;
    this.cellTris = new Uint32Array(sum);
    const cursor = new Uint32Array(this.cellStart.subarray(0, totalCells));

    // Pass 2: fill triangle indices
    for (let i = 0; i < this.triCount; i++) {
      const o = i * 12;
      const ax = triangles[o], ay = triangles[o + 1], az = triangles[o + 2];
      const bx = ax + triangles[o + 3], by = ay + triangles[o + 4], bz = az + triangles[o + 5];
      const cx = ax + triangles[o + 6], cy = ay + triangles[o + 7], cz = az + triangles[o + 8];

      const x0 = Math.max(0, Math.floor((Math.min(ax, bx, cx) - this.minX) * this.invCell));
      const y0 = Math.max(0, Math.floor((Math.min(ay, by, cy) - this.minY) * this.invCell));
      const z0 = Math.max(0, Math.floor((Math.min(az, bz, cz) - this.minZ) * this.invCell));
      const x1 = Math.min(this.nx - 1, Math.floor((Math.max(ax, bx, cx) - this.minX) * this.invCell));
      const y1 = Math.min(this.ny - 1, Math.floor((Math.max(ay, by, cy) - this.minY) * this.invCell));
      const z1 = Math.min(this.nz - 1, Math.floor((Math.max(az, bz, cz) - this.minZ) * this.invCell));

      for (let z = z0; z <= z1; z++) {
        const zOff = z * this.ny * this.nx;
        for (let y = y0; y <= y1; y++) {
          const yzOff = zOff + y * this.nx;
          for (let x = x0; x <= x1; x++) {
            this.cellTris[cursor[yzOff + x]++] = i;
          }
        }
      }
    }
  }

  // Returns closest hit distance < maxDist (or -1) and writes hit normal to outHit[0..2]
  trace(ox, oy, oz, dx, dy, dz, maxDist, anyHit, outHit) {
    // Ray-AABB entry
    let tMin = 0.0;
    let tMax = maxDist;

    const invDx = dx !== 0 ? 1 / dx : 1e30;
    const invDy = dy !== 0 ? 1 / dy : 1e30;
    const invDz = dz !== 0 ? 1 / dz : 1e30;

    let tx1 = (this.minX - ox) * invDx;
    let tx2 = (this.maxX - ox) * invDx;
    tMin = Math.max(tMin, Math.min(tx1, tx2));
    tMax = Math.min(tMax, Math.max(tx1, tx2));

    let ty1 = (this.minY - oy) * invDy;
    let ty2 = (this.maxY - oy) * invDy;
    tMin = Math.max(tMin, Math.min(ty1, ty2));
    tMax = Math.min(tMax, Math.max(ty1, ty2));

    let tz1 = (this.minZ - oz) * invDz;
    let tz2 = (this.maxZ - oz) * invDz;
    tMin = Math.max(tMin, Math.min(tz1, tz2));
    tMax = Math.min(tMax, Math.max(tz1, tz2));

    if (tMax < tMin || tMax <= 0) return -1;

    const sx = ox + dx * (tMin + 1e-4);
    const sy = oy + dy * (tMin + 1e-4);
    const sz = oz + dz * (tMin + 1e-4);

    let ix = Math.min(this.nx - 1, Math.max(0, Math.floor((sx - this.minX) * this.invCell)));
    let iy = Math.min(this.ny - 1, Math.max(0, Math.floor((sy - this.minY) * this.invCell)));
    let iz = Math.min(this.nz - 1, Math.max(0, Math.floor((sz - this.minZ) * this.invCell)));

    const stepX = dx > 0 ? 1 : dx < 0 ? -1 : 0;
    const stepY = dy > 0 ? 1 : dy < 0 ? -1 : 0;
    const stepZ = dz > 0 ? 1 : dz < 0 ? -1 : 0;

    const tDeltaX = stepX !== 0 ? Math.abs(this.cellSize * invDx) : 1e30;
    const tDeltaY = stepY !== 0 ? Math.abs(this.cellSize * invDy) : 1e30;
    const tDeltaZ = stepZ !== 0 ? Math.abs(this.cellSize * invDz) : 1e30;

    let tNextX = stepX > 0
      ? ((this.minX + (ix + 1) * this.cellSize) - ox) * invDx
      : stepX < 0
        ? ((this.minX + ix * this.cellSize) - ox) * invDx
        : 1e30;
    let tNextY = stepY > 0
      ? ((this.minY + (iy + 1) * this.cellSize) - oy) * invDy
      : stepY < 0
        ? ((this.minY + iy * this.cellSize) - oy) * invDy
        : 1e30;
    let tNextZ = stepZ > 0
      ? ((this.minZ + (iz + 1) * this.cellSize) - oz) * invDz
      : stepZ < 0
        ? ((this.minZ + iz * this.cellSize) - oz) * invDz
        : 1e30;

    let bestT = maxDist;
    let hitTri = -1;
    const tris = this.tris;
    const cellStart = this.cellStart;
    const cellTris = this.cellTris;
    const nx = this.nx;
    const nxy = this.nx * this.ny;

    while (true) {
      const cellIdx = iz * nxy + iy * nx + ix;
      const start = cellStart[cellIdx];
      const end = cellStart[cellIdx + 1];

      for (let k = start; k < end; k++) {
        const ti = cellTris[k];
        const o = ti * 12;
        const e1x = tris[o + 3], e1y = tris[o + 4], e1z = tris[o + 5];
        const e2x = tris[o + 6], e2y = tris[o + 7], e2z = tris[o + 8];

        // h = d x e2
        const hx = dy * e2z - dz * e2y;
        const hy = dz * e2x - dx * e2z;
        const hz = dx * e2y - dy * e2x;
        const det = e1x * hx + e1y * hy + e1z * hz;
        if (det > -1e-7 && det < 1e-7) continue;

        const invDet = 1 / det;
        const tvecX = ox - tris[o];
        const tvecY = oy - tris[o + 1];
        const tvecZ = oz - tris[o + 2];
        const u = (tvecX * hx + tvecY * hy + tvecZ * hz) * invDet;
        if (u < 0 || u > 1) continue;

        const qx = tvecY * e1z - tvecZ * e1y;
        const qy = tvecZ * e1x - tvecX * e1z;
        const qz = tvecX * e1y - tvecY * e1x;
        const v = (dx * qx + dy * qy + dz * qz) * invDet;
        if (v < 0 || u + v > 1) continue;

        const t = (e2x * qx + e2y * qy + e2z * qz) * invDet;
        // Skip ultra-close self-hits and immediate backface exits on thin double-sided roof/wall shells
        if (t > 0.12 && t < bestT && (det > 0 || t > 0.45)) {
          if (anyHit) return t;
          bestT = t;
          hitTri = ti;
        }
      }

      const nextT = Math.min(tNextX, tNextY, tNextZ);
      if (hitTri !== -1 && bestT <= nextT + 1e-4) break;
      if (nextT > tMax) break;

      if (tNextX <= tNextY && tNextX <= tNextZ) {
        ix += stepX;
        tNextX += tDeltaX;
        if (ix < 0 || ix >= this.nx) break;
      } else if (tNextY <= tNextZ) {
        iy += stepY;
        tNextY += tDeltaY;
        if (iy < 0 || iy >= this.ny) break;
      } else {
        iz += stepZ;
        tNextZ += tDeltaZ;
        if (iz < 0 || iz >= this.nz) break;
      }
    }

    if (hitTri !== -1) {
      if (outHit) {
        const o = hitTri * 12;
        outHit[0] = tris[o + 9];
        outHit[1] = tris[o + 10];
        outHit[2] = tris[o + 11];
      }
      return bestT;
    }
    return -1;
  }
}

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

async function main() {
  const t0 = performance.now();
  await MeshoptDecoder.ready;

  const { json, bin } = readGLB(GLB_PATH);
  const worldMatrices = computeNodeWorldMatrices(json);
  const bvCache = new Map();

  // Map meshIndex -> node world matrix
  const meshWorld = new Map();
  json.nodes.forEach((n, idx) => {
    if (n.mesh !== undefined) meshWorld.set(n.mesh, worldMatrices[idx]);
  });

  const decodedMeshes = [];
  let totalTris = 0;

  for (let mIdx = 0; mIdx < json.meshes.length; mIdx++) {
    if (SKIP_MESHES.has(mIdx)) continue;
    const prim = json.meshes[mIdx].primitives[0];
    const pos = await readAccessor(json, bin, prim.attributes.POSITION, bvCache);
    const nrm = await readAccessor(json, bin, prim.attributes.NORMAL, bvCache);
    const idx = await readAccessor(json, bin, prim.indices, bvCache);

    const mat = meshWorld.get(mIdx) || new THREE.Matrix4();
    const nrmMat = new THREE.Matrix3().getNormalMatrix(mat);
    const vCount = pos.length / 3;
    const wPos = new Float32Array(vCount * 3);
    const wNrm = new Float32Array(vCount * 3);

    const tmpV = new THREE.Vector3();
    const tmpN = new THREE.Vector3();
    for (let i = 0; i < vCount; i++) {
      tmpV.set(pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]).applyMatrix4(mat);
      wPos[i * 3] = tmpV.x;
      wPos[i * 3 + 1] = tmpV.y;
      wPos[i * 3 + 2] = tmpV.z;

      tmpN.set(nrm[i * 3], nrm[i * 3 + 1], nrm[i * 3 + 2]).applyMatrix3(nrmMat).normalize();
      wNrm[i * 3] = tmpN.x;
      wNrm[i * 3 + 1] = tmpN.y;
      wNrm[i * 3 + 2] = tmpN.z;
    }

    decodedMeshes.push({ meshIndex: mIdx, vCount, wPos, wNrm, idx });
    totalTris += idx.length / 3;
  }

  console.log(`Decoded ${decodedMeshes.length} static meshes (${totalTris} triangles) in ${((performance.now() - t0) / 1000).toFixed(2)}s`);

  // Pack world-space triangles for the uniform grid
  const triangles = new Float32Array(totalTris * 12);
  let tCursor = 0;
  for (const m of decodedMeshes) {
    const { wPos, idx } = m;
    for (let i = 0; i < idx.length; i += 3) {
      const ia = idx[i] * 3;
      const ib = idx[i + 1] * 3;
      const ic = idx[i + 2] * 3;
      const ax = wPos[ia], ay = wPos[ia + 1], az = wPos[ia + 2];
      const e1x = wPos[ib] - ax, e1y = wPos[ib + 1] - ay, e1z = wPos[ib + 2] - az;
      const e2x = wPos[ic] - ax, e2y = wPos[ic + 1] - ay, e2z = wPos[ic + 2] - az;
      // Face normal
      let fnx = e1y * e2z - e1z * e2y;
      let fny = e1z * e2x - e1x * e2z;
      let fnz = e1x * e2y - e1y * e2x;
      const len = Math.hypot(fnx, fny, fnz);
      if (len < 1e-7) continue;
      fnx /= len; fny /= len; fnz /= len;

      const o = tCursor * 12;
      triangles[o] = ax; triangles[o + 1] = ay; triangles[o + 2] = az;
      triangles[o + 3] = e1x; triangles[o + 4] = e1y; triangles[o + 5] = e1z;
      triangles[o + 6] = e2x; triangles[o + 7] = e2y; triangles[o + 8] = e2z;
      triangles[o + 9] = fnx; triangles[o + 10] = fny; triangles[o + 11] = fnz;
      tCursor++;
    }
  }

  const grid = new UniformGrid(triangles.subarray(0, tCursor * 12), CELL_SIZE);
  console.log(`Built 3D grid ${grid.nx}x${grid.ny}x${grid.nz} (${tCursor} valid tris) in ${((performance.now() - t0) / 1000).toFixed(2)}s`);

  // Precompute Fibonacci cosine-weighted hemisphere base samples
  const goldenAngle = Math.PI * (3 - Math.sqrt(5));
  const baseSamples = new Float32Array(RAYS_PER_VERTEX * 3);
  for (let s = 0; s < RAYS_PER_VERTEX; s++) {
    const u = (s + 0.5) / RAYS_PER_VERTEX;
    const r = Math.sqrt(u); // cosine-weighted
    const z = Math.sqrt(Math.max(0.02, 1 - u));
    const phi = s * goldenAngle;
    baseSamples[s * 3] = Math.cos(phi) * r;
    baseSamples[s * 3 + 1] = Math.sin(phi) * r;
    baseSamples[s * 3 + 2] = z;
  }

  const hitNormal = new Float32Array(3);
  const sunX = SUN_DIR.x, sunY = SUN_DIR.y, sunZ = SUN_DIR.z;

  const bakedResults = [];
  let totalVerts = 0;
  const bakeStart = performance.now();

  for (const m of decodedMeshes) {
    const { meshIndex, vCount, wPos, wNrm } = m;
    const outBytes = new Uint8Array(vCount * 3);
    totalVerts += vCount;

    let sumAO = 0, sumBounce = 0, sumSky = 0;

    for (let i = 0; i < vCount; i++) {
      const px = wPos[i * 3], py = wPos[i * 3 + 1], pz = wPos[i * 3 + 2];
      const nx = wNrm[i * 3], ny = wNrm[i * 3 + 1], nz = wNrm[i * 3 + 2];

      // Build tangent basis around vertex normal
      const upX = Math.abs(ny) < 0.9 ? 0 : 1;
      const upY = Math.abs(ny) < 0.9 ? 1 : 0;
      const upZ = 0;
      let tx = upY * nz - upZ * ny;
      let ty = upZ * nx - upX * nz;
      let tz = upX * ny - upY * nx;
      const tLen = Math.hypot(tx, ty, tz) || 1;
      tx /= tLen; ty /= tLen; tz /= tLen;
      const bx = ny * tz - nz * ty;
      const by = nz * tx - nx * tz;
      const bz = nx * ty - ny * tx;

      // Per-vertex deterministic spin to eliminate directional banding
      const h = Math.sin(px * 12.9898 + py * 78.233 + pz * 37.719) * 43758.5453;
      const spin = (h - Math.floor(h)) * Math.PI * 2;
      const cosS = Math.cos(spin), sinS = Math.sin(spin);

      const ox = px + nx * 0.10;
      const oy = py + ny * 0.10;
      const oz = pz + nz * 0.10;

      let occAccum = 0;
      let bounceAccum = 0;
      let skyAccum = 0;

      for (let s = 0; s < RAYS_PER_VERTEX; s++) {
        const lx0 = baseSamples[s * 3];
        const ly0 = baseSamples[s * 3 + 1];
        const lz = baseSamples[s * 3 + 2];
        const lx = lx0 * cosS - ly0 * sinS;
        const ly = lx0 * sinS + ly0 * cosS;

        const dx = tx * lx + bx * ly + nx * lz;
        const dy = ty * lx + by * ly + ny * lz;
        const dz = tz * lx + bz * ly + nz * lz;

        const t = grid.trace(ox, oy, oz, dx, dy, dz, BOUNCE_MAX_DIST, false, hitNormal);
        if (t > 0) {
          // Distance-attenuated architectural contact AO (only within AO_MAX_DIST so courtyards stay open & airy!)
          if (t < AO_MAX_DIST) {
            const occW = 1.0 - smoothstep(0.35, AO_MAX_DIST, t);
            occAccum += occW;
          }

          // Indirect 1-bounce GI from sunlit surfaces (especially sunlit stone/ground/paths!)
          let hnx = hitNormal[0], hny = hitNormal[1], hnz = hitNormal[2];
          if (hnx * dx + hny * dy + hnz * dz > 0) {
            hnx = -hnx; hny = -hny; hnz = -hnz;
          }
          const hitSunDot = hnx * sunX + hny * sunY + hnz * sunZ;
          if (hitSunDot > 0.05) {
            const hx = ox + dx * t + hnx * 0.10;
            const hy = oy + dy * t + hny * 0.10;
            const hz = oz + dz * t + hnz * 0.10;
            const sunBlocked = grid.trace(hx, hy, hz, sunX, sunY, sunZ, SUN_SHADOW_MAX_DIST, true, null);
            if (sunBlocked < 0) {
              // Upward-facing sunlit stone/courtyard bounces warmer & stronger into eaves/pillars
              const stoneBoost = hny > 0.35 ? 1.55 : 0.9;
              const distAtten = 1.0 / (1.0 + 0.075 * t * t);
              bounceAccum += hitSunDot * stoneBoost * distAtten;
            }
          }
        } else {
          // Escaped to sky
          skyAccum += Math.max(0.20, Math.min(1.0, dy * 0.65 + 0.35));
        }
      }

      const rawAO = 1.0 - occAccum / RAYS_PER_VERTEX;
      // Keep AO sculpted & dimensional (0.42..1.0) so crevices have crisp depth without ever crushing to black!
      const ao = Math.max(0.42, Math.min(1.0, Math.pow(Math.max(0, rawAO), 0.68)));
      const warmBounce = Math.max(0.0, Math.min(1.0, (bounceAccum / RAYS_PER_VERTEX) * 2.35));
      const skyVis = Math.max(0.16, Math.min(1.0, skyAccum / RAYS_PER_VERTEX));

      outBytes[i * 3] = Math.round(ao * 255);
      outBytes[i * 3 + 1] = Math.round(warmBounce * 255);
      outBytes[i * 3 + 2] = Math.round(skyVis * 255);

      sumAO += ao;
      sumBounce += warmBounce;
      sumSky += skyVis;
    }

    bakedResults.push({ meshIndex, vCount, data: outBytes });
    console.log(
      `  mesh_${meshIndex} (${vCount} verts): avg AO=${(sumAO / vCount).toFixed(3)}, warmBounce=${(sumBounce / vCount).toFixed(3)}, skyVis=${(sumSky / vCount).toFixed(3)}`
    );
  }

  // Write compact binary sidecar file
  let totalSize = 12; // magic + version + count
  for (const r of bakedResults) {
    const padded = (r.data.byteLength + 3) & ~3;
    totalSize += 8 + padded;
  }

  const outBuf = new Uint8Array(totalSize);
  const dv = new DataView(outBuf.buffer);
  outBuf[0] = 0x47; // 'G'
  outBuf[1] = 0x49; // 'I'
  outBuf[2] = 0x41; // 'A'
  outBuf[3] = 0x4f; // 'O'
  dv.setUint32(4, 1, true);
  dv.setUint32(8, bakedResults.length, true);

  let ptr = 12;
  for (const r of bakedResults) {
    dv.setUint32(ptr, r.meshIndex, true);
    dv.setUint32(ptr + 4, r.vCount, true);
    ptr += 8;
    outBuf.set(r.data, ptr);
    ptr += (r.data.byteLength + 3) & ~3;
  }

  fs.writeFileSync(OUT_PATH, outBuf);
  const elapsed = ((performance.now() - bakeStart) / 1000).toFixed(2);
  console.log(`\nBaked ${totalVerts} vertices across ${bakedResults.length} meshes in ${elapsed}s -> ${OUT_PATH} (${(totalSize / 1024).toFixed(1)} KB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
