import * as THREE from 'three';

/**
 * Lightweight Half-Resolution Selective Bloom + Cinematic Vignette + Subtle Film Grain
 * + Gentle Settled Edge-Softening (DoF approximation) Post-Processing Pipeline.
 *
 * Affects ONLY the WebGL 3D canvas (never blurs CSS3D / HTML UI).
 * Supports smooth movement-based regression (temporarily scales down expensive bloom/DoF
 * during rapid camera travel and restores seamlessly when settled) and full GPU disposal.
 */
export class CinematicPostPipeline {
  constructor(renderer, width, height) {
    this.renderer = renderer;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);
    this.enabled = false;

    const rtOpts = {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      stencilBuffer: false,
    };
    const halfOpts = {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
      stencilBuffer: false,
    };

    this.sceneRT = new THREE.WebGLRenderTarget(this.width, this.height, rtOpts);
    this.bloomRT = new THREE.WebGLRenderTarget(
      Math.max(2, Math.floor(this.width * 0.5)),
      Math.max(2, Math.floor(this.height * 0.5)),
      halfOpts
    );

    this.fsCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.fsGeo = new THREE.PlaneGeometry(2, 2);

    // Pass 1 (Half-Res): Extract selective bright highlights (lanterns, sunlit blossoms, gold roofs) + 9-tap Kawase blur
    this.bloomMat = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: this.sceneRT.texture },
        uTexel: { value: new THREE.Vector2(1 / this.width, 1 / this.height) },
        uThreshold: { value: 0.92 },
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

    // Pass 2 (Composite): Combine crisp scene + half-res bloom + gentle peripheral DoF + warm vignette + subtle grain
    this.compositeMat = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: this.sceneRT.texture },
        tBloom: { value: this.bloomRT.texture },
        uTime: { value: 0 },
        uBloomStrength: { value: 0.32 },
        uVignette: { value: 0.24 },
        uFilmGrain: { value: 0.02 },
        uDofAmount: { value: 0.0 },
        uTexel: { value: new THREE.Vector2(1 / this.width, 1 / this.height) },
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
        uniform sampler2D tBloom;
        uniform float uTime;
        uniform float uBloomStrength;
        uniform float uVignette;
        uniform float uFilmGrain;
        uniform float uDofAmount;
        uniform vec2 uTexel;
        varying vec2 vUv;

        float hash12(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }

        void main() {
          vec3 col = texture2D(tScene, vUv).rgb;

          // Subtle cinematic peripheral DoF softening (only on High when camera is settled)
          if (uDofAmount > 0.005) {
            float edge = smoothstep(0.32, 0.78, length(vUv - 0.5));
            float blurMix = edge * uDofAmount;
            if (blurMix > 0.01) {
              vec2 o = uTexel * (1.8 * blurMix);
              vec3 soft = (
                texture2D(tScene, vUv + vec2(o.x, o.y)).rgb +
                texture2D(tScene, vUv + vec2(-o.x, o.y)).rgb +
                texture2D(tScene, vUv + vec2(o.x, -o.y)).rgb +
                texture2D(tScene, vUv + vec2(-o.x, -o.y)).rgb
              ) * 0.25;
              col = mix(col, soft, blurMix * 0.45);
            }
          }

          // Additive warm half-res selective bloom
          if (uBloomStrength > 0.005) {
            vec3 bloom = texture2D(tBloom, vUv).rgb;
            col += bloom * vec3(1.06, 0.98, 0.90) * uBloomStrength;
          }

          // Gentle warm-shadow cinematic color grading & edge vignette
          vec2 d = (vUv - 0.5) * vec2(1.18, 1.0);
          float vig = 1.0 - smoothstep(0.42, 0.98, dot(d, d)) * uVignette;
          col *= vig;

          // Optional delicate film grain
          if (uFilmGrain > 0.001) {
            float g = (hash12(vUv * 900.0 + fract(uTime * 13.7)) - 0.5) * uFilmGrain;
            col += g;
          }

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
    this.bloomRT.setSize(Math.max(2, Math.floor(pw * 0.5)), Math.max(2, Math.floor(ph * 0.5)));
    this.bloomMat.uniforms.uTexel.value.set(1 / pw, 1 / ph);
    this.compositeMat.uniforms.uTexel.value.set(1 / pw, 1 / ph);
  }

  render(scene, camera, { timeSec = 0, preset, motionRegression = 0, reducedMotion = false } = {}) {
    // Movement-based regression: smoothly dial down bloom/DoF during rapid camera travel
    const settleFactor = 1.0 - motionRegression * 0.72;
    const bloom = (preset?.bloomStrength || 0) * settleFactor;
    const vignette = preset?.vignette || 0;
    const grain = reducedMotion ? 0 : (preset?.filmGrain || 0) * settleFactor;
    const dof = preset?.id === 'high' && !reducedMotion ? 0.55 * settleFactor : 0.0;

    // 1. Render 3D scene into offscreen RT
    this.renderer.setRenderTarget(this.sceneRT);
    this.renderer.render(scene, camera);

    // 2. Half-res selective bloom pass (skipped if bloom regressed near zero)
    if (bloom > 0.01) {
      this.renderer.setRenderTarget(this.bloomRT);
      this.renderer.render(this.bloomScene, this.fsCamera);
    }

    // 3. Final composite to screen
    this.compositeMat.uniforms.uTime.value = timeSec;
    this.compositeMat.uniforms.uBloomStrength.value = bloom;
    this.compositeMat.uniforms.uVignette.value = vignette;
    this.compositeMat.uniforms.uFilmGrain.value = grain;
    this.compositeMat.uniforms.uDofAmount.value = dof;

    this.renderer.setRenderTarget(null);
    this.renderer.render(this.compositeScene, this.fsCamera);
  }

  dispose() {
    this.sceneRT?.dispose();
    this.bloomRT?.dispose();
    this.fsGeo?.dispose();
    this.bloomMat?.dispose();
    this.compositeMat?.dispose();
  }
}
