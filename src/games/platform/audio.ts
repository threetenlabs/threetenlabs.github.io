const MUTE_KEY = 'ttl_puzzles_muted_v1';

export type SoundCue =
  | 'select'
  | 'slide'
  | 'bump'
  | 'undo'
  | 'win'
  | 'perfect'
  | 'tile'
  | 'collect'
  | 'gong'
  | 'step'
  | 'retract';

class PuzzleAudio {
  private ctx: AudioContext | null = null;
  private muted: boolean;

  constructor() {
    this.muted = typeof localStorage !== 'undefined' && localStorage.getItem(MUTE_KEY) === '1';
  }

  isMuted(): boolean {
    return this.muted;
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    }
    return this.muted;
  }

  private getCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC) this.ctx = new AC();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private tone(
    freq: number,
    duration: number,
    type: OscillatorType = 'triangle',
    vol = 0.06,
    delay = 0,
    endFreq?: number
  ) {
    const ctx = this.getCtx();
    if (!ctx) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(24, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  play(cue: SoundCue) {
    if (this.muted) return;
    switch (cue) {
      case 'select':
        this.tone(540, 0.055, 'sine', 0.045, 0, 620);
        break;
      case 'slide':
        this.tone(240, 0.09, 'triangle', 0.05, 0, 420);
        break;
      case 'bump':
        this.tone(175, 0.08, 'triangle', 0.075, 0.07, 82);
        this.tone(680, 0.045, 'sine', 0.03, 0.075, 440);
        break;
      case 'undo':
        this.tone(360, 0.07, 'sine', 0.045, 0, 240);
        break;
      case 'win':
        this.tone(440, 0.14, 'triangle', 0.065, 0);
        this.tone(554.37, 0.14, 'triangle', 0.065, 0.08);
        this.tone(659.25, 0.24, 'sine', 0.07, 0.16);
        break;
      case 'perfect':
        this.tone(523.25, 0.14, 'triangle', 0.07, 0);
        this.tone(659.25, 0.14, 'triangle', 0.07, 0.08);
        this.tone(783.99, 0.16, 'triangle', 0.07, 0.16);
        this.tone(1046.5, 0.34, 'sine', 0.08, 0.24);
        break;
      case 'tile':
        // Crisp wooden mahjong-tile click
        this.tone(320, 0.045, 'triangle', 0.07, 0, 150);
        this.tone(920, 0.03, 'sine', 0.035, 0.005, 620);
        break;
      case 'collect':
        this.tone(660, 0.08, 'sine', 0.045, 0, 880);
        break;
      case 'gong':
        // Warm resonant dragon-seal lock gong
        this.tone(196, 0.42, 'sine', 0.09, 0, 185);
        this.tone(392, 0.32, 'triangle', 0.055, 0.01, 384);
        this.tone(587.33, 0.24, 'sine', 0.04, 0.025, 580);
        break;
      case 'step':
        this.tone(420, 0.042, 'sine', 0.032, 0, 490);
        break;
      case 'retract':
        this.tone(330, 0.045, 'sine', 0.03, 0, 265);
        break;
    }
  }

  /** Plays a rising pentatonic bell chime as the player connects waypoints 1..10 in Y.A.P.P. */
  playWaypoint(num: number) {
    if (this.muted) return;
    const scale = [392, 440, 493.88, 587.33, 659.25, 783.99, 880, 987.77, 1174.66, 1318.51];
    const freq = scale[Math.max(0, Math.min(scale.length - 1, num - 1))];
    this.tone(freq, 0.14, 'triangle', 0.06, 0, freq * 1.015);
    this.tone(freq * 2, 0.08, 'sine', 0.024, 0.01);
  }
}

export const puzzleAudio = new PuzzleAudio();
