"use client";

import { freqOf, tone } from "./audio";

/*
 * Extra synth voices and music-theory helpers for the Sound & Rhythm games (Dropout, Sour Note,
 * Landing). Built only from kit/audio.ts voices, so the site volume setting still applies.
 */

/** A glassy bell: a sine plus a quieter, faster-fading inharmonic partial. */
export function bell(freq: number, { at, dur = 1.1, gain = 0.22 }: { at?: number; dur?: number; gain?: number } = {}) {
  tone(freq, { at, dur, type: "sine", gain });
  tone(freq * 2.76, { at, dur: dur * 0.35, type: "sine", gain: gain * 0.35 });
}

/** A short electric-piano chord stab. `notes` are frequencies. */
export function keys(notes: readonly number[], { at, dur = 0.32, gain = 0.12 }: { at?: number; dur?: number; gain?: number } = {}) {
  for (const f of notes) tone(f, { at, dur, type: "triangle", gain });
}

/** A buzzy square-wave lead, like an old game console. */
export function chip(freq: number, { at, dur = 0.18, gain = 0.09 }: { at?: number; dur?: number; gain?: number } = {}) {
  tone(freq, { at, dur, type: "square", gain });
}

/** Semitone offsets of the major scale, degree 0..6. */
export const MAJOR = [0, 2, 4, 5, 7, 9, 11] as const;

/** Semitones (from A4) of a scale degree in a major key on `tonic`; degrees may run past 6 or below 0. */
export function degreeToSemi(tonic: number, degree: number): number {
  const oct = Math.floor(degree / 7);
  const d = ((degree % 7) + 7) % 7;
  return tonic + oct * 12 + MAJOR[d]!;
}

/** The triad on a scale degree (0 = I, 3 = IV, 4 = V, 5 = vi), as semitones from A4. */
export function triad(tonic: number, degree: number): number[] {
  return [degree, degree + 2, degree + 4].map((d) => degreeToSemi(tonic, d));
}

export const hz = (semis: readonly number[]) => semis.map(freqOf);
