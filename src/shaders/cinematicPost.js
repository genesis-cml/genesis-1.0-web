import * as THREE from 'three';

/**
 * Cinema-Grade Anti-Flicker Studio Ghibli Post-Processing Pipeline:
 * - WebGL2 Hardware 4x MSAA on offscreen sceneRT
 * - Real TAA (Temporal Anti-Aliasing) with Halton-8 sub-pixel camera jitter + 3x3 neighborhood clamping
 *   (active on High & desktop Medium; cleanly bypassed on Low/fast camera motion to prevent ghosting)
 * - FXAA 3.11 edge smoothing on all tiers
 * - Tiered 1-Pass Camera-Velocity Motion Blur (Low: 4-tap, Medium: 6-tap, High: 10-tap; 0ms when still!)
 * - Soft Anime Golden Sun Lens Flare / Glare when looking toward the sun
 * - Warm half-res selective bloom + smooth variable-radius medium page blur (0px -> 5.2px)
 * - Affects ONLY the WebGL 3D canvas (HTML/Washi pages stay 100% razor-sharp).
 */

const HALTON_8 = [
  [0.5, 0.333333],
  [0.25, 0.666667],
  [0.75, 0.111111],
  [0.125, 0.444444],
  [0.625, 0.777778],
  [0.375, 0.222222],
  [0.875, 0.555556],
  [0.0625, 0.888889],
];

