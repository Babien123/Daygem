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

/* ------------------------------------------------------------------------------------------
 * Drum kit and synth voices (Lanes, Rush or Drag, Odd Beat, Contour, Note Count).
 * All synthesised: a kick is a falling sine, a snare is filtered noise over a body tone, and so on.
 * ---------------------------------------------------------------------------------------- */

let noiseBuffer: AudioBuffer | null = null;
function noiseBuf(c: AudioContext): AudioBuffer {
  if (!noiseBuffer || noiseBuffer.sampleRate !== c.sampleRate) {
    const len = Math.floor(c.sampleRate * 0.5);
    noiseBuffer = c.createBuffer(1, len, c.sampleRate);
    const d = noiseBuffer.getChannelData(0);
    // Fixed pseudo-random noise so every hit sounds the same.
    let x = 12345;
    for (let i = 0; i < len; i++) {
      x = (x * 1103515245 + 12345) & 0x7fffffff;
      d[i] = (x / 0x3fffffff - 1) * 0.9;
    }
  }
  return noiseBuffer;
}

function burst(c: AudioContext, t: number, dur: number, gain: number, filter: BiquadFilterType, freq: number, q = 1) {
  const src = c.createBufferSource();
  src.buffer = noiseBuf(c);
  const f = c.createBiquadFilter();
  f.type = filter;
  f.frequency.setValueAtTime(freq, t);
  f.Q.value = q;
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.002);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(master!);
  src.start(t);
  src.stop(t + dur + 0.02);
}

export type DrumKind = "kick" | "snare" | "hat" | "open" | "clap" | "rim" | "tom";

/** One drum hit at audio time `at` (default now). `gain` scales the whole hit. */
export function drum(kind: DrumKind, { at, gain = 1 }: { at?: number; gain?: number } = {}) {
  const c = audio();
  if (!c || !master) return;
  const t = at ?? c.currentTime;
  if (kind === "kick" || kind === "tom") {
    const o = c.createOscillator();
    const g = c.createGain();
    const hi = kind === "kick" ? 150 : 260;
    const lo = kind === "kick" ? 42 : 130;
    const dur = kind === "kick" ? 0.32 : 0.22;
    o.type = "sine";
    o.frequency.setValueAtTime(hi, t);
    o.frequency.exponentialRampToValueAtTime(lo, t + dur * 0.6);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.9 * gain, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.02);
    if (kind === "kick") burst(c, t, 0.015, 0.25 * gain, "highpass", 3000);
    return;
  }
  if (kind === "snare") {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(220, t);
    o.frequency.exponentialRampToValueAtTime(160, t + 0.08);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.35 * gain, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + 0.14);
    burst(c, t, 0.18, 0.42 * gain, "bandpass", 2200, 0.7);
    return;
  }
  if (kind === "clap") {
    for (let k = 0; k < 3; k++) burst(c, t + k * 0.011, 0.03, 0.3 * gain, "bandpass", 1400, 1.2);
    burst(c, t + 0.033, 0.16, 0.32 * gain, "bandpass", 1300, 1);
    return;
  }
  if (kind === "rim") {
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = "square";
    o.frequency.setValueAtTime(1700, t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.22 * gain, t + 0.001);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.035);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + 0.05);
    return;
  }
  // hats
  burst(c, t, kind === "open" ? 0.26 : 0.045, (kind === "open" ? 0.16 : 0.2) * gain, "highpass", 7500, 0.6);
}

/** A round synth bass note: sawtooth through a closing low-pass filter. */
export function bass(freq: number, { at, dur = 0.25, gain = 0.32 }: { at?: number; dur?: number; gain?: number } = {}) {
  const c = audio();
  if (!c || !master) return;
  const t = at ?? c.currentTime;
  const o = c.createOscillator();
  const f = c.createBiquadFilter();
  const g = c.createGain();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(freq, t);
  f.type = "lowpass";
  f.Q.value = 6;
  f.frequency.setValueAtTime(freq * 7, t);
  f.frequency.exponentialRampToValueAtTime(freq * 1.6, t + dur);
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
  g.gain.setValueAtTime(gain, t + dur * 0.6);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(f).connect(g).connect(master);
  o.start(t);
  o.stop(t + dur + 0.03);
}

/** A bright, plucky lead note (the melody in Lanes, the notes in Contour and Note Count). */
export function pluck(freq: number, { at, dur = 0.3, gain = 0.3 }: { at?: number; dur?: number; gain?: number } = {}) {
  const c = audio();
  if (!c || !master) return;
  const t = at ?? c.currentTime;
  const f = c.createBiquadFilter();
  f.type = "lowpass";
  f.Q.value = 2;
  f.frequency.setValueAtTime(Math.min(16000, freq * 10), t);
  f.frequency.exponentialRampToValueAtTime(Math.max(200, freq * 1.5), t + dur);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + 0.004);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  f.connect(g).connect(master);
  for (const [type, detune] of [["square", -6], ["sawtooth", 6]] as const) {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    o.detune.value = detune;
    const og = c.createGain();
    og.gain.value = 0.5;
    o.connect(og).connect(f);
    o.start(t);
    o.stop(t + dur + 0.03);
  }
}

/** A soft sustained chord pad under a groove. `notes` are frequencies. */
export function pad(notes: readonly number[], { at, dur = 2, gain = 0.06 }: { at?: number; dur?: number; gain?: number } = {}) {
  const c = audio();
  if (!c || !master) return;
  const t = at ?? c.currentTime;
  const f = c.createBiquadFilter();
  f.type = "lowpass";
  f.frequency.setValueAtTime(1400, t);
  const g = c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.25, dur / 3));
  g.gain.setValueAtTime(gain, t + dur * 0.7);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  f.connect(g).connect(master);
  for (const n of notes) {
    for (const d of [-8, 8]) {
      const o = c.createOscillator();
      o.type = "sawtooth";
      o.frequency.setValueAtTime(n, t);
      o.detune.value = d;
      o.connect(f);
      o.start(t);
      o.stop(t + dur + 0.05);
    }
  }
}

/**
 * Map between performance.now() (ms, what pointer events use) and the audio clock (s), including
 * the output delay, so a sound scheduled with `toAudio(ms)` is *heard* at `ms`.
 * Without audio, toAudio returns 0 and games keep time on performance.now() alone.
 */
export function audioClock(c: AudioContext | null) {
  const latency = c ? (c.outputLatency || c.baseLatency || 0) : 0;
  const offset = c ? performance.now() - c.currentTime * 1000 : 0;
  return {
    toAudio: (ms: number) => (c ? Math.max(c.currentTime, (ms - offset) / 1000 - latency) : 0),
    live: !!c && c.state === "running",
  };
}
