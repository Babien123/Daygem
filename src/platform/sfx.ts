"use client";
import "./migrate-storage";

import { audio, freqOf, setMusicScale, unlockAudio } from "@/games/kit/audio";
import { fx } from "./fx";

/**
 * Site-wide sound effects and haptics. Everything is synthesised with Web Audio (no files).
 * One volume setting (Off / Low / Normal / High, saved in localStorage) for the effects; the level also
 * scales the music in the Sound & Rhythm games. That music is the game itself, so it plays through
 * `kit/audio` directly and Off doesn't silence it. Vibration has its own setting: until it is chosen
 * (Settings) it follows the sound, so Off quiets both. Always vibrate through `buzz()`, never
 * `navigator.vibrate` directly: that is what reads the setting.
 *
 * Outcomes (right, wrong, a hit, a last second) also tell the light behind the game (platform/fx.ts), with or without sound.
 */

const KEY = "daygem:sound";
const VOL_KEY = "daygem:volume";
const BUZZ_KEY = "daygem:vibration";
export type Volume = "off" | "low" | "normal" | "high";
export const VOLUMES: readonly Volume[] = ["off", "low", "normal", "high"];
/** Effects bus gain and music scale per level. */
const SFX_GAIN: Record<Volume, number> = { off: 0, low: 0.28, normal: 0.7, high: 1.05 };
const MUSIC_SCALE: Record<Volume, number> = { off: 1, low: 0.45, normal: 1, high: 1.4 };
let level: Volume = "normal";
/** Level to come back to when sound is switched on again. */
let lastOn: Exclude<Volume, "off"> = "normal";
/** The player's own choice for vibration; null = not chosen, follows the sound. */
let vibration: boolean | null = null;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const v = window.localStorage.getItem(VOL_KEY) as Volume | null;
    if (v && VOLUMES.includes(v)) level = v;
    else if (window.localStorage.getItem(KEY) === "off") level = "off";
    if (level !== "off") lastOn = level;
    const b = window.localStorage.getItem(BUZZ_KEY);
    vibration = b === null ? null : b !== "off";
  } catch {
    /* private mode */
  }
  setMusicScale(MUSIC_SCALE[level]);
}

