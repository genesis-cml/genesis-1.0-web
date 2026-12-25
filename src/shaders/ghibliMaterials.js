import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

export const sharedGhibliUniforms = {
  uTime: { value: 0 },
  uFogColor: { value: new THREE.Color(0xdcefff) },
  uFogNear: { value: 145.0 },
  uFogFar: { value: 360.0 },
  uCursorWorld: { value: new THREE.Vector3(0, -100, 0) },
  uCursorStrength: { value: 0.0 },
  uGustPulse: { value: 0.0 },
  // Locked-in permanent sun direction: SUN 0° (Torii front / behind intro camera), EL 55°
  uSunDir: { value: new THREE.Vector3(0, Math.sin((55 * Math.PI) / 180), Math.cos((55 * Math.PI) / 180)).normalize() },
  // Assassin's Creed–style 3D World-Materialization Scan Wave (unified across castle, mountains, sunbeams & sky!)
  uScanOrigin: { value: new THREE.Vector3(0, 2.55, 83.2) },
  uScanRadius: { value: -10.0 },
  uScanProgress: { value: 0.0 },
  uScanActive: { value: 1.0 },
  // Fixed Bright Anime Summer Daytime Atmosphere (no sunset tint, no day/night cycle)
  uMoodWarmth: { value: 0.0 },
};

// Deterministic pseudo-random helper for painterly procedural textures
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates seamless hand-painted Studio Ghibli meadow and temple-path textures
 * on offscreen canvases (inspired by painterly grass/clover/brushwork maps).
 */
export function createPainterlyGroundTextures(maxAnisotropy = 4) {
  const size = 1024;

  function drawWrapped(ctx, fn) {
    for (let ox = -1; ox <= 1; ox++) {
      for (let oy = -1; oy <= 1; oy++) {
        ctx.save();
        ctx.translate(ox * size, oy * size);
        fn();
        ctx.restore();
      }
    }
  }

  // ---- 1. Lush Painterly Ghibli Meadow Texture ----
  const meadowCanvas = document.createElement('canvas');
  meadowCanvas.width = size;
  meadowCanvas.height = size;
  const mCtx = meadowCanvas.getContext('2d');
  const rng = mulberry32(4109);

  mCtx.fillStyle = '#62a447';
  mCtx.fillRect(0, 0, size, size);

  // Broad watercolor / gouache color patches
  const patchColors = [
    'rgba(82, 146, 58, 0.30)',
    'rgba(122, 182, 72, 0.28)',
    'rgba(154, 206, 86, 0.24)',
    'rgba(66, 122, 54, 0.22)',
    'rgba(176, 214, 98, 0.18)',
  ];
  for (let i = 0; i < 240; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rx = 38 + rng() * 96;
    const ry = 28 + rng() * 78;
    const rot = rng() * Math.PI * 2;
    const col = patchColors[Math.floor(rng() * patchColors.length)];
    drawWrapped(mCtx, () => {
      mCtx.translate(x, y);
      mCtx.rotate(rot);
      mCtx.fillStyle = col;
      mCtx.beginPath();
      mCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      mCtx.fill();
    });
  }

  // Hand-painted grass blade strokes & mossy tufts
  const strokeColors = ['#3d6e3a', '#4f8c42', '#70b34a', '#95cb56', '#b7db66', '#457949'];
  for (let i = 0; i < 3600; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const len = 7 + rng() * 15;
    const w = 1.6 + rng() * 2.8;
    const ang = -Math.PI * 0.5 + (rng() - 0.5) * 1.1;
    const col = strokeColors[Math.floor(rng() * strokeColors.length)];
    const alpha = 0.35 + rng() * 0.45;
    drawWrapped(mCtx, () => {
      mCtx.translate(x, y);
      mCtx.rotate(ang);
      mCtx.globalAlpha = alpha;
      mCtx.fillStyle = col;
      mCtx.beginPath();
      mCtx.ellipse(0, 0, len * 0.5, w * 0.5, 0, 0, Math.PI * 2);
      mCtx.fill();
    });
  }

  // Tiny painted clover buds, pebble flecks & fallen petal specks
  for (let i = 0; i < 480; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const r = 1.8 + rng() * 3.4;
    const roll = rng();
    const col = roll < 0.48 ? '#e8f5b2' : roll < 0.82 ? '#ffd2e4' : '#ffffff';
    drawWrapped(mCtx, () => {
      mCtx.globalAlpha = 0.55 + rng() * 0.35;
      mCtx.fillStyle = col;
      mCtx.beginPath();
      mCtx.ellipse(x, y, r, r * 0.72, rng() * Math.PI, 0, Math.PI * 2);
      mCtx.fill();
    });
  }
  mCtx.globalAlpha = 1;

  const meadowTex = new THREE.CanvasTexture(meadowCanvas);
  meadowTex.wrapS = THREE.RepeatWrapping;
  meadowTex.wrapT = THREE.RepeatWrapping;
  meadowTex.colorSpace = THREE.SRGBColorSpace;
  meadowTex.anisotropy = Math.min(8, maxAnisotropy);
  meadowTex.needsUpdate = true;

  // ---- 2. Swept Shrine Sandstone / Flagstone Path Texture ----
  const pathCanvas = document.createElement('canvas');
  pathCanvas.width = size;
  pathCanvas.height = size;
  const pCtx = pathCanvas.getContext('2d');
  const rngP = mulberry32(9917);

  pCtx.fillStyle = '#c8aa79';
  pCtx.fillRect(0, 0, size, size);

  const earthPatches = [
    'rgba(176, 144, 98, 0.32)',
    'rgba(222, 194, 144, 0.32)',
    'rgba(148, 128, 92, 0.24)',
    'rgba(196, 166, 118, 0.28)',
  ];
  for (let i = 0; i < 260; i++) {
    const x = rngP() * size;
    const y = rngP() * size;
    const rx = 28 + rngP() * 76;
    const ry = 22 + rngP() * 64;
    const rot = rngP() * Math.PI * 2;
    const col = earthPatches[Math.floor(rngP() * earthPatches.length)];
    drawWrapped(pCtx, () => {
      pCtx.translate(x, y);
      pCtx.rotate(rot);
      pCtx.fillStyle = col;
      pCtx.beginPath();
      pCtx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      pCtx.fill();
    });
  }

  // Soft warm flagstones + pebble grain + moss flecks
  for (let i = 0; i < 280; i++) {
    const x = rngP() * size;
    const y = rngP() * size;
    const w = 14 + rngP() * 34;
    const h = 10 + rngP() * 24;
    const rot = rngP() * Math.PI;
    const col = rngP() > 0.45 ? 'rgba(232, 214, 180, 0.42)' : 'rgba(138, 118, 88, 0.32)';
    drawWrapped(pCtx, () => {
      pCtx.translate(x, y);
      pCtx.rotate(rot);
      pCtx.fillStyle = col;
      pCtx.beginPath();
      pCtx.roundRect(-w * 0.5, -h * 0.5, w, h, 5);
      pCtx.fill();
    });
  }

  for (let i = 0; i < 1400; i++) {
    const x = rngP() * size;
    const y = rngP() * size;
    const r = 1.2 + rngP() * 2.6;
    const col = rngP() > 0.85 ? 'rgba(255, 206, 226, 0.55)' : rngP() > 0.45 ? 'rgba(125, 102, 72, 0.35)' : 'rgba(246, 232, 198, 0.4)';
    drawWrapped(pCtx, () => {
      pCtx.fillStyle = col;
      pCtx.beginPath();
      pCtx.arc(x, y, r, 0, Math.PI * 2);
      pCtx.fill();
    });
  }

  const pathTex = new THREE.CanvasTexture(pathCanvas);
  pathTex.wrapS = THREE.RepeatWrapping;
  pathTex.wrapT = THREE.RepeatWrapping;
  pathTex.colorSpace = THREE.SRGBColorSpace;
  pathTex.anisotropy = Math.min(8, maxAnisotropy);
  pathTex.needsUpdate = true;

  return { meadowTex, pathTex };
}

/**
 * Low-compute Studio Ghibli painterly toon material using MeshToonMaterial + onBeforeCompile.
 */
