import * as THREE from 'three';

/**
 * Lightweight Half-Resolution DSLR Depth-of-Field (Depth-Buffer Bokeh Blur)
 * + Selective Bloom + Cinematic Vignette + Subtle Film Grain Pipeline.
 *
 * - Uses hardware DepthTexture attached to sceneRT (ZERO extra geometry passes!).
 * - Tight near focus distance (objects very close stay sharp/lightly blurred;
 *   everything behind smoothly melts into creamy 12-tap golden-angle DSLR bokeh).
 * - Synchronized with 3-phase page transitions:
 *     Page visible -> smooth DSLR bokeh blur behind the page
 *     Page fading out -> blur racks smoothly to 0 (crystal clear!)
 *     Camera walking -> 0 blur (skipped completely for max FPS!)
 *     Camera arrives -> DSLR bokeh racks back in as next page fades in!
 * - Affects ONLY the WebGL 3D canvas (HTML/Washi pages stay 100% razor-sharp).
 */
export class CinematicPostPipeline {
  constructor(renderer, width, height) {
    this.renderer = renderer;
    this.width = Math.max(1, width);
    this.height = Math.max(1, height);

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
    this.sceneRT.depthTexture = new THREE.DepthTexture(this.width, this.height);
    this.sceneRT.depthTexture.type = THREE.UnsignedIntType;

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

    // Pass 2 (Half-Res): Tasteful uniform medium 12-Tap Golden-Angle circular blur
    // Softens low-poly background details into a dreamy painterly backdrop while keeping silhouettes clear!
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

    // Pass 3 (Composite): Blend crisp world + Cinema Filter Lab (Kuwahara, Pro-Mist Diffusion,
    // 35mm Halation, Organic Grain, Radial Edge RGB, Sepia Ink Outlines) + page blur + bloom
    this.compositeMat = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: this.sceneRT.texture },
        tDepth: { value: this.sceneRT.depthTexture },
        tDof: { value: this.dofRT.texture },
        tBloom: { value: this.bloomRT.texture },
        uTexel: { value: new THREE.Vector2(1 / this.width, 1 / this.height) },
        uTime: { value: 0 },
        uBloomStrength: { value: 0.32 },
        uVignette: { value: 0.24 },
        uFilmGrain: { value: 0.02 },
        uDofStrength: { value: 0.0 },
        uCameraNear: { value: 0.2 },
        uCameraFar: { value: 520.0 },
        uKuwahara: { value: 0.0 },
        uDiffusion: { value: 0.0 },
        uHalation: { value: 0.0 },
        uExtraGrain: { value: 0.0 },
        uChromatic: { value: 0.0 },
        uInkLines: { value: 0.0 },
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
        uniform sampler2D tDepth;
        uniform sampler2D tDof;
        uniform sampler2D tBloom;
        uniform vec2 uTexel;
        uniform float uTime;
        uniform float uBloomStrength;
        uniform float uVignette;
        uniform float uFilmGrain;
        uniform float uDofStrength;
        uniform float uCameraNear;
        uniform float uCameraFar;
        uniform float uKuwahara;
        uniform float uDiffusion;
        uniform float uHalation;
        uniform float uExtraGrain;
        uniform float uChromatic;
        uniform float uInkLines;
        varying vec2 vUv;

        float hash12(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }

        float getLinearDepth(vec2 uv) {
          float z = texture2D(tDepth, clamp(uv, vec2(0.002), vec2(0.998))).x * 2.0 - 1.0;
          return (2.0 * uCameraNear * uCameraFar) / max(0.0001, (uCameraFar + uCameraNear - z * (uCameraFar - uCameraNear)));
        }

