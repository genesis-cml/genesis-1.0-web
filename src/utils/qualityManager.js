/**
 * Genesis 2.0 Adaptive Graphics & Performance Quality Manager
 *
 * Four quality profiles:
 *   - 'ultra-lite' : Pre-rendered 2.5D parallax environment (zero WebGL overhead)
 *   - 'low'        : Simplified geometry, baked lighting, reduced DPR, minimal FX
 *   - 'medium'     : Atmospheric fog, sunbeams, glowing lanterns, half-res selective bloom
 *   - 'high'       : Full cinematic lighting, bloom, subtle film grain, vignette & ambient motes
 *
 * Combines GPU detection, deviceMemory, hardwareConcurrency, network speed / actual asset
 * download throughput, reduced-motion preference, and real-time FPS/frame-time monitoring
 * with strict hysteresis and cooldowns to prevent quality oscillation.
 */

export const QUALITY_TIERS = ['ultra-lite', 'low', 'medium', 'high'];

export const QUALITY_PRESETS = {
  'ultra-lite': {
    id: 'ultra-lite',
    label: 'Ultra Lite (2.5D)',
    webgl: false,
    dprMin: 0.7,
    dprMax: 0.85,
    shadowSize: 0,
    petals: 0,
    sunbeams: false,
    postProcess: false,
    bloomStrength: 0,
    filmGrain: 0,
    vignette: 0,
    ambientDust: false,
    lanternGlows: false,
    foliageLodDist: 20,
    anisotropy: 1,
  },
  low: {
    id: 'low',
    label: 'Low',
    webgl: true,
    dprMin: 0.95,
    dprMax: 1.15,
    shadowSize: 1024,
    petals: 75,
    sunbeams: false,
    postProcess: false,
    bloomStrength: 0.14,
    filmGrain: 0,
    vignette: 0.12,
    ambientDust: false,
    lanternGlows: true,
    foliageLodDist: 24,
    anisotropy: 4,
  },
  medium: {
    id: 'medium',
    label: 'Medium',
    webgl: true,
    dprMin: 1.05,
    dprMax: 1.4,
    shadowSize: 2048,
    petals: 220,
    sunbeams: true,
    postProcess: true,
    bloomStrength: 0.24,
    filmGrain: 0,
    vignette: 0.22,
    ambientDust: true,
    lanternGlows: true,
    foliageLodDist: 42,
    anisotropy: 2,
  },
  high: {
    id: 'high',
    label: 'High / Ultra',
    webgl: true,
    dprMin: 1.0,
    dprMax: 1.5,
    shadowSize: 2048,
    petals: 360,
    sunbeams: true,
    postProcess: true,
    bloomStrength: 0.40,
    filmGrain: 0.028,
    vignette: 0.28,
    ambientDust: true,
    lanternGlows: true,
    foliageLodDist: 58,
    anisotropy: 4,
  },
};

const STORAGE_KEY = 'genesis_2_quality_mode';

function detectGpuInfo(gl) {
  let rendererStr = 'Unknown GPU';
  let vendorStr = '';
  try {
    const ext = gl?.getExtension?.('WEBGL_debug_renderer_info');
    if (ext) {
      rendererStr = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || rendererStr);
      vendorStr = String(gl.getParameter(ext.UNMASKED_VENDOR_WEBGL) || '');
    } else if (gl) {
      rendererStr = String(gl.getParameter(gl.RENDERER) || rendererStr);
    }
  } catch {
    // ignore privacy-masked WebGL info
  }

  const r = rendererStr.toLowerCase();
  const isSoftware =
    r.includes('swiftshader') ||
    r.includes('llvmpipe') ||
    r.includes('software') ||
    r.includes('microsoft basic render');
  const isDedicated =
    /(nvidia|geforce|rtx|gtx|radeon rx|radeon pro|rx \d{3,4}|apple m[1-4]|apple gpu)/i.test(rendererStr);
  const isWeakMobile =
    /(adreno \(tm\) [2345]\d\d|adreno \(tm\) 61[0-9]|mali-g5[12]|mali-t|powervr|vivante)/i.test(rendererStr);

  return { rendererStr, vendorStr, isSoftware, isDedicated, isWeakMobile };
}