export function createGhibliMaterial({
  color = 0xffffff,
  map = null,
  alphaTest = 0,
  side = THREE.FrontSide,
  vertexColors = false,
  warmTint = 0xfff3dc,
  shadowTint = 0x6772a8,
  rimColor = 0xffe0a3,
  rimStrength = 0.36,
  translucency = 0.0,
  backlitColor = 0xffd2e0,
  terminator = 0.42,
  softness = 0.13,
  textureMix = 1.0,
  windStrength = 0.0,
  emissiveGlow = 0x000000,
  emissiveIntensity = 0.0,
  texFloor = 0.0,
  isFoliage = false,
  isGrass = false,
  isGround = false,
  isStone = false,
  stoneMoss = 0.35,
  detailMode = 0,
  meadowTex = null,
  pathTex = null,
  pondConfig = null,
  eaveBounce = 0.0,
  hasBakedGI = false,
} = {}) {
  const mat = new THREE.MeshToonMaterial({
    color,
    map,
    alphaTest,
    side,
    vertexColors,
    emissive: emissiveGlow,
    emissiveIntensity,
  });

  const localUniforms = {
    uWarmTint: { value: new THREE.Color(warmTint) },
    uShadowTint: { value: new THREE.Color(shadowTint) },
    uRimColor: { value: new THREE.Color(rimColor) },
    uRimStrength: { value: rimStrength },
    uTranslucency: { value: translucency },
    uBacklitColor: { value: new THREE.Color(backlitColor) },
    uTerminator: { value: terminator },
    uSoftness: { value: softness },
    uTextureMix: { value: textureMix },
    uTexFloor: { value: texFloor },
    uWindStrength: { value: windStrength },
    uStoneMoss: { value: stoneMoss },
    uMeadowTex: { value: meadowTex },
    uPathTex: { value: pathTex },
    uPondPos: { value: pondConfig ? new THREE.Vector4(pondConfig.x, pondConfig.z, pondConfig.rx, pondConfig.rz) : new THREE.Vector4(4.2, 1.8, 8.6, 4.8) },
    uEaveBounce: { value: eaveBounce },
  };

  mat.customProgramCacheKey = () =>
    `ghibli_${isFoliage ? 'fol' : isGrass ? 'grs' : isGround ? 'gnd' : isStone ? 'stn' : 'std'}_d${detailMode}_${windStrength > 0 ? 'w' : 's'}_${textureMix < 0.99 ? 'tm' : 't1'}_${texFloor > 0.01 ? 'tf' : 't0'}_${hasBakedGI ? 'gi1' : 'gi0'}_${eaveBounce > 0.01 ? 'eb1' : 'eb0'}`;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sharedGhibliUniforms.uTime;
    shader.uniforms.uFogColor = sharedGhibliUniforms.uFogColor;
    shader.uniforms.uFogNear = sharedGhibliUniforms.uFogNear;
    shader.uniforms.uFogFar = sharedGhibliUniforms.uFogFar;
    shader.uniforms.uSunDir = sharedGhibliUniforms.uSunDir;
    shader.uniforms.uCursorWorld = sharedGhibliUniforms.uCursorWorld;
    shader.uniforms.uCursorStrength = sharedGhibliUniforms.uCursorStrength;
    shader.uniforms.uGustPulse = sharedGhibliUniforms.uGustPulse;
    shader.uniforms.uScanOrigin = sharedGhibliUniforms.uScanOrigin;
    shader.uniforms.uScanRadius = sharedGhibliUniforms.uScanRadius;
    shader.uniforms.uScanActive = sharedGhibliUniforms.uScanActive;
    Object.assign(shader.uniforms, localUniforms);

    // ---- Vertex Shader ----
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      /* glsl */ `
      #include <common>
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      ${hasBakedGI ? 'attribute vec3 aBakedGI; varying vec3 vBakedGI;' : ''}
      ${isGrass ? 'varying float vGrassHeight; varying float vGrassPatch; varying vec2 vGrassWind;' : ''}
      uniform float uTime;
      uniform float uWindStrength;
      uniform vec3 uCursorWorld;
      uniform float uCursorStrength;
      uniform float uGustPulse;
      ${isFoliage ? 'attribute vec3 aPuffCenter;' : ''}
      `
    );

    if (isGrass) {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        vec3 windSeedPos = vec3(0.0);
        #ifdef USE_INSTANCING
          windSeedPos = vec3(instanceMatrix[3].xyz);
        #endif
        float bladeH = clamp(transformed.y * 1.4, 0.0, 1.35);
        vGrassHeight = clamp(transformed.y / 0.72, 0.0, 1.0);
        vGrassPatch = sin(windSeedPos.x * 0.16 + windSeedPos.z * 0.14) * 0.5 + 0.5;

        // Distance height-collapse LOD so far blades sink smoothly into ground texture
        float camDist = length(cameraPosition.xz - windSeedPos.xz);
        float lodFade = 1.0 - smoothstep(34.0, 58.0, camDist);
        transformed.y *= lodFade;
        transformed.xz *= mix(0.28, 1.0, lodFade);

        // Coherent rolling Ghibli wind gusts across the valley + click gust wave
        float wave1 = sin(uTime * 1.85 - windSeedPos.x * 0.20 - windSeedPos.z * 0.17);
        float wave2 = sin(uTime * 3.1 + windSeedPos.x * 0.45 - windSeedPos.z * 0.31) * 0.42;
        float gustRipple = uGustPulse * (0.45 + 0.55 * sin(uTime * 6.5 - length(windSeedPos.xz) * 0.35));
        float gustStrength = (wave1 * 0.15 + wave2 * 0.07 + 0.05 + gustRipple * 0.32) * uWindStrength;
        float bend = bladeH * bladeH * lodFade;
        transformed.x += gustStrength * bend;
        transformed.z += gustStrength * 0.55 * bend;
        vGrassWind = vec2(gustStrength, gustRipple);

        // Interactive cursor breeze parting around pointer
        vec2 toCursor = windSeedPos.xz - uCursorWorld.xz;
        float cDist = length(toCursor);
        float push = (1.0 - smoothstep(0.4, 3.8, cDist)) * uCursorStrength * bladeH * lodFade;
        vec2 pushDir = cDist > 0.001 ? toCursor / cDist : vec2(1.0, 0.0);
        transformed.x += pushDir.x * push * 0.68;
        transformed.z += pushDir.y * push * 0.68;
        transformed.y -= push * 0.20;
        `
      );
    } else if (windStrength > 0) {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        vec3 wpWind = (modelMatrix * vec4(transformed, 1.0)).xyz;
        #ifdef USE_INSTANCING
          wpWind = (modelMatrix * instanceMatrix * vec4(transformed, 1.0)).xyz;
        #endif
        // Per-cluster pseudo-random phase so nearby trees/tufts never sway in lockstep
        vec3 cellId = floor(wpWind * 0.55);
        float randPhase = fract(sin(dot(cellId, vec3(12.9898, 78.233, 37.719))) * 43758.5453) * 6.2831;
        float speedVar = 0.72 + 0.52 * fract(sin(dot(cellId, vec3(39.346, 11.135, 83.155))) * 24634.6345);

        // Multi-frequency organic Ghibli breeze: slow rolling gust + subtle local flutter
        float slowGust = sin(uTime * 0.85 * speedVar + wpWind.x * 0.14 + wpWind.z * 0.11 + randPhase);
        float medSway  = sin(uTime * 1.45 * speedVar - wpWind.x * 0.31 + wpWind.y * 0.27 + wpWind.z * 0.24 + randPhase * 1.7) * 0.55;
        float leafTip  = sin(uTime * 2.35 + wpWind.x * 1.15 + wpWind.y * 1.35 + wpWind.z * 0.95) * 0.22;

        // Subtle but noticeable organic displacement (stronger toward leaf/blade tips via uv.y)
        float tipWeight = mix(0.25, 1.0, clamp(uv.y, 0.0, 1.0));
        float amp = 0.022 * uWindStrength * tipWeight;
        transformed.x += (slowGust * 0.65 + medSway * 0.45 + leafTip) * amp;
        transformed.z += (cos(uTime * 0.95 * speedVar + wpWind.z * 0.19 - wpWind.x * 0.13 + randPhase) * 0.6 + leafTip * 0.5) * amp * 0.8;
        transformed.y += sin(uTime * 1.25 * speedVar + wpWind.y * 0.55 + randPhase * 0.8) * amp * 0.35;
        `
      );
    }

    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      /* glsl */ `
      #include <project_vertex>
      vec4 ghibliWorld = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        ghibliWorld = instanceMatrix * ghibliWorld;
      #endif
      ghibliWorld = modelMatrix * ghibliWorld;
      vWorldPos = ghibliWorld.xyz;
      vec3 objN = normal;
      #ifdef USE_INSTANCING
        objN = mat3(instanceMatrix) * objN;
      #endif
      vWorldNormal = normalize(mat3(modelMatrix) * objN);
      ${hasBakedGI ? 'vBakedGI = aBakedGI;' : ''}
      ${
        isFoliage
          ? /* glsl */ `
        vec3 radialWorldN = normalize(ghibliWorld.xyz - aPuffCenter);
        vec3 radialViewN = normalize((viewMatrix * vec4(radialWorldN, 0.0)).xyz);
        vNormal = normalize(mix(vNormal, radialViewN, 0.92));
        `
          : isGrass
            ? /* glsl */ `
        // Upward-biased Ghibli stylized normals tilted lightly by wind wave for billowy meadow sheen
        vec3 grassWorldN = normalize(vec3(
          0.16 * sin(vWorldPos.x * 0.35) + vGrassWind.x * 0.48,
          0.92,
          0.16 * cos(vWorldPos.z * 0.35) + vGrassWind.x * 0.25
        ));
        vNormal = normalize((viewMatrix * vec4(grassWorldN, 0.0)).xyz);
        `
            : ''
      }
      `
    );

    // ---- Fragment Shader ----
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <common>',
      /* glsl */ `
      #include <common>
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      ${hasBakedGI ? 'varying vec3 vBakedGI;' : ''}
      ${isGrass ? 'varying float vGrassHeight; varying float vGrassPatch; varying vec2 vGrassWind;' : ''}
      uniform float uTime;
      uniform vec3 uScanOrigin;
      uniform float uScanRadius;
      uniform float uScanActive;
      uniform vec3 uWarmTint;
      uniform vec3 uShadowTint;
      uniform vec3 uRimColor;
      uniform float uRimStrength;
      uniform float uTranslucency;
      uniform vec3 uBacklitColor;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform vec3 uSunDir;
      uniform float uTerminator;
      uniform float uSoftness;
      uniform float uTextureMix;
      uniform float uTexFloor;
      uniform float uStoneMoss;
      uniform float uEaveBounce;
      ${
        isGround
          ? /* glsl */ `
      uniform sampler2D uMeadowTex;
      uniform sampler2D uPathTex;
      uniform vec4 uPondPos;
      `
          : ''
      }
      float ghibliHash21(vec2 p) {
        p = fract(p * vec2(123.34, 456.21));
        p += dot(p, p + 45.32);
        return fract(p.x * p.y);
      }
      float ghibliValueNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        float a = ghibliHash21(i);
        float b = ghibliHash21(i + vec2(1.0, 0.0));
        float c = ghibliHash21(i + vec2(0.0, 1.0));
        float d = ghibliHash21(i + vec2(1.0, 1.0));
        return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
      }
      // Subtle Ghibli drifting cloud shadow field across the valley
      float ghibliCloudShadow(vec2 xz, float t) {
        vec2 p = xz * 0.040 + vec2(t * 0.030, t * 0.015);
        float c1 = sin(p.x * 1.4 + cos(p.y * 1.1)) * cos(p.y * 1.3 - sin(p.x * 0.8));
        float c2 = sin(p.x * 2.7 - p.y * 2.1 + t * 0.05) * 0.5;
        return smoothstep(-0.25, 0.55, c1 + c2);
      }
      `
    );

    if (isGround) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        /* glsl */ `
        // Dual-octave rotated world-space sampling eliminates visible UV tiling
        vec2 uvA = vWorldPos.xz * 0.165;
        vec2 uvB = mat2(0.8, -0.6, 0.6, 0.8) * (vWorldPos.xz * 0.055);
        vec3 mA = texture2D(uMeadowTex, uvA).rgb;
        vec3 mB = texture2D(uMeadowTex, uvB).rgb;
        vec3 meadowPaint = mix(mA, mB, 0.45);

        // Multi-scale procedural brushstroke noise so distant hillsides stay painterly (never flat plastic green!)
        float macroBrush = ghibliValueNoise(vWorldPos.xz * 0.065);
        float midBrush = ghibliValueNoise(vWorldPos.xz * 0.22 + vec2(4.2, 1.7));
        float fineBrush = ghibliValueNoise(vWorldPos.xz * 0.85);
        vec3 sunMeadow = vec3(0.56, 0.80, 0.33);
        vec3 lushClover = vec3(0.32, 0.62, 0.28);
        vec3 deepPineSage = vec3(0.22, 0.46, 0.32);

        vec3 macroTint = mix(lushClover, sunMeadow, smoothstep(0.28, 0.76, macroBrush));
        macroTint = mix(macroTint, deepPineSage, (1.0 - smoothstep(0.15, 0.65, midBrush)) * 0.45);
        meadowPaint = mix(meadowPaint, macroTint, 0.36 + 0.18 * (1.0 - smoothstep(14.0, 48.0, length(vWorldPos.xz))));
        meadowPaint *= 0.90 + 0.20 * fineBrush;

        // Hillside slope & elevation tonal painting (warm olive/moss on slopes, golden meadow on flats)
        float slope = 1.0 - clamp(vWorldNormal.y, 0.0, 1.0);
        meadowPaint = mix(meadowPaint, vec3(0.27, 0.47, 0.31), smoothstep(0.06, 0.32, slope) * 0.55);

        // Winding stone temple pathway leading through the Torii gate
        float pathCurve = sin(vWorldPos.z * 0.13) * 1.25;
        float pathDist = abs(vWorldPos.x + pathCurve);
        float pathLen = (1.0 - smoothstep(14.0, 29.0, vWorldPos.z)) * (1.0 - smoothstep(-34.0, -48.0, vWorldPos.z));
        float pathNoise = (ghibliValueNoise(vWorldPos.xz * 0.65) - 0.5) * 0.72;
        float pathMask = (1.0 - smoothstep(1.25 + pathNoise, 3.55 + pathNoise, pathDist)) * pathLen;

        vec3 pA = texture2D(uPathTex, vWorldPos.xz * 0.24).rgb;
        vec3 pB = texture2D(uPathTex, mat2(0.7, 0.7, -0.7, 0.7) * (vWorldPos.xz * 0.095)).rgb;
        vec3 pathPaint = mix(pA, pB, 0.42);
        meadowPaint = mix(meadowPaint, pathPaint, pathMask * 0.92);

        // Soft mossy damp bank around pond shoreline
        float pd = length((vWorldPos.xz - uPondPos.xy) / uPondPos.zw);
        float shoreNoise = (ghibliValueNoise(vWorldPos.xz * 0.9) - 0.5) * 0.14;
        float shoreRing = (1.0 - smoothstep(0.88, 1.26 + shoreNoise, pd)) * smoothstep(0.55, 0.92, pd);
        meadowPaint = mix(meadowPaint, vec3(0.26, 0.49, 0.30), shoreRing * 0.46);

        // Subtle fallen sakura blossom scatter near hero trees (z in -28..8, |x| in 5..28)
        float petalZone = smoothstep(4.5, 13.0, abs(vWorldPos.x)) * (1.0 - smoothstep(18.0, 32.0, abs(vWorldPos.x)))
                        * (1.0 - smoothstep(-28.0, 12.0, vWorldPos.z));
        float petalFlecks = smoothstep(0.70, 0.90, ghibliValueNoise(vWorldPos.xz * 2.1));
        meadowPaint = mix(meadowPaint, vec3(0.96, 0.74, 0.82), petalZone * petalFlecks * 0.52);

        // Distant hillside transition keeps crisp brushstroke depth instead of flat green!
        float hillMix = smoothstep(32.0, 105.0, length(vWorldPos.xz));
        vec3 distantPainterly = mix(vec3(0.24, 0.48, 0.35), vec3(0.44, 0.69, 0.38), smoothstep(0.20, 0.82, macroBrush * 0.72 + midBrush * 0.28));
        meadowPaint = mix(meadowPaint, distantPainterly, hillMix * 0.58);

        diffuseColor.rgb = mix(diffuseColor.rgb * meadowPaint * 1.15, meadowPaint, 0.62);
        `
      );
    } else if (isGrass) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        /* glsl */ `
        // Ground-synchronized painterly root color so blades melt seamlessly into the meadow below!
        float macroP = ghibliValueNoise(vWorldPos.xz * 0.065);
        vec3 groundRoot = mix(vec3(0.33, 0.61, 0.27), vec3(0.46, 0.72, 0.32), smoothstep(0.25, 0.78, macroP));
        vec3 lushMid = mix(vec3(0.42, 0.72, 0.30), vec3(0.54, 0.79, 0.34), vGrassPatch);
        vec3 sunlitTip = mix(vec3(0.72, 0.88, 0.42), vec3(0.86, 0.94, 0.52), clamp(vGrassPatch + vGrassWind.x * 0.35, 0.0, 1.0));
        vec3 bladeGrad = mix(groundRoot, lushMid, smoothstep(0.0, 0.42, vGrassHeight));
        bladeGrad = mix(bladeGrad, sunlitTip, smoothstep(0.38, 1.0, vGrassHeight));
        diffuseColor.rgb = bladeGrad * mix(vec3(0.92, 0.97, 0.90), diffuseColor.rgb, 0.22);
        `
      );
    } else if (isStone) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        /* glsl */ `
        // Procedural Ghibli painterly granite & mossy boulder shading
        float grain = ghibliValueNoise(vWorldPos.xz * 3.4 + vWorldPos.y * 2.8);
        float speck = ghibliValueNoise(vWorldPos.xz * 12.0 + vWorldPos.y * 9.0);
        vec3 stoneVar = mix(vec3(0.82, 0.85, 0.88), vec3(1.06, 1.04, 0.98), grain * 0.7 + speck * 0.3);
        diffuseColor.rgb *= stoneVar;

        float topFacing = smoothstep(0.48, 0.90, vWorldNormal.y + (grain - 0.5) * 0.25);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.60, 0.34), topFacing * uStoneMoss);
        `
      );
    } else if (textureMix < 0.99 || texFloor > 0.01 || detailMode > 0) {
      const detailGlsl =
        detailMode === 1
          ? /* glsl */ `
          // World-space Studio Ghibli painted meadow brushwork (luminous & airy)
          float gMacro = ghibliValueNoise(vWorldPos.xz * 0.14);
          float gMid = ghibliValueNoise(vWorldPos.xz * 0.65 + vec2(3.1, 7.4));
          float gFine = ghibliValueNoise(vWorldPos.xz * 2.8);
          float gStroke = ghibliValueNoise(vec2(vWorldPos.x * 5.2, vWorldPos.z * 1.9 + gMid * 1.2));
          vec3 gTint = mix(vec3(0.93, 0.98, 0.91), vec3(1.09, 1.10, 0.96), gMacro * 0.65 + gMid * 0.35);
          diffuseColor.rgb *= gTint * (0.95 + 0.10 * (gFine * 0.55 + gStroke * 0.45));
          float pFleck = smoothstep(0.84, 0.94, ghibliValueNoise(vWorldPos.xz * 3.6 + vec2(11.0, 5.0)));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.95, 0.72, 0.80), pFleck * 0.22);
          `
          : detailMode === 2
            ? /* glsl */ `
          // World-space crisp Japanese stone/flagstone painterly grain (lifted, non-darkening)
          float sMacro = ghibliValueNoise(vWorldPos.xz * 0.38 + vWorldPos.y * 0.32);
          float sMid = ghibliValueNoise(vWorldPos.xz * 1.65 + vWorldPos.y * 1.45);
          float sFine = ghibliValueNoise(vWorldPos.xz * 6.2 + vWorldPos.y * 5.5);
          vec3 sVar = mix(vec3(0.95, 0.96, 0.99), vec3(1.06, 1.04, 0.99), sMacro * 0.6 + sMid * 0.4);
          diffuseColor.rgb *= sVar * (0.96 + 0.08 * sFine);
          `
            : detailMode === 3
              ? /* glsl */ `
          // Subtle Studio Ghibli hand-painted gouache brushwork for castle plaster, wood & kawara tiles
          float aBrush = ghibliValueNoise(vWorldPos.xz * 1.1 + vWorldPos.y * 1.3);
          float aGrain = ghibliValueNoise(vWorldPos.xz * 4.5 + vWorldPos.y * 4.2);
          diffuseColor.rgb *= mix(0.96, 1.05, aBrush * 0.65 + aGrain * 0.35);
          `
              : detailMode === 4
                ? /* glsl */ `
          // Lush Studio Ghibli Hand-Painted Sakura Blossom Canopy Detail:
          // Multi-scale sculpted blossom puffs, sunlit ivory crowns, rose midtones, deep plum inner crevices & petal flecks!
          float skMacro = ghibliValueNoise(vWorldPos.xz * 0.52 + vec2(vWorldPos.y * 0.45, -vWorldPos.y * 0.25));
          float skCluster = ghibliValueNoise(vWorldPos.xz * 2.35 + vec2(vWorldPos.y * 2.1, vWorldPos.z * 1.4));
          float skPetal = ghibliValueNoise(vWorldPos.xz * 7.8 + vec2(vWorldPos.y * 7.4, -vWorldPos.x * 5.2));
          float skFleck = smoothstep(0.68, 0.92, ghibliValueNoise(vWorldPos.xz * 14.5 + vWorldPos.y * 12.0));

          vec3 sakuraDeep = vec3(0.78, 0.34, 0.54);   // Soft-rich rose inner canopy depth
          vec3 sakuraMid = vec3(1.00, 0.62, 0.78);    // Balanced lush cherry-blossom pink
          vec3 sakuraCrown = vec3(1.00, 0.86, 0.92);  // Airy sunlit blush-pink outer blossoms

          float puffGrad = clamp(skMacro * 0.50 + skCluster * 0.35 + skPetal * 0.15, 0.0, 1.0);
          vec3 paintedSakura = mix(sakuraDeep, sakuraMid, smoothstep(0.18, 0.58, puffGrad));
          paintedSakura = mix(paintedSakura, sakuraCrown, smoothstep(0.55, 0.88, puffGrad));
          // Delicate dark cherry twig & blossom-core accents for crisp leaf separation up close
          float coreCrevice = smoothstep(0.32, 0.12, skCluster * 0.6 + skPetal * 0.4);
          paintedSakura = mix(paintedSakura, vec3(0.54, 0.24, 0.38), coreCrevice * 0.34);
          // Crisp bright petal highlights
          paintedSakura = mix(paintedSakura, vec3(1.0, 0.92, 0.96), skFleck * 0.34);

          diffuseColor.rgb = mix(diffuseColor.rgb * 0.45 + paintedSakura * 0.55, paintedSakura, 0.58);
          `
                : '';
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        /* glsl */ `
        #ifdef USE_MAP
          vec4 sampledDiffuseColor = texture2D( map, vMapUv );
          sampledDiffuseColor.rgb = max(sampledDiffuseColor.rgb, vec3(uTexFloor));
          sampledDiffuseColor.rgb = mix(vec3(1.0), sampledDiffuseColor.rgb, uTextureMix);
          diffuseColor *= sampledDiffuseColor;
        #endif
        ${detailGlsl}
        `
      );
    }

    if (isFoliage) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_begin>',
        /* glsl */ `
        float faceDirection = gl_FrontFacing ? 1.0 : - 1.0;
        vec3 normal = normalize(vNormal);
        vec3 nonPerturbedNormal = normal;
        `
      );
    }

    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <lights_toon_pars_fragment>',
      /* glsl */ `
      varying vec3 vViewPosition;
      struct ToonMaterial {
        vec3 diffuseColor;
      };

      void RE_Direct_Toon(
        const in IncidentLight directLight,
        const in vec3 geometryPosition,
        const in vec3 geometryNormal,
        const in vec3 geometryViewDir,
        const in vec3 geometryClearcoatNormal,
        const in ToonMaterial material,
        inout ReflectedLight reflectedLight
      ) {
        float ndl = dot(geometryNormal, directLight.direction);
        // Distinguish primary key sun from secondary virtual bounce/fill lights (which live in view space)
        vec3 sunViewDir = normalize((viewMatrix * vec4(uSunDir, 0.0)).xyz);
        float isKeySun = smoothstep(0.92, 0.99, dot(normalize(directLight.direction), sunViewDir));

        // Subtle painterly brushstroke wobble along the toon terminator (2D-in-3D cartoon look)
        float brushWobble = (ghibliValueNoise(vWorldPos.xz * 0.45 + vWorldPos.y * 0.35) - 0.5) * 0.055;
        float halfLambert = clamp(ndl * 0.5 + 0.5 + brushWobble * isKeySun, 0.0, 1.0);

        ${
          isGround || isGrass
            ? /* glsl */ `
        float cloudS = ghibliCloudShadow(vWorldPos.xz, uTime);
        float shadowMod = mix(1.0, mix(0.83, 1.04, cloudS), isKeySun);
        `
            : 'float shadowMod = 1.0;'
        }

        float step1 = smoothstep(uTerminator - uSoftness, uTerminator + uSoftness, halfLambert);
        float step2 = smoothstep(uTerminator + 0.16 - uSoftness, uTerminator + 0.16 + uSoftness, halfLambert);
        // Key sun gets rich form shading (0.30 -> 1.0) so cast & form shadows stay crisp yet softly open; virtual bounce/kicker/hero cards get true directional wrap (0 -> 1, zero backface wash-out!)
        float keyBand = mix(0.30, 1.0, step1 * 0.64 + step2 * 0.36) * shadowMod;
        float bounceWrap = smoothstep(-0.15, 0.88, ndl);
        float toonBand = mix(bounceWrap, keyBand, isKeySun);

        vec3 tintedLight = mix(vec3(1.0), mix(uShadowTint, uWarmTint, step1), isKeySun);
        reflectedLight.directDiffuse += directLight.color * toonBand * tintedLight * BRDF_Lambert(material.diffuseColor);

        // Golden Fresnel rim highlight on sunlit edges (key sun only — prevents false rim glare from ground-bounce cards)
        if (isKeySun > 0.01) {
          float fresnel = pow(1.0 - max(dot(geometryNormal, geometryViewDir), 0.0), 3.0);
          float sunFacing = smoothstep(0.14, 0.76, halfLambert);
          reflectedLight.directDiffuse += directLight.color * fresnel * sunFacing * uRimStrength * uRimColor * material.diffuseColor * isKeySun;

          // Backlit subsurface scattering (leaves & grass glow vibrantly when backlit)
          if (uTranslucency > 0.001) {
            float back = pow(clamp(dot(geometryViewDir, -directLight.direction), 0.0, 1.0), 2.0);
            reflectedLight.directDiffuse += directLight.color * back * uTranslucency * uBacklitColor * material.diffuseColor * isKeySun;
          }
        }
      }

      void RE_IndirectDiffuse_Toon(
        const in vec3 irradiance,
        const in vec3 geometryPosition,
        const in vec3 geometryNormal,
        const in vec3 geometryViewDir,
        const in vec3 geometryClearcoatNormal,
        const in ToonMaterial material,
        inout ReflectedLight reflectedLight
      ) {
        vec3 worldN = normalize(vWorldNormal);
        if (!gl_FrontFacing) worldN = -worldN;
        float sunWrap = smoothstep(-0.35, 0.55, dot(worldN, uSunDir));

        // Normal- & height-aware warm stone courtyard bounce on downward-facing eaves, rafters & Torii crossbeams
        float downFacing = smoothstep(0.08, -0.82, worldN.y);
        float bounceHeight = 1.0 - smoothstep(9.0, 26.0, vWorldPos.y);
        float procEaveBounce = downFacing * mix(0.45, 1.0, bounceHeight) * uEaveBounce;

        // Subtle crevice depth & baked multi-bounce GI/AO (0ms GPU ray cost!)
        ${
          hasBakedGI
            ? /* glsl */ `
        float bakedAO = mix(0.56, 1.0, vBakedGI.r);
        float bakedWarmBounce = vBakedGI.g;
        float bakedSkyVis = mix(0.68, 1.0, vBakedGI.b);
        float aoMod = bakedAO;
        vec3 indirectBounce = vec3(1.0, 0.89, 0.74) * (bakedWarmBounce * 0.10 + procEaveBounce * 0.08);
        `
            : /* glsl */ `
        float procCrevice = mix(0.84, 1.0, smoothstep(-0.6, 0.65, worldN.y));
        float bakedSkyVis = 1.0;
        float aoMod = procCrevice;
        vec3 indirectBounce = vec3(1.0, 0.89, 0.74) * (procEaveBounce * 0.10);
        `
        }

        vec3 shadowBounce = mix(uShadowTint * 1.06, vec3(1.0), 0.74);
        reflectedLight.indirectDiffuse += irradiance * shadowBounce * aoMod * bakedSkyVis * BRDF_Lambert(material.diffuseColor);
        // Open warm-neutral shadow lift (evaluated once per fragment) + warm courtyard stone bounce
        vec3 openShadowFill = vec3(0.072, 0.068, 0.062) * (1.0 - sunWrap * 0.68) * aoMod;
        reflectedLight.indirectDiffuse += (openShadowFill + indirectBounce) * material.diffuseColor;
      }

      #define RE_Direct RE_Direct_Toon
      #define RE_IndirectDiffuse RE_IndirectDiffuse_Toon
      `
    );

    // Clean distant-only atmospheric perspective (ZERO fog inside playable castle grounds or aerial overview!)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <fog_fragment>',
      /* glsl */ `
      {
        vec3 toFrag = vWorldPos - cameraPosition;
        float fragDist = length(toFrag);

        // Disable fog completely in aerial castle overview so the miniature diorama stays 100% crisp & colorful!
        float aerialClear = 1.0 - smoothstep(26.0, 54.0, cameraPosition.y);
        // Ground-level fog begins well beyond the main castle grounds (145m -> 360m), never hazing nearby buildings/trees
        float distFog = smoothstep(uFogNear, uFogFar, fragDist) * 0.42 * aerialClear;
        gl_FragColor.rgb = mix(gl_FragColor.rgb, uFogColor, distFog);

        // 4. Assassin's Creed–style 3D X-Ray Scan Wave World Reveal (0 cost once uScanActive == 0)
        if (uScanActive > 0.5) {
          float scanDist = length(vWorldPos - uScanOrigin);
          float edge = scanDist - uScanRadius;
          if (edge > 5.5) discard;
          if (edge > 0.0) {
            // Leading translucent white x-ray wireframe/grid tease ahead of solid materialization
            vec3 g = abs(fract(vWorldPos * 0.85) - 0.5);
            float gridLine = 1.0 - smoothstep(0.02, 0.085, min(g.x, min(g.y, g.z)));
            float leadPulse = exp(-edge * 0.75);
            float wireMask = max(gridLine * (1.0 - edge / 5.5), leadPulse * 0.95);
            if (wireMask < 0.14) discard;
            gl_FragColor = vec4(vec3(1.15, 1.18, 1.24) * (0.75 + leadPulse * 0.65), 1.0);
          } else if (edge > -4.2) {
            // Crisp white luminous scan line crest settling into full colored 3D model
            float crest = exp(edge * 0.85);
            gl_FragColor.rgb = mix(gl_FragColor.rgb, vec3(1.25, 1.24, 1.20), crest * 0.82);
          }
        }
      }
      `
    );
  };

  return mat;
}

