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

    // Pass 2 (Half-Res): Creamy 12-Tap Golden-Angle DSLR Bokeh Blur (only runs when dofStrength > 0.01)
    this.dofMat = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: this.sceneRT.texture },
        tDepth: { value: this.sceneRT.depthTexture },
        uTexel: { value: new THREE.Vector2(1 / this.width, 1 / this.height) },
        uCameraNear: { value: 0.2 },
        uCameraFar: { value: 520.0 },
        uFocusNear: { value: 7.5 },
        uFocusFar: { value: 18.0 },
        uBlurRadius: { value: 7.5 },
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
        uniform vec2 uTexel;
        uniform float uCameraNear;
        uniform float uCameraFar;
        uniform float uFocusNear;
        uniform float uFocusFar;
        uniform float uBlurRadius;
        varying vec2 vUv;

        float getLinearDepth(vec2 uv) {
          float z = texture2D(tDepth, uv).x * 2.0 - 1.0;
          return (2.0 * uCameraNear * uCameraFar) / max(0.0001, (uCameraFar + uCameraNear - z * (uCameraFar - uCameraNear)));
        }

        void main() {
          float centerDepth = getLinearDepth(vUv);
          float centerCoc = smoothstep(uFocusNear, uFocusFar, centerDepth);
          float rad = uBlurRadius * (0.25 + centerCoc * 0.75);

          // 12-tap Golden-Angle Poisson disc for creamy circular DSLR bokeh
          const float GOLDEN_ANGLE = 2.39996323;
          vec3 acc = texture2D(tScene, vUv).rgb * 0.14;
          float totalW = 0.14;

          for (int i = 1; i <= 12; i++) {
            float fi = float(i);
            float r = sqrt(fi / 12.0) * rad;
            float ang = fi * GOLDEN_ANGLE;
            vec2 offset = vec2(cos(ang), sin(ang)) * uTexel * r;
            vec2 suv = clamp(vUv + offset, vec2(0.002), vec2(0.998));

            float sDepth = getLinearDepth(suv);
            float sCoc = smoothstep(uFocusNear, uFocusFar, sDepth);
            // Foreground protection: keep sharp close objects from bleeding heavily into far bokeh
            float w = mix(0.28, 1.0, sCoc);
            acc += texture2D(tScene, suv).rgb * w;
            totalW += w;
          }

          gl_FragColor = vec4(acc / max(0.001, totalW), centerCoc);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });
    this.dofScene = new THREE.Scene();
    this.dofScene.add(new THREE.Mesh(this.fsGeo, this.dofMat));

    // Pass 3 (Composite): Blend crisp foreground + creamy DSLR distance bokeh + bloom + vignette + grain
    this.compositeMat = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: this.sceneRT.texture },
        tDepth: { value: this.sceneRT.depthTexture },
        tDof: { value: this.dofRT.texture },
        tBloom: { value: this.bloomRT.texture },
        uTime: { value: 0 },
        uBloomStrength: { value: 0.32 },
        uVignette: { value: 0.24 },
        uFilmGrain: { value: 0.02 },
        uDofStrength: { value: 0.0 },
        uCameraNear: { value: 0.2 },
        uCameraFar: { value: 520.0 },
        uFocusNear: { value: 7.5 },
        uFocusFar: { value: 18.0 },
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
        uniform float uTime;
        uniform float uBloomStrength;
        uniform float uVignette;
        uniform float uFilmGrain;
        uniform float uDofStrength;
        uniform float uCameraNear;
        uniform float uCameraFar;
        uniform float uFocusNear;
        uniform float uFocusFar;
        varying vec2 vUv;

        float hash12(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }

        float getLinearDepth(vec2 uv) {
          float z = texture2D(tDepth, uv).x * 2.0 - 1.0;
          return (2.0 * uCameraNear * uCameraFar) / max(0.0001, (uCameraFar + uCameraNear - z * (uCameraFar - uCameraNear)));
        }

        void main() {
          vec3 sharpCol = texture2D(tScene, vUv).rgb;
          vec3 col = sharpCol;

          // Real DSLR distance bokeh: very close foreground stays sharper, everything behind melts into bokeh!
          if (uDofStrength > 0.005) {
            float linD = getLinearDepth(vUv);
            // Keep very close objects (< 7.5m) lightly blurred/sharp; ramp smoothly to full bokeh by 18m
            float distCoc = smoothstep(uFocusNear, uFocusFar, linD);
            vec4 dofSample = texture2D(tDof, vUv);
            float mixAmt = clamp(max(distCoc, dofSample.a * 0.45) * uDofStrength, 0.0, 1.0);
            col = mix(sharpCol, dofSample.rgb, mixAmt);
          }

          // Additive warm half-res selective bloom
          if (uBloomStrength > 0.005) {
            vec3 bloom = texture2D(tBloom, vUv).rgb;
            col += bloom * vec3(1.06, 0.98, 0.90) * uBloomStrength;
          }

          // Gentle cinematic edge vignette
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
    const hw = Math.max(2, Math.floor(pw * 0.5));
    const hh = Math.max(2, Math.floor(ph * 0.5));
    this.bloomRT.setSize(hw, hh);
    this.dofRT.setSize(hw, hh);
    this.bloomMat.uniforms.uTexel.value.set(1 / pw, 1 / ph);
    this.dofMat.uniforms.uTexel.value.set(1 / pw, 1 / ph);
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
    } = {}
  ) {
    const settleFactor = 1.0 - motionRegression * 0.72;
    const bloom = (preset?.bloomStrength || 0) * settleFactor;
    const vignette = preset?.vignette || 0;
    const grain = reducedMotion ? 0 : (preset?.filmGrain || 0) * settleFactor;

    // 1. Render 3D scene + hardware DepthTexture in 1 pass
    this.renderer.setRenderTarget(this.sceneRT);
    this.renderer.render(scene, camera);

    // 2. Half-res DSLR bokeh blur pass (skipped completely while camera is walking!)
    if (dofStrength > 0.01) {
      this.dofMat.uniforms.uCameraNear.value = camera.near;
      this.dofMat.uniforms.uCameraFar.value = camera.far;
      this.dofMat.uniforms.uBlurRadius.value = preset?.id === 'low' ? 5.5 : 8.5;
      this.renderer.setRenderTarget(this.dofRT);
      this.renderer.render(this.dofScene, this.fsCamera);
    }

    // 3. Half-res selective bloom pass
    if (bloom > 0.01) {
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