        // Fast 4-quadrant 5x5 Painterly Kuwahara oil/watercolor brushstroke filter
        vec3 sampleKuwahara(vec2 uv) {
          vec3 m0 = vec3(0.0), s0 = vec3(0.0);
          vec3 m1 = vec3(0.0), s1 = vec3(0.0);
          vec3 m2 = vec3(0.0), s2 = vec3(0.0);
          vec3 m3 = vec3(0.0), s3 = vec3(0.0);
          vec2 stepUv = uTexel * 1.45;
          for (int j = -2; j <= 0; j++) {
            for (int i = -2; i <= 0; i++) {
              vec3 c0 = texture2D(tScene, uv + vec2(float(i), float(j)) * stepUv).rgb;
              m0 += c0; s0 += c0 * c0;
              vec3 c1 = texture2D(tScene, uv + vec2(float(i + 2), float(j)) * stepUv).rgb;
              m1 += c1; s1 += c1 * c1;
              vec3 c2 = texture2D(tScene, uv + vec2(float(i), float(j + 2)) * stepUv).rgb;
              m2 += c2; s2 += c2 * c2;
              vec3 c3 = texture2D(tScene, uv + vec2(float(i + 2), float(j + 2)) * stepUv).rgb;
              m3 += c3; s3 += c3 * c3;
            }
          }
          float invN = 1.0 / 9.0;
          m0 *= invN; s0 = abs(s0 * invN - m0 * m0);
          m1 *= invN; s1 = abs(s1 * invN - m1 * m1);
          m2 *= invN; s2 = abs(s2 * invN - m2 * m2);
          m3 *= invN; s3 = abs(s3 * invN - m3 * m3);

          float v0 = s0.r + s0.g + s0.b;
          float v1 = s1.r + s1.g + s1.b;
          float v2 = s2.r + s2.g + s2.b;
          float v3 = s3.r + s3.g + s3.b;

          vec3 best = m0;
          float minV = v0;
          if (v1 < minV) { minV = v1; best = m1; }
          if (v2 < minV) { minV = v2; best = m2; }
          if (v3 < minV) { best = m3; }
          return best;
        }

