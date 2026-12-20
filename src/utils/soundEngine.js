/**
 * Lightweight zero-dependency Web Audio API tactile sound engine
 * for Genesis 1.0 Shogunate 3D UI:
 *  - Soft bamboo/paper micro-tick on mouse movement across UI & dot-grid
 *  - Crisp koto/woodblock hover & click feedback
 *  - Gentle wind-chime whoosh on 3D station transition
 */
class ShogunateSoundEngine {
  constructor() {
    this.ctx = null;
    this.enabled = true;
    this.lastMoveTime = 0;
    this.lastMoveX = 0;
    this.lastMoveY = 0;
    this.lastHoverTime = 0;
    this._unlocked = false;

    const unlock = () => {
      this._ensureContext();
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      this._unlocked = true;
    };
    window.addEventListener('pointerdown', unlock, { once: true, passive: true });
    window.addEventListener('keydown', unlock, { once: true, passive: true });
    window.addEventListener('wheel', unlock, { once: true, passive: true });
  }

  _ensureContext() {
    if (!this.ctx && typeof AudioContext !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    return this.ctx;
  }

  setEnabled(flag) {
    this.enabled = !!flag;
    if (this.enabled) {
      this._ensureContext();
      this.ctx?.resume?.().catch(() => {});
      this.playClick();
    }
  }

  toggle() {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  /** Soft subtle tick as mouse glides across the scene / dotted UI */
  playMoveTick(clientX, clientY) {
    if (!this.enabled || !this._unlocked) return;
    const now = performance.now();
    const dist = Math.hypot(clientX - this.lastMoveX, clientY - this.lastMoveY);
    if (now - this.lastMoveTime < 72 || dist < 38) return;
    this.lastMoveTime = now;
    this.lastMoveX = clientX;
    this.lastMoveY = clientY;

    const ctx = this._ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const t = ctx.currentTime;
    // Map cursor X to a gentle Japanese pentatonic register (D5–A6)
    const pentatonic = [587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
    const ratio = Math.max(0, Math.min(0.999, clientX / Math.max(1, window.innerWidth)));
    const freq = pentatonic[Math.floor(ratio * pentatonic.length)];

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    osc.frequency.exponentialRampToValueAtTime(freq * 0.88, t + 0.032);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.014, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.034);

    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.036);
  }

  /** Crisp wooden/koto harmonic tap on button/card hover */
  playHover() {
    if (!this.enabled || !this._unlocked) return;
    const now = performance.now();
    if (now - this.lastHoverTime < 55) return;
    this.lastHoverTime = now;

    const ctx = this._ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(740, t);
    osc.frequency.exponentialRampToValueAtTime(980, t + 0.045);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.032, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.055);

    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.06);
  }

  /** Tactile click (soft Japanese woodblock) */
  playClick() {
    if (!this.enabled) return;
    const ctx = this._ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(420, t);
    osc.frequency.exponentialRampToValueAtTime(210, t + 0.055);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.065, t + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.065);

    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.07);
  }

  /** Soft breeze + chime when stepping 1 page forward/backward */
  playStep(direction = 1) {
    if (!this.enabled) return;
    const ctx = this._ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const t = ctx.currentTime;
    const base = direction > 0 ? 523.25 : 440.0;
    const target = direction > 0 ? 659.25 : 349.23;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, t);
    osc.frequency.exponentialRampToValueAtTime(target, t + 0.14);

    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(0.035, t + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.19);

    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.2);
  }
}

export const soundEngine = new ShogunateSoundEngine();
