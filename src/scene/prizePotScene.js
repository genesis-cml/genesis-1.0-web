import * as THREE from 'three';

/**
 * Shogunate Treasury — Pure Frameless Crystal Glass Display Tank + Real Blender Bullet
 * Rigid-Body 520-Stack $100 Cash Avalanche + 650 Fluttering Loose $100 Bills!
 *
 * - Pure frameless glass edges (zero wooden/metal corner posts) on the bottom limestone slab.
 * - Assassin's Creed 3D Scan Wave materialization (bottom -> top on enter, top -> bottom on exit, ZERO scaling pop!).
 * - Starts immediately in dramatic slow-mo (0.32x) -> accelerates rapidly (1.28x) into a thrilling avalanche,
 *   with the ₹0 -> ₹1,00,000 counter synced 1:1 to that exact speed curve!
 */
export function buildPrizePotExperience({ isMobile = false } = {}) {
  const group = new THREE.Group();
  group.name = 'shogunate_treasury_glass_case';
  group.position.set(0, 0.02, 52.0);
  group.visible = false;

  // Shared Assassin's Creed Horizontal Holographic X-Ray Scan Wave uniforms!
  //   - Enter: sweeps left -> right: glowing X-ray wireframe teases geometry first, texture materializes behind it!
  //   - Exit:  sweeps right -> left: texture dissolves back into glowing X-ray hologram, then fades smoothly out!
  const potScanUniforms = {
    uPotScanWave: { value: -6.0 },
    uPotScanActive: { value: 1.0 },
  };

  function applyPotScanShader(mat, cacheTag) {
    mat.customProgramCacheKey = () => `pot_ac_xray_v2_${cacheTag}`;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uPotScanWave = potScanUniforms.uPotScanWave;
      shader.uniforms.uPotScanActive = potScanUniforms.uPotScanActive;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>\nvarying vec3 vPotWorldPos;\nvarying vec3 vPotViewDir;`
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
           vec4 potWp = vec4(transformed, 1.0);
           #ifdef USE_INSTANCING
             potWp = instanceMatrix * potWp;
           #endif
           potWp = modelMatrix * potWp;
           vPotWorldPos = potWp.xyz;
           vPotViewDir = normalize(cameraPosition - potWp.xyz);`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uPotScanWave;
           uniform float uPotScanActive;
           varying vec3 vPotWorldPos;
           varying vec3 vPotViewDir;`
        )
        .replace(
          '#include <dithering_fragment>',
          `if (uPotScanActive > 0.5) {
             // Smooth diagonal-horizontal Animus scan coordinate across the vault
             float scanCoord = vPotWorldPos.x + vPotWorldPos.y * 0.26;
             float delta = scanCoord - uPotScanWave;
             float xraySpan = 2.35;
             float texSpan = 1.35;
             if (delta > xraySpan) discard;

             // Subtle Animus holographic wireframe grid + edge shimmer
             vec3 gCoord = abs(fract(vPotWorldPos * 3.8) - 0.5);
             float gridLine = 1.0 - smoothstep(0.0, 0.065, min(min(gCoord.x, gCoord.y), gCoord.z));
             float scanPulse = exp(-abs(delta) * 5.5);
             vec3 xrayCol = mix(vec3(0.72, 0.94, 1.05), vec3(1.25, 1.28, 1.35), gridLine * 0.72 + scanPulse * 0.5);

             if (delta > 0.0) {
               // Leading X-Ray Tease Zone: shows holographic model silhouette & wireframe before texture arrives!
               float teaseFade = pow(clamp(1.0 - delta / xraySpan, 0.0, 1.0), 1.35);
               // Smooth screen-space dither fade so opaque & transparent meshes dissolve seamlessly without hard cuts
               float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
               float visMask = teaseFade * (0.28 + 0.72 * gridLine + scanPulse * 0.45);
               if (ign > visMask) discard;
               gl_FragColor.rgb = xrayCol;
               gl_FragColor.a = max(gl_FragColor.a, 0.72) * teaseFade;
             } else {
               // Materialized Zone: smoothly blends from luminous X-ray hologram into real full-color texture!
               float matMix = smoothstep(0.0, -texSpan, delta);
               gl_FragColor.rgb = mix(xrayCol, gl_FragColor.rgb, matMix);
               gl_FragColor.rgb += vec3(0.45, 0.52, 0.60) * scanPulse * 0.55;
             }
           }
           #include <dithering_fragment>`
        );
    };
    return mat;
  }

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

  // ---- 2. Wide, Open-Top Pure Frameless Crystal Glass Tank + Bottom Limestone Slab ----
  const basePlinth = new THREE.Mesh(
    new THREE.BoxGeometry(5.26, 0.09, 3.46),
    applyPotScanShader(
      new THREE.MeshStandardMaterial({ color: 0x3b3026, roughness: 0.45, metalness: 0.25 }),
      'plinth'
    )
  );
  basePlinth.position.y = 0.045;
  basePlinth.receiveShadow = true;
  basePlinth.castShadow = true;
  group.add(basePlinth);

  const stoneSlab = new THREE.Mesh(
    new THREE.BoxGeometry(5.02, 0.16, 3.22),
    applyPotScanShader(
      new THREE.MeshStandardMaterial({ color: 0xe2d7c3, roughness: 0.52, metalness: 0.06 }),
      'slab'
    )
  );
  stoneSlab.position.y = 0.16;
  stoneSlab.receiveShadow = true;
  stoneSlab.castShadow = true;
  group.add(stoneSlab);

  // Pure Frameless Crystal-Clear Open-Top Glass Walls (ZERO wooden/metal corner posts!)
  const glassMat = applyPotScanShader(
    new THREE.MeshPhysicalMaterial({
      color: 0xe8f8ff,
      transparent: true,
      opacity: 0.15,
      roughness: 0.04,
      metalness: 0.04,
      reflectivity: 0.94,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      depthWrite: false,
      side: THREE.DoubleSide,
    }),
    'glass'
  );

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

  // Thick tempered aqua-glass bevelled edges & open-top rim (matches the exact Frameless Glass reference!)
  const glassEdgeMat = applyPotScanShader(
    new THREE.MeshPhysicalMaterial({
      color: 0xbaf2f0,
      emissive: new THREE.Color(0x5ab8ba),
      emissiveIntensity: 0.35,
      transparent: true,
      opacity: 0.52,
      roughness: 0.06,
      metalness: 0.05,
      clearcoat: 1.0,
      depthWrite: false,
    }),
    'glass_edge'
  );
  const edgeThick = 0.048;
  const vEdgeGeo = new THREE.BoxGeometry(edgeThick, gh, edgeThick);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const ve = new THREE.Mesh(vEdgeGeo, glassEdgeMat);
      ve.position.set(sx * (gw * 0.5), glassY, sz * (gd * 0.5));
      ve.renderOrder = 7;
      group.add(ve);
    }
  }
  const hEdgeXGeo = new THREE.BoxGeometry(gw + edgeThick, edgeThick, edgeThick);
  const hEdgeZGeo = new THREE.BoxGeometry(edgeThick, edgeThick, gd + edgeThick);
  for (const sy of [0.24 + edgeThick * 0.5, 0.24 + gh]) {
    for (const sz of [-1, 1]) {
      const hx = new THREE.Mesh(hEdgeXGeo, glassEdgeMat);
      hx.position.set(0, sy, sz * (gd * 0.5));
      hx.renderOrder = 7;
      group.add(hx);
    }
    for (const sx of [-1, 1]) {
      const hz = new THREE.Mesh(hEdgeZGeo, glassEdgeMat);
      hz.position.set(sx * (gw * 0.5), sy, 0);
      hz.renderOrder = 7;
      group.add(hz);
    }
  }

  // Crisp inner glass-edge refraction specular line (synced to horizontal Animus X-ray scan wave!)
  const rimEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(gw, gh, gd));
  const rimMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uPotScanWave: potScanUniforms.uPotScanWave,
      uPotScanActive: potScanUniforms.uPotScanActive,
    },
    vertexShader: /* glsl */ `
      varying vec3 vPotWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vPotWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uPotScanWave;
      uniform float uPotScanActive;
      varying vec3 vPotWorldPos;
      void main() {
        float a = 0.68;
        vec3 col = vec3(0.92, 0.98, 1.0);
        if (uPotScanActive > 0.5) {
          float scanCoord = vPotWorldPos.x + vPotWorldPos.y * 0.26;
          float delta = scanCoord - uPotScanWave;
          if (delta > 2.35) discard;
          float glow = exp(-abs(delta) * 5.0);
          float fade = delta > 0.0 ? clamp(1.0 - delta / 2.35, 0.0, 1.0) : 1.0;
          col = mix(col, vec3(1.2, 1.25, 1.32), glow);
          a = min(1.0, (a + glow * 0.45) * fade);
        }
        gl_FragColor = vec4(col, a);
      }
    `,
  });
  const rimLines = new THREE.LineSegments(rimEdges, rimMat);
  rimLines.position.y = glassY;
  rimLines.renderOrder = 8;
  group.add(rimLines);

  // ---- 3. 520 Real 3D $100 Cash Stacks (Blender Bullet Rigid-Body Baked Physics — 1 Draw Call!) ----
  const stackGeo = new THREE.BoxGeometry(0.64, 0.16, 0.30);
  const sideMat = applyPotScanShader(
    new THREE.MeshStandardMaterial({
      map: stackSidesTex,
      roughness: 0.72,
      metalness: 0.04,
      emissive: new THREE.Color(0x161a12),
      emissiveIntensity: 0.25,
    }),
    'stack_side'
  );
  const topMat = applyPotScanShader(
    new THREE.MeshStandardMaterial({
      map: billFrontTex,
      roughness: 0.65,
      metalness: 0.05,
      emissive: new THREE.Color(0x181f15),
      emissiveIntensity: 0.28,
    }),
    'stack_top'
  );
  const botMat = applyPotScanShader(
    new THREE.MeshStandardMaterial({
      map: billBackTex,
      roughness: 0.68,
      metalness: 0.05,
      emissive: new THREE.Color(0x181f15),
      emissiveIntensity: 0.28,
    }),
    'stack_bot'
  );
  const stackMats = [sideMat, sideMat, topMat, botMat, sideMat, sideMat];

  let physCount = 0;
  let physNumKf = 0;
  let physDuration = 5.0;
  let physData = null;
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
  const bPos = billGeo.attributes.position;
  for (let i = 0; i < bPos.count; i++) {
    const bx = bPos.getX(i);
    const by = bPos.getY(i);
    bPos.setZ(i, Math.sin((bx / 0.23) * Math.PI * 0.8) * 0.028 + Math.cos((by / 0.11) * Math.PI * 0.5) * 0.012);
  }
  billGeo.computeVertexNormals();

  const billMat = applyPotScanShader(
    new THREE.MeshStandardMaterial({
      map: billFrontTex,
      roughness: 0.62,
      metalness: 0.05,
      side: THREE.DoubleSide,
      emissive: new THREE.Color(0x1b2417),
      emissiveIntensity: 0.30,
    }),
    'loose_bill'
  );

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

  // ---- 5. Assassin's Creed Scan Appearance/Disappearance + Slow-Mo -> Rapid Avalanche Controller ----
  let isActive = false;
  let scanProgress = 0; // 0 = dematerialized, 1 = fully materialized via AC scan wave!
  let pourWallElapsed = 0;
  let simTime = 0;
  let tiltBoost = 0;
  let fillProgress = 0;
  let isFinished = false;
  let lastRenderedSimTime = -1;

  function resetRain() {
    pourWallElapsed = 0;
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
    // Assassin's Creed Horizontal Holographic X-Ray Scan Wave:
    //   - Enter: sweeps left -> right (~1.05s) teasing X-ray geometry first, then materializing textures behind it!
    //   - Exit:  sweeps right -> left (~0.85s) dissolving textures into X-ray hologram, then fading cleanly away!
    const scanSpeed = isActive ? 0.96 : 1.18;
    if (isActive) {
      scanProgress = Math.min(1, scanProgress + dt * scanSpeed);
    } else {
      scanProgress = Math.max(0, scanProgress - dt * scanSpeed);
    }

    if (scanProgress <= 0.001 && !isActive) {
      group.visible = false;
      potScanUniforms.uPotScanActive.value = 1.0;
      potScanUniforms.uPotScanWave.value = -6.8;
      return { tiltBoost: 0, fillProgress: 0, shakeAmp: 0, isFinished: false };
    }

    group.visible = true;
    const VAULT_SCALE = 1.24; // Giant monumental frameless glass cash vault (~5.78m wide, 100% visible on phone & PC!)
    group.scale.setScalar(VAULT_SCALE); // ZERO scale-up/scale-down pop!

    if (scanProgress >= 0.999 && isActive) {
      potScanUniforms.uPotScanActive.value = 0.0;
      potScanUniforms.uPotScanWave.value = 18.0;
    } else {
      const easedScan = scanProgress * scanProgress * (3 - 2 * scanProgress);
      potScanUniforms.uPotScanActive.value = 1.0;
      // Sweeps smoothly from -6.6m (completely hidden) -> +6.4m (100% textured including X-ray & texture band!)
      potScanUniforms.uPotScanWave.value = -6.6 + easedScan * 13.0;
    }

    const targetTilt = isActive ? 0.65 : 0;
    tiltBoost += (targetTilt - tiltBoost) * (1 - Math.exp(-3.4 * dt));

    let shakeAmp = 0;

    // Begin pouring immediately as the glass case completes its Assassin's Creed scan-in!
    if (isActive && scanProgress >= 0.92) {
      pourWallElapsed += dt;

      // NO initial normal speed! Starts IMMEDIATELY in dramatic slow-mo (0.30x) -> surges rapidly (1.32x) -> tapers on final sprinkle!
      let timeScale = 0.30;
      if (pourWallElapsed < 0.95) {
        timeScale = 0.30;
      } else if (pourWallElapsed < 2.25) {
        const u = (pourWallElapsed - 0.95) / 1.30;
        const ease = u * u * (3 - 2 * u);
        timeScale = 0.30 + 1.02 * ease; // 0.30x -> 1.32x rapid surge!
      } else {
        timeScale = 1.32;
      }

      if (!isFinished) {
        simTime = Math.min(physDuration, simTime + dt * timeScale);
        // True 3-phase cash-flow progress curve:
        //   - Early slow-mo (u: 0 -> 0.14): climbs slowly
        //   - Main avalanche surge (u: 0.14 -> 0.72): rockets up rapidly matching the torrent of stacks
        //   - Final sprinkle (u: 0.72 -> 1.00): tapers smoothly & slowly as the last bills settle into ₹1,00,000!
        const uSim = THREE.MathUtils.clamp(simTime / Math.max(0.01, physDuration), 0, 1);
        if (uSim <= 0.72) {
          const tMain = uSim / 0.72;
          // Smoothly ramps from slow initial trickle to rapid avalanche surge -> reaches 0.91 at end of torrent
          fillProgress = 0.91 * Math.pow(tMain, 1.18);
        } else {
          // Final sprinkle phase: decelerating ease-out curve from 0.91 -> 1.00!
          const tSprinkle = (uSim - 0.72) / 0.28;
          const easedSprinkle = 1 - Math.pow(1 - tSprinkle, 2.4);
          fillProgress = 0.91 + 0.09 * easedSprinkle;
        }

        if (simTime > 0.25 && simTime < physDuration * 0.78) {
          shakeAmp = 0.024 * (0.35 + 0.65 * (timeScale / 1.32));
        }
        if (simTime >= physDuration) {
          isFinished = true;
          fillProgress = 1.0;
        }
      } else {
        fillProgress = 1.0;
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