        void main() {
          vec3 sharpCol = texture2D(tScene, vUv).rgb;

          // 1. Optional Edge-Only Radial Chromatic Aberration (vintage anime camera lens RGB offset)
          if (uChromatic > 0.01) {
            vec2 fromCenter = vUv - 0.5;
            float edge = smoothstep(0.18, 0.78, length(fromCenter));
            vec2 shift = fromCenter * edge * uTexel * 3.4 * uChromatic;
            sharpCol.r = texture2D(tScene, clamp(vUv + shift, vec2(0.002), vec2(0.998))).r;
            sharpCol.b = texture2D(tScene, clamp(vUv - shift, vec2(0.002), vec2(0.998))).b;
          }

          // 2. Optional Painterly Kuwahara Brushstroke Filter (turns raw 3D into Ghibli gouache)
          if (uKuwahara > 0.01) {
            vec3 paintCol = sampleKuwahara(vUv);
            sharpCol = mix(sharpCol, paintCol, uKuwahara * 0.85);
          }

          vec3 col = sharpCol;

          // 3. Optional Always-On Black Pro-Mist Soft Lens Diffusion (melts CG harshness while keeping silhouettes!)
          if (uDiffusion > 0.01 && uDofStrength <= 0.35) {
            vec3 diffCol = texture2D(tDof, vUv).rgb;
            float lum = dot(col, vec3(0.2126, 0.7152, 0.0722));
            float diffMix = (0.16 + 0.14 * smoothstep(0.25, 0.95, lum)) * uDiffusion;
            col = mix(col, diffCol, diffMix);
          }

          // 4. Page-transition smooth variable-radius medium blur (0px -> 5.2px)
          if (uDofStrength > 0.002) {
            vec3 blurCol = texture2D(tDof, vUv).rgb;
            float mixAmt = smoothstep(0.0, 0.35, uDofStrength);
            col = mix(col, blurCol, mixAmt);
          }

          // 5. Optional Soft Sepia-Ink Depth Contour Outlines (2D anime illustration feel)
          if (uInkLines > 0.01) {
            float dC = getLinearDepth(vUv);
            if (dC < 180.0) {
              vec2 t = uTexel * 1.15;
              float dL = getLinearDepth(vUv - vec2(t.x, 0.0));
              float dR = getLinearDepth(vUv + vec2(t.x, 0.0));
              float dU = getLinearDepth(vUv + vec2(0.0, t.y));
              float dD = getLinearDepth(vUv - vec2(0.0, t.y));
              float grad = (abs(dR - dL) + abs(dU - dD)) / max(1.0, dC * 0.16);
              float ink = smoothstep(0.55, 1.45, grad) * (1.0 - smoothstep(95.0, 175.0, dC));
              col = mix(col, vec3(0.15, 0.11, 0.09), ink * 0.34 * uInkLines);
            }
          }

          // 6. Additive warm half-res selective bloom + optional 35mm Anime Film Halation
          if (uBloomStrength > 0.005 || uHalation > 0.01) {
            vec3 bloom = texture2D(tBloom, vUv).rgb;
            if (uBloomStrength > 0.005) {
              col += bloom * vec3(1.06, 0.98, 0.90) * uBloomStrength;
            }
            if (uHalation > 0.01) {
              // Warm rosy-amber 35mm Kodak film halation bleeding softly around sunlit edges
              col += bloom * vec3(1.25, 0.74, 0.54) * (0.42 * uHalation);
            }
          }

          // 7. Gentle cinematic edge vignette
          vec2 d = (vUv - 0.5) * vec2(1.18, 1.0);
          float vig = 1.0 - smoothstep(0.42, 0.98, dot(d, d)) * uVignette;
          col *= vig;

          // 8. Organic 35mm Film Grain + subtle watercolor paper tooth
          float totalGrain = uFilmGrain + uExtraGrain * 0.055;
          if (totalGrain > 0.001) {
            float lum = dot(col, vec3(0.299, 0.587, 0.114));
            float shadowWeight = mix(1.35, 0.45, smoothstep(0.15, 0.85, lum));
            float g = (hash12(vUv * 920.0 + fract(uTime * 13.7)) - 0.5) * totalGrain * shadowWeight;
            // Subtle static watercolor paper weave when Film Grain FX is enabled
            float paper = (hash12(floor(vUv * 520.0)) - 0.5) * (0.018 * uExtraGrain);
            col += g + paper;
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
      timeSec = 0,
      preset,
      motionRegression = 0,
      dofStrength = 0,
      reducedMotion = false,
      fx = null,
    } = {}
  ) {
    const settleFactor = 1.0 - motionRegression * 0.72;
    const bloom = (preset?.bloomStrength || 0) * settleFactor;
    const vignette = preset?.vignette || 0;
    const grain = reducedMotion ? 0 : (preset?.filmGrain || 0) * settleFactor;

    const kuwahara = fx?.kuwahara ? 1.0 : 0.0;
    const diffusion = fx?.diffusion ? 1.0 : 0.0;
    const halation = fx?.halation ? 1.0 : 0.0;
    const extraGrain = fx?.grain ? 1.0 : 0.0;
    const chromatic = fx?.chromatic ? 1.0 : 0.0;
    const inkLines = fx?.inkLines ? 1.0 : 0.0;

    // 1. Render 3D scene + hardware DepthTexture in 1 pass
    this.renderer.setRenderTarget(this.sceneRT);
    this.renderer.render(scene, camera);

    // 2. Half-res blur pass (runs for page blur OR always-on Black Pro-Mist lens diffusion!)
    if (dofStrength > 0.002 || diffusion > 0.01) {
      const maxRad = preset?.id === 'low' ? 4.0 : 5.2;
      const effRad = Math.max(maxRad * dofStrength, diffusion > 0.01 ? 3.8 : 0.0);
      this.dofMat.uniforms.uBlurRadius.value = effRad;
      this.renderer.setRenderTarget(this.dofRT);
      this.renderer.render(this.dofScene, this.fsCamera);
    }

    // 3. Half-res selective bloom / halation pass
    if (bloom > 0.01 || halation > 0.01) {
      this.renderer.setRenderTarget(this.bloomRT);
      this.renderer.render(this.bloomScene, this.fsCamera);
    }

    // 4. Final composite to screen
    this.compositeMat.uniforms.uTime.value = timeSec;
    this.compositeMat.uniforms.uBloomStrength.value = bloom;
    this.compositeMat.uniforms.uVignette.value = vignette;
    this.compositeMat.uniforms.uFilmGrain.value = grain;
    this.compositeMat.uniforms.uDofStrength.value = dofStrength;
    this.compositeMat.uniforms.uCameraNear.value = camera.near;
    this.compositeMat.uniforms.uCameraFar.value = camera.far;
    this.compositeMat.uniforms.uKuwahara.value = kuwahara;
    this.compositeMat.uniforms.uDiffusion.value = diffusion;
    this.compositeMat.uniforms.uHalation.value = halation;
    this.compositeMat.uniforms.uExtraGrain.value = extraGrain;
    this.compositeMat.uniforms.uChromatic.value = chromatic;
    this.compositeMat.uniforms.uInkLines.value = inkLines;

    this.renderer.setRenderTarget(null);
    this.renderer.render(this.compositeScene, this.fsCamera);
  }

  dispose() {
    this.sceneRT?.depthTexture?.dispose();
    this.sceneRT?.dispose();
    this.bloomRT?.dispose();
    this.dofRT?.dispose();
    this.fsGeo?.dispose();
    this.bloomMat?.dispose();
    this.dofMat?.dispose();
    this.compositeMat?.dispose();
  }
}
