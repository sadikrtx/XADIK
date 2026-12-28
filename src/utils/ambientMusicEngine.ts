import { isLiteModeActive } from './performanceMode';

/**
 * Pure WebAudio Soft Ambient Pad + Sparse Pentatonic Pluck Engine.
 * - Zero audio files, zero copyrighted music, zero rAF loops.
 * - Shares the app's single AudioContext with click tones.
 * - Progression: Cmaj7 -> Am7 -> Fmaj7 -> G6 (8s per chord, smooth crossfade).
 * - Peak master gain capped strictly at <= 0.055 so click tones and voice always cut through cleanly.
 */

const CHORD_DURATION_SEC = 8;
const CHORD_CROSSFADE_SEC = 2.4;
const TARGET_MASTER_GAIN = 0.052; // Strictly <= 0.06
const DUCKED_MULTIPLIER = 0.18; // ~18% during voice demo playback

interface ChordSpec {
  name: string;
  notes: readonly number[];
}

// Warm low-mid voicings (never harsh, never muddy)
const PROGRESSION: readonly ChordSpec[] = [
  { name: 'Cmaj7', notes: [130.81, 196.0, 246.94, 329.63] }, // C3 G3 B3 E4
  { name: 'Am7', notes: [110.0, 164.81, 196.0, 261.63] }, // A2 E3 G3 C4
  { name: 'Fmaj7', notes: [87.31, 130.81, 164.81, 220.0] }, // F2 C3 E3 A3
  { name: 'G6', notes: [98.0, 146.83, 164.81, 246.94] }, // G2 D3 E3 B3
];

// Soft C-major pentatonic piano-like pluck notes (two gentle octaves)
const PENTATONIC_PLUCKS: readonly number[] = [
  392.0, // G4
  440.0, // A4
  523.25, // C5
  587.33, // D5
  659.25, // E5
  783.99, // G5
  880.0, // A5
];

function detectWeakPhone(): boolean {
  if (typeof navigator === 'undefined') return false;
  if (isLiteModeActive()) return true;
  const cores = navigator.hardwareConcurrency;
  return typeof cores === 'number' && cores > 0 && cores <= 4;
}

export class AmbientMusicEngine {
  private ctx: AudioContext | null = null;
  private busInput: GainNode | null = null;
  private duckGain: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private activeNodes = new Set<AudioNode>();

  private isPlaying = false;
  private isDucked = false;
  private chordIndex = 0;
  private chordTimer: number | null = null;
  private pluckTimer: number | null = null;
  private stopCleanupTimer: number | null = null;