/**
 * Pure Procedural Vibrant Anime Summer Daytime Sky Dome (Fixed Bright Atmosphere).
 * Smoothly transitions from rich azure blue (#2585E8) overhead through bright sky blue (#59AFF5)
 * and airy light blue (#A1D7FF) to a crisp luminous horizon haze (#DCEFFF).
 * Features soft, fluffy multi-layered white (#FFFFFF) cumulus clouds with subtle cool-blue underside depth,
 * gentle slow drift, a spacious clean upper sky, seamless aerial overview blending, and zero oversized sun/moon.
 */
export function createSkyDomeMaterial(_skyTex, sunDirection) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      uTime: sharedGhibliUniforms.uTime,
      uSunDir: sharedGhibliUniforms.uSunDir,
      uUpperColor: { value: new THREE.Color(0x2585e8) },
      uMidColor: { value: new THREE.Color(0x59aff5) },
      uLowerColor: { value: new THREE.Color(0xa1d7ff) },
      uHorizonColor: { value: new THREE.Color(0xdcefff) },
      uScanProgress: sharedGhibliUniforms.uScanProgress,
      uScanActive: sharedGhibliUniforms.uScanActive,
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uUpperColor;
      uniform vec3 uMidColor;
      uniform vec3 uLowerColor;
      uniform vec3 uHorizonColor;
      uniform float uScanProgress;
      uniform float uScanActive;
      varying vec3 vWorldPos;

      float skyHash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }
      float skyNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(skyHash(i), skyHash(i + vec2(1.0, 0.0)), f.x),
          mix(skyHash(i + vec2(0.0, 1.0)), skyHash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float skyFbm(vec2 p) {
        float v = 0.0;
        float a = 0.52;
        mat2 rot = mat2(0.80, -0.60, 0.60, 0.80);
        for (int i = 0; i < 4; i++) {
          v += a * skyNoise(p);
          p = rot * p * 2.04 + vec2(17.3, 9.1);
          a *= 0.48;
        }
        return v;
      }

      void main() {
        // Camera-relative view ray ensures consistent horizon in both ground-level views and aerial overview
        vec3 dir = normalize(vWorldPos - cameraPosition);
        float elev = clamp(dir.y, 0.0, 1.0);

        // 1. Vibrant, saturated anime summer sky gradient (#DCEFFF -> #A1D7FF -> #59AFF5 -> #2585E8)
        // Tuned so rich azure blue (#2585E8 / #59AFF5) clearly crowns every ground-level view!
        vec3 sky = uHorizonColor;
        sky = mix(sky, uLowerColor, smoothstep(0.015, 0.09, elev));
        sky = mix(sky, uMidColor,   smoothstep(0.08, 0.22, elev));
        sky = mix(sky, uUpperColor, smoothstep(0.18, 0.44, elev));

        // Continuous below-horizon atmospheric sky-blue blend (zero seam at dir.y == 0; clean in aerial overview)
        if (dir.y < 0.0) {
          float below = clamp(-dir.y, 0.0, 1.0);
          vec3 belowSoft = mix(uHorizonColor, uLowerColor, 0.55);
          vec3 belowMid  = mix(uLowerColor, uMidColor, 0.62);
          sky = mix(uHorizonColor, belowSoft, smoothstep(0.0, 0.14, below));
          sky = mix(sky, belowMid, smoothstep(0.12, 0.55, below));
        }

        // 2. Gentle airy horizon haze & subtle daylight atmospheric scatter (no oversized sun disc)
        float sunDot = max(dot(dir, uSunDir), 0.0);
        float horizonHaze = pow(1.0 - abs(dir.y), 6.5);
        sky = mix(sky, uHorizonColor * 1.02, horizonHaze * 0.28);
        sky += vec3(0.98, 0.99, 1.0) * pow(sunDot, 10.0) * 0.05 * smoothstep(-0.05, 0.15, dir.y);

        // 3. Soft, fluffy multi-layered white summer cumulus clouds with subtle slow drift
        if (dir.y > 0.025 && dir.y < 0.62) {
          vec2 sunHoriz = normalize(uSunDir.xz + vec2(0.0001));

          // Layer A: Delicate high wispy white cirrus veils (elev 0.18..0.48) — upper sky stays spacious
          vec2 uvHigh = dir.xz / (elev + 0.25) * 0.78;
          vec2 windHigh = vec2(uTime * 0.0010, -uTime * 0.0003);
          float warpH = skyFbm(uvHigh * 0.50 + windHigh);
          float highField = skyFbm(uvHigh * vec2(1.22, 0.72) + vec2(warpH * 0.90, -warpH * 0.52) + windHigh);
          float highElevMask = smoothstep(0.16, 0.25, elev) * (1.0 - smoothstep(0.36, 0.50, elev));
          float highMask = smoothstep(0.49, 0.70, highField) * highElevMask;
          vec3 cirrusCol = mix(vec3(0.88, 0.95, 1.0), vec3(1.0, 1.0, 1.0), smoothstep(0.49, 0.72, highField));
          sky = mix(sky, cirrusCol, highMask * 0.58);

          // Layer B: Soft, billowy anime summer cumulus clouds (#FFFFFF tops + gentle cool sky-blue undersides)
          vec2 uvLow = dir.xz / (elev + 0.19) * 0.92;
          vec2 windLow = vec2(uTime * 0.0018, uTime * 0.0005);
          float baseN = skyFbm(uvLow * 0.52 + windLow);
          float detailN = skyFbm(uvLow * 1.45 - windLow * 0.35 + vec2(baseN * 0.88, baseN * 0.50));
          float cloudVal = baseN * 0.55 + detailN * 0.45;

          float lowElevMask = smoothstep(0.035, 0.11, elev) * (1.0 - smoothstep(0.28, 0.44, elev));
          float lowShape = smoothstep(0.44, 0.62, cloudVal);
          float lowDensity = lowShape * lowElevMask;

          // Directional sunlight offset for soft volumetric cumulus puff shading (zero cartoon outlines)
          float sunOffsetN = skyFbm((uvLow + sunHoriz * 0.14) * 1.45 - windLow * 0.35 + vec2(baseN * 0.88, baseN * 0.50));
          float rimSlope = clamp((cloudVal - (baseN * 0.55 + sunOffsetN * 0.45)) * 6.2 + 0.48, 0.0, 1.0);
          float topBoost = smoothstep(0.08, 0.28, elev) * 0.28;

          vec3 cloudShadow = vec3(0.68, 0.83, 0.96); // Soft cool azure-blue cloud underside for sculpted 3D depth
          vec3 cloudMid    = vec3(0.93, 0.97, 1.00); // Bright airy white body
          vec3 cloudLit    = vec3(1.00, 1.00, 1.00); // Pure crisp #FFFFFF sunlit cloud crown

          float litFactor = clamp(rimSlope * 0.65 + topBoost + sunDot * 0.14, 0.0, 1.0);
          vec3 lowCol = mix(cloudShadow, cloudMid, smoothstep(0.14, 0.48, litFactor));
          lowCol = mix(lowCol, cloudLit, smoothstep(0.42, 0.78, litFactor));

          // Softly blend distant low-elevation clouds into horizon haze
          float horizonFade = smoothstep(0.03, 0.10, elev);
          lowCol = mix(uHorizonColor, lowCol, 0.45 + 0.55 * horizonFade);

          sky = mix(sky, lowCol, lowDensity * 0.92);
        }

        // 4. Imperceptible smooth fade-in from pitch-black void behind the 3D castle scan wave (NO sky swipe line!)
        if (uScanActive > 0.5) {
          vec3 darkVoid = vec3(0.015, 0.015, 0.02);
          float fade = smoothstep(0.08, 0.96, uScanProgress);
          fade = fade * fade * (3.0 - 2.0 * fade);
          sky = mix(darkVoid, sky, fade);
        }

        gl_FragColor = vec4(sky, 1.0);
      }
    `,
  });
}

/**
 * Soft atmospheric gradient + directional slope shader for layered distant Ghibli mountain ridges.
 */
export function createMountainMaterial(baseColorHex, peakColorHex, horizonColorHex = 0xdcefff) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    fog: false,
    transparent: true,
    depthWrite: true,
    uniforms: {
      uBaseColor: { value: new THREE.Color(baseColorHex) },
      uPeakColor: { value: new THREE.Color(peakColorHex) },
      uHorizonColor: { value: new THREE.Color(horizonColorHex) },
      uSunDir: sharedGhibliUniforms.uSunDir,
      uScanProgress: sharedGhibliUniforms.uScanProgress,
      uScanActive: sharedGhibliUniforms.uScanActive,
    },
    vertexShader: /* glsl */ `
      varying float vElev;
      varying vec3 vWorldNormal;
      void main() {
        vElev = clamp((position.y + 4.0) / 36.0, 0.0, 1.0);
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseColor;
      uniform vec3 uPeakColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uSunDir;
      uniform float uScanProgress;
      uniform float uScanActive;
      varying float vElev;
      varying vec3 vWorldNormal;
      void main() {
        float sunLit = smoothstep(-0.2, 0.85, dot(normalize(vWorldNormal), uSunDir));
        vec3 col = mix(uBaseColor, uPeakColor, smoothstep(0.14, 0.88, vElev));
        // Clean neutral summer daylight on sunlit mountain ridges
        col = mix(col * 0.90, col * 1.08 + vec3(0.03, 0.04, 0.05), sunLit);
        // Gentle airy blue-white mist near ridge foot
        col = mix(uHorizonColor, col, smoothstep(0.06, 0.42, vElev));
        // Fade mountains softly out during high-altitude aerial overview so distant skirts never clip the top corners
        float aerialFade = 1.0 - smoothstep(32.0, 62.0, cameraPosition.y);
        if (aerialFade < 0.02) discard;
        if (uScanActive > 0.5) {
          vec3 darkVoid = vec3(0.015, 0.015, 0.02);
          float fade = smoothstep(0.10, 0.96, uScanProgress);
          fade = fade * fade * (3.0 - 2.0 * fade);
          col = mix(darkVoid, col, fade);
        }
        gl_FragColor = vec4(col, aerialFade);
      }
    `,
  });
}

/**
 * Lightweight additive Studio Ghibli golden sun shafts slanting through the sakura canopy.
 */
export function createSunbeamMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: sharedGhibliUniforms.uTime,
      uScanOrigin: sharedGhibliUniforms.uScanOrigin,
      uScanRadius: sharedGhibliUniforms.uScanRadius,
      uScanProgress: sharedGhibliUniforms.uScanProgress,
      uScanActive: sharedGhibliUniforms.uScanActive,
      uMoodWarmth: sharedGhibliUniforms.uMoodWarmth,
    },
    vertexShader: /* glsl */ `
      attribute float aSeed;
      varying vec2 vUv;
      varying float vSeed;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vSeed = aSeed;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uScanOrigin;
      uniform float uScanRadius;
      uniform float uScanProgress;
      uniform float uScanActive;
      varying vec2 vUv;
      varying float vSeed;
      varying vec3 vWorldPos;
      void main() {
        float scanMask = 1.0;
        if (uScanActive > 0.5) {
          float distFromCam = length(vWorldPos - uScanOrigin);
          float spatialMask = smoothstep(-2.0, 14.0, uScanRadius - distFromCam);
          scanMask = spatialMask * smoothstep(0.12, 0.58, uScanProgress);
          if (scanMask < 0.01) discard;
        }
        float edgeX = sin(vUv.x * 3.14159265);
        edgeX = pow(max(edgeX, 0.0), 1.8);
        float fadeY = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.12, vUv.y);
        float shimmer = 0.78 + 0.22 * sin(uTime * 0.65 + vSeed * 5.0 + vUv.x * 3.0);
        float alpha = edgeX * fadeY * shimmer * 0.064 * scanMask;
        if (alpha < 0.004) discard;
        vec3 beamCol = mix(vec3(0.95, 0.98, 1.0), vec3(1.0, 0.97, 0.88), vUv.y);
        gl_FragColor = vec4(beamCol, alpha);
      }
    `,
  });
}

/**
 * 100% GPU-driven falling 3D curved sakura petal shader.
 * Zero CPU matrix updates per frame!
 */
export function createSakuraPetalMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: sharedGhibliUniforms.uTime,
      uSunDir: sharedGhibliUniforms.uSunDir,
      uCursorWorld: sharedGhibliUniforms.uCursorWorld,
      uCursorStrength: sharedGhibliUniforms.uCursorStrength,
      uGustPulse: sharedGhibliUniforms.uGustPulse,
      uScanOrigin: sharedGhibliUniforms.uScanOrigin,
      uScanRadius: sharedGhibliUniforms.uScanRadius,
      uScanActive: sharedGhibliUniforms.uScanActive,
      uMoodWarmth: sharedGhibliUniforms.uMoodWarmth,
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uCursorWorld;
      uniform float uCursorStrength;
      uniform float uGustPulse;

      attribute vec3 aOrigin;
      attribute vec4 aParams; // x: phase, y: fallSpeed, z: swayAmp, w: scale
      attribute vec3 aSpin;   // angular speeds rx, ry, rz
      attribute float aTint;

      varying vec2 vUv;
      varying vec3 vNormalWorld;
      varying float vTint;
      varying float vFade;
      varying vec3 vWorldPos;

      mat3 rotXYZ(vec3 a) {
        vec3 c = cos(a);
        vec3 s = sin(a);
        return mat3(
          c.y * c.z, -c.y * s.z, s.y,
          s.x * s.y * c.z + c.x * s.z, -s.x * s.y * s.z + c.x * c.z, -s.x * c.y,
          -c.x * s.y * c.z + s.x * s.z, c.x * s.y * s.z + s.x * c.z, c.x * c.y
        );
      }

      void main() {
        vUv = uv;
        vTint = aTint;

        float phase = aParams.x;
        float speed = aParams.y;
        float swayAmp = aParams.z;
        float scale = aParams.w;

        float t = uTime;
        // Looping vertical fall across a 23m vertical volume
        float spanY = 23.0;
        float yWrap = mod(aOrigin.y - t * speed + phase * 3.7, spanY);
        float worldY = yWrap + 0.25;

        // Smooth fade above ground level & top of loop so petals never clip through grass
        vFade = smoothstep(0.35, 1.75, worldY) * smoothstep(23.0, 20.2, worldY);

        // Aerodynamic helical glide + rocking breeze drift
        float driftT = t * (0.85 + speed * 0.25) + phase;
        float gustX = sin(t * 0.32 + aOrigin.z * 0.08) * 1.4 + uGustPulse * 2.4;
        vec3 center = vec3(
          aOrigin.x + sin(driftT) * swayAmp + gustX,
          worldY + sin(driftT * 2.0) * 0.14,
          aOrigin.z + cos(driftT * 0.78) * swayAmp * 0.85
        );

        // Cursor breeze swirl when moving pointer nearby
        vec2 dc = center.xz - uCursorWorld.xz;
        float dLen = length(dc);
        float swirl = (1.0 - smoothstep(0.5, 5.0, dLen)) * uCursorStrength;
        center.xz += normalize(dc + vec2(0.001)) * swirl * 1.35;
        center.y += swirl * 0.6;

        // Gentle aerodynamic flutter/pitch rocking rather than stiff paper spinning
        vec3 angles = vec3(
          0.45 * sin(driftT * 1.7 + phase) + t * aSpin.x * 0.45,
          t * aSpin.y * 0.65 + phase * 1.7,
          0.55 * cos(driftT * 1.4 + phase) + t * aSpin.z * 0.35
        );
        mat3 R = rotXYZ(angles);

        vec3 localPos = R * (position * scale);
        vNormalWorld = normalize(R * normal);
        vWorldPos = center + localPos;

        vec4 mvPos = viewMatrix * vec4(vWorldPos, 1.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uScanOrigin;
      uniform float uScanRadius;
      uniform float uScanActive;
      varying vec2 vUv;
      varying vec3 vNormalWorld;
      varying float vTint;
      varying float vFade;
      varying vec3 vWorldPos;

      void main() {
        float scanMask = 1.0;
        if (uScanActive > 0.5) {
          float distFromCam = length(vWorldPos - uScanOrigin);
          scanMask = smoothstep(-1.0, 6.0, uScanRadius - distFromCam);
          if (scanMask < 0.02) discard;
        }
        // Organic teardrop contour with delicate V-notch at tip (zero square edges)
        vec2 p = vUv * 2.0 - 1.0;
        float taper = mix(0.38, 1.0, smoothstep(0.0, 0.62, vUv.y));
        float tipNotch = smoothstep(0.60, 1.0, vUv.y) * exp(-abs(p.x) * 9.0) * 0.36;
        float edgeDist = length(vec2(p.x / taper, p.y * 0.94)) + tipNotch;
        float alpha = smoothstep(1.0, 0.68, edgeDist) * vFade * 0.94 * scanMask;
        if (alpha < 0.04) discard;

        // Painterly sakura color gradient enhanced for warm golden-hour sunset
        vec3 roseBase = mix(vec3(0.92, 0.42, 0.66), vec3(0.99, 0.56, 0.76), vTint);
        vec3 blushTip = mix(vec3(1.0, 0.82, 0.88), vec3(1.0, 0.90, 0.92), vTint);
        vec3 col = mix(roseBase, blushTip, smoothstep(0.08, 0.85, vUv.y));

        // Soft two-tone golden-hour sunlight + lavender shadow bounce
        vec3 n = normalize(vNormalWorld);
        float ndl = abs(dot(n, uSunDir)) * 0.55 + 0.45;
        col *= mix(vec3(0.88, 0.74, 0.98), vec3(1.12, 0.98, 0.90), smoothstep(0.45, 0.82, ndl));

        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * 100% GPU-driven floating golden pollen / sunlight motes.
 */
export function createSunMoteMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: sharedGhibliUniforms.uTime,
      uScanOrigin: sharedGhibliUniforms.uScanOrigin,
      uScanRadius: sharedGhibliUniforms.uScanRadius,
      uScanActive: sharedGhibliUniforms.uScanActive,
      uMoodWarmth: sharedGhibliUniforms.uMoodWarmth,
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      attribute vec3 aOrigin;
      attribute vec3 aMoteData; // phase, speed, scale
      varying vec2 vUv;
      varying float vGlow;
      varying vec3 vWorldPos;

      void main() {
        vUv = uv;
        float ph = aMoteData.x;
        float sp = aMoteData.y;
        float sc = aMoteData.z;

        vec3 worldCenter = aOrigin + vec3(
          sin(uTime * sp + ph) * 0.9,
          cos(uTime * sp * 0.8 + ph) * 0.55,
          sin(uTime * sp * 0.65 - ph) * 0.75
        );
        vWorldPos = worldCenter;

        vGlow = 0.55 + 0.45 * sin(uTime * 2.1 + ph);

        // Camera-facing billboard quad
        vec4 mvCenter = viewMatrix * vec4(worldCenter, 1.0);
        mvCenter.xy += position.xy * sc * (0.85 + 0.35 * vGlow);
        gl_Position = projectionMatrix * mvCenter;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uScanOrigin;
      uniform float uScanRadius;
      uniform float uScanActive;
      varying vec2 vUv;
      varying float vGlow;
      varying vec3 vWorldPos;
      void main() {
        float scanMask = 1.0;
        if (uScanActive > 0.5) {
          scanMask = smoothstep(-1.0, 7.0, uScanRadius - length(vWorldPos - uScanOrigin));
          if (scanMask < 0.02) discard;
        }
        float d = length(vUv - 0.5) * 2.0;
        float radial = exp(-d * d * 4.2) * smoothstep(1.0, 0.2, d);
        if (radial < 0.01) discard;
        vec3 col = mix(vec3(1.0, 0.86, 0.48), vec3(1.0, 0.98, 0.85), radial);
        gl_FragColor = vec4(col * 0.92, radial * vGlow * 0.72 * scanMask);
      }
    `,
  });
}

