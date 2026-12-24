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

  // Shared Assassin's Creed Front-to-Back Holographic X-Ray Scan Wave uniforms!
  //   - Enter: sweeps FRONT -> BACK (closest to camera -> farthest): X-ray teases front first, textures follow!
  //   - Exit:  sweeps BACK -> FRONT (farthest -> closest): back dissolves into X-ray first and fades cleanly out!
  const potScanUniforms = {
    uPotScanWave: { value: -2.0 },
    uPotScanActive: { value: 1.0 },
  };

  function applyPotScanShader(mat, cacheTag) {
    mat.customProgramCacheKey = () => `pot_ac_xray_depth_${cacheTag}`;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uPotScanWave = potScanUniforms.uPotScanWave;
      shader.uniforms.uPotScanActive = potScanUniforms.uPotScanActive;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>\nvarying vec3 vPotWorldPos;`
        )
        .replace(
          '#include <worldpos_vertex>',
          `#include <worldpos_vertex>
           vec4 potWp = vec4(transformed, 1.0);
           #ifdef USE_INSTANCING
             potWp = instanceMatrix * potWp;
           #endif
           potWp = modelMatrix * potWp;
           vPotWorldPos = potWp.xyz;`
        );
      shader.fragmentShader = shader.fragmentShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uPotScanWave;
           uniform float uPotScanActive;
           varying vec3 vPotWorldPos;`
        )
        .replace(
          '#include <dithering_fragment>',
          `if (uPotScanActive > 0.5) {
             // Front-to-back depth from camera (vault spans z ~ 54.3 front -> 49.7 back => scanDepth ~ 0.9 -> 5.5)
             float scanDepth = 55.2 - vPotWorldPos.z;
             float delta = scanDepth - uPotScanWave;
             float xraySpan = 2.05;
             float texSpan = 1.25;
             if (delta > xraySpan) discard;

             // Animus holographic wireframe grid + luminous scan front
             vec3 gCoord = abs(fract(vPotWorldPos * 3.8) - 0.5);
             float gridLine = 1.0 - smoothstep(0.0, 0.065, min(min(gCoord.x, gCoord.y), gCoord.z));
             float scanPulse = exp(-abs(delta) * 5.2);
             vec3 xrayCol = mix(vec3(0.72, 0.94, 1.05), vec3(1.25, 1.28, 1.35), gridLine * 0.72 + scanPulse * 0.5);

             if (delta > 0.0) {
               // Leading X-Ray Tease Zone: shows holographic model geometry ahead of texture front
               float teaseFade = pow(clamp(1.0 - delta / xraySpan, 0.0, 1.0), 1.35);
               float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
               float visMask = teaseFade * (0.28 + 0.72 * gridLine + scanPulse * 0.45);
               if (ign > visMask) discard;
               gl_FragColor.rgb = xrayCol;
               gl_FragColor.a = max(gl_FragColor.a, 0.72) * teaseFade;
             } else {
               // Materialized Zone: smoothly blends from luminous X-ray hologram into real full-color texture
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

  // ---- 1. Stylized Indian Rupee / Genesis ₹500 Banknote Textures (Replaces US Dollars!) ----
  function createIndianRupeeTexture(isBack = false) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 256;
    const ctx = c.getContext('2d');
    const bg = ctx.createLinearGradient(0, 0, 512, 256);
    bg.addColorStop(0.0, isBack ? '#d4ccb8' : '#dcd5c3');
    bg.addColorStop(0.45, isBack ? '#c7bfab' : '#cfc7b2');
    bg.addColorStop(1.0, isBack ? '#b9b29c' : '#c2baa4');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 256);

    ctx.strokeStyle = 'rgba(72, 86, 68, 0.24)';
    ctx.lineWidth = 2;
    for (let x = 16; x < 496; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, 12);
      ctx.quadraticCurveTo(x + 11, 128, x, 244);
      ctx.stroke();
    }

    ctx.strokeStyle = '#4a5744';
    ctx.lineWidth = 6;
    ctx.strokeRect(12, 12, 488, 232);
    ctx.strokeStyle = '#b48a38';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, 472, 216);

    ctx.fillStyle = 'rgba(180, 138, 56, 0.55)';
    ctx.fillRect(318, 12, 7, 232);

    ctx.fillStyle = 'rgba(248, 242, 228, 0.88)';
    ctx.beginPath();
    ctx.arc(256, 128, 72, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9c7228';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.fillStyle = '#364432';
    ctx.font = 'bold 46px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(isBack ? '創' : '₹500', 256, 120);

    ctx.fillStyle = '#8c2d22';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('GENESIS TREASURY', 256, 162);

    ctx.fillStyle = '#2d3a2a';
    ctx.font = 'bold 30px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText('₹500', 34, 48);
    ctx.fillText('₹500', 34, 212);
    ctx.textAlign = 'right';
    ctx.fillText('₹500', 478, 48);
    ctx.fillText('₹500', 478, 212);

    ctx.fillStyle = 'rgba(181, 50, 38, 0.85)';
    ctx.fillRect(216, 0, 80, 256);
    ctx.strokeStyle = '#f2d084';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(218, 2, 76, 252);
    ctx.fillStyle = '#fbf3de';
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('₹500', 256, 118);
    ctx.font = 'bold 12px sans-serif';
    ctx.fillText('GENESIS', 256, 142);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = isMobile ? 2 : 4;
    return tex;
  }

  const billFrontTex = createIndianRupeeTexture(false);
  const billBackTex = createIndianRupeeTexture(true);

  const stackSidesTex = texLoader.load('/textures/stack_sides.webp');
  stackSidesTex.colorSpace = THREE.SRGBColorSpace;
  stackSidesTex.anisotropy = isMobile ? 2 : 4;

  // ---- 2. Traditional Dark Japanese Cedar Wooden Pedestal with Gold Trim, Genesis Crest & Soft Golden Glow ----
  const basePlinth = new THREE.Mesh(
    new THREE.BoxGeometry(5.38, 0.14, 3.58),
    applyPotScanShader(
      new THREE.MeshStandardMaterial({ color: 0x2c1b12, roughness: 0.44, metalness: 0.18 }),
      'plinth'
    )
  );
  basePlinth.position.y = 0.07;
  basePlinth.receiveShadow = true;
  basePlinth.castShadow = true;
  group.add(basePlinth);

  const stoneSlab = new THREE.Mesh(
    new THREE.BoxGeometry(5.06, 0.22, 3.26),
    applyPotScanShader(
      new THREE.MeshStandardMaterial({ color: 0x3b2418, roughness: 0.48, metalness: 0.12 }),
      'slab'
    )
  );
  stoneSlab.position.y = 0.23;
  stoneSlab.receiveShadow = true;
  stoneSlab.castShadow = true;
  group.add(stoneSlab);

  // Subtle burnished antique gold molding trim around the dark cedar pedestal
  const goldTrimMat = applyPotScanShader(
    new THREE.MeshStandardMaterial({ color: 0xd4a44a, roughness: 0.32, metalness: 0.72, emissive: 0x422a08, emissiveIntensity: 0.3 }),
    'gold_trim'
  );
  const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(5.12, 0.035, 3.32), goldTrimMat);
  goldTrim.position.y = 0.345;
  group.add(goldTrim);

  // Engraved circular Gold Genesis Crest medallion on front face of pedestal
  const crestCanvas = document.createElement('canvas');
  crestCanvas.width = 128;
  crestCanvas.height = 128;
  const cc = crestCanvas.getContext('2d');
  cc.fillStyle = '#3b2418';
  cc.beginPath();
  cc.arc(64, 64, 60, 0, Math.PI * 2);
  cc.fill();
  cc.strokeStyle = '#e8c16d';
  cc.lineWidth = 6;
  cc.stroke();
  cc.fillStyle = '#f5d88e';
  cc.font = 'bold 62px Georgia, serif';
  cc.textAlign = 'center';
  cc.textBaseline = 'middle';
  cc.fillText('創', 64, 66);
  const crestTex = new THREE.CanvasTexture(crestCanvas);
  crestTex.colorSpace = THREE.SRGBColorSpace;
  const crestMesh = new THREE.Mesh(
    new THREE.CircleGeometry(0.11, 20),
    applyPotScanShader(new THREE.MeshStandardMaterial({ map: crestTex, roughness: 0.35, metalness: 0.5 }), 'crest')
  );
  crestMesh.position.set(0, 0.23, 1.645);
  group.add(crestMesh);

  // Soft golden under-glow halo beneath the glass vault
  const underGlowMat = new THREE.MeshBasicMaterial({
    color: 0xffd278,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const underGlow = new THREE.Mesh(new THREE.PlaneGeometry(5.8, 4.0), underGlowMat);
  underGlow.rotation.x = -Math.PI * 0.5;
  underGlow.position.y = 0.025;
  group.add(underGlow);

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
          float scanDepth = 55.2 - vPotWorldPos.z;
          float delta = scanDepth - uPotScanWave;
          if (delta > 2.05) discard;
          float glow = exp(-abs(delta) * 5.0);
          float fade = delta > 0.0 ? clamp(1.0 - delta / 2.05, 0.0, 1.0) : 1.0;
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
      spawnY: 12.2 + rand() * 4.5,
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

  // ---- 4b. Restrained Golden Particle Burst upon reaching ₹60,000! ----
  const burstCount = isMobile ? 36 : 64;
  const burstGeo = new THREE.PlaneGeometry(0.11, 0.11);
  const burstMat = new THREE.MeshBasicMaterial({
    color: 0xffe08a,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
  });
  const burstInst = new THREE.InstancedMesh(burstGeo, burstMat, burstCount);
  burstInst.frustumCulled = false;
  burstInst.renderOrder = 9;
  const burstMeta = [];
  for (let i = 0; i < burstCount; i++) {
    burstMeta.push({
      x: (rand() - 0.5) * 4.4,
      y: 2.55 + rand() * 0.4,
      z: (rand() - 0.5) * 2.5,
      vx: (rand() - 0.5) * 1.4,
      vy: 1.4 + rand() * 2.1,
      vz: (rand() - 0.5) * 1.1,
      rot: rand() * Math.PI * 2,
    });
    burstInst.setMatrixAt(i, zeroMat);
  }
  burstInst.instanceMatrix.needsUpdate = true;
  group.add(burstInst);

  // ---- 5. Assassin's Creed Scan Appearance/Disappearance + Slow-Mo -> Rapid Avalanche Controller ----
  let isActive = false;
  let hasPlayedOnce = false;
  let burstElapsed = -1;
  let scanProgress = 0; // 0 = dematerialized, 1 = fully materialized via AC scan wave!
  let pourWallElapsed = 0;
  let simTime = 0;
  let tiltBoost = 0;
  let fillProgress = 0;
  let hasTouchedCube = false;
  let touchSimTime = 0;
  let counterAlpha = 0;
  let isFinished = false;
  let lastRenderedSimTime = -1;

  function resetRain() {
    pourWallElapsed = 0;
    simTime = 0;
    fillProgress = 0;
    hasTouchedCube = false;
    touchSimTime = 0;
    counterAlpha = 0;
    burstElapsed = -1;
    burstMat.opacity = 0;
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
    // Auto-play once on first visit; on subsequent visits keep vault filled & let user click Replay!
    if (active && !isActive && !hasPlayedOnce) {
      resetRain();
    }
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
      potScanUniforms.uPotScanWave.value = -2.2;
      return { tiltBoost: 0, fillProgress: 0, shakeAmp: 0, isFinished: false, counterAlpha: 0 };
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
      // Front-to-back sweep: -1.6m (hidden) -> +7.6m (back wall 100% textured); reverses back-to-front on exit!
      potScanUniforms.uPotScanWave.value = -1.6 + easedScan * 9.2;
    }

    const targetTilt = isActive ? 0.65 : 0;
    tiltBoost += (targetTilt - tiltBoost) * (1 - Math.exp(-3.4 * dt));

    let shakeAmp = 0;

    // Begin pouring immediately as the glass case completes its Assassin's Creed scan-in!
    if (isActive && scanProgress >= 0.92) {
      pourWallElapsed += dt;

      // Exact 3-Stage Cash Drop Speed Curve:
      //   1. Overhead Entry (0.00s -> 0.42s): drops from ABOVE top of camera at natural NORMAL speed (1.05x)
      //   2. Mid-Air Slow-Mo (0.42s -> 1.48s): right between top of camera & cube rim, eases into SLOW-MO (0.26x)
      //   3. Rapid Avalanche (1.48s -> 2.65s+): surges rapidly (1.38x) filling the cube, then gently tapers on sprinkle!
      let timeScale = 1.05;
      if (pourWallElapsed < 0.36) {
        timeScale = 1.05;
      } else if (pourWallElapsed < 0.62) {
        const u = (pourWallElapsed - 0.36) / 0.26;
        const ease = u * u * (3 - 2 * u);
        timeScale = 1.05 - 0.79 * ease; // 1.05x -> 0.26x mid-air slow-mo!
      } else if (pourWallElapsed < 1.48) {
        timeScale = 0.26;
      } else if (pourWallElapsed < 2.55) {
        const u = (pourWallElapsed - 1.48) / 1.07;
        const ease = u * u * (3 - 2 * u);
        timeScale = 0.26 + 1.12 * ease; // 0.26x -> 1.38x rapid surge!
      } else {
        timeScale = 1.38;
      }

      if (!isFinished) {
        simTime = Math.min(physDuration, simTime + dt * timeScale);

        if (hasTouchedCube) {
          counterAlpha = Math.min(1, counterAlpha + dt * 3.4);
          const span = Math.max(0.1, physDuration - touchSimTime);
          const uSim = THREE.MathUtils.clamp((simTime - touchSimTime) / span, 0, 1);
          if (uSim <= 0.72) {
            const tMain = uSim / 0.72;
            fillProgress = 0.91 * Math.pow(tMain, 1.18);
          } else {
            const tSprinkle = (uSim - 0.72) / 0.28;
            const easedSprinkle = 1 - Math.pow(1 - tSprinkle, 2.4);
            fillProgress = 0.91 + 0.09 * easedSprinkle;
          }
          if (simTime < physDuration * 0.80) {
            shakeAmp = 0.024 * (0.35 + 0.65 * (timeScale / 1.38));
          }
        } else {
          fillProgress = 0;
        }

        if (simTime >= physDuration) {
          isFinished = true;
          hasPlayedOnce = true;
          hasTouchedCube = true;
          counterAlpha = 1;
          fillProgress = 1.0;
          if (burstElapsed < 0) burstElapsed = 0;
        }
      } else {
        counterAlpha = 1;
        fillProgress = 1.0;
      }

      // Animate restrained golden particle burst on ₹60,000 completion
      if (burstElapsed >= 0 && burstElapsed < 1.9) {
        burstElapsed += dt;
        const bp = burstElapsed / 1.9;
        burstMat.opacity = Math.sin(bp * Math.PI) * 0.78;
        for (let i = 0; i < burstCount; i++) {
          const b = burstMeta[i];
          dummy.position.set(
            b.x + b.vx * burstElapsed,
            b.y + b.vy * burstElapsed - 0.55 * burstElapsed * burstElapsed,
            b.z + b.vz * burstElapsed
          );
          dummy.rotation.set(b.rot + burstElapsed * 2.5, b.rot + burstElapsed * 3.1, 0);
          dummy.scale.setScalar(1.0 - bp * 0.6);
          dummy.updateMatrix();
          burstInst.setMatrixAt(i, dummy.matrix);
        }
        burstInst.instanceMatrix.needsUpdate = true;
      } else if (burstElapsed >= 1.9) {
        burstMat.opacity = 0;
      }

      if (Math.abs(simTime - lastRenderedSimTime) > 0.0004) {
        lastRenderedSimTime = simTime;

        // Smooth overhead entry lift so stacks ALWAYS spawn strictly ABOVE the top of the camera view
        // and fall cleanly down through the frame before hitting the glass cube!
        const entryFrac = THREE.MathUtils.clamp(1.0 - simTime / 0.68, 0, 1);
        const overheadLift = entryFrac * entryFrac * 7.6;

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
            const py = y0 + (y1 - y0) * alpha + overheadLift;
            if (!hasTouchedCube && py <= 2.75) {
              hasTouchedCube = true;
              touchSimTime = simTime;
            }
            if (py > 15.8) {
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

    return { tiltBoost, fillProgress, shakeAmp, isFinished, counterAlpha };
  }

  return { group, setActive, resetRain, update };
}
