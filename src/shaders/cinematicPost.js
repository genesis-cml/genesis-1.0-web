import * as THREE from 'three';

/**
 * Clean, Anti-Flicker Studio Ghibli Post-Processing Pipeline:
 * - WebGL2 Hardware 4x MSAA on offscreen sceneRT (kills jagged geometry & roof shimmer!)
 * - High-quality FXAA 3.11 edge smoothing on final composite (smooths alpha-cutout sakura leaves & grass!)
 * - Subtle warm half-res selective bloom + delicate sunlit halation (zero noisy animated static!)
 * - Smooth variable-radius medium blur (0px -> 5.2px) synchronized with content page transitions.
 * - Affects ONLY the WebGL 3D canvas (HTML/Washi pages stay 100% razor-sharp).
 */
export class CinematicPostPipeline {
  constructor(renderer, width, height) {
    this.renderer = renderer;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);

    const isWebGL2 = Boolean(renderer?.capabilities?.isWebGL2);
    const maxSamples = isWebGL2 ? Math.min(4, renderer.capabilities.maxSamples || 4) : 0;

    // Hardware 4x MSAA on WebGL2! (No DepthTexture attached -> 100% compatible with MSAA on desktop & mobile GPUs)
    const rtOpts = {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
      samples: maxSamples,
    };
    const halfOpts = {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    };

    this.sceneRT = new THREE.WebGLRenderTarget(this.width, this.height, rtOpts);

    const hw = Math.max(2, Math.floor(this.width * 0.5));
    const hh = Math.max(2, Math.floor(this.height * 0.5));
    this.bloomRT = new THREE.WebGLRenderTarget(hw, hh, halfOpts);
    this.dofRT = new THREE.WebGLRenderTarget(hw, hh, halfOpts);

    this.fsCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.fsGeo = new THREE.PlaneGeometry(2, 2);

    // Pass 1 (Half-Res): Selective bright-highlight extract + 9-tap Kawase bloom blur
    this.bloomMat = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: this.sceneRT.texture },
        uTexel: { value: new THREE.Vector2(1 / this.width, 1 / this.height) },
        uThreshold: { value: 0.90 },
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

    // Pass 3 (Composite): FXAA 3.11 anti-aliasing + smooth page blur + warm Ghibli bloom + soft vignette
    // (Zero moving TV-static film grain!)
    this.compositeMat = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: this.sceneRT.texture },
        tDof: { value: this.dofRT.texture },
        tBloom: { value: this.bloomRT.texture },
        uTexel: { value: new THREE.Vector2(1 / this.width, 1 / this.height) },
        uBloomStrength: { value: 0.32 },
        uVignette: { value: 0.16 },
        uDofStrength: { value: 0.0 },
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
        varying vec2 vUv;

        float fxaaLuma(vec3 c) {
          // Perceptual luma on compressed linear values for accurate FXAA edge detection
          return dot(sqrt(max(c, vec3(0.0))), vec3(0.299, 0.587, 0.114));
        }

        // Fast, crisp FXAA pass: smooths remaining alpha-cutout sakura leaves & sub-pixel edges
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

        void main() {
          vec3 sharpCol = sampleFXAA(vUv);
          vec3 col = sharpCol;

          // Smooth variable-radius medium blur behind content pages (0px -> 5.2px)
          if (uDofStrength > 0.002) {
            vec3 blurCol = texture2D(tDof, vUv).rgb;
            float mixAmt = smoothstep(0.0, 0.35, uDofStrength);
            col = mix(sharpCol, blurCol, mixAmt);
          }

          // Additive warm half-res selective bloom + subtle golden Ghibli daylight glow
          if (uBloomStrength > 0.005) {
            vec3 bloom = texture2D(tBloom, vUv).rgb;
            col += bloom * vec3(1.08, 0.96, 0.86) * uBloomStrength;
          }

          // Soft atmospheric corner vignette (never gloomy)
          vec2 d = (vUv - 0.5) * vec2(1.18, 1.0);
          float vig = 1.0 - smoothstep(0.46, 1.02, dot(d, d)) * uVignette;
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
    this.sceneRT.setSize(pw, ph);
    const hw = Math.max(2, Math.floor(pw * 0.5));
    const hh = Math.max(2, Math.floor(ph * 0.5));
    this.bloomRT.setSize(hw, hh);
    this.dofRT.setSize(hw, hh);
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
    } = {}
  ) {
    const settleFactor = 1.0 - motionRegression * 0.65;
    const bloom = (preset?.bloomStrength || 0.22) * settleFactor;
    const vignette = Math.min(0.18, preset?.vignette || 0.14);

    // 1. Render 3D scene into 4x MSAA sceneRT
    this.renderer.setRenderTarget(this.sceneRT);
    this.renderer.render(scene, camera);

    // 2. Half-res variable-radius medium blur pass (only when page blur active)
    if (dofStrength > 0.002) {
      const maxRad = preset?.id === 'low' ? 4.0 : 5.2;
      this.dofMat.uniforms.uBlurRadius.value = maxRad * dofStrength;
      this.renderer.setRenderTarget(this.dofRT);
      this.renderer.render(this.dofScene, this.fsCamera);
    }

    // 3. Half-res selective bloom pass
    if (bloom > 0.01) {
      this.renderer.setRenderTarget(this.bloomRT);
      this.renderer.render(this.bloomScene, this.fsCamera);
    }

    // 4. Final FXAA + bloom + vignette composite to screen
    this.compositeMat.uniforms.uBloomStrength.value = bloom;
    this.compositeMat.uniforms.uVignette.value = vignette;
    this.compositeMat.uniforms.uDofStrength.value = dofStrength;

    this.renderer.setRenderTarget(null);
    this.renderer.render(this.compositeScene, this.fsCamera);
  }

  dispose() {
    this.sceneRT?.dispose();
    this.bloomRT?.dispose();
    this.dofRT?.dispose();
    this.fsGeo?.dispose();
    this.bloomMat?.dispose();
    this.dofMat?.dispose();
    this.compositeMat?.dispose();
  }
}
