import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { BAKED_CASH_COUNT, BAKED_CASH_DATA, BAKED_CASH_STRIDE, BAKED_SIM_DURATION } from './bakedCashSim.js';

/**
 * Shogunate Treasury Glass Display Case + Pre-Baked 3D Falling & Stacking Cash Simulation.
 *
 * - Uses the user's cleaned wider-than-tall open-top Glass Case + Bottom Slab (glass_case.glb, statue removed!)
 * - Uses real 3D cash bundles extracted from DOLLARS MONEY.glb (cash_bundle.glb) in 1 GPU InstancedMesh draw call!
 * - Zero live physics CPU overhead: plays back offline-baked gravity, tumble, bounce & stacking trajectories
 *   packed along the front glass face, side glass walls & top surface + a synced rising cash-textured inner core.
 * - Pouring stops cleanly once the tank is full, and `fillProgress` hits 1.0 (₹1,00,000 jackpot) on that exact beat!
 */
export function buildPrizePotExperience({ isMobile = false } = {}) {
  const group = new THREE.Group();
  group.name = 'shogunate_treasury_glass_case';
  // Positioned right in the center of the open courtyard between the Torii gate and the inner wall
  group.position.set(0, 0.02, 52.0);
  group.visible = false;

  const loader = new GLTFLoader();
  const texLoader = new THREE.TextureLoader();

  // ---- 1. Load & Style Cleaned Open-Top Glass Display Case + Bottom Slab ----
  const caseHolder = new THREE.Group();
  group.add(caseHolder);

  loader.load(
    '/models/treasury/glass_case.glb',
    (gltf) => {
      const root = gltf.scene;
      root.traverse((o) => {
        if (!o.isMesh) return;
        const n = (o.name || '').toLowerCase();
        if (n.includes('glasswalls')) {
          o.material = new THREE.MeshPhysicalMaterial({
            color: 0xe6f7ff,
            transparent: true,
            opacity: 0.16,
            roughness: 0.05,
            metalness: 0.05,
            reflectivity: 0.9,
            clearcoat: 1.0,
            clearcoatRoughness: 0.04,
            depthWrite: false,
            side: THREE.DoubleSide,
          });
          o.renderOrder = 6;
          o.castShadow = false;
          o.receiveShadow = false;
        } else if (n.includes('baseplinth')) {
          // Real bottom pedestal slab from the model -> warm Japanese limestone/travertine (NOT black!)
          o.material = new THREE.MeshStandardMaterial({
            color: 0xd8cdb8,
            roughness: 0.55,
            metalness: 0.08,
          });
          o.castShadow = true;
          o.receiveShadow = true;
        } else {
          // Hide opaque inner/outer solid box faces (GlassFrame / BottomSlab side walls) that blocked the glass!
          o.visible = false;
        }
      });
      caseHolder.add(root);
    },
    undefined,
    (err) => console.warn('glass_case.glb load failed:', err)
  );

  // Clean sunlit stone display slab directly under the crystal glass walls
  const slabMesh = new THREE.Mesh(
    new THREE.BoxGeometry(5.1, 0.24, 3.3),
    new THREE.MeshStandardMaterial({ color: 0xd6cab4, roughness: 0.58, metalness: 0.08 })
  );
  slabMesh.position.y = 0.12;
  slabMesh.receiveShadow = true;
  slabMesh.castShadow = true;
  group.add(slabMesh);

  // Sleek thin brushed-bronze corner glass framing strips (never obstructs the glass view!)
  const rimEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(4.78, 2.42, 2.98));
  const rimLines = new THREE.LineSegments(
    rimEdges,
    new THREE.LineBasicMaterial({ color: 0xfff6e5, transparent: true, opacity: 0.65 })
  );
  rimLines.position.y = 1.44;
  rimLines.renderOrder = 7;
  group.add(rimLines);

  // ---- 2. Synced Rising Cash-Textured Inner Core Filler (Hollow-Core Trick — 12 tris, 1 draw call!) ----
  // Recessed safely behind the front/side/top real 3D cash bundles so ZERO hollow gaps show through the glass!
  const coreTex = texLoader.load('/textures/cash_bill.webp');
  coreTex.wrapS = THREE.RepeatWrapping;
  coreTex.wrapT = THREE.RepeatWrapping;
  coreTex.repeat.set(6, 4);
  coreTex.colorSpace = THREE.SRGBColorSpace;

  const coreGeo = new THREE.BoxGeometry(3.62, 1.0, 1.92);
  coreGeo.translate(0, 0.5, 0); // scale.y grows cleanly upward from y = 0.16!
  const coreMat = new THREE.MeshStandardMaterial({
    map: coreTex,
    color: 0x9aa689, // slightly shaded interior core so outer 3D bundles pop with crisp depth!
    roughness: 0.85,
    metalness: 0.04,
  });
  const innerCore = new THREE.Mesh(coreGeo, coreMat);
  innerCore.position.set(0, 0.16, -0.14);
  innerCore.scale.set(1, 0.001, 1);
  innerCore.visible = false;
  innerCore.renderOrder = 2;
  group.add(innerCore);

  // ---- 3. Pre-Baked 3D Cash Bundles (1 GPU InstancedMesh draw call using real DOLLARS MONEY.glb!) ----
  const activeCount = isMobile ? Math.min(168, BAKED_CASH_COUNT) : BAKED_CASH_COUNT;
  let cashInstanced = null;

  const dummy = new THREE.Object3D();
  const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);

  loader.load(
    '/models/treasury/cash_bundle.glb',
    (gltf) => {
      let srcMesh = null;
      gltf.scene.traverse((o) => {
        if (o.isMesh && !srcMesh) srcMesh = o;
      });
      if (!srcMesh) return;

      const mat = srcMesh.material.clone();
      if (mat.map) {
        mat.map.colorSpace = THREE.SRGBColorSpace;
        mat.map.anisotropy = isMobile ? 2 : 4;
      }
      mat.color = new THREE.Color(0xffffff);
      mat.emissive = new THREE.Color(0x1f2b1b);
      mat.emissiveIntensity = 0.28;
      mat.roughness = 0.68;
      mat.metalness = 0.04;

      cashInstanced = new THREE.InstancedMesh(srcMesh.geometry, mat, activeCount);
      cashInstanced.name = 'baked_cash_bundles';
      cashInstanced.frustumCulled = false;
      cashInstanced.castShadow = !isMobile;
      cashInstanced.receiveShadow = true;
      cashInstanced.renderOrder = 3;

      for (let i = 0; i < activeCount; i++) {
        cashInstanced.setMatrixAt(i, zeroMat);
      }
      cashInstanced.instanceMatrix.needsUpdate = true;
      group.add(cashInstanced);
    },
    undefined,
    (err) => console.warn('cash_bundle.glb load failed:', err)
  );

  // ---- 4. Playback State (Zero Live Physics — Exact Sync with ₹1,00,000 Counter!) ----
  let isActive = false;
  let wallElapsed = 0;
  let simTime = 0;
  let popScale = 0;
  let tiltBoost = 0;
  let fillProgress = 0;
  let isFinished = false;
  let lastRenderedSimTime = -1;

  function resetRain() {
    wallElapsed = 0;
    simTime = 0;
    fillProgress = 0;
    isFinished = false;
    lastRenderedSimTime = -1;
    innerCore.visible = false;
    innerCore.scale.y = 0.001;
    if (cashInstanced) {
      for (let i = 0; i < activeCount; i++) {
        cashInstanced.setMatrixAt(i, zeroMat);
      }
      cashInstanced.instanceMatrix.needsUpdate = true;
    }
  }

  function setActive(active) {
    if (active && !isActive) {
      resetRain();
    }
    isActive = active;
  }

  function update(dt) {
    const targetPop = isActive ? 1 : 0;
    popScale += (targetPop - popScale) * (1 - Math.exp(-6.5 * dt));

    if (popScale < 0.006 && !isActive) {
      group.visible = false;
      return { tiltBoost: 0, fillProgress: 0, shakeAmp: 0, isFinished: false };
    }

    group.visible = true;
    const easePop = 1 - Math.pow(1 - Math.min(1, popScale), 3);
    group.scale.setScalar(0.05 + 0.95 * easePop);

    const targetTilt = isActive ? 1.55 : 0;
    tiltBoost += (targetTilt - tiltBoost) * (1 - Math.exp(-3.4 * dt));

    let shakeAmp = 0;

    if (isActive && popScale > 0.35) {
      wallElapsed += dt;

      // Subtle cinematic slow-mo speed ramp right as the first dramatic wave pours in (1.0 -> 0.42x -> 1.0)
      let timeScale = 1.0;
      if (wallElapsed >= 0.45 && wallElapsed < 1.15) {
        const u = (wallElapsed - 0.45) / 0.70;
        timeScale = 1.0 - 0.58 * (u * u * (3 - 2 * u));
      } else if (wallElapsed >= 1.15 && wallElapsed < 1.85) {
        timeScale = 0.42;
      } else if (wallElapsed >= 1.85 && wallElapsed < 2.65) {
        const u = (wallElapsed - 1.85) / 0.80;
        timeScale = 0.42 + 0.58 * (u * u * (3 - 2 * u));
      }

      if (!isFinished) {
        simTime = Math.min(BAKED_SIM_DURATION, simTime + dt * timeScale);
        // Exact 1:1 sync: counter reaches ₹1,00,000 at the EXACT moment the glass tank fills & pouring stops!
        fillProgress = THREE.MathUtils.clamp(simTime / BAKED_SIM_DURATION, 0, 1);

        // Subtle tactile impact vibration while cash bundles slam into the glass tank
        if (simTime > 0.55 && simTime < BAKED_SIM_DURATION - 0.15) {
          shakeAmp = 0.024 * (0.45 + 0.55 * fillProgress);
        }
        if (simTime >= BAKED_SIM_DURATION) {
          isFinished = true;
          fillProgress = 1.0;
        }
      } else {
        fillProgress = 1.0;
        // Brief celebratory jackpot settle thump right when it hits ₹1,00,000
        const postDone = wallElapsed - 5.4;
        if (postDone >= 0 && postDone < 0.38) {
          shakeAmp = 0.055 * (1.0 - postDone / 0.38);
        }
      }

      // Update synced rising inner filler core (lags slightly behind outer 3D bundles so bundles lead visibly!)
      const coreFill = THREE.MathUtils.clamp((simTime - 0.55) / (BAKED_SIM_DURATION - 0.85), 0, 1);
      if (coreFill > 0.005) {
        innerCore.visible = true;
        innerCore.scale.y = 0.05 + coreFill * 2.12;
      } else {
        innerCore.visible = false;
      }

      // Play back pre-baked trajectories (skip matrix uploads completely once settled = 0 CPU cost!)
      if (cashInstanced && Math.abs(simTime - lastRenderedSimTime) > 0.0005) {
        lastRenderedSimTime = simTime;
        const stepIdx = activeCount < BAKED_CASH_COUNT ? BAKED_CASH_COUNT / activeCount : 1;

        for (let i = 0; i < activeCount; i++) {
          const srcIdx = Math.min(BAKED_CASH_COUNT - 1, Math.floor(i * stepIdx));
          const o = srcIdx * BAKED_CASH_STRIDE;

          const tStart = BAKED_CASH_DATA[o];
          if (simTime < tStart) {
            cashInstanced.setMatrixAt(i, zeroMat);
            continue;
          }

          const fallDur = BAKED_CASH_DATA[o + 1];
          const sx = BAKED_CASH_DATA[o + 2];
          const sy = BAKED_CASH_DATA[o + 3];
          const sz = BAKED_CASH_DATA[o + 4];
          const rx = BAKED_CASH_DATA[o + 5];
          const ry = BAKED_CASH_DATA[o + 6];
          const rz = BAKED_CASH_DATA[o + 7];
          const restRx = BAKED_CASH_DATA[o + 8];
          const restRy = BAKED_CASH_DATA[o + 9];
          const restRz = BAKED_CASH_DATA[o + 10];
          const spinX = BAKED_CASH_DATA[o + 11];
          const spinY = BAKED_CASH_DATA[o + 12];
          const spinZ = BAKED_CASH_DATA[o + 13];
          const sc = BAKED_CASH_DATA[o + 14];

          const localT = simTime - tStart;
          if (localT < fallDur) {
            // Free-fall under gravity (u^2 vertical acceleration + smooth horizontal drift into glass tank)
            const u = localT / fallDur;
            const uHoriz = 1 - Math.pow(1 - u, 1.65);
            dummy.position.set(
              sx + (rx - sx) * uHoriz,
              sy + (ry - sy) * (u * u),
              sz + (rz - sz) * uHoriz
            );
            // Aerial tumble smoothly dampens into final resting orientation right before impact
            const tumble = Math.pow(1 - u, 1.35);
            dummy.rotation.set(
              restRx + spinX * tumble,
              restRy + spinY * tumble,
              restRz + spinZ * tumble
            );
          } else {
            const post = localT - fallDur;
            const bounceDur = 0.28;
            if (post < bounceDur) {
              const bp = post / bounceDur;
              const bounceY = Math.sin(bp * Math.PI) * 0.22 * (1 - bp);
              const wobble = Math.sin(bp * Math.PI * 2.0) * 0.14 * (1 - bp);
              dummy.position.set(rx, ry + bounceY, rz);
              dummy.rotation.set(restRx + wobble, restRy, restRz - wobble * 0.8);
            } else {
              // 100% settled permanently inside the glass tank!
              dummy.position.set(rx, ry, rz);
              dummy.rotation.set(restRx, restRy, restRz);
            }
          }

          dummy.scale.setScalar(sc);
          dummy.updateMatrix();
          cashInstanced.setMatrixAt(i, dummy.matrix);
        }
        cashInstanced.instanceMatrix.needsUpdate = true;
      }
    }

    return { tiltBoost, fillProgress, shakeAmp, isFinished };
  }

  return { group, setActive, resetRain, update };
}
