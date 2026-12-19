import { comboMultiplier } from "@/games/kit/scoring";
import { createRng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/*
 * Lanes: a rhythm game. A synthesised groove plays; notes slide down the lanes and land on the
 * hit line exactly on the music. Tap the lane as a note lands. A hit plays its melody note, so the
 * tune only sounds whole when you play it well.
 *
 * Every chart is generated from the seed: key, tempo, chord progression, drum pattern and the note
 * rhythm per bar. Three sections get busier: quarter notes, then eighths, then syncopation and
 * two-lane chords. Notes always sit on the eighth-note grid, so they fall on the groove.
 *
 * Times in the chart are ms from "song zero" (the first beat of bar 0, the count-in bar).
 */

export const LANES_PER: Record<DifficultyId, number> = { easy: 3, normal: 4, hard: 4 };
export const PERFECT_MS = 50;
export const GOOD_MS = 110;
/** A tap further than this from any note is a stray tap. */
export const CATCH_MS = 160;
export const PERFECT_POINTS = 20;
export const GOOD_POINTS = 10;

export interface ChartNote {
  /** index in the chart */
  i: number;
  lane: number;
  /** ms from song zero */
  t: number;
  /** semitones from A4 */
  pitch: number;
  bar: number;
}

export type DrumHit = { t: number; kind: "kick" | "snare" | "hat" | "open" | "clap" };

export interface Chart {
  bpm: number;
  lanes: number;
  beatMs: number;
  /** bars with notes (the count-in bar 0 and the last ring-out bar come on top) */
  bars: number;
  notes: ChartNote[];
  drums: DrumHit[];
  /** one bass note per eighth that has one */
  bassline: { t: number; pitch: number; dur: number }[];
  /** chord per bar (semitones from A4, low to high) for the pad */
  chords: { t: number; notes: number[]; dur: number }[];
  /** when the song is over (ms) */
  endMs: number;
  /** section boundaries (bar numbers where a new section starts) */
  sections: number[];
}

/** Chord roots as scale degrees in a major key, with a quality. */
const PROGRESSIONS: [number, "maj" | "min"][][] = [
  [[0, "maj"], [7, "maj"], [9, "min"], [5, "maj"]], // I V vi IV
  [[9, "min"], [5, "maj"], [0, "maj"], [7, "maj"]], // vi IV I V
  [[0, "maj"], [9, "min"], [5, "maj"], [7, "maj"]], // I vi IV V
  [[5, "maj"], [0, "maj"], [7, "maj"], [9, "min"]], // IV I V vi
  [[0, "maj"], [4, "min"], [5, "maj"], [7, "maj"]], // I iii IV V
];

/** Rhythms per bar on the eighth grid (0..7), by section level. */
const RHYTHMS: number[][][] = [
  [[0, 2, 4, 6], [0, 2, 4], [0, 4, 6], [0, 2, 6], [0, 2, 4, 6]],
  [[0, 2, 3, 4, 6], [0, 1, 2, 4, 6], [0, 2, 4, 5, 6], [0, 2, 4, 6, 7], [0, 1, 2, 4, 5, 6], [0, 2, 3, 4, 6, 7]],
  [[0, 1, 3, 4, 6], [0, 3, 4, 6, 7], [0, 2, 3, 5, 6], [0, 1, 3, 5, 6, 7], [0, 3, 6], [0, 1, 2, 3, 4, 6], [0, 2, 3, 4, 5, 6, 7]],
];

const BARS_PER_SECTION = 8;

export function createChart(seed: string, difficulty: DifficultyId = "normal"): Chart {
  const rng = createRng(`lanes:${seed}:${difficulty}`);
  const lanes = LANES_PER[difficulty];
  const bpm = difficulty === "easy" ? rng.int(92, 100) : difficulty === "hard" ? rng.int(118, 126) : rng.int(104, 112);
  const beatMs = 60_000 / bpm;
  const eighth = beatMs / 2;
  const barMs = beatMs * 4;
  const key = rng.int(-9, -3); // tonic, semitones from A4 (C4 .. F#4 region)
  const prog = rng.pick(PROGRESSIONS);
  const sections = difficulty === "easy" ? 2 : 3;
  const bars = sections * BARS_PER_SECTION;
  const notes: ChartNote[] = [];
  const drums: DrumHit[] = [];
  const bassline: Chart["bassline"] = [];
  const chords: Chart["chords"] = [];

  let lane = rng.int(0, lanes - 1);
  for (let b = 0; b < bars; b++) {
    const level = Math.min(2, Math.floor(b / BARS_PER_SECTION) + (difficulty === "hard" ? 1 : 0)) as 0 | 1 | 2;
    const barStart = (b + 1) * barMs; // bar 0 is the count-in
    const [deg, q] = prog[b % 4]!;
    const root = key + deg;
    const third = q === "maj" ? 4 : 3;
    // Lane k plays chord tone k (root, third, fifth, octave), so higher lanes sound higher.
    const tones = [root, root + third, root + 7, root + 12];
    chords.push({ t: barStart, notes: [root - 12, root - 12 + third, root - 12 + 7], dur: barMs / 1000 });
    // The last bar of each section is a breather with a long note on beat one.
    const breather = b % BARS_PER_SECTION === BARS_PER_SECTION - 1;
    const rhythm = breather ? [0, 4] : rng.pick(RHYTHMS[level]!);
    rhythm.forEach((pos) => {
      // A melodic walk: mostly steps, sometimes a leap, never off the board.
      const r = rng.next();
      const step = r < 0.25 ? 0 : r < 0.75 ? (rng.next() < 0.5 ? -1 : 1) : rng.next() < 0.5 ? -2 : 2;
      lane = Math.max(0, Math.min(lanes - 1, lane + step));
      // Two identical lanes on neighbouring eighths are fine; three in a row get nudged.
      const prev = notes[notes.length - 1];
      const prev2 = notes[notes.length - 2];
      if (prev && prev2 && prev.lane === lane && prev2.lane === lane) lane = (lane + 1 + rng.int(0, lanes - 2)) % lanes;
      const t = barStart + pos * eighth;
      notes.push({ i: notes.length, lane, t, pitch: tones[lane]!, bar: b });
      // Chords: in the busiest section, strong beats sometimes ask for two lanes at once.
      if (level === 2 && (pos === 0 || pos === 4) && rng.next() < 0.45) {
        const other = lane === 0 ? lane + 2 : lane >= lanes - 1 ? lane - 2 : lane + (rng.next() < 0.5 ? -1 : 1);
        if (other >= 0 && other < lanes && other !== lane) notes.push({ i: notes.length, lane: other, t, pitch: tones[other]!, bar: b });
      }
    });
    // Drums
    for (let e = 0; e < 8; e++) {
      const t = barStart + e * eighth;
      const busy = level >= 1;
      if (e === 0 || e === 4 || (busy && e === 5 && b % 2 === 1) || (level === 2 && e === 7 && b % 4 === 3)) drums.push({ t, kind: "kick" });
      if (e === 2 || e === 6) drums.push({ t, kind: level === 2 && b % 2 === 0 && e === 6 ? "clap" : "snare" });
      if (e % 2 === 1 || busy) drums.push({ t, kind: level === 2 && e === 7 && breather ? "open" : "hat" });
    }
    // Bass: roots on the beat, eighths from section two.
    for (let e = 0; e < 8; e++) {
      if (level === 0 && e % 2 === 1) continue;
      const octave = level >= 1 && e % 4 === 3 ? 12 : 0;
      bassline.push({ t: barStart + e * eighth, pitch: root - 24 + octave, dur: (level === 0 ? beatMs : eighth) / 1000 * 0.9 });
    }
  }
  // Count-in: four hats and a kick on one.
  for (let k = 0; k < 4; k++) drums.push({ t: k * beatMs, kind: k === 0 ? "kick" : "hat" });
  // Ring-out bar: a kick, a crash-ish open hat and the tonic chord.
  const outro = (bars + 1) * barMs;
  drums.push({ t: outro, kind: "kick" }, { t: outro, kind: "open" });
  chords.push({ t: outro, notes: [key - 12, key - 8, key - 5, key], dur: 2.2 });
  bassline.push({ t: outro, pitch: key - 24, dur: 1.4 });
  notes.push({ i: notes.length, lane: Math.floor(lanes / 2), t: outro, pitch: key + 12, bar: bars - 1 });
  drums.sort((a, b) => a.t - b.t);
  notes.sort((a, b) => a.t - b.t || a.lane - b.lane).forEach((n, i) => (n.i = i));
  return { bpm, lanes, beatMs, bars, notes, drums, bassline, chords, endMs: outro + 1800, sections: Array.from({ length: sections }, (_, k) => k * BARS_PER_SECTION) };
}

export type Judgement = "perfect" | "good" | "miss";

export function judge(errMs: number): Judgement {
  const e = Math.abs(errMs);
  return e <= PERFECT_MS ? "perfect" : e <= GOOD_MS ? "good" : "miss";
}

/** The combo multiplier climbs one step every 8 notes in a row: x1.1 at 8 ... x1.5 at 40. */
export const multiplierFor = (combo: number) => comboMultiplier(Math.floor(combo / 8));

export function notePoints(j: Judgement, combo: number): number {
  if (j === "miss") return 0;
  return Math.round((j === "perfect" ? PERFECT_POINTS : GOOD_POINTS) * multiplierFor(combo));
}

/**
 * Find the note a tap at `t` (ms) in `lane` is meant for: the nearest unjudged note in that lane
 * within CATCH_MS. Returns its index, or -1 for a stray tap.
 */
export function noteFor(notes: readonly ChartNote[], judged: { has(i: number): boolean }, lane: number, t: number): number {
  let best = -1;
  let bestD = Infinity;
  for (const n of notes) {
    if (n.t - t > CATCH_MS) break;
    if (n.lane !== lane || judged.has(n.i)) continue;
    const d = Math.abs(n.t - t);
    if (d <= CATCH_MS && d < bestD) [best, bestD] = [n.i, d];
  }
  return best;
}

export interface Hit {
  note: number;
  j: Judgement;
  err: number;
  points: number;
}

/** One RoundOutcome per bar (about 24), so the share pattern reads as the song. */
export function barOutcomes(chart: Chart, hits: readonly Hit[]): RoundOutcome[] {
  const byNote = new Map(hits.map((h) => [h.note, h]));
  return Array.from({ length: chart.bars }, (_, b) => {
    const ns = chart.notes.filter((n) => n.bar === b);
    const got = ns.map((n) => byNote.get(n.i));
    const q = ns.length ? got.reduce((a, h) => a + (h?.j === "perfect" ? 1 : h?.j === "good" ? 0.6 : 0), 0) / ns.length : 1;
    return { quality: Math.round(q * 100) / 100, points: got.reduce((a, h) => a + (h?.points ?? 0), 0) };
  });
}

/** Letter-free summary tag for the end card. */
export function rankOf(accuracy: number, misses: number): string {
  if (misses === 0) return accuracy >= 0.95 ? "All perfect!" : "Full combo!";
  if (accuracy >= 0.85) return "Great groove";
  if (accuracy >= 0.6) return "Nice rhythm";
  return "Keep at it";
}
