import * as THREE from 'three';
import { createGhibliMaterial } from '../shaders/ghibliMaterials.js';

/**
 * Generates a crisp stylized currency banknote texture (emerald-jade & burnished gold
 * with ₹ / 創世 Shogunate treasury crest) on an offscreen canvas.
 */
function createBanknoteTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d');

  // Crisp parchment-mint banknote base
  const grad = ctx.createLinearGradient(0, 0, 256, 128);
  grad.addColorStop(0, '#cfe5c0');
  grad.addColorStop(0.5, '#e8f1d5');
  grad.addColorStop(1, '#bdd9ac');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 128);

  // Decorative outer & inner borders
  ctx.strokeStyle = '#2f6a46';
  ctx.lineWidth = 6;
  ctx.strokeRect(8, 8, 240, 112);

  ctx.strokeStyle = '#b48436';
  ctx.lineWidth = 2;
  ctx.strokeRect(16, 16, 224, 96);

  // Corner guilloche medallions
  ctx.fillStyle = '#2f6a46';
  for (const [cx, cy] of [[28, 28], [228, 28], [28, 100], [228, 100]]) {
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  // Center gold treasury seal
  ctx.fillStyle = '#d4a246';
  ctx.beginPath();
  ctx.arc(128, 64, 30, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#7c4e18';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  // Crisp ₹ symbol in center
  ctx.fillStyle = '#1f442c';
  ctx.font = 'bold 38px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('₹', 128, 66);

  // Side denomination bands
  ctx.fillStyle = '#265638';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('500', 62, 66);
  ctx.fillText('500', 194, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 2;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the wide-mouth Japanese Ceremonial Treasure Pot + 240 GPU-instanced falling
 * & overflowing banknotes + rising cash mound right in the center of the entrance avenue.
 */
export function buildPrizePotExperience({ isMobile = false } = {}) {
  const root = new THREE.Group();
  root.name = 'prize_pot_experience';
  // Center plaza on the stone road (right after Domains, right before Prizes!)
  root.position.set(0, 0.0, 52.0);
  root.visible = false;

  // ---- 1. Wide-Mouth Japanese Ceremonial Pot (Tsubo / Vessel) ----
  const potGroup = new THREE.Group();
  root.add(potGroup);

  // Outer profile of a classic wide-opening Japanese pot (height ≈ 2.25m, mouth radius ≈ 1.45m)
  const profile = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(1.05, 0.0),
    new THREE.Vector2(1.38, 0.35),
    new THREE.Vector2(1.72, 1.05),
    new THREE.Vector2(1.66, 1.65),
    new THREE.Vector2(1.42, 2.02),
    new THREE.Vector2(1.56, 2.24), // flared wide lip
    new THREE.Vector2(1.38, 2.28),
    new THREE.Vector2(1.26, 2.02),
    new THREE.Vector2(1.32, 0.45),
    new THREE.Vector2(0.0, 0.35),
  ];
  const potGeo = new THREE.LatheGeometry(profile, isMobile ? 24 : 36);
  potGeo.computeVertexNormals();

  const potMat = createGhibliMaterial({
    color: 0x3b2c26, // rich Japanese dark earthenware / lacquer brown
    warmTint: 0x8f5b3c,
    shadowTint: 0x241d29,
    rimColor: 0xffd788,
    rimStrength: 0.55,
    terminator: 0.36,
    softness: 0.16,
  });
  const potMesh = new THREE.Mesh(potGeo, potMat);
  potMesh.castShadow = false;
  potMesh.receiveShadow = true;
  potGroup.add(potMesh);

  // Burnished gold-lacquer rim band around the wide mouth + belly band
  const goldMat = createGhibliMaterial({
    color: 0xd9a843,
    warmTint: 0xfff0b2,
    shadowTint: 0x7d5724,
    rimColor: 0xfff3be,
    rimStrength: 0.65,
    terminator: 0.32,
    softness: 0.14,
  });
  const rimBand = new THREE.Mesh(new THREE.TorusGeometry(1.47, 0.085, 10, isMobile ? 24 : 36), goldMat);
  rimBand.rotation.x = Math.PI / 2;
  rimBand.position.y = 2.24;
  potGroup.add(rimBand);

  const bellyBand = new THREE.Mesh(new THREE.TorusGeometry(1.71, 0.06, 8, isMobile ? 24 : 36), goldMat);
  bellyBand.rotation.x = Math.PI / 2;
  bellyBand.position.y = 1.15;
  potGroup.add(bellyBand);

  // Vermilion ceremonial sash knot on front of pot
  const sashMat = createGhibliMaterial({
    color: 0xb83428,
    warmTint: 0xff9d85,
    shadowTint: 0x5c1a24,
    rimColor: 0xffd0a0,
    rimStrength: 0.4,
  });
  const sashRing = new THREE.Mesh(new THREE.TorusGeometry(1.43, 0.055, 8, isMobile ? 24 : 36), sashMat);
  sashRing.rotation.x = Math.PI / 2;
  sashRing.position.y = 1.98;
  potGroup.add(sashRing);

  // ---- 2. Rising Overflowing Cash Mound Inside & Above the Pot ----
  const noteTex = createBanknoteTexture();
  const noteGeo = new THREE.PlaneGeometry(0.68, 0.34, 4, 1);
  // Subtle natural paper bill curve
  const nPos = noteGeo.attributes.position;
  for (let i = 0; i < nPos.count; i++) {
    const x = nPos.getX(i);
    nPos.setZ(i, Math.sin(x * 5.2) * 0.045);
  }
  noteGeo.computeVertexNormals();

  const noteMat = new THREE.MeshBasicMaterial({
    map: noteTex,
    side: THREE.DoubleSide,
  });

  // Mound of packed overflowing banknotes + golden coin glints that rises up out of the pot
  const moundGroup = new THREE.Group();
  moundGroup.position.y = 0.55;
  potGroup.add(moundGroup);

  const moundCoreMat = new THREE.MeshLambertMaterial({ color: 0xb4d19f });
  const moundCore = new THREE.Mesh(new THREE.SphereGeometry(1.24, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58), moundCoreMat);
  moundCore.scale.set(1.0, 0.72, 1.0);
  moundGroup.add(moundCore);

  const moundBillCount = isMobile ? 48 : 84;
  const moundBills = new THREE.InstancedMesh(noteGeo, noteMat, moundBillCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < moundBillCount; i++) {
    const r = Math.sqrt(Math.random()) * 1.28;
    const ang = Math.random() * Math.PI * 2;
    const domeY = Math.max(0, 1 - (r / 1.38) * (r / 1.38)) * 0.85;
    dummy.position.set(Math.cos(ang) * r, domeY + (Math.random() - 0.5) * 0.12, Math.sin(ang) * r);
    dummy.rotation.set(
      -Math.PI * 0.5 + (Math.random() - 0.5) * 0.65,
      Math.random() * Math.PI * 2,
      (Math.random() - 0.5) * 0.55
    );
    const sc = 0.85 + Math.random() * 0.4;
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    moundBills.setMatrixAt(i, dummy.matrix);
  }
  moundBills.instanceMatrix.needsUpdate = true;
  moundGroup.add(moundBills);

  // ---- 3. MrBeast-Style Falling & Spilling Cash Note Rain (1 Draw Call!) ----
  const rainCount = isMobile ? 130 : 240;
  const rainMesh = new THREE.InstancedMesh(noteGeo, noteMat, rainCount);
  rainMesh.frustumCulled = false;
  root.add(rainMesh);

  const notes = [];
  for (let i = 0; i < rainCount; i++) {
    const isSpiller = i >= Math.floor(rainCount * 0.68); // 32% spill over the rim once full!
    notes.push({
      isSpiller,
      angle: Math.random() * Math.PI * 2,
      radius: isSpiller ? 0.8 + Math.random() * 1.85 : Math.random() * 1.18,
      y: 12 + Math.random() * 18,
      startDelay: Math.random() * 1.6,
      fallSpeed: 4.8 + Math.random() * 3.8,
      swayAmp: 0.25 + Math.random() * 0.55,
      swayFreq: 2.2 + Math.random() * 2.5,
      phase: Math.random() * Math.PI * 2,
      rx: Math.random() * Math.PI * 2,
      ry: Math.random() * Math.PI * 2,
      rz: Math.random() * Math.PI * 2,
      vrx: (Math.random() - 0.5) * 5.2,
      vry: (Math.random() - 0.5) * 4.4,
      vrz: (Math.random() - 0.5) * 4.8,
      scale: 0.85 + Math.random() * 0.45,
      landed: false,
      spillTimer: 0,
    });
  }

  let active = false;
  let startTs = 0;
  let elapsed = 0;
  let fillProgress = 0; // 0 -> 1 over ~3.4s real wall-clock time
  let jackpotHitTs = 0;

  function resetRain() {
    startTs = performance.now();
    elapsed = 0;
    fillProgress = 0;
    jackpotHitTs = 0;
    moundGroup.position.y = 0.55;
    moundGroup.scale.setScalar(0.75);
    potGroup.scale.setScalar(0.01);
    for (const n of notes) {
      n.y = 11 + Math.random() * 17;
      n.landed = false;
      n.spillTimer = 0;
    }
  }

  function setActive(flag) {
    if (flag && !active) {
      active = true;
      root.visible = true;
      resetRain();
    } else if (!flag && active) {
      active = false;
    }
  }

  function update(dt, timeSec) {
    if (!root.visible) return { fillProgress: 0, tiltBoost: 0, shakeAmp: 0, timeScale: 1 };

    if (!active) {
      // Smoothly shrink pot away once user scrolls to another station
      const s = potGroup.scale.x;
      if (s > 0.02) {
        const nextS = Math.max(0, s - dt * 2.8);
        potGroup.scale.setScalar(nextS);
        rainMesh.visible = false;
      } else {
        root.visible = false;
      }
      return { fillProgress: 0, tiltBoost: 0, shakeAmp: 0, timeScale: 1 };
    }

    rainMesh.visible = true;
    elapsed = Math.max(0, (performance.now() - startTs) / 1000);

    // Pop the Japanese pot smoothly into the center courtyard over first 0.55s
    const popT = THREE.MathUtils.clamp(elapsed / 0.55, 0, 1);
    const potScale = 1 - Math.pow(1 - popT, 3);
    potGroup.scale.setScalar(Math.max(0.01, potScale));

    // Cinematic speed-ramp slow-mo: normal (1.0) -> smooth slow-mo (0.28) as cash deluge hits -> back to 1.0!
    const slowCenter = 1.55;
    const slowWidth = 0.95;
    const slowBell = Math.exp(-Math.pow((elapsed - slowCenter) / slowWidth, 2));
    const timeScale = 1.0 - slowBell * 0.72; // dips smoothly to 0.28x then ramps back to 1.0x
    const simDt = dt * timeScale;

    // Fill progress ramps 0 -> 1 over 3.4s real time (synchronized with ₹0 -> ₹1,00,000 counter!)
    fillProgress = THREE.MathUtils.clamp((elapsed - 0.3) / 3.4, 0, 1);
    if (fillProgress >= 1 && jackpotHitTs === 0) {
      jackpotHitTs = elapsed;
    }
    const easedFill = 1 - Math.pow(1 - fillProgress, 2.2);

    // Finite rain: stop spawning new bills from sky ~1.3s after pot fills & overflows!
    const stopSpawning = elapsed > 4.9;

    // Rising mound overflows generously over the rim (y = 0.55 -> 2.38!)
    moundGroup.position.y = 0.55 + easedFill * 1.82;
    moundGroup.scale.set(0.78 + easedFill * 0.30, 0.72 + easedFill * 0.42, 0.78 + easedFill * 0.30);

    // Animate all falling & overflowing banknotes (finite — settles cleanly when done!)
    for (let i = 0; i < rainCount; i++) {
      const n = notes[i];

      if (elapsed < n.startDelay) {
        dummy.position.set(0, -50, 0);
        dummy.scale.setScalar(0.001);
        dummy.updateMatrix();
        rainMesh.setMatrixAt(i, dummy.matrix);
        continue;
      }

      if (n.landed) {
        // Already settled on the courtyard stones or hidden after finite rain finished
        continue;
      }

      if (n.isSpiller && fillProgress > 0.45) {
        // Overflow cascade: bills pour over the wide rim and settle on the stone courtyard!
        n.y -= n.fallSpeed * 0.72 * simDt;
        const tSpill = Math.max(0, (2.4 - n.y) / 2.4);
        const r = 1.15 + tSpill * (1.1 + n.radius * 0.85);
        if (n.y <= 0.08) {
          dummy.position.set(Math.cos(n.angle) * r, 0.06 + (i % 5) * 0.012, Math.sin(n.angle) * r);
          dummy.rotation.set(-Math.PI / 2, n.ry, 0);
          dummy.scale.setScalar(n.scale);
          dummy.updateMatrix();
          rainMesh.setMatrixAt(i, dummy.matrix);
          if (stopSpawning) {
            n.landed = true;
          } else {
            n.spillTimer += simDt;
            if (n.spillTimer > 1.8) {
              n.y = 13 + Math.random() * 12;
              n.spillTimer = 0;
            }
          }
          continue;
        }
        const x = Math.cos(n.angle) * r + Math.sin(timeSec * n.swayFreq + n.phase) * n.swayAmp * 0.6;
        const z = Math.sin(n.angle) * r + Math.cos(timeSec * n.swayFreq + n.phase) * n.swayAmp * 0.6;
        n.rx += n.vrx * simDt;
        n.ry += n.vry * simDt;
        n.rz += n.vrz * simDt;
        dummy.position.set(x, n.y, z);
        dummy.rotation.set(n.rx, n.ry, n.rz);
        dummy.scale.setScalar(n.scale);
        dummy.updateMatrix();
        rainMesh.setMatrixAt(i, dummy.matrix);
        continue;
      }

      // Main MrBeast cash column pouring down from the sky into the open mouth of the pot
      n.y -= n.fallSpeed * simDt;
      const targetFloor = 0.85 + easedFill * 1.75;
      if (n.y < targetFloor) {
        if (stopSpawning) {
          // Finite rain ended: tuck bill cleanly into the overflowing pot mound and stop
          n.landed = true;
          dummy.position.set(0, -50, 0);
          dummy.scale.setScalar(0.001);
          dummy.updateMatrix();
          rainMesh.setMatrixAt(i, dummy.matrix);
          continue;
        }
        n.y = 14 + Math.random() * 14;
      }

      const heightRatio = THREE.MathUtils.clamp((n.y - 2.2) / 14.0, 0, 1);
      const r = n.radius * (0.72 + heightRatio * 1.45);
      const swayX = Math.sin(timeSec * n.swayFreq + n.phase) * n.swayAmp;
      const swayZ = Math.cos(timeSec * n.swayFreq * 0.85 + n.phase) * n.swayAmp;

      n.rx += n.vrx * simDt;
      n.ry += n.vry * simDt;
      n.rz += n.vrz * simDt;

      dummy.position.set(Math.cos(n.angle) * r + swayX, n.y, Math.sin(n.angle) * r + swayZ);
      dummy.rotation.set(n.rx, n.ry, n.rz);
      dummy.scale.setScalar(n.scale);
      dummy.updateMatrix();
      rainMesh.setMatrixAt(i, dummy.matrix);
    }

    rainMesh.instanceMatrix.needsUpdate = true;

    // Gentle upward camera tilt while cash pours from sky, settling smoothly onto the overflowing pot
    const tiltUp = Math.sin(THREE.MathUtils.clamp(elapsed / 4.2, 0, 1) * Math.PI) * 1.75;

    // Subtle impact shake when deluge hits pot + celebratory thump when hitting ₹1,00,000
    const impactShake = Math.exp(-Math.pow((elapsed - 1.2) / 0.55, 2)) * 0.048;
    const jackpotShake =
      jackpotHitTs > 0 ? Math.exp(-(elapsed - jackpotHitTs) * 5.0) * 0.065 : 0;
    const shakeAmp = impactShake + jackpotShake;

    return { fillProgress, tiltBoost: tiltUp, shakeAmp, timeScale };
  }

  return {
    group: root,
    setActive,
    resetRain,
    update,
  };
}
