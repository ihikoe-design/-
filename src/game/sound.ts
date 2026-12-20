class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    volume = 0.14,
    startOffset = 0,
    endFreq?: number
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;
    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  public playClick(): void {
    this.tone(560, 0.07, 'sine', 0.08, 0, 680);
  }

  public playCorrect(combo: number): void {
    const semitoneBoost = Math.min(8, Math.max(0, combo - 1));
    const mult = Math.pow(2, semitoneBoost / 12);
    this.tone(523.25 * mult, 0.13, 'triangle', 0.14, 0);
    this.tone(659.25 * mult, 0.14, 'triangle', 0.14, 0.065);
    this.tone(783.99 * mult, 0.22, 'triangle', 0.16, 0.13);
    // Attack pop
    this.tone(240, 0.14, 'sawtooth', 0.06, 0.08, 95);
  }

  public playWrong(): void {
    this.tone(220, 0.18, 'square', 0.09, 0, 170);
    this.tone(175, 0.24, 'square', 0.09, 0.11, 130);
  }

  public playTick(urgent = false): void {
    this.tone(urgent ? 880 : 660, 0.055, 'sine', urgent ? 0.09 : 0.045, 0);
  }

  public playDrainHit(): void {
    this.tone(160, 0.16, 'sawtooth', 0.08, 0, 82);
  }

  public playEvolution(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5, 987.77, 1046.5, 1318.5];
    const times = [0, 0.09, 0.18, 0.27, 0.42, 0.51, 0.62];
    notes.forEach((f, idx) => {
      this.tone(f, idx === notes.length - 1 ? 0.55 : 0.18, 'triangle', 0.15, times[idx]);
      this.tone(f * 0.5, idx === notes.length - 1 ? 0.55 : 0.16, 'sine', 0.08, times[idx]);
    });
  }

  public playGameOver(): void {
    this.tone(392, 0.25, 'triangle', 0.14, 0);
    this.tone(349.23, 0.25, 'triangle', 0.14, 0.22);
    this.tone(329.63, 0.28, 'triangle', 0.14, 0.44);
    this.tone(261.63, 0.6, 'triangle', 0.16, 0.68);
  }
}

export const sound = new SoundEngine();
