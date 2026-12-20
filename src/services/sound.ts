class SoundEngine {
  private ctx: AudioContext | null = null;
  public enabled = true;

  private getCtx(): AudioContext | null {
    if (!this.enabled || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(freq: number, duration: number, type: OscillatorType = 'sine', gain = 0.08, delay = 0) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.exponentialRampToValueAtTime(gain, now + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  playClick() {
    this.tone(520, 0.06, 'triangle', 0.05);
  }

  playPlace() {
    this.tone(240, 0.08, 'triangle', 0.09);
    this.tone(360, 0.09, 'sine', 0.06, 0.04);
  }

  playDelete() {
    this.tone(260, 0.09, 'sawtooth', 0.05);
    this.tone(170, 0.11, 'sawtooth', 0.04, 0.05);
  }

  playHire() {
    this.tone(440, 0.12, 'triangle', 0.08, 0);
    this.tone(554, 0.12, 'triangle', 0.08, 0.08);
    this.tone(659, 0.18, 'triangle', 0.09, 0.16);
  }

  playTaskStart() {
    this.tone(392, 0.09, 'sine', 0.06, 0);
    this.tone(523, 0.12, 'sine', 0.07, 0.07);
  }

  playTaskDone() {
    this.tone(523.25, 0.14, 'triangle', 0.08, 0);
    this.tone(659.25, 0.14, 'triangle', 0.08, 0.09);
    this.tone(783.99, 0.14, 'triangle', 0.08, 0.18);
    this.tone(1046.5, 0.25, 'sine', 0.09, 0.27);
  }

  playError() {
    this.tone(220, 0.15, 'sawtooth', 0.06, 0);
    this.tone(185, 0.2, 'sawtooth', 0.06, 0.12);
  }

  playMeetingChime() {
    this.tone(587.33, 0.16, 'sine', 0.07, 0);
    this.tone(880, 0.26, 'sine', 0.07, 0.12);
  }
}

export const soundEngine = new SoundEngine();
