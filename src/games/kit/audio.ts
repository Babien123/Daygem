"use client";

/**
 * Tiny Web Audio helper for the Sound & Rhythm games. No samples: every sound is synthesised,
 * so nothing to download and timing is sample-accurate.
 *
 * Browsers only allow audio after a user gesture, so games call `unlockAudio()` from a tap
 * handler before scheduling anything.
 */

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
const BASE_GAIN = 0.55;
let musicScale = 1;

/** The site volume setting scales game music too (Low is quieter, High louder). */
export function setMusicScale(x: number) {
  musicScale = x;
  if (master) master.gain.value = BASE_GAIN * musicScale;
}

export function audio(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = BASE_GAIN * musicScale;
    // A gentle compressor keeps chords and clicks from clipping on phone speakers.
    const comp = ctx.createDynamicsCompressor();
    master.connect(comp).connect(ctx.destination);
  }
  return ctx;
}

/** Call from a pointer/key handler. Resolves once audio can play. */
export async function unlockAudio(): Promise<AudioContext | null> {
  const c = audio();
  if (c && c.state !== "running") await c.resume().catch(() => {});
  return c;
}

/** Current audio clock in seconds (0 when audio is unavailable). */
export function audioNow(): number {
  return ctx?.currentTime ?? 0;
}

export interface ToneOptions {
  /** seconds on the audio clock; default now */
  at?: number;
  dur?: number;
  type?: OscillatorType;
  gain?: number;
}

/** A soft, rounded note: quick attack, exponential release, plus a quiet octave for warmth. */
export function tone(freq: number, { at, dur = 0.35, type = "triangle", gain = 0.5 }: ToneOptions = {}) {
  const c = audio();
  if (!c || !master) return;
  const t = at ?? c.currentTime;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(master);
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.connect(g);
  o.start(t);
  o.stop(t + dur + 0.05);
  const o2 = c.createOscillator();
  const g2 = c.createGain();
  g2.gain.value = 0.18;
  o2.type = "sine";
  o2.frequency.setValueAtTime(freq * 2, t);
  o2.connect(g2).connect(g);
  o2.start(t);
  o2.stop(t + dur + 0.05);
}

/** A short woodblock-like click for metronomes. `accent` is brighter. */
export function click({ at, accent = false }: { at?: number; accent?: boolean } = {}) {
  const c = audio();
  if (!c || !master) return;
  const t = at ?? c.currentTime;
  const o = c.createOscillator();
  const g = c.createGain();
  o.type = "square";
  o.frequency.setValueAtTime(accent ? 1760 : 1180, t);
  o.frequency.exponentialRampToValueAtTime(accent ? 880 : 600, t + 0.05);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(accent ? 0.5 : 0.35, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
  o.connect(g).connect(master);
  o.start(t);
  o.stop(t + 0.1);
}

/** Two quick notes up (right) or down (wrong). */
export function chime(ok: boolean) {
  const c = audio();
  if (!c) return;
  const t = c.currentTime;
  if (ok) {
    tone(784, { at: t, dur: 0.16, gain: 0.25 });
    tone(1175, { at: t + 0.08, dur: 0.22, gain: 0.25 });
  } else {
    tone(220, { at: t, dur: 0.22, type: "sawtooth", gain: 0.12 });
    tone(165, { at: t + 0.1, dur: 0.3, type: "sawtooth", gain: 0.12 });
  }
}

/** Frequency of a note `semitones` above A4 (440 Hz). Cents are allowed: 0.5 = 50 cents. */
export const freqOf = (semitones: number) => 440 * 2 ** (semitones / 12);

export interface Drone {
  /** Glide to a new frequency (a short glide avoids clicks). */
  setFreq(freq: number): void;
  /** Fade in or out without stopping. */
  setLevel(gain: number): void;
  stop(): void;
}

/** A sustained note that keeps sounding until stopped: for tuning games. */
export function drone(freq: number, { type = "sine", gain = 0.3 }: { type?: OscillatorType; gain?: number } = {}): Drone | null {
  const c = audio();
  if (!c || !master) return null;
  const t = c.currentTime;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.08);
  g.connect(master);
  const o = c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  o.connect(g);
  o.start(t);
  let stopped = false;
  return {
    setFreq(f) {
      if (!stopped) o.frequency.setTargetAtTime(f, c.currentTime, 0.015);
    },
    setLevel(x) {
      if (!stopped) g.gain.setTargetAtTime(Math.max(0.0001, x), c.currentTime, 0.03);
    },
    stop() {
      if (stopped) return;
      stopped = true;
      const now = c.currentTime;
      g.gain.cancelScheduledValues(now);
      g.gain.setValueAtTime(Math.max(0.0001, g.gain.value), now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
      o.stop(now + 0.15);
    },
  };
}