/**
 * Low-compute painted distant Ghibli cloud puffs drifting gently over the far mountains.
 */
export function createCloudWispMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {
      uTime: sharedGhibliUniforms.uTime,
      uScanProgress: sharedGhibliUniforms.uScanProgress,
      uScanActive: sharedGhibliUniforms.uScanActive,
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      attribute vec3 aOrigin;
      attribute vec3 aCloudData; // width, height, speed
      varying vec2 vUv;
      varying float vSeed;
      void main() {
        vUv = uv;
        vSeed = fract(sin(dot(aOrigin.xz, vec2(12.9898, 78.233))) * 43758.5453);
        float drift = mod(aOrigin.x + uTime * aCloudData.z * 0.28 + 140.0, 280.0) - 140.0;
        vec3 center = vec3(drift, aOrigin.y, aOrigin.z);
        vec4 mvCenter = viewMatrix * vec4(center, 1.0);
        mvCenter.xy += vec2(position.x * aCloudData.x, position.y * aCloudData.y);
        gl_Position = projectionMatrix * mvCenter;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uScanProgress;
      uniform float uScanActive;
      varying vec2 vUv;
      varying float vSeed;

      float wHash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }
      float wNoise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(wHash(i), wHash(i + vec2(1.0, 0.0)), f.x),
          mix(wHash(i + vec2(0.0, 1.0)), wHash(i + vec2(1.0, 1.0)), f.x),
          f.y
        );
      }
      float wFbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        for (int i = 0; i < 4; i++) {
          v += a * wNoise(p);
          p = p * 2.05 + vec2(5.2, 1.3);
          a *= 0.5;
        }
        return v;
      }

      void main() {
        float scanMask = 1.0;
        if (uScanActive > 0.5) {
          scanMask = smoothstep(0.18, 0.65, uScanProgress);
          if (scanMask < 0.02) discard;
        }
        vec2 p = vUv * 2.0 - 1.0;
        // Strongly noise-eroded soft atmospheric wisp (no flat elliptical pill/UFO silhouettes)
        float env = exp(-dot(p * vec2(1.25, 1.85), p * vec2(1.25, 1.85)) * 2.4);
        float n1 = wFbm(vUv * vec2(4.2, 2.8) + vec2(vSeed * 19.0, vSeed * 7.0));
        float n2 = wFbm(vUv * vec2(8.0, 5.2) - vec2(vSeed * 11.0, vSeed * 13.0));
        float cloudField = env * (n1 * 0.65 + n2 * 0.55);
        float shape = smoothstep(0.32, 0.66, cloudField);
        // Fade wisps cleanly during high-altitude aerial overview
        float aerialFade = 1.0 - smoothstep(26.0, 52.0, cameraPosition.y);
        float alpha = shape * 0.24 * scanMask * aerialFade;
        if (alpha < 0.012) discard;

        // Crisp summer daytime cloud lighting: soft cool-blue underside -> pure fluffy white crown
        vec3 cloudBase = vec3(0.78, 0.89, 0.98);
        vec3 cloudTop  = vec3(1.00, 1.00, 1.00);
        vec3 col = mix(cloudBase, cloudTop, smoothstep(0.18, 0.72, vUv.y + n1 * 0.25));
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
}