export function soundOn(): boolean {
  load();
  return level !== "off";
}
export function getVolume(): Volume {
  load();
  return level;
}
export function setVolume(v: Volume) {
  load();
  const was = level;
  level = v;
  if (v !== "off") lastOn = v;
  try {
    window.localStorage.setItem(VOL_KEY, v);
    window.localStorage.setItem(KEY, v === "off" ? "off" : "on");
  } catch {
    /* ignore */
  }
  if (out) out.gain.value = SFX_GAIN[v];
  setMusicScale(MUSIC_SCALE[v]);
  listeners.forEach((l) => l());
  if (v !== "off") void unlockAudio().then(() => (was === "off" ? sfx.toggle(true) : sfx.select(VOLUMES.indexOf(v))));
}
export function setSound(on: boolean) {
  load();
  setVolume(on ? lastOn : "off");
}
export function vibrationOn(): boolean {
  load();
  return vibration ?? level !== "off";
}
/** True until vibration has been chosen on its own: turning the sound off then quiets both. */
export function vibrationFollowsSound(): boolean {
  load();
  return vibration === null;
}
export function setVibration(on: boolean) {
  load();
  vibration = on;
  try {
    window.localStorage.setItem(BUZZ_KEY, on ? "on" : "off");
  } catch {
    /* ignore */
  }
  listeners.forEach((l) => l());
  if (on) buzz(25);
}
/** Whether this browser can vibrate at all (iPhones and most computers can't). */
export const canVibrate = () => typeof navigator !== "undefined" && "vibrate" in navigator && navigator.maxTouchPoints > 0;
/** Hears about changes to the volume and to vibration. */
export function subscribeSound(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

let out: GainNode | null = null;
let noiseBuf: AudioBuffer | null = null;
function bus(): { c: AudioContext; o: GainNode } | null {
  if (!soundOn()) return null;
  const c = audio();
  if (!c || c.state !== "running") return null;
  if (!out) {
    out = c.createGain();
    out.gain.value = SFX_GAIN[level];
    // A gentle low-pass takes the edge off on phone speakers.
    const lp = c.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 9000;
    out.connect(lp).connect(c.destination);
  }
  return { c, o: out };
}

/**
 * Each category has its own sound character, so a words game doesn't sound like a reaction test.
 * A voice changes the waveform, pitch, length and attack of every effect note; noise stays as is.
 */
export interface Voice {
  type?: OscillatorType;
  pitch: number;
  dur: number;
  attack?: number;
  gain?: number;
}
export const VOICES: Record<string, Voice> = {
  geography: { type: "sine", pitch: 1, dur: 1.1 },
  memory: { type: "sine", pitch: 1, dur: 1.35, attack: 0.012 },
  reaction: { type: "square", pitch: 1.12, dur: 0.7, gain: 0.55 },
  logic: { type: "triangle", pitch: 0.89, dur: 0.75 },
  spatial: { type: "sine", pitch: 1.06, dur: 1.45 },
  observation: { type: "triangle", pitch: 1, dur: 0.85 },
  estimation: { type: "sine", pitch: 0.84, dur: 1.15 },
  knowledge: { type: "sine", pitch: 1.19, dur: 1.25 },
  words: { type: "sine", pitch: 0.94, dur: 1.2, attack: 0.02 },
  numbers: { type: "square", pitch: 1, dur: 0.8, gain: 0.5 },
  arcade: { type: "square", pitch: 1, dur: 0.9, gain: 0.6 },
  strategy: { type: "triangle", pitch: 0.79, dur: 1.1 },
};
let voice: Voice | null = null;
/** Set the sound character for the game being played (its category), or null for the site's own. */
export function setSfxVoice(category: string | null) {
  voice = category ? (VOICES[category] ?? null) : null;
}
export function currentVoice() {
  return voice;
}

interface Note {
  f: number;
  at?: number;
  dur?: number;
  gain?: number;
  type?: OscillatorType;
  /** end frequency for a glide */
  to?: number;
  attack?: number;
}
function note(n: Note) {
  let { f, dur = 0.18, gain = 0.2, type = "sine", to, attack = 0.006 } = n;
  const at = n.at ?? 0;
  const b = bus();
  if (!b) return;
  // Square waves are kept as they are (ticks, coins); everything else takes the game's voice.
  if (voice && type !== "square") {
    f *= voice.pitch;
    if (to) to *= voice.pitch;
    dur *= voice.dur;
    if (voice.type) type = voice.type;
    if (voice.attack) attack = Math.max(attack, voice.attack);
    if (voice.gain) gain *= voice.gain;
  }
  const t = b.c.currentTime + at;
  const g = b.c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  g.connect(b.o);
  const o = b.c.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(f, t);
  if (to) o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.9);
  o.connect(g);
  o.start(t);
  o.stop(t + dur + 0.03);
}
function noise({ at = 0, dur = 0.12, gain = 0.15, from = 800, to = 3000, q = 1.2 }: { at?: number; dur?: number; gain?: number; from?: number; to?: number; q?: number }) {
  const b = bus();
  if (!b) return;
  if (!noiseBuf) {
    noiseBuf = b.c.createBuffer(1, b.c.sampleRate, b.c.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const t = b.c.currentTime + at;
  const src = b.c.createBufferSource();
  src.buffer = noiseBuf;
  const f = b.c.createBiquadFilter();
  f.type = "bandpass";
  f.Q.value = q;
  f.frequency.setValueAtTime(from, t);
  f.frequency.exponentialRampToValueAtTime(to, t + dur);
  const g = b.c.createGain();
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(gain, t + Math.min(0.03, dur / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(b.o);
  src.start(t, Math.random() * 0.5);
  src.stop(t + dur + 0.02);
}

export function buzz(ms: number | number[]) {
  if (!vibrationOn() || typeof navigator === "undefined" || !("vibrate" in navigator)) return;
  try {
    navigator.vibrate(ms);
  } catch {
    /* ignore */
  }
}

/** Semitones above A4 for a major-pentatonic ladder, used so rising combos always sound musical. */
const LADDER = [3, 5, 7, 10, 12, 15, 17, 19, 22, 24];
const lad = (k: number) => freqOf(LADDER[Math.max(0, Math.min(LADDER.length - 1, k))]!);
let lastTap = 0;

export const sfx = {
  /** Any press: a soft, short tick with a little pitch variation so repeated taps don't drone. */
  tap() {
    const b = bus();
    if (!b) return;
    const now = b.c.currentTime;
    if (now - lastTap < 0.03) return;
    lastTap = now;
    const f = 1500 * (0.94 + Math.random() * 0.12);
    note({ f, to: f * 0.62, dur: 0.045, gain: 0.07, type: "triangle", attack: 0.002 });
  },
  /** Picking or placing something (a tile, an option, a piece). */
  select(k = 0) {
    note({ f: lad(2 + (k % 5)), dur: 0.12, gain: 0.12, type: "triangle" });
  },
  /** A musical pad (memory grids): each index has its own note, like a little instrument. */
  pad(k: number) {
    const f = lad(k % LADDER.length);
    note({ f, dur: 0.32, gain: 0.16, type: "triangle" });
    note({ f: f * 2, dur: 0.22, gain: 0.04, type: "sine" });
  },
  /** Undo / remove / deselect. */
  back() {
    note({ f: 660, to: 440, dur: 0.1, gain: 0.08, type: "triangle" });
  },
  toggle(on: boolean) {
    note({ f: on ? 880 : 660, dur: 0.07, gain: 0.1, type: "triangle" });
    note({ f: on ? 1320 : 440, at: 0.06, dur: 0.09, gain: 0.1, type: "triangle" });
  },
  /** A right answer. `level` 0..5 climbs with the combo so streaks feel like they build. */
  correct(level = 0) {
    const l = Math.max(0, Math.min(5, Math.round(level)));
    fx("good", l);
    note({ f: lad(l), dur: 0.16, gain: 0.18, type: "triangle" });
    note({ f: lad(l + 2), at: 0.07, dur: 0.24, gain: 0.18, type: "triangle" });
    note({ f: lad(l + 2) * 2, at: 0.07, dur: 0.2, gain: 0.04, type: "sine" });
    if (l >= 3) note({ f: lad(l + 4), at: 0.14, dur: 0.3, gain: 0.12, type: "sine" });
    buzz(12);
  },
  /** A small win inside a round (a hit, a found word, a matched pair). */
  hit(k = 0) {
    fx("hit", k % 6);
    const f = lad(3 + (k % 6));
    note({ f, dur: 0.1, gain: 0.14, type: "triangle" });
    note({ f: f * 1.5, at: 0.035, dur: 0.12, gain: 0.08, type: "sine" });
  },
  coin() {
    fx("hit");
    note({ f: 988, dur: 0.07, gain: 0.12, type: "square" });
    note({ f: 1319, at: 0.06, dur: 0.18, gain: 0.1, type: "square" });
  },
  pop() {
    fx("hit");
    note({ f: 420, to: 1100, dur: 0.09, gain: 0.16, type: "sine", attack: 0.003 });
  },
  /** Partly right (close, off by one, one away). */
  near() {
    fx("near");
    note({ f: 523, dur: 0.14, gain: 0.14, type: "triangle" });
    note({ f: 587, at: 0.09, dur: 0.2, gain: 0.1, type: "triangle" });
    buzz(18);
  },
  /** A wrong answer: soft and low, not a buzzer. */
  wrong() {
    fx("bad");
    note({ f: 233, to: 175, dur: 0.22, gain: 0.2, type: "triangle" });
    note({ f: 185, to: 139, at: 0.09, dur: 0.3, gain: 0.16, type: "triangle" });
    noise({ dur: 0.08, gain: 0.05, from: 300, to: 200 });
    buzz([30, 40, 30]);
  },
  /** Last seconds of a round timer, and only that: it lights the edges of the room red. `final` is the last one. */
  tick(final = false) {
    fx("tick", final ? 1 : 0);
    note({ f: final ? 1175 : 880, dur: 0.05, gain: final ? 0.1 : 0.07, type: "square", attack: 0.002 });
  },
  timeUp() {
    fx("near");
    note({ f: 392, dur: 0.14, gain: 0.14, type: "triangle" });
    note({ f: 294, at: 0.12, dur: 0.28, gain: 0.14, type: "triangle" });
    buzz(60);
  },
  countdown(n: number) {
    fx("count", n > 0 ? 3 - n : 5);
    note({ f: n > 0 ? 587 : 1175, dur: n > 0 ? 0.12 : 0.32, gain: 0.16, type: "triangle" });
    if (n === 0) note({ f: 1760, at: 0.02, dur: 0.3, gain: 0.06, type: "sine" });
  },
  whoosh() {
    noise({ dur: 0.28, gain: 0.12, from: 400, to: 4000, q: 0.8 });
  },
  /** A board piece landing (strategy, puzzles). */
  place() {
    note({ f: 300, to: 180, dur: 0.08, gain: 0.2, type: "sine", attack: 0.002 });
    noise({ dur: 0.05, gain: 0.08, from: 2000, to: 900, q: 2 });
  },
  /** A card or tile turning over. */
  flip() {
    noise({ dur: 0.09, gain: 0.08, from: 1500, to: 5000, q: 1.5 });
  },
  /** Fireworks far off: a soft thump and a little crackle. Only noise, so it has no pitch to clash with a game's own notes. */
  bang() {
    const far = 0.75 + Math.random() * 0.5;
    noise({ dur: 0.3, gain: 0.3 * far, from: 420, to: 90, q: 0.7 });
    noise({ dur: 0.12, gain: 0.07 * far, from: 1500, to: 500, q: 0.6 });
    for (let i = 0; i < 4; i++) noise({ at: 0.28 + i * 0.07 + Math.random() * 0.05, dur: 0.035, gain: 0.03 * far, from: 3800, to: 2600, q: 2 });
  },
  /** A bump, crash or hit taken (arcade). */
  thud() {
    fx("bad");
    note({ f: 140, to: 60, dur: 0.25, gain: 0.3, type: "sine", attack: 0.002 });
    noise({ dur: 0.18, gain: 0.14, from: 900, to: 150, q: 0.7 });
    buzz(70);
  },
  jump(high = false) {
    note({ f: high ? 440 : 330, to: high ? 990 : 660, dur: 0.12, gain: 0.12, type: "triangle" });
  },
  /** Level or stage up. */
  levelUp() {
    fx("win");
    [0, 2, 4, 5].forEach((k, i) => note({ f: lad(k + 2), at: i * 0.06, dur: 0.18, gain: 0.12, type: "triangle" }));
  },
  /** A puzzle or board finished. */
  solved() {
    fx("win");
    [0, 2, 4, 7].forEach((k, i) => note({ f: lad(k), at: i * 0.07, dur: 0.3, gain: 0.13, type: "triangle" }));
    note({ f: lad(9), at: 0.3, dur: 0.5, gain: 0.07, type: "sine" });
    buzz([15, 40, 15]);
  },
  /** End of the whole game. quality 0..1 decides how triumphant it sounds. */
  finish(quality: number) {
    const q = Math.max(0, Math.min(1, quality));
    if (q < 0.25) {
      [5, 3, 0].forEach((k, i) => note({ f: lad(k), at: i * 0.12, dur: 0.35, gain: 0.12, type: "triangle" }));
      return;
    }
    const steps = q > 0.75 ? [0, 2, 4, 5, 7] : q > 0.5 ? [0, 2, 4, 5] : [0, 2, 4];
    steps.forEach((k, i) => note({ f: lad(k), at: i * 0.08, dur: 0.35, gain: 0.13, type: "triangle" }));
    const end = steps.length * 0.08;
    note({ f: lad(steps[steps.length - 1]!), at: end, dur: 0.7, gain: 0.1, type: "triangle" });
    note({ f: lad(steps[steps.length - 1]!) * 1.5, at: end, dur: 0.7, gain: 0.05, type: "sine" });
    buzz([20, 60, 20]);
  },
  /** Personal best sparkle on top of `finish`. */
  sparkle() {
    for (let i = 0; i < 6; i++) note({ f: lad(5 + ((i * 3) % 5)) * 2, at: 0.5 + i * 0.05, dur: 0.16, gain: 0.05, type: "sine" });
  },
  /** A whole run without a single miss: a bright rising run with a shimmer on top. */
  perfect() {
    fx("win", 5);
    [0, 2, 4, 5, 7, 9].forEach((k, i) => note({ f: lad(k), at: i * 0.055, dur: 0.28, gain: 0.11, type: "triangle" }));
    note({ f: lad(9) * 2, at: 0.33, dur: 0.8, gain: 0.06, type: "sine" });
    for (let i = 0; i < 8; i++) note({ f: lad(4 + ((i * 3) % 6)) * 2, at: 0.42 + i * 0.045, dur: 0.14, gain: 0.04, type: "sine" });
    buzz([20, 40, 20, 40, 20, 40, 90]);
  },
  /** A shard condensing out of light: a soft rising breath. */
  gemBorn() {
    noise({ dur: 0.45, gain: 0.03, from: 900, to: 5200, q: 2.4 });
    note({ f: lad(4), to: lad(7), dur: 0.4, gain: 0.03, type: "sine", attack: 0.12 });
  },
  /** A shard locking into the gem: a click, then one note in that stone's own key (k = which gem). */
  gemLock(k = 0) {
    noise({ dur: 0.04, gain: 0.12, from: 2600, to: 900, q: 0.8 });
    note({ f: lad(2 + (k % 5)), at: 0.02, dur: 0.6, gain: 0.11, type: "triangle" });
    note({ f: lad(2 + (k % 5)) * 2, at: 0.02, dur: 0.9, gain: 0.04, type: "sine" });
  },
  /** The three shards charging before they close: a tone that climbs, with two quickening pulses. */
  gemCharge(k = 0) {
    note({ f: lad(k % 5) / 2, to: lad(k % 5) * 1.5, dur: 0.95, gain: 0.06, type: "sine", attack: 0.2 });
    note({ f: lad(2 + (k % 5)), at: 0.2, dur: 0.16, gain: 0.05, type: "triangle" });
    note({ f: lad(4 + (k % 5)), at: 0.5, dur: 0.14, gain: 0.06, type: "triangle" });
  },
  /** The gem fusing: a deep clang with a glittering chord over it. */
  gemFuse(k = 0) {
    const root = 2 + (k % 5);
    note({ f: lad(root) / 4, dur: 1.3, gain: 0.2, type: "sine", attack: 0.004 });
    note({ f: lad(root) / 2, dur: 0.9, gain: 0.1, type: "triangle", attack: 0.004 });
    noise({ dur: 0.18, gain: 0.1, from: 3200, to: 500, q: 0.7 });
    [0, 2, 4, 7].forEach((d, i) => note({ f: lad(Math.min(9, root + d)) * (i === 3 ? 1 : 1), at: 0.05 + i * 0.045, dur: 1.1, gain: 0.07, type: "triangle" }));
    for (let i = 0; i < 7; i++) note({ f: lad(4 + ((i * 3) % 6)) * 2, at: 0.2 + i * 0.07, dur: 0.2, gain: 0.035, type: "sine" });
  },
  /** The streak flame catching: a soft whoosh. Big (a rescued streak) is deeper, longer and rings out. */
  flare(big = false) {
    if (!big) {
      noise({ dur: 0.38, gain: 0.11, from: 260, to: 1500, q: 0.8 });
      note({ f: lad(4), at: 0.07, dur: 0.3, gain: 0.07, type: "triangle" });
      buzz(20);
      return;
    }
    noise({ dur: 0.9, gain: 0.2, from: 160, to: 1900, q: 0.6 });
    noise({ at: 0.35, dur: 1, gain: 0.07, from: 1400, to: 380, q: 0.7 });
    note({ f: lad(0) / 4, to: lad(0) / 2, dur: 0.7, gain: 0.16, type: "sine", attack: 0.03 });
    [0, 2, 4, 7].forEach((k, i) => note({ f: lad(k), at: 0.16 + i * 0.07, dur: 0.7, gain: 0.08, type: "triangle" }));
    buzz([30, 40, 90]);
  },
  /** The sparks reaching the flame in the top bar: a small bright chime. */
  flareCaught() {
    [5, 7, 9].forEach((k, i) => note({ f: lad(k), at: i * 0.045, dur: 0.24, gain: 0.07, type: "triangle" }));
    buzz(12);
  },
  /** A slider moving; t is its position 0..1. */
  slide(t: number) {
    note({ f: 500 + 700 * t, dur: 0.025, gain: 0.04, type: "triangle", attack: 0.002 });
  },
  /** One blip while a score counts up. */
  blip(t: number) {
    note({ f: 600 + 900 * t, dur: 0.03, gain: 0.035, type: "square", attack: 0.002 });
  },
};

/** Map a PointsLine-style combo multiplier (1.0..1.5) to a correct() level 0..5. */
export const comboLevel = (multiplier: number) => Math.round((multiplier - 1) * 10);
