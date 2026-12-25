/**
 * Genesis 1.0 — Pure ASMR Wood, Paper & Breeze Foley Engine
 * (Zero external MP3s — 100% procedural Web Audio API, 0 KB download!)
 *
 * Sound palette (zero sharp piano/koto/keyboard/bell pings):
 *  - Whisper-low soothing garden breeze ambience bed
 *  - ASMR hollow cedar/bamboo wood hover & click taps for UI
 *  - ASMR heavy washi paper + wooden roller scroll unfurl
 *  - Smooth camera glide breeze between stations
 *  - Airy intro 3D scan wave
 *  - ₹60,000 completion chime (only when counter finishes — zero money-falling noise)
 *  - ASMR heavy cedar wood castle door opening at Registration
 */

class ShogunateSoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuffer = null;
    this.pinkNoiseBuffer = null;
    this.enabled = true; // Always enabled on PC & Mobile
    this._unlocked = false;
    this._unlockListeners = new Set();

    // Continuous garden ambience nodes
    this._ambienceNodes = null;
    this.lastHoverTime = 0;

    const tryUnlock = () => {
      const ctx = this._ensureContext();
      if (!ctx) return;
      if (ctx.state === 'running') {
        this._markUnlocked();
        return;
      }
      // Call resume() synchronously inside user-gesture handler for strict browser/mobile autoplay unlock
      try {
        const p = ctx.resume();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (this.ctx && this.ctx.state === 'running') {
              this._markUnlocked();
            }
          }).catch(() => {});
        }
      } catch {}
    };

    // Attempt immediate boot unlock (works when browser allows autoplay); capture-phase gesture listeners catch first tap/click everywhere
    this._ensureContext();
    ['pointerdown', 'mousedown', 'mouseup', 'click', 'touchstart', 'touchend', 'keydown'].forEach((ev) => {
      window.addEventListener(ev, tryUnlock, { capture: true, passive: true });
    });

    // Smoothly duck garden ambience when browser tab is hidden
    document.addEventListener('visibilitychange', () => {
      if (!this._ambienceNodes || !this.ctx) return;
      const t = this.ctx.currentTime;
      const targetGain = !document.hidden && this.enabled ? 0.0085 : 0.0001;
      this._ambienceNodes.bedGain.gain.cancelScheduledValues(t);
      this._ambienceNodes.bedGain.gain.setTargetAtTime(targetGain, t, 0.35);
    });
  }

  _markUnlocked() {
    if (this._unlocked) return;
    this._unlocked = true;
    if (this.enabled) {
      this._startGardenAmbience();
    }
    for (const cb of this._unlockListeners) {
      try {
        cb(true);
      } catch {
        // ignore listener errors
      }
    }
  }

  /** Whisper-low, soothing Sakura garden breeze bed (warm low-passed air, zero hiss, zero bells) */
  _startGardenAmbience() {
    if (this._ambienceNodes || !this.enabled || !this.ctx || !this.master || !this.pinkNoiseBuffer) return;
    const ctx = this.ctx;
    const t = ctx.currentTime;

    const bedGain = ctx.createGain();
    bedGain.gain.setValueAtTime(0.0001, t);
    bedGain.gain.linearRampToValueAtTime(document.hidden ? 0.0001 : 0.0085, t + 2.4);
    bedGain.connect(this.master);

    const srcLow = ctx.createBufferSource();
    srcLow.buffer = this.pinkNoiseBuffer;
    srcLow.loop = true;
    const bpLow = ctx.createBiquadFilter();
    bpLow.type = 'bandpass';
    bpLow.frequency.setValueAtTime(240, t);
    bpLow.Q.setValueAtTime(0.85, t);
    const lpCap = ctx.createBiquadFilter();
    lpCap.type = 'lowpass';
    lpCap.frequency.setValueAtTime(520, t);
    const lfoLow = ctx.createOscillator();
    lfoLow.type = 'sine';
    lfoLow.frequency.setValueAtTime(0.08, t);
    const lfoLowGain = ctx.createGain();
    lfoLowGain.gain.setValueAtTime(55, t);
    lfoLow.connect(lfoLowGain).connect(bpLow.frequency);

    srcLow.connect(bpLow).connect(lpCap).connect(bedGain);

    srcLow.start(t);
    lfoLow.start(t);

    this._ambienceNodes = { bedGain, srcLow, lfoLow };
  }

  _stopGardenAmbience() {
    if (!this._ambienceNodes || !this.ctx) return;
    const nodes = this._ambienceNodes;
    this._ambienceNodes = null;
    const t = this.ctx.currentTime;
    try {
      nodes.bedGain.gain.cancelScheduledValues(t);
      nodes.bedGain.gain.setTargetAtTime(0.0001, t, 0.2);
      setTimeout(() => {
        try {
          nodes.srcLow.stop();
          nodes.lfoLow.stop();
          nodes.bedGain.disconnect();
        } catch {}
      }, 900);
    } catch {}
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
      this.ctx.addEventListener?.('statechange', () => {
        if (this.ctx && this.ctx.state === 'running' && !this._unlocked) {
          this._markUnlocked();
        }
      });

      const comp = this.ctx.createDynamicsCompressor();
      comp.threshold.setValueAtTime(-16, this.ctx.currentTime);
      comp.knee.setValueAtTime(18, this.ctx.currentTime);
      comp.ratio.setValueAtTime(4, this.ctx.currentTime);
      comp.attack.setValueAtTime(0.004, this.ctx.currentTime);
      comp.release.setValueAtTime(0.16, this.ctx.currentTime);

      const masterGain = this.ctx.createGain();
      masterGain.gain.setValueAtTime(0.92, this.ctx.currentTime);

      comp.connect(masterGain).connect(this.ctx.destination);
      this.master = comp;

      // Short organic wood-grain impulse buffer
      const sr = this.ctx.sampleRate;
      const len = Math.floor(sr * 0.03);
      const buf = this.ctx.createBuffer(1, len, sr);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (sr * 0.0055));
      }
      this.noiseBuffer = buf;

      // 4-second seamless warm pink-noise buffer (Paul Kellet filter) for ASMR silk/paper/wood/breeze foley
      const pLen = Math.floor(sr * 4.0);
      const pBuf = this.ctx.createBuffer(1, pLen, sr);
      const pData = pBuf.getChannelData(0);
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < pLen; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        pData[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.11;
        b6 = white * 0.115926;
      }
      const fade = Math.floor(sr * 0.08);
      for (let i = 0; i < fade; i++) {
        const a = i / fade;
        pData[i] = pData[i] * a + pData[pLen - fade + i] * (1 - a);
      }
      this.pinkNoiseBuffer = pBuf;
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
            this._startGardenAmbience();
            this.playWoodTap(0.075, 175);
          })
          .catch(() => {});
      } else {
        this._markUnlocked();
        this._startGardenAmbience();
        this.playWoodTap(0.075, 175);
      }
    } else {
      this._stopGardenAmbience();
    }
  }

  toggle() {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  /**
   * ASMR Hollow Cedar/Bamboo Wood Sound (cozy rounded wooden "tock", never a keyboard click or piano note)
   */
  playWoodTap(volume = 0.085, baseFreq = 185) {
    if (!this.enabled || !this.isUnlocked()) return;
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;

    // Slight organic pitch variation so repeated touches feel like natural carved wood
    const f = baseFreq * (0.94 + Math.random() * 0.12);

    // Warm hollow wood cavity resonance (pure sine drop through soft lowpass)
    const body = ctx.createOscillator();
    const lp = ctx.createBiquadFilter();
    const bodyG = ctx.createGain();
    body.type = 'sine';
    body.frequency.setValueAtTime(f * 1.38, t);
    body.frequency.exponentialRampToValueAtTime(f * 0.72, t + 0.055);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(520, t);
    bodyG.gain.setValueAtTime(0.0001, t);
    bodyG.gain.linearRampToValueAtTime(volume, t + 0.006);
    bodyG.gain.exponentialRampToValueAtTime(0.0001, t + 0.072);
    body.connect(lp).connect(bodyG).connect(this.master);
    body.start(t);
    body.stop(t + 0.08);

    // Soft resonant wood-grain knock transient (warm bandpass around 480Hz — zero high click!)
    if (this.noiseBuffer) {
      const knock = ctx.createBufferSource();
      knock.buffer = this.noiseBuffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(f * 2.5, t);
      bp.Q.setValueAtTime(2.8, t);
      const kG = ctx.createGain();
      kG.gain.setValueAtTime(volume * 0.55, t);
      kG.gain.exponentialRampToValueAtTime(0.0001, t + 0.028);
      knock.connect(bp).connect(kG).connect(this.master);
      knock.start(t);
    }
  }

  /** Soft ASMR hollow bamboo/wood touch when hovering over UI tiles & buttons */
  playHover() {
    if (!this.enabled || !this.isUnlocked()) return;
    const now = performance.now();
    if (now - this.lastHoverTime < 130) return;
    this.lastHoverTime = now;
    this.playWoodTap(0.048, 225);
  }

  /** Cozy ASMR cedar wood knock on UI click */
  playClick() {
    if (!this.enabled) return;
    const ctx = this._ensureContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().then(() => {
        this._markUnlocked();
        this.playWoodTap(0.088, 165);
      }).catch(() => {});
      return;
    }
    this.playWoodTap(0.088, 165);
  }

  /**
   * ASMR Heavy Washi Paper Scroll Unfurl:
   *  A) Velvety pink-noise linen/paper glide
   *  B) Soft decelerating hollow cedar roller micro-ticks
   *  C) Cozy muted weighted-rod cedar "thock" settle (zero sharp chime)
   */
  playScrollUnfurl() {
    if (!this.enabled || !this.isUnlocked()) return;
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.pinkNoiseBuffer) return;
    const t = ctx.currentTime;
    const dur = 0.78;

    // A) Heavy washi / silk-linen paper glide
    const paper = ctx.createBufferSource();
    paper.buffer = this.pinkNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(920, t);
    bp.frequency.exponentialRampToValueAtTime(440, t + dur);
    bp.Q.setValueAtTime(1.05, t);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1450, t);

    const pGain = ctx.createGain();
    pGain.gain.setValueAtTime(0.0001, t);
    pGain.gain.linearRampToValueAtTime(0.11, t + 0.14);
    pGain.gain.exponentialRampToValueAtTime(0.072, t + dur * 0.72);
    pGain.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    paper.connect(bp).connect(lp).connect(pGain).connect(this.master);
    paper.start(t, Math.random() * 1.5, dur + 0.05);

    // B) Soft decelerating hollow cedar roller micro-ticks
    const tickTimes = [0.06, 0.14, 0.24, 0.36, 0.50];
    tickTimes.forEach((dt, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      const baseF = 230 - i * 14;
      osc.frequency.setValueAtTime(baseF, t + dt);
      osc.frequency.exponentialRampToValueAtTime(baseF * 0.7, t + dt + 0.03);
      g.gain.setValueAtTime(0.0001, t + dt);
      g.gain.linearRampToValueAtTime(0.028 * (1 - i * 0.12), t + dt + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dt + 0.036);
      osc.connect(g).connect(this.master);
      osc.start(t + dt);
      osc.stop(t + dt + 0.04);
    });

    // C) Cozy muted weighted-rod cedar "thock" settle right as the scroll reaches full length
    const settleAt = t + 0.66;
    const thock = ctx.createOscillator();
    const thockFilter = ctx.createBiquadFilter();
    const thockGain = ctx.createGain();
    thock.type = 'sine';
    thock.frequency.setValueAtTime(126, settleAt);
    thock.frequency.exponentialRampToValueAtTime(64, settleAt + 0.08);
    thockFilter.type = 'lowpass';
    thockFilter.frequency.setValueAtTime(300, settleAt);
    thockGain.gain.setValueAtTime(0.0001, settleAt);
    thockGain.gain.linearRampToValueAtTime(0.082, settleAt + 0.008);
    thockGain.gain.exponentialRampToValueAtTime(0.0001, settleAt + 0.105);
    thock.connect(thockFilter).connect(thockGain).connect(this.master);
    thock.start(settleAt);
    thock.stop(settleAt + 0.12);
  }

  /** Smooth Camera Glide Breeze (airy filtered swell matching travel duration) */
  playCameraBreeze(durationSec = 1.6) {
    if (!this.enabled || !this.isUnlocked()) return;
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.pinkNoiseBuffer) return;
    const t = ctx.currentTime;
    const dur = Math.max(0.75, Math.min(2.4, durationSec));

    const src = ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(280, t);
    bp.frequency.exponentialRampToValueAtTime(640, t + dur * 0.45);
    bp.frequency.exponentialRampToValueAtTime(240, t + dur);
    bp.Q.setValueAtTime(0.95, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.088, t + dur * 0.42);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(bp).connect(g).connect(this.master);
    src.start(t, Math.random() * 1.2, dur + 0.05);
  }

  /** Airy Intro 3D Scan Wave Sweep (pure smooth air swell, no sharp pings) */
  playScanWave() {
    if (!this.enabled || !this.isUnlocked()) return;
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.pinkNoiseBuffer) return;
    const t = ctx.currentTime;
    const dur = 2.2;

    const air = ctx.createBufferSource();
    air.buffer = this.pinkNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(320, t);
    bp.frequency.exponentialRampToValueAtTime(1150, t + dur * 0.7);
    bp.frequency.exponentialRampToValueAtTime(420, t + dur);
    bp.Q.setValueAtTime(1.3, t);
    const ag = ctx.createGain();
    ag.gain.setValueAtTime(0.0001, t);
    ag.gain.linearRampToValueAtTime(0.072, t + 0.45);
    ag.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    air.connect(bp).connect(ag).connect(this.master);
    air.start(t, 0.2, dur + 0.05);
  }

  /** Soft Shoji Wood-Frame Paper Slide (for Track Detail modal, Castle Map, Tab switch) */
  playShojiSlide(opening = true) {
    if (!this.enabled || !this.isUnlocked()) return;
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.pinkNoiseBuffer) return;
    const t = ctx.currentTime;
    const dur = 0.24;

    this.playWoodTap(0.062, opening ? 195 : 155);

    const src = ctx.createBufferSource();
    src.buffer = this.pinkNoiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(opening ? 580 : 820, t);
    bp.frequency.exponentialRampToValueAtTime(opening ? 860 : 480, t + dur);
    bp.Q.setValueAtTime(1.15, t);

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(0.058, t + 0.04);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(bp).connect(g).connect(this.master);
    src.start(t, Math.random() * 2.0, dur + 0.03);
  }

  /**
   * Pure ASMR Heavy Japanese Cedar Castle Door Opening (Station 06 Shogun's Keep Registration):
   *  A) Hollow wooden latch unclick
   *  B) Rich resonant timber-on-track sliding wood rub + warm low cedar body
   *  C) Cushioned heavy wooden frame stop "thud" (zero sharp bells)
   */
  playCastleDoor() {
    if (!this.enabled || !this.isUnlocked()) return;
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.pinkNoiseBuffer) return;
    const t = ctx.currentTime;

    // A) Hollow wooden latch unclick
    const latch = ctx.createOscillator();
    const latchLp = ctx.createBiquadFilter();
    const latchG = ctx.createGain();
    latch.type = 'sine';
    latch.frequency.setValueAtTime(260, t + 0.02);
    latch.frequency.exponentialRampToValueAtTime(135, t + 0.068);
    latchLp.type = 'lowpass';
    latchLp.frequency.setValueAtTime(420, t + 0.02);
    latchG.gain.setValueAtTime(0.0001, t + 0.02);
    latchG.gain.linearRampToValueAtTime(0.072, t + 0.028);
    latchG.gain.exponentialRampToValueAtTime(0.0001, t + 0.08);
    latch.connect(latchLp).connect(latchG).connect(this.master);
    latch.start(t + 0.02);
    latch.stop(t + 0.085);

    // B) Heavy cedar timber-on-track wood glide (resonant low-mid grain friction)
    const glideDur = 0.88;
    const wood = ctx.createBufferSource();
    wood.buffer = this.pinkNoiseBuffer;
    const bp1 = ctx.createBiquadFilter();
    bp1.type = 'bandpass';
    bp1.frequency.setValueAtTime(190, t + 0.06);
    bp1.frequency.exponentialRampToValueAtTime(300, t + 0.42);
    bp1.frequency.exponentialRampToValueAtTime(160, t + 0.06 + glideDur);
    bp1.Q.setValueAtTime(2.6, t + 0.06);

    const bp2 = ctx.createBiquadFilter();
    bp2.type = 'lowpass';
    bp2.frequency.setValueAtTime(680, t + 0.06);

    const wGain = ctx.createGain();
    wGain.gain.setValueAtTime(0.0001, t + 0.06);
    wGain.gain.linearRampToValueAtTime(0.12, t + 0.24);
    wGain.gain.exponentialRampToValueAtTime(0.072, t + 0.68);
    wGain.gain.exponentialRampToValueAtTime(0.0001, t + 0.06 + glideDur);
    wood.connect(bp1).connect(bp2).connect(wGain).connect(this.master);
    wood.start(t + 0.06, Math.random() * 1.6, glideDur + 0.05);

    // Deep resonant cedar timber body
    [94, 142].forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const lp = ctx.createBiquadFilter();
      const g = ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, t + 0.08);
      osc.frequency.exponentialRampToValueAtTime(f * 0.84, t + 0.84);
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(240, t + 0.08);
      g.gain.setValueAtTime(0.0001, t + 0.08);
      g.gain.linearRampToValueAtTime(idx === 0 ? 0.052 : 0.026, t + 0.28);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.88);
      osc.connect(lp).connect(g).connect(this.master);
      osc.start(t + 0.08);
      osc.stop(t + 0.92);
    });

    // C) Cushioned heavy wooden frame stop "thud"
    const stopAt = t + 0.84;
    const thud = ctx.createOscillator();
    const thudLp = ctx.createBiquadFilter();
    const thudG = ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(92, stopAt);
    thud.frequency.exponentialRampToValueAtTime(46, stopAt + 0.12);
    thudLp.type = 'lowpass';
    thudLp.frequency.setValueAtTime(200, stopAt);
    thudG.gain.setValueAtTime(0.0001, stopAt);
    thudG.gain.linearRampToValueAtTime(0.095, stopAt + 0.01);
    thudG.gain.exponentialRampToValueAtTime(0.0001, stopAt + 0.15);
    thud.connect(thudLp).connect(thudG).connect(this.master);
    thud.start(stopAt);
    thud.stop(stopAt + 0.17);
  }

  /** Warm ceremonial singing-bowl settle upon reaching ₹60,000 */
  playJackpotBell() {
    if (!this.enabled || !this.isUnlocked()) return;
    const ctx = this.ctx;
    if (!ctx || !this.master) return;
    const t = ctx.currentTime;
    [293.66, 440.0, 587.33].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t + i * 0.08);
      g.gain.setValueAtTime(0.0001, t + i * 0.08);
      g.gain.linearRampToValueAtTime(0.048 / (i + 1), t + i * 0.08 + 0.04);
      g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.08 + 2.1);
      osc.connect(g).connect(this.master);
      osc.start(t + i * 0.08);
      osc.stop(t + i * 0.08 + 2.15);
    });
  }

  /** Page-step chime intentionally removed per user request (breeze + scroll/door foley handle transitions) */
  playStep() {}
}

export const soundEngine = new ShogunateSoundEngine();
