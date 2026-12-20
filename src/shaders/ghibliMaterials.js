import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';

export const sharedGhibliUniforms = {
  uTime: { value: 0 },
  uValleyMistColor: { value: new THREE.Color(0xf7cb92) },
  uFogColor: { value: new THREE.Color(0xf2cb9c) },
  uFogDensity: { value: 0.0085 },
};

/**
 * Creates a low-compute Studio Ghibli painterly toon material using MeshToonMaterial
 * enhanced via onBeforeCompile:
 *  - Soft-stepped light terminator (warm golden sun vs luminous cool lavender/teal shadow)
 *  - Sunlit Fresnel rim glow
 *  - Optional backlit subsurface translucency (for leaves & grass)
 *  - Optional radial puff normals from `aPuffCenter` (for cloud-like 2D tree canopies)
 *  - Optional texture softening (`textureMix`) for painterly wood/bark
 *  - Optional vertex wind sway
 *  - Height + distance golden valley mist
 */
export function createGhibliMaterial({
  color = 0xffffff,
  map = null,
  alphaTest = 0,
  side = THREE.FrontSide,
  vertexColors = false,
  warmTint = 0xfff0d4,
  shadowTint = 0x7370a8,
  rimColor = 0xffd599,
  rimStrength = 0.42,
  translucency = 0.0,
  backlitColor = 0xffc6d9,
  terminator = 0.44,
  softness = 0.12,
  textureMix = 1.0,
  windStrength = 0.0,
  isFoliage = false,
  isGrass = false,
} = {}) {
  const mat = new THREE.MeshToonMaterial({
    color,
    map,
    alphaTest,
    side,
    vertexColors,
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
  };

  mat.customProgramCacheKey = () =>
    `ghibli_${isFoliage ? 'fol' : isGrass ? 'grs' : 'std'}_${windStrength > 0 ? 'w' : 's'}_${textureMix < 0.99 ? 'tm' : 't1'}`;

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = sharedGhibliUniforms.uTime;
    shader.uniforms.uValleyMistColor = sharedGhibliUniforms.uValleyMistColor;
    Object.assign(shader.uniforms, localUniforms);

    // ---- Vertex Shader ----
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      /* glsl */ `
      #include <common>
      varying vec3 vWorldPos;
      uniform float uTime;
      uniform float uWindStrength;
      ${isFoliage ? 'attribute vec3 aPuffCenter;' : ''}
      `
    );

    if (windStrength > 0) {
      shader.vertexShader = shader.vertexShader.replace(
        '#include <begin_vertex>',
        /* glsl */ `
        #include <begin_vertex>
        vec3 windSeedPos = vec3(0.0);
        #ifdef USE_INSTANCING
          windSeedPos = vec3(instanceMatrix[3].xyz);
        #endif
        ${
          isGrass
            ? /* glsl */ `
          float bladeH = clamp(transformed.y * 1.45, 0.0, 1.3);
          float gust = sin(uTime * 1.75 + windSeedPos.x * 0.24 + windSeedPos.z * 0.19) * 0.11
                     + sin(uTime * 3.1 + windSeedPos.x * 0.65 - windSeedPos.z * 0.4) * 0.045;
          transformed.x += gust * bladeH * bladeH * uWindStrength;
          transformed.z += gust * 0.55 * bladeH * bladeH * uWindStrength;
          `
            : /* glsl */ `
          float flutter = sin(uTime * 2.0 + windSeedPos.x * 0.85 + windSeedPos.y * 1.15 + windSeedPos.z * 0.7) * 0.065 * uWindStrength;
          transformed.x += flutter * (uv.x - 0.5);
          transformed.y += cos(uTime * 1.7 + windSeedPos.z) * 0.045 * uWindStrength * (uv.y - 0.5);
          `
        }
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
      uniform vec3 uWarmTint;
      uniform vec3 uShadowTint;
      uniform vec3 uRimColor;
      uniform float uRimStrength;
      uniform float uTranslucency;
      uniform vec3 uBacklitColor;
      uniform vec3 uValleyMistColor;
      uniform float uTerminator;
      uniform float uSoftness;
      uniform float uTextureMix;
      `
    );

    if (textureMix < 0.99) {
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
      // Keep spherical puff normals outward-facing on both sides of leaf cards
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

        float step1 = smoothstep(uTerminator - uSoftness, uTerminator + uSoftness, halfLambert);
        float step2 = smoothstep(uTerminator + 0.16 - uSoftness, uTerminator + 0.16 + uSoftness, halfLambert);
        float toonBand = mix(0.36, 1.0, step1 * 0.66 + step2 * 0.34);

        vec3 tintedLight = mix(uShadowTint, uWarmTint, step1);
        reflectedLight.directDiffuse += directLight.color * toonBand * tintedLight * BRDF_Lambert(material.diffuseColor);

        // Warm golden Fresnel rim highlight on sunlit edges
        float fresnel = pow(1.0 - max(dot(geometryNormal, geometryViewDir), 0.0), 3.0);
        float sunFacing = smoothstep(0.14, 0.76, halfLambert);
        reflectedLight.directDiffuse += directLight.color * fresnel * sunFacing * uRimStrength * uRimColor * material.diffuseColor;

        // Backlit subsurface scattering (leaves & grass glow when backlit by sun)
        if (uTranslucency > 0.001) {
          float back = pow(clamp(dot(geometryViewDir, -directLight.direction), 0.0, 1.0), 2.2);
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
        // Luminous cool-lavender/sky fill in cast shadows (never crushed black)
        vec3 shadowBounce = mix(uShadowTint * 1.28, vec3(1.0), 0.64);
        reflectedLight.indirectDiffuse += irradiance * shadowBounce * BRDF_Lambert(material.diffuseColor);
      }

      #define RE_Direct RE_Direct_Toon
      #define RE_IndirectDiffuse RE_IndirectDiffuse_Toon
      `
    );

    // Distance fog + low-lying golden Ghibli valley mist
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <fog_fragment>',
      /* glsl */ `
      #ifdef USE_FOG
        #ifdef FOG_EXP2
          float distFog = 1.0 - exp(-fogDensity * fogDensity * vFogDepth * vFogDepth);
        #else
          float distFog = smoothstep(fogNear, fogFar, vFogDepth);
        #endif
        float heightMist = smoothstep(10.0, -0.5, vWorldPos.y) * smoothstep(10.0, 58.0, vFogDepth);
        float fogFactor = clamp(max(distFog, heightMist * 0.74), 0.0, 0.92);
        vec3 mistColor = mix(fogColor, uValleyMistColor, smoothstep(10.5, 0.0, vWorldPos.y));
        gl_FragColor.rgb = mix(gl_FragColor.rgb, mistColor, fogFactor);
      #endif
      `
    );
  };

  return mat;
}

/**
 * Sky dome shader blending the HDRI sky smoothly into the warm golden-peach horizon mist
 * so distant hills and clouds melt into a cohesive Ghibli matte-painting horizon.
 */
export function createSkyDomeMaterial(hdrTex, sunDirection) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      tSky: { value: hdrTex },
      uSunDir: { value: sunDirection.clone().normalize() },
      uHorizonColor: sharedGhibliUniforms.uValleyMistColor,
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
        vec3 sky = texture2D(tSky, vUv).rgb;
        float elev = clamp(vLocalDir.y, -1.0, 1.0);
        // Smoothly veil the low horizon into golden-peach mist (eliminates harsh horizon blotches)
        float horizonBlend = smoothstep(0.16, -0.02, elev);
        vec3 col = mix(sky, uHorizonColor * 1.02, horizonBlend * 0.88);
        // Soft warm atmospheric glow toward the sun
        float sunDot = max(dot(normalize(vWorldDir), uSunDir), 0.0);
        col += vec3(1.0, 0.86, 0.62) * pow(sunDot, 10.0) * 0.28;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
}

/**
 * Low-compute additive diagonal sunbeam / god-ray shader material.
 * Wide gaussian-like falloff + strong grazing-angle fade so quads never show hard edges.
 */
export function createSunbeamMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: sharedGhibliUniforms.uTime,
      uColor: { value: new THREE.Color(0xffe1ad) },
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        vUv = uv;
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vNormalView = normalize(normalMatrix * normal);
        vViewDir = normalize(-mvPos.xyz);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewDir;
      void main() {
        float horiz = sin(vUv.x * 3.14159265);
        horiz = pow(max(horiz, 0.0), 2.8);
        float vert = smoothstep(0.0, 0.34, vUv.y) * smoothstep(1.0, 0.16, vUv.y);
        float rays = 0.72 + 0.28 * sin(vUv.x * 11.0 + uTime * 0.28) * cos(vUv.x * 6.5 - uTime * 0.18);
        float facing = smoothstep(0.18, 0.76, abs(dot(normalize(vNormalView), normalize(vViewDir))));
        float alpha = horiz * vert * rays * facing * 0.095;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
}

/**
 * Custom animated Ghibli pond reflector:
 * Half-res planar reflection + subtle organic water ripples + Fresnel + sun shimmer + valley mist + clean shoreline feathering.
 */
export function createPondReflector(geometry, sunDirection) {
  const pondShader = {
    name: 'GhibliPondShader',
    uniforms: {
      color: { value: new THREE.Color(0x2e6c7e) },
      uShallowColor: { value: new THREE.Color(0x52939e) },
      tDiffuse: { value: null },
      textureMatrix: { value: null },
      uTime: sharedGhibliUniforms.uTime,
      uSunDir: { value: sunDirection.clone().normalize() },
      uSunColor: { value: new THREE.Color(0xffe1a6) },
      uFogColor: sharedGhibliUniforms.uFogColor,
      uValleyMistColor: sharedGhibliUniforms.uValleyMistColor,
      uFogDensity: sharedGhibliUniforms.uFogDensity,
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
      uniform vec3 uValleyMistColor;
      uniform float uFogDensity;
      varying vec4 vReflectUv;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      varying float vFogDepth;

      void main() {
        // Gentle multi-directional organic ripples (no harsh horizontal zebra banding)
        float w1 = sin(vWorldPos.x * 2.4 + vWorldPos.z * 3.1 + uTime * 1.15);
        float w2 = cos(vWorldPos.x * 4.3 - vWorldPos.z * 2.7 - uTime * 0.92);
        float w3 = sin(vWorldPos.z * 7.2 + vWorldPos.x * 1.8 + uTime * 1.55) * 0.5;
        vec2 ripple = vec2((w1 + w2 * 0.6) * 0.00055, (w2 + w3) * 0.00065);

        vec4 projUv = vReflectUv;
        projUv.xy += ripple * projUv.w;
        vec3 refl = texture2DProj(tDiffuse, projUv).rgb;

        // Fresnel grazing reflection + soft shallow-edge tint
        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        vec3 waterN = normalize(vec3((w1 + w2) * 0.016, 1.0, (w2 - w3) * 0.016));
        float fresnel = clamp(0.36 + 0.64 * pow(1.0 - max(dot(waterN, viewDir), 0.0), 2.2), 0.0, 1.0);

        float radial = length(vUv - 0.5) * 2.0;
        vec3 waterBase = mix(color, uShallowColor, smoothstep(0.45, 0.95, radial));
        vec3 col = mix(waterBase, refl * 0.94, fresnel * 0.86);

        // Warm golden sun sparkle across subtle ripples
        vec3 halfVec = normalize(uSunDir + viewDir);
        float spec = pow(max(dot(waterN, halfVec), 0.0), 88.0);
        col += uSunColor * spec * 0.72;

        // Match scene height + distance golden valley mist
        float distFog = 1.0 - exp(-uFogDensity * uFogDensity * vFogDepth * vFogDepth);
        float heightMist = smoothstep(10.0, -0.5, vWorldPos.y) * smoothstep(10.0, 58.0, vFogDepth);
        float fogFactor = clamp(max(distFog, heightMist * 0.74), 0.0, 0.92);
        vec3 mistColor = mix(uFogColor, uValleyMistColor, 0.95);
        col = mix(col, mistColor, fogFactor);

        // Clean shoreline feather inside grassy bank
        float alpha = smoothstep(1.0, 0.90, radial) * 0.95;
        if (alpha < 0.02) discard;

        gl_FragColor = vec4(col, alpha);
      }
    `,
  };

  const pond = new Reflector(geometry, {
    clipBias: 0.003,
    textureWidth: 512,
    textureHeight: 512,
    multisample: 0,
    shader: pondShader,
  });
  pond.material.transparent = true;
  pond.material.depthWrite = true;
  return pond;
}
