import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Hue: a colour is shown for a few seconds, then you mix it back from memory with
 * hue / saturation / brightness sliders. Scored by perceptual distance (CIEDE2000).
 */

export const ROUNDS = 5;
export const SHOW_MS = 3000;

export interface Hsb {
  h: number; // 0..360
  s: number; // 0..1
  b: number; // 0..1
}

export interface HueRound {
  target: Hsb;
  start: Hsb;
}

/** The least brightness at which a hue is still a colour of its own: dark orange is brown and dark yellow is olive. */
const clear = (h: number) => 0.6 + 0.24 * Math.exp(-(((h - 48) / 34) ** 2));

export function createRounds(seed: string): HueRound[] {
  const rng = createRng(`hue:${seed}`);
  const hues: number[] = [];
  const out: HueRound[] = [];
  for (let i = 0; i < ROUNDS; i++) {
    // Spread hues over the day so it isn't five blues.
    let h = 0;
    for (let k = 0; k < 40; k++) {
      h = rng.range(0, 360);
      if (hues.every((o) => Math.min(Math.abs(o - h), 360 - Math.abs(o - h)) > 45)) break;
    }
    hues.push(h);
    const target = { h, s: rng.range(0.52, 0.95), b: rng.range(clear(h), 0.97) };
    const start = { h: (h + rng.range(110, 250)) % 360, s: 0.6, b: 0.72 };
    out.push({ target, start });
  }
  return out;
}

export function hsbToRgb({ h, s, b }: Hsb): [number, number, number] {
  const f = (n: number) => {
    const k = (n + h / 60) % 6;
    return b - b * s * Math.max(0, Math.min(k, 4 - k, 1));
  };
  return [f(5), f(3), f(1)].map((v) => Math.round(v * 255)) as [number, number, number];
}

export function toCss(c: Hsb): string {
  const [r, g, bl] = hsbToRgb(c);
  return `rgb(${r} ${g} ${bl})`;
}

function rgbToLab([r, g, b]: [number, number, number]): [number, number, number] {
  const lin = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const R = lin(r);
  const G = lin(g);
  const B = lin(b);
  const x = (R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047;
  const y = R * 0.2126 + G * 0.7152 + B * 0.0722;
  const z = (R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(y) - 16, 500 * (f(x) - f(y)), 200 * (f(y) - f(z))];
}

/** CIEDE2000 colour difference. ~1 is barely visible, ~10 clearly different, 50+ unrelated. */
export function deltaE2000(a: Hsb, b: Hsb): number {
  const [L1, a1, b1] = rgbToLab(hsbToRgb(a));
  const [L2, a2, b2] = rgbToLab(hsbToRgb(b));
  const rad = Math.PI / 180;
  const C1 = Math.hypot(a1, b1);
  const C2 = Math.hypot(a2, b2);
  const Cm = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Cm ** 7 / (Cm ** 7 + 25 ** 7)));
  const a1p = a1 * (1 + G);
  const a2p = a2 * (1 + G);
  const C1p = Math.hypot(a1p, b1);
  const C2p = Math.hypot(a2p, b2);
  const h1p = (Math.atan2(b1, a1p) / rad + 360) % 360;
  const h2p = (Math.atan2(b2, a2p) / rad + 360) % 360;
  const dLp = L2 - L1;
  const dCp = C2p - C1p;
  let dhp = 0;
  if (C1p * C2p !== 0) {
    dhp = h2p - h1p;
    if (dhp > 180) dhp -= 360;
    else if (dhp < -180) dhp += 360;
  }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp * rad) / 2);
  const Lpm = (L1 + L2) / 2;
  const Cpm = (C1p + C2p) / 2;
  let hpm = h1p + h2p;
  if (C1p * C2p !== 0) {
    if (Math.abs(h1p - h2p) > 180) hpm += h1p + h2p < 360 ? 360 : -360;
    hpm /= 2;
  }
  const T = 1 - 0.17 * Math.cos((hpm - 30) * rad) + 0.24 * Math.cos(2 * hpm * rad) + 0.32 * Math.cos((3 * hpm + 6) * rad) - 0.2 * Math.cos((4 * hpm - 63) * rad);
  const dTheta = 30 * Math.exp(-(((hpm - 275) / 25) ** 2));
  const Rc = 2 * Math.sqrt(Cpm ** 7 / (Cpm ** 7 + 25 ** 7));
  const Sl = 1 + (0.015 * (Lpm - 50) ** 2) / Math.sqrt(20 + (Lpm - 50) ** 2);
  const Sc = 1 + 0.045 * Cpm;
  const Sh = 1 + 0.015 * Cpm * T;
  const Rt = -Math.sin(2 * dTheta * rad) * Rc;
  return Math.sqrt((dLp / Sl) ** 2 + (dCp / Sc) ** 2 + (dHp / Sh) ** 2 + Rt * (dCp / Sc) * (dHp / Sh));
}

/** 0..100 "match": 100 identical, 0 at ΔE 40 or worse. */
export function matchPercent(dE: number): number {
  return Math.max(0, Math.round((100 - dE * 2.5) * 10) / 10);
}

export interface HueResult extends RoundOutcome {
  dE: number;
  match: number;
}

/** Up to 200 a round (1000 for a perfect day). Steeper near the top: 90% ≈ 162, 75% ≈ 106. */
export function scoreGuess(target: Hsb, guess: Hsb): HueResult {
  const dE = deltaE2000(target, guess);
  const match = matchPercent(dE);
  const points = Math.round(200 * (match / 100) ** 2);
  return { dE, match, points, quality: match / 100 };
}

export function describe(target: Hsb, guess: Hsb): string {
  const tips: string[] = [];
  let dh = guess.h - target.h;
  if (dh > 180) dh -= 360;
  if (dh < -180) dh += 360;
  if (target.s > 0.15 && Math.abs(dh) > 8) tips.push(`hue ${Math.round(Math.abs(dh))}° off`);
  if (Math.abs(guess.s - target.s) > 0.08) tips.push(guess.s > target.s ? "too saturated" : "too washed out");
  if (Math.abs(guess.b - target.b) > 0.08) tips.push(guess.b > target.b ? "too bright" : "too dark");
  return tips.length ? tips.join(" · ") : "spot on";
}
