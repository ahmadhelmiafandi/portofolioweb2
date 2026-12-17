"use client";

/**
 * Pure Web Audio API Studio Engine:
 * 1. playKeyClick: crisp tactile mechanical keyswitch thock
 * 2. AcousticFallbackPlayer: warm A-major acoustic-style arpeggio tribute (A - A/G# - F#m7 - E - Dmaj7 @ ~74 BPM)
 *    used automatically if YouTube embed / local MP3 is unavailable offline.
 */

class StudioAudioEngine {
  private ctx: AudioContext | null = null;
  private stepTimer: number | null = null;
  private isPlaying = false;
  private stepIndex = 0;

  private ensureContext(): AudioContext | null {
    if (typeof window === "undefined") return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playKeyClick(pitch = 420) {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const filter = ctx.createBiquadFilter();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(pitch, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.055);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1450, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.085, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.072);
  }

  private pluckNote(freq: number, velocity = 0.06, duration = 1.6) {
    const ctx = this.ensureContext();
    if (!ctx) return;
    const now = ctx.currentTime;

    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc1.type = "triangle";
    osc2.type = "sine";
    osc1.frequency.setValueAtTime(freq, now);
    osc2.frequency.setValueAtTime(freq * 2, now);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(340, now + duration);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(velocity, now + 0.018);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const g2 = ctx.createGain();
    g2.gain.setValueAtTime(0.18, now);

    osc1.connect(filter);
    osc2.connect(g2);
    g2.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + duration + 0.05);
    osc2.stop(now + duration + 0.05);
  }

  public startAcousticFallback() {
    const ctx = this.ensureContext();
    if (!ctx || this.isPlaying) return;
    this.isPlaying = true;
    this.stepIndex = 0;

    // Gentle A-major acoustic progression (A -> A/G# -> F#m7 -> Dmaj7)
    const pattern: number[][] = [
      [110.0, 220.0, 329.63], // A
      [277.18],
      [329.63],
      [220.0],
      [103.83, 220.0, 329.63], // A/G#
      [277.18],
      [329.63],
      [220.0],
      [92.5, 220.0, 329.63], // F#m7
      [277.18],
      [329.63],
      [220.0],
      [146.83, 220.0, 277.18], // Dmaj7
      [293.66],
      [369.99],
      [220.0],
    ];

    const playStep = () => {
      if (!this.isPlaying) return;
      const chord = pattern[this.stepIndex % pattern.length];
      chord.forEach((f, idx) => {
        this.pluckNote(f, idx === 0 ? 0.055 : 0.036, 1.55);
      });
      this.stepIndex += 1;
    };

    playStep();
    this.stepTimer = window.setInterval(playStep, 410);
  }

  public stopAcousticFallback() {
    this.isPlaying = false;
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
  }
}

export const studioAudio = new StudioAudioEngine();
