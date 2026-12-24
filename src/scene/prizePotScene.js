import * as THREE from 'three';

/**
 * Shogunate Treasury — Crystal Museum Glass Display Tank + Real Blender Bullet
 * Rigid-Body 520-Stack $100 Cash Avalanche + 650 Fluttering Loose $100 Bills!
 *
 * - ZERO fake inner box! All 520 real 3D $100 cash stacks were physically simulated
 *   in Blender 5.3 Bullet Rigid-Body Physics (colliding with the floor, 4 glass walls,
 *   and each other until filling the 2.65m glass tank right to the brim!).
 * - Zero live physics CPU cost at runtime: smoothly interpolates (lerp + slerp)
 *   the pre-baked 540 KB binary trajectory file (cash_physics.bin) in 1 GPU draw call!
 * - Plus 650 real curved loose $100 bills pouring in a dramatic MrBeast waterfall
 *   that stops cleanly right as the tank fills and the ₹1,00,000 counter hits jackpot.
 */
export function buildPrizePotExperience({ isMobile = false } = {}) {
  const group = new THREE.Group();
  group.name = 'shogunate_treasury_glass_case';
  group.position.set(0, 0.02, 52.0);
  group.visible = false;

  const texLoader = new THREE.TextureLoader();

  // ---- 1. Real Crisp $100 Bill Textures (from user's DOLLARS MONEY.zip) ----
  const billFrontTex = texLoader.load('/textures/bill_front.webp');
  billFrontTex.colorSpace = THREE.SRGBColorSpace;
  billFrontTex.anisotropy = isMobile ? 2 : 4;

  const billBackTex = texLoader.load('/textures/bill_back.webp');
  billBackTex.colorSpace = THREE.SRGBColorSpace;
  billBackTex.anisotropy = isMobile ? 2 : 4;

  const stackSidesTex = texLoader.load('/textures/stack_sides.webp');
  stackSidesTex.colorSpace = THREE.SRGBColorSpace;
  stackSidesTex.anisotropy = isMobile ? 2 : 4;

  // ---- 2. Wide, Open-Top Crystal Museum Glass Tank + Sunlit Limestone Slab ----
  // Dimensions match Blender Bullet physics colliders: 4.64m wide x 2.84m deep x 2.40m glass height!
  const basePlinth = new THREE.Mesh(
    new THREE.BoxGeometry(5.26, 0.09, 3.46),
    new THREE.MeshStandardMaterial({ color: 0x3b3026, roughness: 0.45, metalness: 0.25 })
  );
  basePlinth.position.y = 0.045;
  basePlinth.receiveShadow = true;
  basePlinth.castShadow = true;
  group.add(basePlinth);

  const stoneSlab = new THREE.Mesh(
    new THREE.BoxGeometry(5.02, 0.16, 3.22),
    new THREE.MeshStandardMaterial({ color: 0xe2d7c3, roughness: 0.52, metalness: 0.06 })
  );
  stoneSlab.position.y = 0.16;
  stoneSlab.receiveShadow = true;
  stoneSlab.castShadow = true;
  group.add(stoneSlab);

  // 4 Crystal-Clear Open-Top Glass Walls (Front, Back, Left, Right — NO top lid!)
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xe8f8ff,
    transparent: true,
    opacity: 0.14,
    roughness: 0.04,
    metalness: 0.06,
    reflectivity: 0.92,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const gw = 4.66;
  const gh = 2.42;
  const gd = 2.86;
  const glassY = 0.24 + gh * 0.5;

  const frontPane = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), glassMat);
  frontPane.position.set(0, glassY, gd * 0.5);
  frontPane.renderOrder = 6;
  group.add(frontPane);

  const backPane = new THREE.Mesh(new THREE.PlaneGeometry(gw, gh), glassMat);
  backPane.position.set(0, glassY, -gd * 0.5);
  backPane.rotation.y = Math.PI;
  backPane.renderOrder = 6;
  group.add(backPane);

  const leftPane = new THREE.Mesh(new THREE.PlaneGeometry(gd, gh), glassMat);
  leftPane.position.set(-gw * 0.5, glassY, 0);
  leftPane.rotation.y = -Math.PI * 0.5;
  leftPane.renderOrder = 6;
  group.add(leftPane);

  const rightPane = new THREE.Mesh(new THREE.PlaneGeometry(gd, gh), glassMat);
  rightPane.position.set(gw * 0.5, glassY, 0);
  rightPane.rotation.y = Math.PI * 0.5;
  rightPane.renderOrder = 6;
  group.add(rightPane);

  // Sleek ultra-thin brushed-gold glass corner trims + bright open-top glass rim edge
  const cornerMat = new THREE.MeshStandardMaterial({ color: 0xc9a968, roughness: 0.28, metalness: 0.78 });
  const postGeo = new THREE.BoxGeometry(0.055, gh + 0.04, 0.055);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(postGeo, cornerMat);
      post.position.set(sx * (gw * 0.5), glassY, sz * (gd * 0.5));
      post.renderOrder = 7;
      group.add(post);
    }
  }
  const rimEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(gw, gh, gd));
  const rimLines = new THREE.LineSegments(
    rimEdges,
    new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 })
  );
  rimLines.position.y = glassY;
  rimLines.renderOrder = 8;
  group.add(rimLines);

  // ---- 3. 520 Real 3D $100 Cash Stacks (Blender Bullet Rigid-Body Baked Physics — 1 Draw Call!) ----
  const stackGeo = new THREE.BoxGeometry(0.64, 0.16, 0.30);
  const sideMat = new THREE.MeshStandardMaterial({
    map: stackSidesTex,
    roughness: 0.72,
    metalness: 0.04,
    emissive: new THREE.Color(0x161a12),
    emissiveIntensity: 0.25,
  });
  const topMat = new THREE.MeshStandardMaterial({
    map: billFrontTex,
    roughness: 0.65,
    metalness: 0.05,
    emissive: new THREE.Color(0x181f15),
    emissiveIntensity: 0.28,
  });
  const botMat = new THREE.MeshStandardMaterial({
    map: billBackTex,
    roughness: 0.68,
    metalness: 0.05,
    emissive: new THREE.Color(0x181f15),
    emissiveIntensity: 0.28,
  });
  // BoxGeometry material order: +X, -X, +Y (top), -Y (bottom), +Z, -Z
  const stackMats = [sideMat, sideMat, topMat, botMat, sideMat, sideMat];

  let physCount = 0;
  let physNumKf = 0;
  let physDuration = 5.0;
  let physData = null; // Int16Array
  let stackInstanced = null;

  const tmpPosA = new THREE.Vector3();
  const tmpPosB = new THREE.Vector3();
  const tmpQuatA = new THREE.Quaternion();
  const tmpQuatB = new THREE.Quaternion();
  const tmpScale = new THREE.Vector3(1, 1, 1);
  const tmpMat = new THREE.Matrix4();
  const zeroMat = new THREE.Matrix4().makeScale(0, 0, 0);

  fetch('/models/treasury/cash_physics.bin')
    .then((r) => r.arrayBuffer())
    .then((buf) => {
      const hdr = new DataView(buf, 0, 12);
      physCount = hdr.getUint32(0, true);
      physNumKf = hdr.getUint32(4, true);
      physDuration = hdr.getFloat32(8, true);
      physData = new Int16Array(buf, 12);

      stackInstanced = new THREE.InstancedMesh(stackGeo, stackMats, physCount);
      stackInstanced.name = 'bullet_baked_cash_stacks';
      stackInstanced.frustumCulled = false;
      stackInstanced.castShadow = !isMobile;
      stackInstanced.receiveShadow = true;
      stackInstanced.renderOrder = 3;
      for (let i = 0; i < physCount; i++) {
        stackInstanced.setMatrixAt(i, zeroMat);
      }
      stackInstanced.instanceMatrix.needsUpdate = true;
      group.add(stackInstanced);
    })
    .catch((err) => console.warn('cash_physics.bin load failed:', err));

  // ---- 4. 650 Real Curved Fluttering Loose $100 Bills (MrBeast Waterfall Accent — 1 Draw Call!) ----
  const looseCount = isMobile ? 360 : 650;
  const billGeo = new THREE.PlaneGeometry(0.46, 0.22, 4, 2);
  // Give each bill a natural aerodynamic S-arch curve so it catches sunlight like real paper currency!
  const bPos = billGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const bx = bPos.getX(i);
    const by = bPos.getY(i);
    bPos.setZ(i, Math.sin((bx / 0.23) * Math.PI * 0.8) * 0.028 + Math.cos((by / 0.11) * Math.PI * 0.5) * 0.012);
  }
  billGeo.computeVertexNormals();

  const billMat = new THREE.MeshStandardMaterial({
    map: billFrontTex,
    roughness: 0.62,
    metalness: 0.05,
    side: THREE.DoubleSide,
    emissive: new THREE.Color(0x1b2417),
    emissiveIntensity: 0.30,
  });

  const looseInstanced = new THREE.InstancedMesh(billGeo, billMat, looseCount);
  looseInstanced.name = 'mrbeast_loose_bills';
  looseInstanced.frustumCulled = false;
  looseInstanced.renderOrder = 4;
  group.add(looseInstanced);

  const looseMeta = [];
  let seed = 9001;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < looseCount; i++) {
    const tNorm = i / looseCount;
    const tStart = tNorm * 3.65 + (rand() - 0.5) * 0.2;
    const fallDur = 0.85 + rand() * 0.55;
    const landX = (rand() - 0.5) * 4.25;
    const landZ = (rand() - 0.5) * 2.45;
    const landY = 0.32 + tNorm * 2.38 + (rand() - 0.5) * 0.12;
    looseMeta.push({
      tStart: Math.max(0, tStart),
      fallDur,
      spawnX: landX * 0.55 + (rand() - 0.5) * 1.6,
      spawnY: 8.5 + rand() * 4.5,
      spawnZ: landZ * 0.55 + (rand() - 0.5) * 1.2,
      landX,
      landY: Math.min(2.74, landY),
      landZ,
      phase: rand() * Math.PI * 2,
      spinY: (rand() - 0.5) * 9.0,
      restRy: (rand() - 0.5) * Math.PI * 2,
    });
    looseInstanced.setMatrixAt(i, zeroMat);
  }
  looseInstanced.instanceMatrix.needsUpdate = true;
  const dummy = new THREE.Object3D();

  // ---- 5. Playback Controller (Exact Sync with ₹1,00,000 Counter!) ----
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
    if (stackInstanced) {
      for (let i = 0; i < physCount; i++) stackInstanced.setMatrixAt(i, zeroMat);
      stackInstanced.instanceMatrix.needsUpdate = true;
    }
    for (let i = 0; i < looseCount; i++) looseInstanced.setMatrixAt(i, zeroMat);
    looseInstanced.instanceMatrix.needsUpdate = true;
  }

  function setActive(active) {
    if (active && !isActive) resetRain();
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

    const targetTilt = isActive ? 1.45 : 0;
    tiltBoost += (targetTilt - tiltBoost) * (1 - Math.exp(-3.4 * dt));

    let shakeAmp = 0;

    if (isActive && popScale > 0.35) {
      wallElapsed += dt;

      // Subtle cinematic slow-mo speed dip right as the massive torrent slams into the glass case (1.0 -> 0.45x -> 1.0)
      let timeScale = 1.0;
      if (wallElapsed >= 0.40 && wallElapsed < 1.05) {
        const u = (wallElapsed - 0.40) / 0.65;
        timeScale = 1.0 - 0.55 * (u * u * (3 - 2 * u));
      } else if (wallElapsed >= 1.05 && wallElapsed < 1.65) {
        timeScale = 0.45;
      } else if (wallElapsed >= 1.65 && wallElapsed < 2.35) {
        const u = (wallElapsed - 1.65) / 0.70;
        timeScale = 0.45 + 0.55 * (u * u * (3 - 2 * u));
      }

      if (!isFinished) {
        simTime = Math.min(physDuration, simTime + dt * timeScale);
        fillProgress = THREE.MathUtils.clamp(simTime / physDuration, 0, 1);

        if (simTime > 0.35 && simTime < physDuration - 0.20) {
          shakeAmp = 0.026 * (0.45 + 0.55 * fillProgress);
        }
        if (simTime >= physDuration) {
          isFinished = true;
          fillProgress = 1.0;
        }
      } else {
        fillProgress = 1.0;
        const postDone = wallElapsed - (physDuration + 0.65);
        if (postDone >= 0 && postDone < 0.38) {
          shakeAmp = 0.055 * (1.0 - postDone / 0.38);
        }
      }

      if (Math.abs(simTime - lastRenderedSimTime) > 0.0004) {
        lastRenderedSimTime = simTime;

        // 1. Play back 520 real Blender Bullet rigid-body cash stacks (lerp pos + slerp quat!)
        if (stackInstanced && physData && physNumKf > 1) {
          const kfFloat = (simTime / Math.max(0.01, physDuration)) * (physNumKf - 1);
          const kf0 = Math.min(physNumKf - 1, Math.floor(kfFloat));
          const kf1 = Math.min(physNumKf - 1, kf0 + 1);
          const alpha = kfFloat - kf0;

          const strideFrame = physCount * 7;
          const base0 = kf0 * strideFrame;
          const base1 = kf1 * strideFrame;

          for (let i = 0; i < physCount; i++) {
            const o0 = base0 + i * 7;
            const o1 = base1 + i * 7;

            const y0 = physData[o0 + 1] * 0.001;
            const y1 = physData[o1 + 1] * 0.001;
            const py = y0 + (y1 - y0) * alpha;
            // Hide stacks still waiting way high above the camera (>11m) until they enter the pouring waterfall!
            if (py > 11.2) {
              stackInstanced.setMatrixAt(i, zeroMat);
              continue;
            }

            tmpPosA.set(physData[o0] * 0.001, y0, physData[o0 + 2] * 0.001);
            tmpPosB.set(physData[o1] * 0.001, y1, physData[o1 + 2] * 0.001);
            tmpPosA.lerp(tmpPosB, alpha);

            tmpQuatA.set(
              physData[o0 + 3] / 32767,
              physData[o0 + 4] / 32767,
              physData[o0 + 5] / 32767,
              physData[o0 + 6] / 32767
            );
            tmpQuatB.set(
              physData[o1 + 3] / 32767,
              physData[o1 + 4] / 32767,
              physData[o1 + 5] / 32767,
              physData[o1 + 6] / 32767
            );
            tmpQuatA.slerp(tmpQuatB, alpha).normalize();

            tmpMat.compose(tmpPosA, tmpQuatA, tmpScale);
            stackInstanced.setMatrixAt(i, tmpMat);
          }
          stackInstanced.instanceMatrix.needsUpdate = true;
        }

        // 2. Play back 650 curved fluttering loose $100 bills cascading with the stacks!
        for (let i = 0; i < looseCount; i++) {
          const b = looseMeta[i];
          if (simTime < b.tStart) {
            looseInstanced.setMatrixAt(i, zeroMat);
            continue;
          }
          const lt = simTime - b.tStart;
          if (lt < b.fallDur) {
            const u = lt / b.fallDur;
            const flutter = (1 - u) * 0.42;
            dummy.position.set(
              b.spawnX + (b.landX - b.spawnX) * u + Math.sin(lt * 7.5 + b.phase) * flutter,
              b.spawnY + (b.landY - b.spawnY) * (u * u * 0.72 + u * 0.28),
              b.spawnZ + (b.landZ - b.spawnZ) * u + Math.cos(lt * 6.2 + b.phase) * flutter
            );
            dummy.rotation.set(
              -Math.PI * 0.5 + Math.sin(lt * 8.5 + b.phase) * 0.75 * (1 - u),
              b.restRy + b.spinY * (1 - u),
              Math.cos(lt * 7.0 + b.phase) * 0.65 * (1 - u)
            );
          } else {
            // Settled naturally on top of the overflowing pile!
            dummy.position.set(b.landX, b.landY, b.landZ);
            dummy.rotation.set(-Math.PI * 0.5 + Math.sin(b.phase) * 0.16, b.restRy, Math.cos(b.phase) * 0.14);
          }
          dummy.scale.setScalar(1);
          dummy.updateMatrix();
          looseInstanced.setMatrixAt(i, dummy.matrix);
        }
        looseInstanced.instanceMatrix.needsUpdate = true;
      }
    }

    return { tiltBoost, fillProgress, shakeAmp, isFinished };
  }

  return { group, setActive, resetRain, update };
}