export class CinematicPostPipeline {
  constructor(renderer, width, height) {
    this.renderer = renderer;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.frameIndex = 0;
    this.taaValid = false;

    const isWebGL2 = Boolean(renderer?.capabilities?.isWebGL2);
    const maxSamples = isWebGL2 ? Math.min(4, renderer.capabilities.maxSamples || 4) : 0;

    const rtOpts = {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
      samples: maxSamples,
    };
    const linearOpts = {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    };

    this.sceneRT = new THREE.WebGLRenderTarget(this.width, this.height, rtOpts);
    // Ping-pong TAA history buffers (full-res linear HDR)
    this.taaRT = [
      new THREE.WebGLRenderTarget(this.width, this.height, linearOpts),
      new THREE.WebGLRenderTarget(this.width, this.height, linearOpts),
    ];

    const hw = Math.max(2, Math.floor(this.width * 0.5));
    const hh = Math.max(2, Math.floor(this.height * 0.5));
    this.bloomRT = new THREE.WebGLRenderTarget(hw, hh, linearOpts);
    this.dofRT = new THREE.WebGLRenderTarget(hw, hh, linearOpts);

    this.fsCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.fsGeo = new THREE.PlaneGeometry(2, 2);

    // Pass 0 (Optional TAA Resolve): Neighborhood-clamped temporal accumulation (zero ghosting!)
    this.taaMat = new THREE.ShaderMaterial({
      uniforms: {
        tCurrent: { value: this.sceneRT.texture },
        tHistory: { value: this.taaRT[0].texture },
        uTexel: { value: new THREE.Vector2(1 / this.width, 1 / this.height) },
        uBlend: { value: 0.14 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tCurrent;
        uniform sampler2D tHistory;
        uniform vec2 uTexel;
        uniform float uBlend;
        varying vec2 vUv;

        void main() {
          vec3 cur = texture2D(tCurrent, vUv).rgb;
          vec3 hist = texture2D(tHistory, vUv).rgb;

          // 3x3 cross/box neighborhood AABB clamp eliminates motion ghosting completely!
          vec3 cL = texture2D(tCurrent, vUv - vec2(uTexel.x, 0.0)).rgb;
          vec3 cR = texture2D(tCurrent, vUv + vec2(uTexel.x, 0.0)).rgb;
          vec3 cU = texture2D(tCurrent, vUv + vec2(0.0, uTexel.y)).rgb;
          vec3 cD = texture2D(tCurrent, vUv - vec2(0.0, uTexel.y)).rgb;
          vec3 cNW = texture2D(tCurrent, vUv + vec2(-uTexel.x,  uTexel.y)).rgb;
          vec3 cNE = texture2D(tCurrent, vUv + vec2( uTexel.x,  uTexel.y)).rgb;
          vec3 cSW = texture2D(tCurrent, vUv + vec2(-uTexel.x, -uTexel.y)).rgb;
          vec3 cSE = texture2D(tCurrent, vUv + vec2( uTexel.x, -uTexel.y)).rgb;

          vec3 minC = min(cur, min(min(cL, cR), min(cU, cD)));
          minC = min(minC, min(min(cNW, cNE), min(cSW, cSE)));
          vec3 maxC = max(cur, max(max(cL, cR), max(cU, cD)));
          maxC = max(maxC, max(max(cNW, cNE), max(cSW, cSE)));

          vec3 clampedHist = clamp(hist, minC, maxC);
          vec3 resolved = mix(clampedHist, cur, uBlend);
          gl_FragColor = vec4(resolved, 1.0);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
    this.taaScene = new THREE.Scene();
    this.taaScene.add(new THREE.Mesh(this.fsGeo, this.taaMat));

    // Pass 1 (Half-Res): Selective bright-highlight extract + 9-tap Kawase bloom blur
    this.bloomMat = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: this.sceneRT.texture },
        uTexel: { value: new THREE.Vector2(1 / this.width, 1 / this.height) },
        uThreshold: { value: 0.96 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse;
        uniform vec2 uTexel;
        uniform float uThreshold;
        varying vec2 vUv;

        vec3 extractBright(vec3 c) {
          float lum = dot(c, vec3(0.2126, 0.7152, 0.0722));
          float soft = smoothstep(uThreshold, uThreshold + 0.35, lum);
          return c * soft;
        }

        void main() {
          vec2 t = uTexel * 2.4;
          vec3 acc = extractBright(texture2D(tDiffuse, vUv).rgb) * 0.24;
          acc += extractBright(texture2D(tDiffuse, vUv + vec2( t.x,  t.y)).rgb) * 0.12;
          acc += extractBright(texture2D(tDiffuse, vUv + vec2(-t.x,  t.y)).rgb) * 0.12;
          acc += extractBright(texture2D(tDiffuse, vUv + vec2( t.x, -t.y)).rgb) * 0.12;
          acc += extractBright(texture2D(tDiffuse, vUv + vec2(-t.x, -t.y)).rgb) * 0.12;
          acc += extractBright(texture2D(tDiffuse, vUv + vec2( t.x * 2.0, 0.0)).rgb) * 0.07;
          acc += extractBright(texture2D(tDiffuse, vUv + vec2(-t.x * 2.0, 0.0)).rgb) * 0.07;
          acc += extractBright(texture2D(tDiffuse, vUv + vec2(0.0,  t.y * 2.0)).rgb) * 0.07;
          acc += extractBright(texture2D(tDiffuse, vUv + vec2(0.0, -t.y * 2.0)).rgb) * 0.07;
          gl_FragColor = vec4(acc, 1.0);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
    this.bloomScene = new THREE.Scene();
    this.bloomScene.add(new THREE.Mesh(this.fsGeo, this.bloomMat));

    // Pass 2 (Half-Res): Tasteful uniform medium 12-Tap Golden-Angle circular blur
    this.dofMat = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: this.sceneRT.texture },
        uTexel: { value: new THREE.Vector2(1 / this.width, 1 / this.height) },
        uBlurRadius: { value: 4.6 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tScene;
        uniform vec2 uTexel;
        uniform float uBlurRadius;
        varying vec2 vUv;

        void main() {
          const float GOLDEN_ANGLE = 2.39996323;
          vec3 acc = texture2D(tScene, vUv).rgb * 0.16;
          float totalW = 0.16;

          for (int i = 1; i <= 12; i++) {
            float fi = float(i);
            float r = sqrt(fi / 12.0) * uBlurRadius;
            float ang = fi * GOLDEN_ANGLE;
            vec2 offset = vec2(cos(ang), sin(ang)) * uTexel * r;
            vec2 suv = clamp(vUv + offset, vec2(0.002), vec2(0.998));
            float w = 1.0 - (fi / 16.0) * 0.35;
            acc += texture2D(tScene, suv).rgb * w;
            totalW += w;
          }

          gl_FragColor = vec4(acc / totalW, 1.0);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
    this.dofScene = new THREE.Scene();
    this.dofScene.add(new THREE.Mesh(this.fsGeo, this.dofMat));

    // Pass 3 (Composite): FXAA 3.11 + Tiered Camera-Velocity Motion Blur + Anime Sun Lens Flare + Bloom + Page Blur
    this.compositeMat = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: this.sceneRT.texture },
        tDof: { value: this.dofRT.texture },
        tBloom: { value: this.bloomRT.texture },
        uTexel: { value: new THREE.Vector2(1 / this.width, 1 / this.height) },
        uBloomStrength: { value: 0.28 },
        uVignette: { value: 0.15 },
        uDofStrength: { value: 0.0 },
        uMotionVec: { value: new THREE.Vector3(0, 0, 0) }, // x: panX, y: panY, z: radialZoom
        uMotionTaps: { value: 6.0 },
        uSunScreenPos: { value: new THREE.Vector2(0.75, 0.85) },
        uSunFlareIntensity: { value: 0.0 },
        uSunTint: { value: new THREE.Color(0xffe6b8) },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tScene;
        uniform sampler2D tDof;
        uniform sampler2D tBloom;
        uniform vec2 uTexel;
        uniform float uBloomStrength;
        uniform float uVignette;
        uniform float uDofStrength;
        uniform vec3 uMotionVec;
        uniform float uMotionTaps;
        uniform vec2 uSunScreenPos;
        uniform float uSunFlareIntensity;
        uniform vec3 uSunTint;
        varying vec2 vUv;

        float fxaaLuma(vec3 c) {
          return dot(sqrt(max(c, vec3(0.0))), vec3(0.299, 0.587, 0.114));
        }

        vec3 sampleFXAA(vec2 uv) {
          vec3 rgbM  = texture2D(tScene, uv).rgb;
          vec3 rgbNW = texture2D(tScene, uv + vec2(-1.0, -1.0) * uTexel).rgb;
          vec3 rgbNE = texture2D(tScene, uv + vec2( 1.0, -1.0) * uTexel).rgb;
          vec3 rgbSW = texture2D(tScene, uv + vec2(-1.0,  1.0) * uTexel).rgb;
          vec3 rgbSE = texture2D(tScene, uv + vec2( 1.0,  1.0) * uTexel).rgb;

          float lumaM  = fxaaLuma(rgbM);
          float lumaNW = fxaaLuma(rgbNW);
          float lumaNE = fxaaLuma(rgbNE);
          float lumaSW = fxaaLuma(rgbSW);
          float lumaSE = fxaaLuma(rgbSE);

          float lumaMin = min(lumaM, min(min(lumaNW, lumaNE), min(lumaSW, lumaSE)));
          float lumaMax = max(lumaM, max(max(lumaNW, lumaNE), max(lumaSW, lumaSE)));
          float range = lumaMax - lumaMin;
          if (range < max(0.0312, lumaMax * 0.10)) return rgbM;

          vec2 dir;
          dir.x = -((lumaNW + lumaNE) - (lumaSW + lumaSE));
          dir.y =  ((lumaNW + lumaSW) - (lumaNE + lumaSE));

          float dirReduce = max((lumaNW + lumaNE + lumaSW + lumaSE) * 0.03125, 0.0078125);
          float rcpDirMin = 1.0 / (min(abs(dir.x), abs(dir.y)) + dirReduce);
          dir = clamp(dir * rcpDirMin, vec2(-8.0), vec2(8.0)) * uTexel;

          vec3 rgbA = 0.5 * (
            texture2D(tScene, clamp(uv + dir * (1.0 / 3.0 - 0.5), vec2(0.001), vec2(0.999))).rgb +
            texture2D(tScene, clamp(uv + dir * (2.0 / 3.0 - 0.5), vec2(0.001), vec2(0.999))).rgb
          );
          vec3 rgbB = rgbA * 0.5 + 0.25 * (
            texture2D(tScene, clamp(uv + dir * -0.5, vec2(0.001), vec2(0.999))).rgb +
            texture2D(tScene, clamp(uv + dir *  0.5, vec2(0.001), vec2(0.999))).rgb
          );

          float lumaB = fxaaLuma(rgbB);
          if (lumaB < lumaMin || lumaB > lumaMax) return rgbA;
          return rgbB;
        }

        // Soft anime/Ghibli warm sun glare + subtle diagonal lens ghosts (zero harsh sci-fi streaks)
        vec3 computeSunFlare(vec2 uv, vec2 sunUv, float intensity) {
          vec2 delta = uv - sunUv;
          float aspect = uTexel.y / max(uTexel.x, 0.00001);
          vec2 aDelta = vec2(delta.x * aspect, delta.y);
          float dist = length(aDelta);

          // Soft golden sun corona + subtle starburst warmth
          float halo = exp(-dist * 3.8) * 0.34 + exp(-dist * 12.0) * 0.26;
          float ang = atan(aDelta.y, aDelta.x);
          float rays = pow(abs(cos(ang * 3.0)), 6.0) * exp(-dist * 5.2) * 0.14;

          // Two delicate opposite-axis camera lens ghosts
          vec2 axis = vec2(0.5) - sunUv;
          vec2 g1Pos = sunUv + axis * 0.85;
          vec2 g2Pos = sunUv + axis * 1.48;
          float d1 = length(vec2((uv.x - g1Pos.x) * aspect, uv.y - g1Pos.y));
          float d2 = length(vec2((uv.x - g2Pos.x) * aspect, uv.y - g2Pos.y));
          float ghost1 = smoothstep(0.11, 0.02, d1) * 0.10;
          float ghost2 = smoothstep(0.065, 0.015, d2) * 0.08;

          vec3 flare = uSunTint * (halo + rays) + vec3(1.0, 0.82, 0.68) * ghost1 + vec3(0.82, 0.94, 1.0) * ghost2;
          return flare * intensity;
        }

        void main() {
          vec3 col = sampleFXAA(vUv);

          // 1. Tiered Camera-Velocity Directional + Radial Zoom Motion Blur (0ms when still!)
          vec2 radialDir = (vUv - 0.5) * uMotionVec.z;
          vec2 vel = uMotionVec.xy + radialDir;
          float velLen = length(vel);
          if (velLen > 0.0018 && uMotionTaps > 1.5) {
            vel = vel / velLen * min(velLen, 0.036); // safe cinematic cap
            vec3 acc = col;
            float wSum = 1.0;
            for (int i = 1; i <= 10; i++) {
              if (float(i) > uMotionTaps) break;
              float frac = (float(i) / uMotionTaps) - 0.5;
              vec2 suv = clamp(vUv + vel * frac, vec2(0.002), vec2(0.998));
              float w = 1.0 - abs(frac) * 0.7;
              acc += texture2D(tScene, suv).rgb * w;
              wSum += w;
            }
            col = acc / wSum;
          }

          // 2. Smooth variable-radius medium blur behind content pages (0px -> 5.2px)
          if (uDofStrength > 0.002) {
            vec3 blurCol = texture2D(tDof, vUv).rgb;
            float mixAmt = smoothstep(0.0, 0.35, uDofStrength);
            col = mix(col, blurCol, mixAmt);
          }

          // 3. Restrained neutral half-res selective bloom (bright highlights only)
          if (uBloomStrength > 0.005) {
            vec3 bloom = texture2D(tBloom, vUv).rgb;
            col += bloom * vec3(1.0, 0.99, 0.97) * uBloomStrength * 0.75;
          }

          // 4. Very subtle summer daylight atmospheric glare
          if (uSunFlareIntensity > 0.005) {
            col += computeSunFlare(vUv, uSunScreenPos, uSunFlareIntensity);
          }

          // 5. Clean neutral daylight balance (preserves original vibrant Sakura pink, lush grass & architecture colors!)
          // No purple/orange color-cast grading.

          // 6. Very subtle edge vignette
          vec2 d = (vUv - 0.5) * vec2(1.18, 1.0);
          float vig = 1.0 - smoothstep(0.52, 1.08, dot(d, d)) * (uVignette * 0.55);
          col *= vig;

          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
    this.compositeScene = new THREE.Scene();
    this.compositeScene.add(new THREE.Mesh(this.fsGeo, this.compositeMat));
  }

  setSize(width, height, dpr = 1) {
    const pw = Math.max(2, Math.floor(width * dpr));
    const ph = Math.max(2, Math.floor(height * dpr));
    if (pw === this.width && ph === this.height) return;
    this.width = pw;
    this.height = ph;
    this.taaValid = false;
    this.sceneRT.setSize(pw, ph);
    this.taaRT[0].setSize(pw, ph);
    this.taaRT[1].setSize(pw, ph);
    const hw = Math.max(2, Math.floor(pw * 0.5));
    const hh = Math.max(2, Math.floor(ph * 0.5));
    this.bloomRT.setSize(hw, hh);
    this.dofRT.setSize(hw, hh);
    this.taaMat.uniforms.uTexel.value.set(1 / pw, 1 / ph);
    this.bloomMat.uniforms.uTexel.value.set(1 / pw, 1 / ph);
    this.dofMat.uniforms.uTexel.value.set(1 / pw, 1 / ph);
    this.compositeMat.uniforms.uTexel.value.set(1 / pw, 1 / ph);
  }

  render(
    scene,
    camera,
    {
      preset,
      motionRegression = 0,
      dofStrength = 0,
      reducedMotion = false,
      motionVec = null,
      sunScreenPos = null,
      sunFlareIntensity = 0,
      sunTint = null,
      isMobile = false,
    } = {}
  ) {
    const settleFactor = 1.0 - motionRegression * 0.65;
    const bloom = Math.min(0.24, preset?.bloomStrength || 0.18) * settleFactor;
    const vignette = Math.min(0.16, preset?.vignette || 0.13);

    // Tiered Camera-Velocity Motion Blur tap count (Low: 4, Medium: 6, High: 10)
    const tierId = preset?.id || 'medium';
    const motionTaps = reducedMotion ? 0 : tierId === 'high' ? 10 : tierId === 'medium' ? 6 : 4;
    const mvx = reducedMotion || !motionVec ? 0 : motionVec.x;
    const mvy = reducedMotion || !motionVec ? 0 : motionVec.y;
    const mvz = reducedMotion || !motionVec ? 0 : motionVec.z;
    const motionMag = Math.hypot(mvx, mvy, mvz);

    // Real TAA (Halton-8 sub-pixel jitter + neighborhood-clamped history resolve) on High & desktop Medium
    const useTaa = !reducedMotion && (tierId === 'high' || (tierId === 'medium' && !isMobile));
    let jitterApplied = false;
    if (useTaa) {
      const h = HALTON_8[this.frameIndex % HALTON_8.length];
      // Reduce jitter during fast camera sweeps so motion blur stays clean
      const jitterScale = Math.max(0.15, 1.0 - motionMag * 28.0);
      const jx = (h[0] - 0.5) * jitterScale;
      const jy = (h[1] - 0.5) * jitterScale;
      camera.setViewOffset(this.width, this.height, jx, jy, this.width, this.height);
      jitterApplied = true;
    }

    // 1. Render 3D scene into 4x MSAA sceneRT
    this.renderer.setRenderTarget(this.sceneRT);
    this.renderer.render(scene, camera);

    if (jitterApplied) {
      camera.clearViewOffset();
    }

    // 1b. TAA Temporal Resolve (ping-pong history buffer)
    let activeColorTex = this.sceneRT.texture;
    if (useTaa) {
      const readIdx = this.frameIndex % 2;
      const writeIdx = (this.frameIndex + 1) % 2;
      this.taaMat.uniforms.tCurrent.value = this.sceneRT.texture;
      this.taaMat.uniforms.tHistory.value = this.taaValid ? this.taaRT[readIdx].texture : this.sceneRT.texture;
      // Blend faster during movement to guarantee zero ghosting, accumulate tightly when still for DLSS-like stability!
      this.taaMat.uniforms.uBlend.value = this.taaValid ? THREE.MathUtils.clamp(0.16 + motionMag * 38.0, 0.16, 0.92) : 1.0;
      this.renderer.setRenderTarget(this.taaRT[writeIdx]);
      this.renderer.render(this.taaScene, this.fsCamera);
      activeColorTex = this.taaRT[writeIdx].texture;
      this.taaValid = true;
    } else {
      this.taaValid = false;
    }
    this.frameIndex++;

    // 2. Half-res variable-radius medium blur pass (only when page blur active)
    if (dofStrength > 0.002) {
      const maxRad = tierId === 'low' ? 4.0 : 5.2;
      this.dofMat.uniforms.tScene.value = activeColorTex;
      this.dofMat.uniforms.uBlurRadius.value = maxRad * dofStrength;
      this.renderer.setRenderTarget(this.dofRT);
      this.renderer.render(this.dofScene, this.fsCamera);
    }

    // 3. Half-res selective bloom pass
    if (bloom > 0.01) {
      this.bloomMat.uniforms.tDiffuse.value = activeColorTex;
      this.renderer.setRenderTarget(this.bloomRT);
      this.renderer.render(this.bloomScene, this.fsCamera);
    }

    // 4. Final FXAA + Motion Blur + Sun Flare + Bloom + Vignette composite to screen
    this.compositeMat.uniforms.tScene.value = activeColorTex;
    this.compositeMat.uniforms.uBloomStrength.value = bloom;
    this.compositeMat.uniforms.uVignette.value = vignette;
    this.compositeMat.uniforms.uDofStrength.value = dofStrength;
    this.compositeMat.uniforms.uMotionVec.value.set(mvx, mvy, mvz);
    this.compositeMat.uniforms.uMotionTaps.value = motionTaps;
    if (sunScreenPos) {
      this.compositeMat.uniforms.uSunScreenPos.value.copy(sunScreenPos);
    }
    this.compositeMat.uniforms.uSunFlareIntensity.value = sunFlareIntensity;
    if (sunTint) {
      this.compositeMat.uniforms.uSunTint.value.copy(sunTint);
    }

    this.renderer.setRenderTarget(null);
    this.renderer.render(this.compositeScene, this.fsCamera);
  }

  dispose() {
    this.sceneRT?.dispose();
    this.taaRT?.[0]?.dispose();
    this.taaRT?.[1]?.dispose();
    this.bloomRT?.dispose();
    this.dofRT?.dispose();
    this.fsGeo?.dispose();
    this.taaMat?.dispose();
    this.bloomMat?.dispose();
    this.dofMat?.dispose();
    this.compositeMat?.dispose();
  }
}