export class QualityManager {
  constructor({ isMobile = false, gl = null } = {}) {
    this.isMobile = isMobile;
    this.gpu = detectGpuInfo(gl);
    this.deviceMemory = Number(navigator.deviceMemory || (isMobile ? 4 : 8));
    this.cores = Number(navigator.hardwareConcurrency || 4);
    this.reducedMotion = Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

    const conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    this.saveData = Boolean(conn?.saveData);
    this.effectiveNet = String(conn?.effectiveType || '4g');
    this.measuredMbps = null;

    // 'auto' or explicit tier id ('ultra-lite' | 'low' | 'medium' | 'high')
    let saved = 'auto';
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw === 'auto' || QUALITY_TIERS.includes(raw)) saved = raw;
    } catch {
      // ignore storage restrictions
    }
    this.mode = saved;

    // Choose initial tier using hardware + network signals
    this.tier = this.mode === 'auto' ? this._scoreInitialTier() : this.mode;
    this.listeners = new Set();

    // Rolling real-time FPS & frame-time monitor with hysteresis
    this.emaFrameMs = 16.7;
    this.slowAccumSec = 0;
    this.fastAccumSec = 0;
    this.lastSwitchTs = performance.now();
    this.downgradeCooldownMs = 8000;
    this.upgradeCooldownMs = 12000;
    this.framesRecorded = 0;

    // Movement-based regression state (0 = settled/full quality, 1 = rapid scroll/camera motion)
    this.motionRegression = 0;

    // Listen for live reduced-motion changes
    try {
      window.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', (e) => {
        this.reducedMotion = e.matches;
        this._emit();
      });
    } catch {
      // ignore older browsers
    }
  }

  _scoreInitialTier() {
    if (!this.gpu || this.saveData) return 'low';
    if (this.effectiveNet === 'slow-2g' || this.effectiveNet === '2g') return 'low';
    if (this.gpu.isWeakMobile || this.deviceMemory <= 2) return 'low';

    // Software renderer (e.g. headless CI or broken GPU driver): start at low/medium without stalling
    if (this.gpu.isSoftware) return this.isMobile ? 'low' : 'medium';

    if (this.isMobile) {
      if (this.deviceMemory >= 6 && this.cores >= 6 && !this.gpu.isWeakMobile) {
        return 'medium';
      }
      return 'low';
    }

    if (this.gpu.isDedicated && this.deviceMemory >= 4 && this.cores >= 4) {
      return 'high';
    }
    if (this.deviceMemory >= 4 && this.cores >= 4) {
      return 'medium';
    }
    return 'low';
  }

  getPreset() {
    return QUALITY_PRESETS[this.tier] || QUALITY_PRESETS.medium;
  }

  onChange(cb) {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  _emit() {
    const payload = this.getStatus();
    for (const cb of this.listeners) {
      try {
        cb(payload);
      } catch {
        // ignore listener errors
      }
    }
  }

  setMode(mode) {
    if (mode !== 'auto' && !QUALITY_TIERS.includes(mode)) return;
    this.mode = mode;
    try {
      localStorage.setItem(STORAGE_KEY, mode);
    } catch {
      // ignore
    }
    const nextTier = mode === 'auto' ? this._scoreInitialTier() : mode;
    this.slowAccumSec = 0;
    this.fastAccumSec = 0;
    this.lastSwitchTs = performance.now();
    if (nextTier !== this.tier) {
      this.tier = nextTier;
    }
    this._emit();
  }

  forceFallbackUltraLite(reason = 'webgl-unavailable') {
    this.tier = 'ultra-lite';
    this.fallbackReason = reason;
    this._emit();
  }

  /** Record actual GLB download throughput to factor real network speed into auto tier */
  recordAssetTransfer(bytes, durationMs) {
    if (!bytes || durationMs <= 0) return;
    this.measuredMbps = Number(((bytes * 8) / (durationMs * 1000)).toFixed(2));
    if (this.mode === 'auto' && this.measuredMbps < 1.2 && this.tier === 'high') {
      this.tier = 'medium';
      this._emit();
    }
  }

  /** Update movement regression smoothly based on camera speed */
  updateMotionRegression(cameraSpeed, dt) {
    // High speed during rapid scroll -> smoothly regress expensive post-FX, then restore cleanly when settled
    const target = Math.min(1, Math.max(0, (cameraSpeed - 0.35) / 4.0));
    const rate = target > this.motionRegression ? 9.0 : 2.6; // quick drop during motion, silky restore on settle
    this.motionRegression += (target - this.motionRegression) * (1 - Math.exp(-rate * dt));
    return this.motionRegression;
  }

  /** Feed real-time frame delta (in ms) for hysteresis-protected dynamic quality scaling */
  recordFrame(dtMs, dtSec) {
    if (this.tier === 'ultra-lite') return;
    if (dtMs <= 0 || dtMs > 250) return;

    this.framesRecorded++;
    this.emaFrameMs = this.emaFrameMs * 0.92 + dtMs * 0.08;

    // Wait for initial shader/load warmup before auto-scaling
    if (this.mode !== 'auto' || this.framesRecorded < 45) return;

    const now = performance.now();
    const tierIdx = QUALITY_TIERS.indexOf(this.tier);

    // Target 60 FPS (<= 22ms) on desktop/high, >= 30 FPS (<= 36ms) on mobile/low.
    // NEVER auto-downgrade into 'ultra-lite' (static 2D poster disables 3D camera movement!);
    // auto-scaling stays in real 3D (high -> medium -> low), reserving Ultra Lite for no-WebGL or manual toggle.
    const downgradeMs =
      this.tier === 'high' ? 23.0 :
      this.tier === 'medium' ? (this.isMobile ? 35.0 : 28.0) :
      9999;

    const upgradeMs =
      this.tier === 'low' ? 16.5 :
      this.tier === 'medium' ? 15.8 :
      0;

    if (this.emaFrameMs > downgradeMs && tierIdx > 1) {
      this.slowAccumSec += dtSec;
      this.fastAccumSec = 0;
      const requiredSec = 3.2;
      if (this.slowAccumSec >= requiredSec && now - this.lastSwitchTs >= this.downgradeCooldownMs) {
        this.tier = QUALITY_TIERS[tierIdx - 1];
        this.lastSwitchTs = now;
        this.slowAccumSec = 0;
        this._emit();
      }
    } else if (upgradeMs > 0 && this.emaFrameMs < upgradeMs && tierIdx < QUALITY_TIERS.length - 1) {
      // Never auto-upgrade software renderers or weak mobile GPUs to High
      if (this.gpu.isSoftware || (this.isMobile && tierIdx >= 2)) return;
      this.fastAccumSec += dtSec;
      this.slowAccumSec = Math.max(0, this.slowAccumSec - dtSec);
      if (this.fastAccumSec >= 7.0 && now - this.lastSwitchTs >= this.upgradeCooldownMs) {
        this.tier = QUALITY_TIERS[tierIdx + 1];
        this.lastSwitchTs = now;
        this.fastAccumSec = 0;
        this._emit();
      }
    } else {
      this.slowAccumSec = Math.max(0, this.slowAccumSec - dtSec * 0.5);
      this.fastAccumSec = Math.max(0, this.fastAccumSec - dtSec * 0.5);
    }
  }

  getStatus() {
    const fps = this.tier === 'ultra-lite' ? 60 : Math.round(1000 / Math.max(1, this.emaFrameMs));
    return {
      mode: this.mode,
      tier: this.tier,
      preset: this.getPreset(),
      fps,
      avgMs: Number(this.emaFrameMs.toFixed(1)),
      gpu: this.gpu.rendererStr,
      deviceMemory: this.deviceMemory,
      cores: this.cores,
      effectiveNet: this.effectiveNet,
      measuredMbps: this.measuredMbps,
      reducedMotion: this.reducedMotion,
      motionRegression: Number(this.motionRegression.toFixed(2)),
    };
  }
}
