import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

export const sharedGhibliUniforms = {
  uTime: { value: 0 },
  uFogColor: { value: new THREE.Color(0x9fd3f2) },
  uFogNear: { value: 68.0 },
  uFogFar: { value: 225.0 },
  uCursorWorld: { value: new THREE.Vector3(0, -100, 0) },
  uCursorStrength: { value: 0.0 },
  uGustPulse: { value: 0.0 },
  uSunDir: { value: new THREE.Vector3(-0.68, 0.71, 0.14).normalize() },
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

  mCtx.fillStyle = '#5f9e46';
  mCtx.fillRect(0, 0, size, size);

  // Broad watercolor / gouache color patches
  const patchColors = [
    'rgba(78, 138, 62, 0.28)',
    'rgba(116, 174, 70, 0.26)',
    'rgba(148, 198, 82, 0.22)',
    'rgba(62, 114, 58, 0.24)',
    'rgba(166, 206, 94, 0.16)',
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
  isFoliage = false,
  isGrass = false,
  isGround = false,
  meadowTex = null,
  pathTex = null,
  pondConfig = null,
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
    uWindStrength: { value: windStrength },
    uMeadowTex: { value: meadowTex },
    uPathTex: { value: pathTex },
    uPondPos: { value: pondConfig ? new THREE.Vector4(pondConfig.x, pondConfig.z, pondConfig.rx, pondConfig.rz) : new THREE.Vector4(4.2, 1.8, 8.6, 4.8) },
  };

  mat.customProgramCacheKey = () =>
    `ghibli_${isFoliage ? 'fol' : isGrass ? 'grs' : isGround ? 'gnd' : 'std'}_${windStrength > 0 ? 'w' : 's'}_${textureMix < 0.99 ? 'tm' : 't1'}`;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sharedGhibliUniforms.uTime;
    shader.uniforms.uFogColor = sharedGhibliUniforms.uFogColor;
    shader.uniforms.uFogNear = sharedGhibliUniforms.uFogNear;
    shader.uniforms.uFogFar = sharedGhibliUniforms.uFogFar;
    shader.uniforms.uCursorWorld = sharedGhibliUniforms.uCursorWorld;
    shader.uniforms.uCursorStrength = sharedGhibliUniforms.uCursorStrength;
    Object.assign(shader.uniforms, localUniforms);

    // ---- Vertex Shader ----
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      /* glsl */ `
      #include <common>
      varying vec3 vWorldPos;
      ${isGrass ? 'varying float vGrassHeight; varying float vGrassPatch;' : ''}
      uniform float uTime;
      uniform float uWindStrength;
      uniform vec3 uCursorWorld;
      uniform float uCursorStrength;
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
        float bladeH = clamp(transformed.y * 1.35, 0.0, 1.35);
        vGrassHeight = clamp(transformed.y / 0.85, 0.0, 1.0);
        vGrassPatch = sin(windSeedPos.x * 0.17 + windSeedPos.z * 0.13) * 0.5 + 0.5;

        // Distance height-collapse LOD so far blades sink smoothly into ground texture
        float camDist = length(cameraPosition.xz - windSeedPos.xz);
        float lodFade = 1.0 - smoothstep(34.0, 58.0, camDist);
        transformed.y *= lodFade;
        transformed.xz *= mix(0.25, 1.0, lodFade);

        // Coherent rolling Ghibli wind gusts across the valley
        float wave1 = sin(uTime * 1.9 - windSeedPos.x * 0.22 - windSeedPos.z * 0.18);
        float wave2 = sin(uTime * 3.2 + windSeedPos.x * 0.48 - windSeedPos.z * 0.34) * 0.42;
        float gustStrength = (wave1 * 0.14 + wave2 * 0.07 + 0.05) * uWindStrength;
        float bend = bladeH * bladeH * lodFade;
        transformed.x += gustStrength * bend;
        transformed.z += gustStrength * 0.55 * bend;

        // Interactive cursor breeze parting around pointer
        vec2 toCursor = windSeedPos.xz - uCursorWorld.xz;
        float cDist = length(toCursor);
        float push = (1.0 - smoothstep(0.4, 3.6, cDist)) * uCursorStrength * bladeH * lodFade;
        vec2 pushDir = cDist > 0.001 ? toCursor / cDist : vec2(1.0, 0.0);
        transformed.x += pushDir.x * push * 0.65;
        transformed.z += pushDir.y * push * 0.65;
        transformed.y -= push * 0.18;
        `
      );
    } else if (windStrength > 0) {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        vec3 windSeedPos = vec3(0.0);
        #ifdef USE_INSTANCING
          windSeedPos = vec3(instanceMatrix[3].xyz);
        #endif
        float flutter = sin(uTime * 2.0 + windSeedPos.x * 0.85 + windSeedPos.y * 1.15 + windSeedPos.z * 0.7) * 0.065 * uWindStrength;
        transformed.x += flutter * (uv.x - 0.5);
        transformed.y += cos(uTime * 1.7 + windSeedPos.z) * 0.045 * uWindStrength * (uv.y - 0.5);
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
      ${
        isFoliage
          ? /* glsl */ `
        vec3 radialWorldN = normalize(ghibliWorld.xyz - aPuffCenter);
        vec3 radialViewN = normalize((viewMatrix * vec4(radialWorldN, 0.0)).xyz);
        vNormal = normalize(mix(vNormal, radialViewN, 0.92));
        `
          : isGrass
            ? /* glsl */ `
        // Upward-biased Ghibli stylized normals prevent harsh black grazing triangles
        vec3 grassWorldN = normalize(vec3(0.18 * sin(vWorldPos.x * 0.4), 0.92, 0.18 * cos(vWorldPos.z * 0.4)));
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
      ${isGrass ? 'varying float vGrassHeight; varying float vGrassPatch;' : ''}
      uniform float uTime;
      uniform vec3 uWarmTint;
      uniform vec3 uShadowTint;
      uniform vec3 uRimColor;
      uniform float uRimStrength;
      uniform float uTranslucency;
      uniform vec3 uBacklitColor;
      uniform vec3 uFogColor;
      uniform float uFogNear;
      uniform float uFogFar;
      uniform float uTerminator;
      uniform float uSoftness;
      uniform float uTextureMix;
      ${
        isGround
          ? /* glsl */ `
      uniform sampler2D uMeadowTex;
      uniform sampler2D uPathTex;
      uniform vec4 uPondPos;
      `
          : ''
      }
      // Subtle Ghibli drifting cloud shadow field across the valley
      float ghibliCloudShadow(vec2 xz, float t) {
        vec2 p = xz * 0.042 + vec2(t * 0.032, t * 0.016);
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
        vec2 uvA = vWorldPos.xz * 0.145;
        vec2 uvB = mat2(0.8, -0.6, 0.6, 0.8) * (vWorldPos.xz * 0.058);
        vec3 mA = texture2D(uMeadowTex, uvA).rgb;
        vec3 mB = texture2D(uMeadowTex, uvB).rgb;
        vec3 meadowPaint = mix(mA, mB, 0.42);

        // Winding stone temple pathway leading through the Torii gate
        float pathCurve = sin(vWorldPos.z * 0.13) * 1.25;
        float pathDist = abs(vWorldPos.x + pathCurve);
        float pathLen = (1.0 - smoothstep(14.0, 29.0, vWorldPos.z)) * (1.0 - smoothstep(-34.0, -48.0, vWorldPos.z));
        float pathNoise = sin(vWorldPos.x * 1.9 + vWorldPos.z * 1.4) * 0.28;
        float pathMask = (1.0 - smoothstep(1.35 + pathNoise, 3.65 + pathNoise, pathDist)) * pathLen;

        vec3 pA = texture2D(uPathTex, vWorldPos.xz * 0.22).rgb;
        vec3 pB = texture2D(uPathTex, mat2(0.7, 0.7, -0.7, 0.7) * (vWorldPos.xz * 0.09)).rgb;
        vec3 pathPaint = mix(pA, pB, 0.4);

        vec3 groundPaint = mix(meadowPaint, pathPaint, pathMask * 0.90);

        // Soft mossy damp bank around pond shoreline
        float pd = length((vWorldPos.xz - uPondPos.xy) / uPondPos.zw);
        float shoreRing = (1.0 - smoothstep(0.88, 1.24, pd)) * smoothstep(0.55, 0.92, pd);
        groundPaint = mix(groundPaint, vec3(0.24, 0.46, 0.29), shoreRing * 0.42);

        // Subtle fallen sakura blossom scatter near hero trees (z in -26..6, |x| in 6..26)
        float petalZone = smoothstep(5.0, 14.0, abs(vWorldPos.x)) * (1.0 - smoothstep(18.0, 32.0, abs(vWorldPos.x)))
                        * (1.0 - smoothstep(-28.0, 12.0, vWorldPos.z));
        float petalFlecks = smoothstep(0.74, 0.92, sin(vWorldPos.x * 3.7 + cos(vWorldPos.z * 4.3)) * cos(vWorldPos.z * 3.1));
        groundPaint = mix(groundPaint, vec3(0.95, 0.72, 0.80), petalZone * petalFlecks * 0.48);

        // Distant hillside transition (lush sage meadow -> deeper valley cedar green)
        float hillMix = smoothstep(26.0, 82.0, length(vWorldPos.xz));
        groundPaint = mix(groundPaint, vec3(0.28, 0.50, 0.37), hillMix * 0.62);

        diffuseColor.rgb = mix(diffuseColor.rgb * groundPaint * 1.18, groundPaint, 0.55);
        `
      );
    } else if (isGrass) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        /* glsl */ `
        // Velvety painterly grass gradient harmonized directly with ground meadow texture
        vec3 rootAO = mix(vec3(0.18, 0.38, 0.21), vec3(0.24, 0.46, 0.22), vGrassPatch);
        vec3 lushMid = mix(vec3(0.36, 0.65, 0.28), vec3(0.46, 0.72, 0.31), vGrassPatch);
        vec3 sunlitTip = mix(vec3(0.72, 0.87, 0.42), vec3(0.84, 0.92, 0.50), vGrassPatch);
        vec3 bladeGrad = mix(rootAO, lushMid, smoothstep(0.0, 0.48, vGrassHeight));
        bladeGrad = mix(bladeGrad, sunlitTip, smoothstep(0.42, 1.0, vGrassHeight));
        diffuseColor.rgb = bladeGrad * mix(vec3(0.90, 0.95, 0.88), diffuseColor.rgb, 0.25);
        `
      );
    } else if (textureMix < 0.99) {
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <map_fragment>',
        /* glsl */ `
        #ifdef USE_MAP
          vec4 sampledDiffuseColor = texture2D( map, vMapUv );
          sampledDiffuseColor.rgb = mix(vec3(1.0), sampledDiffuseColor.rgb, uTextureMix);
          diffuseColor *= sampledDiffuseColor;
        #endif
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
        float halfLambert = ndl * 0.5 + 0.5;

        ${
          isGround || isGrass
            ? /* glsl */ `
        float cloudS = ghibliCloudShadow(vWorldPos.xz, uTime);
        float shadowMod = mix(0.83, 1.04, cloudS);
        `
            : 'float shadowMod = 1.0;'
        }

        float step1 = smoothstep(uTerminator - uSoftness, uTerminator + uSoftness, halfLambert);
        float step2 = smoothstep(uTerminator + 0.16 - uSoftness, uTerminator + 0.16 + uSoftness, halfLambert);
        float toonBand = mix(0.40, 1.0, step1 * 0.66 + step2 * 0.34) * shadowMod;

        vec3 tintedLight = mix(uShadowTint, uWarmTint, step1);
        reflectedLight.directDiffuse += directLight.color * toonBand * tintedLight * BRDF_Lambert(material.diffuseColor);

        // Golden Fresnel rim highlight on sunlit edges
        float fresnel = pow(1.0 - max(dot(geometryNormal, geometryViewDir), 0.0), 3.0);
        float sunFacing = smoothstep(0.14, 0.76, halfLambert);
        reflectedLight.directDiffuse += directLight.color * fresnel * sunFacing * uRimStrength * uRimColor * material.diffuseColor;

        // Backlit subsurface scattering (leaves & grass glow vibrantly when backlit)
        if (uTranslucency > 0.001) {
          float back = pow(clamp(dot(geometryViewDir, -directLight.direction), 0.0, 1.0), 2.0);
          reflectedLight.directDiffuse += directLight.color * back * uTranslucency * uBacklitColor * material.diffuseColor;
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
        vec3 shadowBounce = mix(uShadowTint * 1.28, vec3(1.0), 0.68);
        reflectedLight.indirectDiffuse += irradiance * shadowBounce * BRDF_Lambert(material.diffuseColor);
      }

      #define RE_Direct RE_Direct_Toon
      #define RE_IndirectDiffuse RE_IndirectDiffuse_Toon
      `
    );

    // Crisp Studio Ghibli distant aerial perspective (blue-cerulean valley depth, zero muddy pink smoke)
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <fog_fragment>',
      /* glsl */ `
      #ifdef USE_FOG
        float aerial = smoothstep(uFogNear, uFogFar, vFogDepth);
        float valleyGlow = smoothstep(14.0, -2.0, vWorldPos.y) * smoothstep(55.0, 165.0, vFogDepth) * 0.45;
        float fogFactor = clamp(max(aerial * 0.85, valleyGlow), 0.0, 0.82);
        vec3 aerialTint = mix(uFogColor, vec3(0.76, 0.90, 0.99), smoothstep(14.0, 0.0, vWorldPos.y) * 0.45);
        gl_FragColor.rgb = mix(gl_FragColor.rgb, aerialTint, fogFactor);
      #endif
      `
    );
  };

  return mat;
}

