/** Minimal Web Audio API ambient drone (muted by default, zero external audio assets needed) */
class AmbientAudioEngine {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private running = false;

  toggle(): boolean {
    if (this.running) {
      this.stop();
      return false;
    }
    this.start();
    return true;
  }

  private start() {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.gain = this.ctx.createGain();
      this.gain.gain.value = 0.0;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 340;

      const osc1 = this.ctx.createOscillator();
      osc1.type = 'sine';
      osc1.frequency.value = 65.41; // C2

      const osc2 = this.ctx.createOscillator();
      osc2.type = 'triangle';
      osc2.frequency.value = 98.0; // G2

      osc1.connect(filter);
      osc2.connect(filter);
      filter.connect(this.gain);
      this.gain.connect(this.ctx.destination);

      osc1.start();
      osc2.start();
    }

    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
    if (this.gain && this.ctx) {
      this.gain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.gain.gain.linearRampToValueAtTime(0.055, this.ctx.currentTime + 0.6);
    }
    this.running = true;
  }

  stop() {
    if (this.gain && this.ctx) {
      this.gain.gain.cancelScheduledValues(this.ctx.currentTime);
      this.gain.gain.linearRampToValueAtTime(0.0, this.ctx.currentTime + 0.35);
    }
    this.running = false;
  }
}

export const ambientAudio = new AmbientAudioEngine();