  private ensureGraph(ctx: AudioContext): boolean {
    if (this.ctx === ctx && this.busInput && this.duckGain && this.masterGain) {
      return true;
    }

    try {
      this.ctx = ctx;

      // Warm input bus -> gentle lowpass -> dry + soft stereo-like delay reverb -> duck -> master
      const busInput = ctx.createGain();
      busInput.gain.setValueAtTime(1, ctx.currentTime);

      const warmthFilter = ctx.createBiquadFilter();
      warmthFilter.type = 'lowpass';
      warmthFilter.frequency.setValueAtTime(620, ctx.currentTime);
      warmthFilter.Q.setValueAtTime(0.65, ctx.currentTime);

      const dryGain = ctx.createGain();
      dryGain.gain.setValueAtTime(0.72, ctx.currentTime);

      // Gentle reverb-like feedback delay network (2 soft taps, very low CPU)
      const delayA = ctx.createDelay(1.0);
      delayA.delayTime.setValueAtTime(0.39, ctx.currentTime);

      const delayB = ctx.createDelay(1.0);
      delayB.delayTime.setValueAtTime(0.61, ctx.currentTime);

      const delayFilter = ctx.createBiquadFilter();
      delayFilter.type = 'lowpass';
      delayFilter.frequency.setValueAtTime(1250, ctx.currentTime);
      delayFilter.Q.setValueAtTime(0.5, ctx.currentTime);

      const feedbackGain = ctx.createGain();
      feedbackGain.gain.setValueAtTime(0.34, ctx.currentTime);

      const wetGain = ctx.createGain();
      wetGain.gain.setValueAtTime(0.36, ctx.currentTime);

      const duckGain = ctx.createGain();
      duckGain.gain.setValueAtTime(this.isDucked ? DUCKED_MULTIPLIER : 1, ctx.currentTime);

      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, ctx.currentTime);

      busInput.connect(warmthFilter);
      warmthFilter.connect(dryGain);
      dryGain.connect(duckGain);

      // Wet reverb-like loop
      warmthFilter.connect(delayA);
      delayA.connect(delayFilter);
      delayFilter.connect(delayB);
      delayB.connect(feedbackGain);
      feedbackGain.connect(delayA);
      delayFilter.connect(wetGain);
      delayB.connect(wetGain);
      wetGain.connect(duckGain);

      duckGain.connect(masterGain);
      masterGain.connect(ctx.destination);

      this.busInput = busInput;
      this.duckGain = duckGain;
      this.masterGain = masterGain;
      return true;
    } catch {
      return false;
    }
  }

  private clearTimers() {
    if (this.chordTimer !== null) {
      window.clearTimeout(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.pluckTimer !== null) {
      window.clearTimeout(this.pluckTimer);
      this.pluckTimer = null;
    }
    if (this.stopCleanupTimer !== null) {
      window.clearTimeout(this.stopCleanupTimer);
      this.stopCleanupTimer = null;
    }
  }

  private scheduleChord() {
    if (!this.isPlaying || !this.ctx || !this.busInput) return;
    if (this.ctx.state !== 'running') return;

    const ctx = this.ctx;
    const bus = this.busInput;
    const weak = detectWeakPhone();
    const chord = PROGRESSION[this.chordIndex % PROGRESSION.length];
    this.chordIndex = (this.chordIndex + 1) % PROGRESSION.length;

    const now = ctx.currentTime;
    const totalDur = CHORD_DURATION_SEC + CHORD_CROSSFADE_SEC;
    const notes = weak ? chord.notes.slice(0, 3) : chord.notes;

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.0001, now);
    chordGain.gain.linearRampToValueAtTime(weak ? 0.34 : 0.28, now + CHORD_CROSSFADE_SEC);
    chordGain.gain.setValueAtTime(weak ? 0.34 : 0.28, now + CHORD_DURATION_SEC);
    chordGain.gain.linearRampToValueAtTime(0.0001, now + totalDur);
    chordGain.connect(bus);
    this.activeNodes.add(chordGain);

    notes.forEach((freq, idx) => {
      try {
        const oscSine = ctx.createOscillator();
        oscSine.type = 'sine';
        oscSine.frequency.setValueAtTime(freq, now);
        // Subtle organic warmth detune (tiny ±1.5 cents)
        oscSine.detune.setValueAtTime(idx % 2 === 0 ? -1.4 : 1.4, now);
        oscSine.connect(chordGain);
        oscSine.start(now);
        oscSine.stop(now + totalDur + 0.08);
        this.activeNodes.add(oscSine);

        oscSine.onended = () => {
          this.activeNodes.delete(oscSine);
          try {
            oscSine.disconnect();
          } catch {
            // ignore
          }
          if (idx === 0) {
            this.activeNodes.delete(chordGain);
            try {
              chordGain.disconnect();
            } catch {
              // ignore
            }
          }
        };

        // Add subtle triangle harmonic only on standard devices and bottom 2 voices
        if (!weak && idx < 2) {
          const oscTri = ctx.createOscillator();
          const triMix = ctx.createGain();
          oscTri.type = 'triangle';
          oscTri.frequency.setValueAtTime(freq, now);
          oscTri.detune.setValueAtTime(idx === 0 ? 2.2 : -2.2, now);
          triMix.gain.setValueAtTime(0.14, now);

          oscTri.connect(triMix);
          triMix.connect(chordGain);
          oscTri.start(now);
          oscTri.stop(now + totalDur + 0.08);
          this.activeNodes.add(oscTri);

          oscTri.onended = () => {
            this.activeNodes.delete(oscTri);
            try {
              oscTri.disconnect();
              triMix.disconnect();
            } catch {
              // ignore
            }
          };
        }
      } catch {
        // ignore WebAudio scheduling issues
      }
    });

    this.chordTimer = window.setTimeout(() => {
      this.scheduleChord();
    }, CHORD_DURATION_SEC * 1000);
  }

  private schedulePluck() {
    if (!this.isPlaying || !this.ctx || !this.busInput) return;

    const delayMs = 3600 + Math.random() * 2800; // Sparse, unhurried 3.6s–6.4s interval
    this.pluckTimer = window.setTimeout(() => {
      if (!this.isPlaying || !this.ctx || !this.busInput) return;
      if (this.ctx.state === 'running') {
        this.playSinglePluck();
      }
      this.schedulePluck();
    }, delayMs);
  }

  private playSinglePluck() {
    if (!this.ctx || !this.busInput) return;
    const ctx = this.ctx;
    const weak = detectWeakPhone();
    const freq = PENTATONIC_PLUCKS[Math.floor(Math.random() * PENTATONIC_PLUCKS.length)];
    const now = ctx.currentTime;
    const decay = weak ? 1.8 : 2.5;

    try {
      const env = ctx.createGain();
      const filt = ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(1450, now);
      filt.Q.setValueAtTime(0.55, now);

      env.gain.setValueAtTime(0.0001, now);
      env.gain.linearRampToValueAtTime(0.24, now + 0.022);
      env.gain.exponentialRampToValueAtTime(0.0001, now + decay);

      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      osc.connect(filt);
      filt.connect(env);
      env.connect(this.busInput);

      osc.start(now);
      osc.stop(now + decay + 0.08);
      this.activeNodes.add(osc);

      osc.onended = () => {
        this.activeNodes.delete(osc);
        try {
          osc.disconnect();
          filt.disconnect();
          env.disconnect();
        } catch {
          // ignore
        }
      };

      if (!weak) {
        const harmonic = ctx.createOscillator();
        const hMix = ctx.createGain();
        harmonic.type = 'triangle';
        harmonic.frequency.setValueAtTime(freq * 2, now);
        hMix.gain.setValueAtTime(0.045, now);
        harmonic.connect(hMix);
        hMix.connect(filt);
        harmonic.start(now);
        harmonic.stop(now + 0.65);
        this.activeNodes.add(harmonic);

        harmonic.onended = () => {
          this.activeNodes.delete(harmonic);
          try {
            harmonic.disconnect();
            hMix.disconnect();
          } catch {
            // ignore
          }
        };
      }
    } catch {
      // ignore
    }
  }

  start(ctx: AudioContext, fadeInSec = 1.5) {
    if (!this.ensureGraph(ctx) || !this.masterGain) return;

    if (this.stopCleanupTimer !== null) {
      window.clearTimeout(this.stopCleanupTimer);
      this.stopCleanupTimer = null;
    }

    const now = ctx.currentTime;
    const g = this.masterGain.gain;
    const current = Math.max(0.0001, g.value);

    try {
      g.cancelScheduledValues(now);
      g.setValueAtTime(current, now);
      g.linearRampToValueAtTime(TARGET_MASTER_GAIN, now + Math.max(0.05, fadeInSec));
    } catch {
      // ignore
    }

    if (this.isPlaying) {
      return;
    }

    this.isPlaying = true;
    this.scheduleChord();
    // Kick off first gentle pluck slightly after pad blooms
    this.pluckTimer = window.setTimeout(() => {
      if (!this.isPlaying) return;
      this.playSinglePluck();
      this.schedulePluck();
    }, 2800);
  }

  stop(fadeOutSec = 0.6) {
    if (this.chordTimer !== null) {
      window.clearTimeout(this.chordTimer);
      this.chordTimer = null;
    }
    if (this.pluckTimer !== null) {
      window.clearTimeout(this.pluckTimer);
      this.pluckTimer = null;
    }

    if (!this.ctx || !this.masterGain) {
      this.isPlaying = false;
      return;
    }

    const now = this.ctx.currentTime;
    const g = this.masterGain.gain;
    const current = Math.max(0.0001, g.value);

    try {
      g.cancelScheduledValues(now);
      g.setValueAtTime(current, now);
      g.linearRampToValueAtTime(0.0001, now + Math.max(0.05, fadeOutSec));
    } catch {
      // ignore
    }

    this.isPlaying = false;

    if (this.stopCleanupTimer !== null) {
      window.clearTimeout(this.stopCleanupTimer);
    }
    this.stopCleanupTimer = window.setTimeout(() => {
      this.stopCleanupTimer = null;
      if (this.isPlaying) return;
      this.activeNodes.forEach((node) => {
        try {
          if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
            (node as OscillatorNode).stop();
          }
          node.disconnect();
        } catch {
          // ignore
        }
      });
      this.activeNodes.clear();
    }, Math.ceil(fadeOutSec * 1000) + 120);
  }

  setDucked(ducked: boolean) {
    this.isDucked = ducked;
    if (!this.ctx || !this.duckGain) return;
    const now = this.ctx.currentTime;
    const g = this.duckGain.gain;
    const current = Math.max(0.0001, g.value);
    const target = ducked ? DUCKED_MULTIPLIER : 1;
    const ramp = ducked ? 0.25 : 0.75;

    try {
      g.cancelScheduledValues(now);
      g.setValueAtTime(current, now);
      g.linearRampToValueAtTime(target, now + ramp);
    } catch {
      // ignore
    }
  }

  destroy() {
    this.clearTimers();
    this.isPlaying = false;
    this.activeNodes.forEach((node) => {
      try {
        if ('stop' in node && typeof (node as OscillatorNode).stop === 'function') {
          (node as OscillatorNode).stop();
        }
        node.disconnect();
      } catch {
        // ignore
      }
    });
    this.activeNodes.clear();
    this.ctx = null;
    this.busInput = null;
    this.duckGain = null;
    this.masterGain = null;
  }
}