/**
 * 100% GPU wing-flapping distant Ghibli swallow birds soaring across the sky.
 */
export function createBirdMaterial() {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    uniforms: {
      uTime: sharedGhibliUniforms.uTime,
      uScanProgress: sharedGhibliUniforms.uScanProgress,
      uScanActive: sharedGhibliUniforms.uScanActive,
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      attribute vec4 aFlight; // radius, height, speed, phase
      void main() {
        float rad = aFlight.x;
        float h = aFlight.y;
        float sp = aFlight.z;
        float ph = aFlight.w;

        float angle = uTime * sp + ph;
        vec3 pos = position;
        // Flap wings based on x distance from spine
        pos.y += sin(uTime * 7.2 + ph * 3.0) * abs(position.x) * 0.55;

        // Orient forward along circular flight tangent
        vec2 dir = vec2(-sin(angle), cos(angle));
        vec3 world = vec3(
          cos(angle) * rad,
          h + sin(uTime * 0.7 + ph) * 1.4,
          -18.0 + sin(angle) * rad * 0.65
        );
        vec3 rotated = vec3(
          pos.x * dir.y + pos.z * dir.x,
          pos.y,
          -pos.x * dir.x + pos.z * dir.y
        );
        gl_Position = projectionMatrix * viewMatrix * vec4(world + rotated, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uScanProgress;
      uniform float uScanActive;
      void main() {
        if (uScanActive > 0.5 && uScanProgress < 0.42) discard;
        gl_FragColor = vec4(0.20, 0.13, 0.28, 1.0);
      }
    `,
  });
}

/**
 * Custom animated Ghibli pond reflector:
 * 384x384 planar reflection + organic ripples + Fresnel + sun shimmer + crisp sky-horizon tint.
 */
export function createPondReflector(geometry, sunDirection) {
  const pondShader = {
    name: 'GhibliPondShader',
    uniforms: {
      color: { value: new THREE.Color(0x2d2a56) },
      uShallowColor: { value: new THREE.Color(0x68507d) },
      tDiffuse: { value: null },
      textureMatrix: { value: null },
      uTime: sharedGhibliUniforms.uTime,
      uSunDir: sharedGhibliUniforms.uSunDir,
      uSunColor: { value: new THREE.Color(0xffcc78) },
      uFogColor: sharedGhibliUniforms.uFogColor,
      uFogNear: sharedGhibliUniforms.uFogNear,
      uFogFar: sharedGhibliUniforms.uFogFar,
      uScanOrigin: sharedGhibliUniforms.uScanOrigin,
      uScanRadius: sharedGhibliUniforms.uScanRadius,
      uScanActive: sharedGhibliUniforms.uScanActive,
      uMoodWarmth: sharedGhibliUniforms.uMoodWarmth,
    },
    vertexShader: /* glsl */ `
      uniform mat4 textureMatrix;
      varying vec4 vReflectUv;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vFogDepth;
      void main() {
        vUv = uv;
        vReflectUv = textureMatrix * vec4(position, 1.0);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPos = viewMatrix * worldPos;
        vFogDepth = -mvPos.z;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 color;
      uniform vec3 uShallowColor;
      uniform sampler2D tDiffuse;
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      varying vec4 vReflectUv;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vFogDepth;

      void main() {
        float w1 = sin(vWorldPos.x * 2.4 + vWorldPos.z * 3.1 + uTime * 1.15);
        float w2 = cos(vWorldPos.x * 4.3 - vWorldPos.z * 2.7 - uTime * 0.92);
        float w3 = sin(vWorldPos.z * 7.2 + vWorldPos.x * 1.8 + uTime * 1.55) * 0.5;
        vec2 ripple = vec2((w1 + w2 * 0.6) * 0.0006, (w2 + w3) * 0.0007);

        vec4 projUv = vReflectUv;
        projUv.xy += ripple * projUv.w;
        vec3 refl = texture2DProj(tDiffuse, projUv).rgb;

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec3 waterN = normalize(vec3((w1 + w2) * 0.018, 1.0, (w2 - w3) * 0.018));
        float fresnel = clamp(0.36 + 0.64 * pow(1.0 - max(dot(waterN, viewDir), 0.0), 2.1), 0.0, 1.0);

        float radial = length(vUv - 0.5) * 2.0;
        vec3 waterBase = mix(color, uShallowColor, smoothstep(0.45, 0.95, radial));
        vec3 col = mix(waterBase, refl * 0.96, fresnel * 0.88);

        // Golden sun sparkle across subtle ripples
        vec3 halfVec = normalize(uSunDir + viewDir);
        float spec = pow(max(dot(waterN, halfVec), 0.0), 96.0);
        col += uSunColor * spec * 0.78;

        // Subtle crisp distance aerial tint
        float aerial = smoothstep(uFogNear, uFogFar, vFogDepth) * 0.78;
        col = mix(col, uFogColor, aerial);

        float alpha = smoothstep(1.0, 0.90, radial) * 0.96;
        if (alpha < 0.02) discard;

        gl_FragColor = vec4(col, alpha);
      }
    `,
  };

  const pond = new Reflector(geometry, {
    clipBias: 0.003,
    textureWidth: 320,
    textureHeight: 320,
    multisample: 0,
    shader: pondShader,
  });
  pond.material.transparent = true;
  pond.material.depthWrite = true;
  return pond;
}

/**
 * Stylized Studio Ghibli anime moat / sea water shader for the Shogunate Castle island.
 * Single draw call: animated normal-map ripples, sky Fresnel reflection, golden sun sparkle,
 * and stylized white/cyan shoreline foam hugging the castle stone foundation.
 */
export function createShogunateWaterMaterial(sunDirection, normalTex = null) {
  if (normalTex) {
    normalTex.wrapS = THREE.RepeatWrapping;
    normalTex.wrapT = THREE.RepeatWrapping;
  }
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: sharedGhibliUniforms.uTime,
      uSunDir: sharedGhibliUniforms.uSunDir,
      uNormalTex: { value: normalTex },
      uHasNormal: { value: normalTex ? 1.0 : 0.0 },
      uDeepColor: { value: new THREE.Color(0x1b74b8) },
      uShallowColor: { value: new THREE.Color(0x46b3e0) },
      uSkyColor: { value: new THREE.Color(0xa1d7ff) },
      uSunColor: { value: new THREE.Color(0xfff6dc) },
      uFogColor: sharedGhibliUniforms.uFogColor,
      uFogNear: sharedGhibliUniforms.uFogNear,
      uFogFar: sharedGhibliUniforms.uFogFar,
      uScanOrigin: sharedGhibliUniforms.uScanOrigin,
      uScanRadius: sharedGhibliUniforms.uScanRadius,
      uScanActive: sharedGhibliUniforms.uScanActive,
      uMoodWarmth: sharedGhibliUniforms.uMoodWarmth,
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying float vFogDepth;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vec4 mvPos = viewMatrix * worldPos;
        vFogDepth = -mvPos.z;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uSunDir;
      uniform sampler2D uNormalTex;
      uniform float uHasNormal;
      uniform vec3 uDeepColor;
      uniform vec3 uShallowColor;
      uniform vec3 uSkyColor;
      uniform vec3 uSunColor;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform vec3 uScanOrigin;
      uniform float uScanRadius;
      uniform float uScanActive;
      uniform float uMoodWarmth;
      varying vec3 vWorldPos;
      varying float vFogDepth;

      // Procedural expanding circular Koi Fish surface ripples in the moat!
      float koiRippleRing(vec2 xz, vec2 center, float period, float phase) {
        float t = fract(uTime / period + phase);
        float d = length(xz - center);
        float r = t * 5.8;
        float ring = exp(-pow((d - r) * 3.4, 2.0)) * (1.0 - t) * smoothstep(0.0, 0.14, t);
        float ring2 = exp(-pow((d - max(0.0, r - 0.75)) * 4.2, 2.0)) * (1.0 - t) * 0.55;
        return ring + ring2;
      }

      void main() {
        if (uScanActive > 0.5) {
          float sd = length(vWorldPos - uScanOrigin);
          if (sd > uScanRadius + 4.0) discard;
        }
        vec2 uv1 = vWorldPos.xz * 0.028 + vec2(uTime * 0.016, uTime * 0.011);
        vec2 uv2 = vWorldPos.xz * 0.044 - vec2(uTime * 0.012, -uTime * 0.018);

        vec3 n = vec3(0.0, 1.0, 0.0);
        if (uHasNormal > 0.5) {
          vec3 t1 = texture2D(uNormalTex, uv1).xyz * 2.0 - 1.0;
          vec3 t2 = texture2D(uNormalTex, uv2).xyz * 2.0 - 1.0;
          n = normalize(vec3((t1.x + t2.x) * 0.14, 1.0, (t1.y + t2.y) * 0.14));
        } else {
          float w = sin(vWorldPos.x * 0.35 + uTime * 1.4) * cos(vWorldPos.z * 0.32 - uTime * 1.1);
          n = normalize(vec3(w * 0.06, 1.0, w * 0.06));
        }

        // Approximate distance from Shogunate island rectangular bastion (x in [-45,45], z in [-24,75])
        vec2 boxDist = max(abs(vWorldPos.xz - vec2(0.0, 25.5)) - vec2(45.5, 49.5), 0.0);
        float shoreDist = length(boxDist);
        float shallowMask = 1.0 - smoothstep(0.0, 24.0, shoreDist);

        // Animated anime foam rings near castle sea walls
        float foamWave = sin(shoreDist * 1.5 - uTime * 2.2 + n.x * 5.0);
        float foam = smoothstep(0.55, 0.88, foamWave) * (1.0 - smoothstep(0.0, 6.5, shoreDist)) * 0.65;

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float fresnel = clamp(0.24 + 0.76 * pow(1.0 - max(dot(n, viewDir), 0.0), 2.5), 0.0, 1.0);

        // Stepped anime toon water bands + bright summer azure sky Fresnel reflection
        vec3 baseWater = mix(uDeepColor, uShallowColor, smoothstep(0.15, 0.85, shallowMask));
        float sunMirror = pow(max(dot(reflect(-viewDir, n), uSunDir), 0.0), 3.0);
        vec3 dayRefl = mix(vec3(0.35, 0.69, 0.96), uSkyColor, clamp(fresnel * 1.1, 0.0, 1.0));
        dayRefl = mix(dayRefl, vec3(0.96, 0.98, 1.0), sunMirror * 0.35);
        vec3 col = mix(baseWater, dayRefl, fresnel * 0.62);

        // Animated bright cyan-turquoise shallow-water caustics near the castle stone seawalls
        float c1 = sin(vWorldPos.x * 0.65 + uTime * 1.4 + sin(vWorldPos.z * 0.55 - uTime * 0.9));
        float c2 = cos(vWorldPos.z * 0.72 - uTime * 1.2 + cos(vWorldPos.x * 0.48 + uTime * 1.1));
        float caustic = pow(max(0.0, (c1 * c2) * 0.5 + 0.5), 4.0) * shallowMask;
        col += vec3(0.35, 0.72, 0.86) * caustic * 0.36;

        // Expanding circular Koi Fish Ripples around the castle moat
        float koi =
          koiRippleRing(vWorldPos.xz, vec2(-52.0, 32.0), 4.8, 0.12) +
          koiRippleRing(vWorldPos.xz, vec2( 53.0, 22.0), 5.4, 0.45) +
          koiRippleRing(vWorldPos.xz, vec2(-18.0, 82.0), 4.3, 0.72) +
          koiRippleRing(vWorldPos.xz, vec2( 22.0, 84.0), 5.1, 0.28) +
          koiRippleRing(vWorldPos.xz, vec2(-54.0,  2.0), 6.0, 0.88);
        col += vec3(0.86, 0.96, 1.0) * clamp(koi, 0.0, 1.0) * 0.45;

        // Crisp stylized daytime sun sparkle
        vec3 halfVec = normalize(uSunDir + viewDir);
        float spec = pow(max(dot(n, halfVec), 0.0), 76.0);
        float toonSpec = smoothstep(0.22, 0.42, spec) * 0.78 + spec * 0.32;
        col += uSunColor * toonSpec;

        // Subtle organic anime wave streaks & crisp white shoreline foam
        float wStreak1 = sin(vWorldPos.x * 0.22 + vWorldPos.z * 0.34 + sin(vWorldPos.x * 0.09) * 2.4 + uTime * 1.15);
        float wStreak2 = sin(vWorldPos.x * 0.14 - vWorldPos.z * 0.42 + cos(vWorldPos.z * 0.08) * 2.0 - uTime * 0.85);
        float glint = smoothstep(0.76, 0.94, (wStreak1 + wStreak2) * 0.5) * (1.0 - smoothstep(25.0, 140.0, shoreDist));
        col += vec3(0.32, 0.54, 0.72) * glint * 0.44;
        col = mix(col, vec3(0.95, 0.99, 1.0), foam);

        float aerial = smoothstep(uFogNear, uFogFar, vFogDepth) * 0.82;
        col = mix(col, uFogColor, aerial);

        if (uScanActive > 0.5) {
          float sd = length(vWorldPos - uScanOrigin);
          float edge = sd - uScanRadius;
          if (edge > 0.0) {
            float pulse = exp(-edge * 0.8);
            if (pulse < 0.16) discard;
            col = vec3(1.15, 1.2, 1.26);
          } else if (edge > -4.0) {
            col = mix(col, vec3(1.2, 1.22, 1.25), exp(edge * 0.85) * 0.78);
          }
        }

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}
