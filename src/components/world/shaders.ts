export const washiSkyVertexShader = /* glsl */ `
  varying vec3 vWorldPosition;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPosition = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const washiSkyFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  uniform float uIsDark;
  uniform vec3 uSkyTop;
  uniform vec3 uSkyHorizon;
  uniform vec3 uInkMist;
  uniform vec3 uSunColor;
  uniform vec3 uGoldColor;

  varying vec3 vWorldPosition;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    float a = hash(i);
    float b = hash(i + vec2(1.0, 0.0));
    float c = hash(i + vec2(0.0, 1.0));
    float d = hash(i + vec2(1.0, 1.0));
    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  }

  void main() {
    vec3 dir = normalize(vWorldPosition);
    float h = clamp(dir.y, -0.2, 1.0);

    // Base warm Washi paper or Kyoto lacquer night sky gradient
    vec3 col = mix(uSkyHorizon, uSkyTop, smoothstep(-0.05, 0.65, h));

    // Distant Sumi-e ink mountain layers drifting gently
    float m1 = 0.06 + 0.09 * noise(vec2(dir.x * 2.4 + uScroll * 0.6, 1.2));
    float m2 = -0.02 + 0.07 * noise(vec2(dir.x * 3.8 - uScroll * 0.4 + 4.1, 3.7));
    float mountBack = smoothstep(m1 + 0.025, m1 - 0.015, dir.y);
    float mountFront = smoothstep(m2 + 0.018, m2 - 0.012, dir.y);

    col = mix(col, uInkMist, mountBack * (uIsDark > 0.5 ? 0.55 : 0.16));
    col = mix(col, uInkMist, mountFront * (uIsDark > 0.5 ? 0.78 : 0.24));

    // Iconic Vermilion Sun (Light Mode) / Golden Lantern Moon (Dark Mode)
    vec3 sunDir = normalize(vec3(0.18, 0.24, -1.0));
    float d = dot(dir, sunDir);
    float disc = smoothstep(0.972, 0.976, d);
    float halo = pow(max(0.0, d), 18.0);
    col = mix(col, uSunColor, disc * (uIsDark > 0.5 ? 0.85 : 0.92));
    col += mix(uSunColor, uGoldColor, 0.55) * halo * (uIsDark > 0.5 ? 0.36 : 0.22);

    // Subtle drifting mist veil along the horizon
    float mist = noise(vec2(dir.x * 4.0 + uTime * 0.03, dir.y * 5.0)) * smoothstep(0.32, -0.02, abs(dir.y - 0.04));
    col = mix(col, uSkyHorizon, mist * 0.28);

    gl_FragColor = vec4(col, 1.0);
  }
`;

export const sandVertexShader = /* glsl */ `
  varying vec3 vWorldPos;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

export const sandFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uScroll;
  uniform float uPulse;
  uniform vec3 uBase;
  uniform vec3 uLine;
  uniform vec3 uGold;
  uniform vec3 uFog;

  varying vec3 vWorldPos;

  void main() {
    vec2 p = vWorldPos.xz;

    // Karesansui Zen raked sand curves + concentric ripple around pavilion (0, -14)
    float distCenter = length(p - vec2(0.0, -14.0));
    float waveLinear = sin(p.x * 1.45 + sin(p.y * 0.14) * 1.8) * 0.5 + 0.5;
    float waveRings = sin(distCenter * 2.2 - uTime * 0.35 - uScroll * 4.0) * 0.5 + 0.5;

    float rakeMask = smoothstep(26.0, 10.0, distCenter);
    float pattern = mix(waveLinear, waveRings, rakeMask);

    // Delicate ink/shadow groove shading
    vec3 col = mix(uBase, uLine, smoothstep(0.45, 0.92, pattern) * 0.26);

    // Kintsugi golden ripple triggered on click
    float ripple = exp(-abs(distCenter - (2.0 + uPulse * 24.0)) * 0.9) * uPulse;
    col = mix(col, uGold, ripple * 0.65);

    // Horizon mist fade
    float fogFactor = smoothstep(14.0, 82.0, length(p - vec2(0.0, 6.0)));
    col = mix(col, uFog, fogFactor);

    gl_FragColor = vec4(col, 1.0);
  }
`;