/**
 * Crisp daytime Studio Ghibli painted sky dome with sunlit cumulus clouds,
 * subtle solar aureole halo, and clean cerulean-horizon blend (zero smoky pink fog).
 */
export function createSkyDomeMaterial(skyTex, sunDirection) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      tSky: { value: skyTex },
      uSunDir: { value: sunDirection.clone().normalize() },
      uHorizonColor: { value: new THREE.Color(0x9ee0ff) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vLocalDir;
      varying vec3 vWorldDir;
      void main() {
        vUv = uv;
        vLocalDir = normalize(position);
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldDir = normalize(worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D tSky;
      uniform vec3 uSunDir;
      uniform vec3 uHorizonColor;
      varying vec2 vUv;
      varying vec3 vLocalDir;
      varying vec3 vWorldDir;
      void main() {
        // Clamp v just above the painted horizon line so only luminous azure sky & cumulus clouds show
        vec2 skyUv = vec2(vUv.x, max(vUv.y, 0.535));
        vec3 sky = texture2D(tSky, skyUv).rgb;

        float elev = clamp(vLocalDir.y, -1.0, 1.0);
        // Gentle horizon atmospheric gradient blending cleanly into sky-cyan
        float horizonBlend = smoothstep(0.10, -0.05, elev);
        vec3 col = mix(sky, uHorizonColor * 1.04, horizonBlend * 0.80);

        // Radiant daytime Ghibli solar glow
        float sunDot = max(dot(normalize(vWorldDir), uSunDir), 0.0);
        col += vec3(1.0, 0.96, 0.82) * pow(sunDot, 14.0) * 0.34;
        col += vec3(1.0, 0.99, 0.94) * pow(sunDot, 140.0) * 0.55;

        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Soft atmospheric gradient shader for layered distant Ghibli mountain ridges.
 */
export function createMountainMaterial(baseColorHex, peakColorHex, horizonColorHex = 0xa8dff8) {
  return new THREE.ShaderMaterial({
    side: THREE.DoubleSide,
    fog: false,
    uniforms: {
      uBaseColor: { value: new THREE.Color(baseColorHex) },
      uPeakColor: { value: new THREE.Color(peakColorHex) },
      uHorizonColor: { value: new THREE.Color(horizonColorHex) },
    },
    vertexShader: /* glsl */ `
      varying float vElev;
      void main() {
        vElev = clamp((position.y + 4.0) / 38.0, 0.0, 1.0);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uBaseColor;
      uniform vec3 uPeakColor;
      uniform vec3 uHorizonColor;
      varying float vElev;
      void main() {
        vec3 col = mix(uBaseColor, uPeakColor, smoothstep(0.15, 0.85, vElev));
        // Soft atmospheric mist near ridge foot so mountains melt seamlessly into valley horizon
        col = mix(uHorizonColor, col, smoothstep(0.05, 0.42, vElev));
        gl_FragColor = vec4(col, 1.0);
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
        // Looping vertical fall across a 24m vertical cylinder
        float spanY = 23.0;
        float yWrap = mod(aOrigin.y - t * speed + phase * 3.7, spanY);
        float worldY = yWrap - 0.5;

        // Smooth fade at very top/bottom of loop so petals never pop
        vFade = smoothstep(-0.5, 1.4, worldY) * smoothstep(22.5, 19.8, worldY);

        // Helical wind flutter + gentle breeze drift
        float driftT = t * (0.75 + speed * 0.25) + phase;
        float gustX = sin(t * 0.35 + aOrigin.z * 0.08) * 1.4 + uGustPulse * 2.2;
        vec3 center = vec3(
          aOrigin.x + sin(driftT) * swayAmp + gustX,
          worldY,
          aOrigin.z + cos(driftT * 0.82) * swayAmp * 0.85
        );

        // Cursor breeze swirl when moving pointer nearby
        vec2 dc = center.xz - uCursorWorld.xz;
        float dLen = length(dc);
        float swirl = (1.0 - smoothstep(0.5, 5.0, dLen)) * uCursorStrength;
        center.xz += normalize(dc + vec2(0.001)) * swirl * 1.4;
        center.y += swirl * 0.65;

        // Organic 3D tumbling orientation
        vec3 angles = vec3(
          t * aSpin.x + phase,
          t * aSpin.y + phase * 1.7,
          t * aSpin.z + sin(driftT * 1.4) * 0.65
        );
        mat3 R = rotXYZ(angles);

        vec3 localPos = R * (position * scale);
        vNormalWorld = normalize(R * normal);

        vec4 mvPos = viewMatrix * vec4(center + localPos, 1.0);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      varying vec2 vUv;
      varying vec3 vNormalWorld;
      varying float vTint;
      varying float vFade;

      void main() {
        // Soft petal heart-tip notch & rounded outline alpha edge
        vec2 p = vUv * 2.0 - 1.0;
        float tipNotch = smoothstep(0.45, 1.0, vUv.y) * exp(-abs(p.x) * 8.0) * 0.32;
        float edgeDist = length(vec2(p.x * 1.05, p.y * 0.92)) + tipNotch;
        float alpha = smoothstep(1.02, 0.72, edgeDist) * vFade * 0.94;
        if (alpha < 0.03) discard;

        // Painterly sakura color gradient (rose base -> luminous blush -> ivory-pink rim)
        vec3 roseBase = mix(vec3(0.92, 0.48, 0.66), vec3(0.98, 0.62, 0.78), vTint);
        vec3 blushTip = mix(vec3(1.0, 0.85, 0.91), vec3(1.0, 0.94, 0.97), vTint);
        vec3 col = mix(roseBase, blushTip, smoothstep(0.1, 0.88, vUv.y));

        // Soft Ghibli two-tone sunlight + translucent glow
        vec3 n = normalize(vNormalWorld);
        float ndl = abs(dot(n, uSunDir)) * 0.55 + 0.45;
        col *= mix(vec3(0.90, 0.82, 0.96), vec3(1.08, 1.02, 0.98), smoothstep(0.45, 0.82, ndl));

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
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      attribute vec3 aOrigin;
      attribute vec3 aMoteData; // phase, speed, scale
      varying vec2 vUv;
      varying float vGlow;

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

        vGlow = 0.55 + 0.45 * sin(uTime * 2.1 + ph);

        // Camera-facing billboard quad
        vec4 mvCenter = viewMatrix * vec4(worldCenter, 1.0);
        mvCenter.xy += position.xy * sc * (0.85 + 0.35 * vGlow);
        gl_Position = projectionMatrix * mvCenter;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      varying float vGlow;
      void main() {
        float d = length(vUv - 0.5) * 2.0;
        float radial = exp(-d * d * 4.2) * smoothstep(1.0, 0.2, d);
        if (radial < 0.01) discard;
        vec3 col = mix(vec3(1.0, 0.86, 0.48), vec3(1.0, 0.98, 0.85), radial);
        gl_FragColor = vec4(col * 0.92, radial * vGlow * 0.72);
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
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      attribute vec3 aOrigin;
      attribute vec3 aCloudData; // width, height, speed
      varying vec2 vUv;
      void main() {
        vUv = uv;
        float drift = mod(aOrigin.x + uTime * aCloudData.z + 140.0, 280.0) - 140.0;
        vec3 center = vec3(drift, aOrigin.y, aOrigin.z);
        vec4 mvCenter = viewMatrix * vec4(center, 1.0);
        mvCenter.xy += vec2(position.x * aCloudData.x, position.y * aCloudData.y);
        gl_Position = projectionMatrix * mvCenter;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vec2 p = vUv * 2.0 - 1.0;
        // Soft multi-lobed cumulus puff silhouette
        float b1 = length((p - vec2(-0.32, -0.05)) * vec2(1.5, 2.2));
        float b2 = length((p - vec2(0.02, 0.14)) * vec2(1.3, 1.8));
        float b3 = length((p - vec2(0.36, -0.06)) * vec2(1.5, 2.3));
        float d = min(min(b1, b2), b3);
        float alpha = smoothstep(1.0, 0.45, d) * 0.42;
        if (alpha < 0.02) discard;

        // Classic Ghibli sunlit cream top -> cool periwinkle cloud shadow underside
        vec3 cloudCol = mix(vec3(0.75, 0.86, 0.98), vec3(1.0, 0.99, 0.96), smoothstep(0.18, 0.82, vUv.y));
        gl_FragColor = vec4(cloudCol, alpha);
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
      void main() {
        gl_FragColor = vec4(0.17, 0.24, 0.40, 1.0);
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
      color: { value: new THREE.Color(0x28677c) },
      uShallowColor: { value: new THREE.Color(0x4e96a2) },
      tDiffuse: { value: null },
      textureMatrix: { value: null },
      uTime: sharedGhibliUniforms.uTime,
      uSunDir: { value: sunDirection.clone().normalize() },
      uSunColor: { value: new THREE.Color(0xffebba) },
      uFogColor: sharedGhibliUniforms.uFogColor,
      uFogNear: sharedGhibliUniforms.uFogNear,
      uFogFar: sharedGhibliUniforms.uFogFar,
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
    textureWidth: 384,
    textureHeight: 384,
    multisample: 0,
    shader: pondShader,
  });
  pond.material.transparent = true;
  pond.material.depthWrite = true;
  return pond;
}
