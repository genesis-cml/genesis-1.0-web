/**
 * Japanese Koto / Shamisen Plucked-String Web Audio Synthesizer
 * for Genesis 1.0 Shogunate 3D Website.
 *
 * - Plays a clearly audible plucked Japanese string note (Hirajoshi pentatonic scale)
 *   every ~95px of mouse movement distance (smooth glissando on fast sweeps).
 * - Multi-partial plucked string synthesis (fundamental + harmonics + plectrum attack
 *   transient + warm woody resonant low-pass decay + subtle koto pitch snap).
 * - Master DynamicsCompressor prevents clipping during rapid mouse sweeps.
 * - Gracefully handles browser autoplay policy with automatic unlock + status callback.
 */

// Japanese Hirajoshi pentatonic scale across 2 octaves (D4 -> Bb5)
const HIRAJOSHI_SCALE = [
  293.66, // D4
  329.63, // E4
  349.23, // F4
  440.00, // A4
  466.16, // Bb4
  587.33, // D5
  659.25, // E5
  698.46, // F5
  880.00, // A5
  932.33, // Bb5
];

class ShogunateSoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    const savedMute = typeof localStorage !== 'undefined' ? localStorage.getItem('genesis_sfx_enabled') : null;
    this.enabled = savedMute !== null ? savedMute === 'true' : true;
    this._unlocked = false;
    this._unlockListeners = new Set();

    // Distance-based mouse pluck tracking
    this.lastMoveX = null;
    this.lastMoveY = null;
    this.moveAccum = 0;
    this.lastPluckTime = 0;
    this.lastHoverTime = 0;
    this.lastNoteIdx = -1;
    this.stepDistancePx = 95;

    const tryUnlock = () => {
      this._ensureContext();
      if (!this.ctx) return;
      if (this.ctx.state === 'running') {
        this._markUnlocked();
        return;
      }
      this.ctx
        .resume()
        .then(() => {
          if (this.ctx && this.ctx.state === 'running') {
            this._markUnlocked();
          }
        })
        .catch(() => {});
    };

    window.addEventListener('pointerdown', tryUnlock, { passive: true });
    window.addEventListener('mousedown', tryUnlock, { passive: true });
    window.addEventListener('touchstart', tryUnlock, { passive: true });
    window.addEventListener('keydown', tryUnlock, { passive: true });
    window.addEventListener('wheel', tryUnlock, { passive: true });
  }

  _markUnlocked() {
    if (this._unlocked) return;
    this._unlocked = true;
    this._startAmbientChimes();
    for (const cb of this._unlockListeners) {
      try {
        cb(true);
      } catch {
        // ignore listener errors
      }
    }
  }

  /** Delicate procedural Japanese Furin (glass/wood temple wind chime) ambient soundscape (zero MP3s!) */
  _startAmbientChimes() {
    if (this._chimeTimer || !this.enabled) return;
    const scheduleNext = () => {
      const delayMs = 3800 + Math.random() * 5200;
      this._chimeTimer = setTimeout(() => {
        if (this.enabled && this.isUnlocked() && !document.hidden) {
          this._playWindChime();
        }
        scheduleNext();
      }, delayMs);
    };
    scheduleNext();
  }

  _playWindChime() {
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;
    const chimeNotes = [1174.66, 1318.51, 1396.91, 1760.0, 2093.0]; // high Hirajoshi bell harmonics
    const freq = chimeNotes[Math.floor(Math.random() * chimeNotes.length)];
    const osc = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc2.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    osc2.frequency.setValueAtTime(freq * 2.01, t);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.028, t + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 2.4);
    osc.connect(gain);
    osc2.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc2.start(t);
    osc.stop(t + 2.45);
    osc2.stop(t + 2.45);
  }

  onUnlock(cb) {
    this._unlockListeners.add(cb);
    if (this._unlocked) cb(true);
    return () => this._unlockListeners.delete(cb);
  }

  isUnlocked() {
    return this._unlocked && this.ctx?.state === 'running';
  }

  _ensureContext() {
    if (!this.ctx && typeof AudioContext !== 'undefined') {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();

      // Master compressor + output gain for warm, clean, audible plucked strings
      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-16, this.ctx.currentTime);
      comp.knee.setValueAtTime(18, this.ctx.currentTime);
      comp.ratio.setValueAtTime(4, this.ctx.currentTime);
      comp.attack.setValueAtTime(0.003, this.ctx.currentTime);
      comp.release.setValueAtTime(0.14, this.ctx.currentTime);

      const masterGain = this.ctx.createGain();
      masterGain.gain.setValueAtTime(0.95, this.ctx.currentTime);

      comp.connect(masterGain).connect(this.ctx.destination);
      this.master = comp;

      // Short white-noise buffer for the koto plectrum (tsume) pluck transient
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * 0.025);
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.004));
      }
      this.noiseBuffer = buf;
    }
    if (this.ctx && this.ctx.state === 'running' && !this._unlocked) {
      this._markUnlocked();
    }
    return this.ctx;
  }

  setEnabled(flag) {
    this.enabled = !!flag;
    try {
      localStorage.setItem('genesis_sfx_enabled', String(this.enabled));
    } catch {
      // ignore storage errors
    }
    if (this.enabled) {
      this._ensureContext();
      if (this.ctx?.state === 'suspended') {
        this.ctx
          .resume()
          .then(() => {
            this._markUnlocked();
            this._pluckString(587.33, 0.16, 0.42);
          })
          .catch(() => {});
      } else {
        this._markUnlocked();
        this._pluckString(587.33, 0.16, 0.42);
      }
    }
  }

  toggle() {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  /**
   * Synthesize a single plucked Japanese Koto / Shamisen string note.
   * @param {number} freq - Fundamental frequency in Hz
   * @param {number} volume - Peak gain (0.0 - 0.35)
   * @param {number} duration - Decay time in seconds
   */
  _pluckString(freq, volume = 0.16, duration = 0.42) {
    const ctx = this._ensureContext();
    if (!ctx || !this.master || ctx.state !== 'running') return;

    const t = ctx.currentTime;

    // Woody resonant low-pass filter (bright attack -> warm hollow koto body)
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(Math.min(5200, freq * 7.5), t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.6), t + duration * 0.72);
    filter.Q.setValueAtTime(2.4, t);

    // Master envelope for this voice
    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, t);
    env.gain.linearRampToValueAtTime(volume, t + 0.005);
    env.gain.exponentialRampToValueAtTime(volume * 0.34, t + duration * 0.32);
    env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

    filter.connect(env).connect(this.master);

    // Fundamental string (triangle gives rich odd harmonics like silk/nylon koto strings)
    const osc1 = ctx.createOscillator();
    osc1.type = 'triangle';
    // Subtle koto pitch-snap on attack (+1.4% settling to exact pitch)
    osc1.frequency.setValueAtTime(freq * 1.014, t);
    osc1.frequency.exponentialRampToValueAtTime(freq, t + 0.028);

    // 2nd harmonic (octave shimmer, decays faster)
    const osc2 = ctx.createOscillator();
    osc2.type = 'sine';
    osc2.frequency.setValueAtTime(freq * 2.0, t);
    const osc2Gain = ctx.createGain();
    osc2Gain.gain.setValueAtTime(0.42, t);
    osc2Gain.gain.exponentialRampToValueAtTime(0.01, t + duration * 0.55);

    // 3rd harmonic (delicate metallic shamisen overtone)
    const osc3 = ctx.createOscillator();
    osc3.type = 'sine';
    osc3.frequency.setValueAtTime(freq * 3.01, t);
    const osc3Gain = ctx.createGain();
    osc3Gain.gain.setValueAtTime(0.16, t);
    osc3Gain.gain.exponentialRampToValueAtTime(0.001, t + duration * 0.25);

    osc1.connect(filter);
    osc2.connect(osc2Gain).connect(filter);
    osc3.connect(osc3Gain).connect(filter);

    // Crisp plectrum (tsume) pluck transient
    if (this.noiseBuffer) {
      const noise = ctx.createBufferSource();
      noise.buffer = this.noiseBuffer;
      const nBand = ctx.createBiquadFilter();
      nBand.type = 'bandpass';
      nBand.frequency.setValueAtTime(Math.min(4200, freq * 3.8), t);
      nBand.Q.setValueAtTime(1.6, t);
      const nGain = ctx.createGain();
      nGain.gain.setValueAtTime(volume * 0.65, t);
      nGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.024);
      noise.connect(nBand).connect(nGain).connect(this.master);
      noise.start(t);
    }

    osc1.start(t);
    osc2.start(t);
    osc3.start(t);

    const stopAt = t + duration + 0.02;
    osc1.stop(stopAt);
    osc2.stop(stopAt);
    osc3.stop(stopAt);
  }

  /**
   * Distance-based Japanese string note as the mouse moves across the screen/UI.
   * Plays one plucked Hirajoshi note every ~95px of pointer travel.
   */
  playMoveTick(clientX, clientY) {
    if (!this.enabled) return;

    if (this.lastMoveX === null || this.lastMoveY === null) {
      this.lastMoveX = clientX;
      this.lastMoveY = clientY;
      return;
    }

    const dx = clientX - this.lastMoveX;
    const dy = clientY - this.lastMoveY;
    const step = Math.hypot(dx, dy);
    this.lastMoveX = clientX;
    this.lastMoveY = clientY;

    // Ignore huge jumps (e.g. window re-entry)
    if (step > 360) return;

    this.moveAccum += step;
    if (this.moveAccum < this.stepDistancePx) return;

    const now = performance.now();
    if (now - this.lastPluckTime < 72) {
      // Keep capped remainder so fast sweeps feel like a musical arpeggio
      this.moveAccum = this.stepDistancePx * 0.5;
      return;
    }

    this.moveAccum = 0;
    this.lastPluckTime = now;

    if (!this.isUnlocked()) return;

    // Map cursor X across the Hirajoshi scale, avoiding repeating the exact same note
    const ratio = Math.max(0, Math.min(0.999, clientX / Math.max(1, window.innerWidth)));
    let idx = Math.floor(ratio * HIRAJOSHI_SCALE.length);
    if (idx === this.lastNoteIdx) {
      idx = (idx + (dx >= 0 ? 1 : HIRAJOSHI_SCALE.length - 1)) % HIRAJOSHI_SCALE.length;
    }
    this.lastNoteIdx = idx;

    // Subtle vertical expression: higher Y = slightly brighter/longer resonance
    const yNorm = 1 - Math.max(0, Math.min(1, clientY / Math.max(1, window.innerHeight)));
    const vol = 0.14 + yNorm * 0.05;
    const dur = 0.34 + yNorm * 0.12;
    this._pluckString(HIRAJOSHI_SCALE[idx], vol, dur);
  }

  /** Delicate high koto harmonic on button/card hover */
  playHover() {
    if (!this.enabled || !this.isUnlocked()) return;
    const now = performance.now();
    if (now - this.lastHoverTime < 85) return;
    this.lastHoverTime = now;

    const notes = [587.33, 659.25, 880.0];
    const freq = notes[Math.floor(Math.random() * notes.length)];
    this._pluckString(freq, 0.11, 0.28);
  }

  /** Soft brushed washi paper & wooden roller sound when a 3D scroll unfurls */
  playScrollUnfurl() {
    if (!this.enabled || !this.isUnlocked()) return;
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;
    const dur = 0.52;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      const env = Math.sin((i / data.length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * env * 0.35;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1400, t);
    bp.frequency.exponentialRampToValueAtTime(820, t + dur);
    bp.Q.setValueAtTime(1.6, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    src.connect(bp).connect(g).connect(this.master);
    src.start(t);
  }

  /** Warm low sliding cedar-door sound when Station 06 Shogun's Keep doors part */
  playCastleDoor() {
    if (!this.enabled || !this.isUnlocked()) return;
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(118, t);
    osc.frequency.exponentialRampToValueAtTime(74, t + 0.45);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.001, t);
    g.gain.linearRampToValueAtTime(0.09, t + 0.06);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    osc.connect(g).connect(this.master);
    osc.start(t);
    osc.stop(t + 0.5);
  }

  /** Restrained ceremonial Japanese temple bell chime upon reaching ₹60,000! */
  playJackpotBell() {
    if (!this.enabled || !this.isUnlocked()) return;
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;
    [587.33, 880.0, 1174.66].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.07);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t + i * 0.07);
      g.gain.linearRampToValueAtTime(0.075 / (i + 1), t + i * 0.07 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.07 + 1.8);
      osc.connect(g).connect(this.master);
      osc.start(t + i * 0.07);
      osc.stop(t + i * 0.07 + 1.85);
    });
  }

  /** Crisp shamisen/koto accent pluck on click */
  playClick() {
    if (!this.enabled) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => {
        this._markUnlocked();
        this._pluckString(440.0, 0.18, 0.34);
      }).catch(() => {});
      return;
    }
    this._pluckString(440.0, 0.18, 0.34);
  }

  /** Graceful 2-note Japanese koto arpeggio when stepping 1 page forward/backward */
  playStep(direction = 1) {
    if (!this.enabled) return;
    const ctx = this._ensureContext();
    if (!ctx || ctx.state !== 'running') return;

    const pair = direction > 0 ? [349.23, 587.33] : [587.33, 349.23];
    this._pluckString(pair[0], 0.15, 0.45);
    setTimeout(() => {
      if (this.enabled && this.isUnlocked()) {
        this._pluckString(pair[1], 0.14, 0.52);
      }
    }, 85);
  }
}

export const soundEngine = new ShogunateSoundEngine();
