import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { SITE } from "@/platform/config";
import { createRng } from "@/platform/rng";
import type { RoundOutcome } from "@/platform/types";

/**
 * Local Time: "It's 09:00 in Stockholm. What time is it in Tokyo?"
 * Offsets come from the browser's own time-zone database (Intl), on the puzzle's date,
 * so summer time is real: everyone playing the same daily gets the same answers.
 */

export const ROUNDS = 8;
export const ROUND_MS = 12_000;
export const SPEED: SpeedCurve = { max: 150, windowMs: ROUND_MS, fastestMs: 1200, power: 1.5 };

export interface Place {
  city: string;
  country: string;
  tz: string;
  tier: 1 | 2 | 3;
}

const P = (city: string, country: string, tz: string, tier: 1 | 2 | 3): Place => ({ city, country, tz, tier });
export const PLACES: Place[] = [
  P("London", "United Kingdom", "Europe/London", 1),
  P("New York", "United States", "America/New_York", 1),
  P("Tokyo", "Japan", "Asia/Tokyo", 1),
  P("Paris", "France", "Europe/Paris", 1),
  P("Sydney", "Australia", "Australia/Sydney", 1),
  P("Los Angeles", "United States", "America/Los_Angeles", 1),
  P("Dubai", "United Arab Emirates", "Asia/Dubai", 1),
  P("Beijing", "China", "Asia/Shanghai", 1),
  P("Moscow", "Russia", "Europe/Moscow", 1),
  P("Stockholm", "Sweden", "Europe/Stockholm", 1),
  P("Rio de Janeiro", "Brazil", "America/Sao_Paulo", 1),
  P("Bangkok", "Thailand", "Asia/Bangkok", 1),
  P("Chicago", "United States", "America/Chicago", 2),
  P("Denver", "United States", "America/Denver", 2),
  P("Mexico City", "Mexico", "America/Mexico_City", 2),
  P("Buenos Aires", "Argentina", "America/Argentina/Buenos_Aires", 2),
  P("Cairo", "Egypt", "Africa/Cairo", 2),
  P("Nairobi", "Kenya", "Africa/Nairobi", 2),
  P("Lagos", "Nigeria", "Africa/Lagos", 2),
  P("Johannesburg", "South Africa", "Africa/Johannesburg", 2),
  P("Istanbul", "Turkey", "Europe/Istanbul", 2),
  P("Singapore", "Singapore", "Asia/Singapore", 2),
  P("Seoul", "South Korea", "Asia/Seoul", 2),
  P("Jakarta", "Indonesia", "Asia/Jakarta", 2),
  P("Auckland", "New Zealand", "Pacific/Auckland", 2),
  P("Honolulu", "United States", "Pacific/Honolulu", 2),
  P("Reykjavík", "Iceland", "Atlantic/Reykjavik", 2),
  P("Athens", "Greece", "Europe/Athens", 2),
  P("Karachi", "Pakistan", "Asia/Karachi", 2),
  P("Perth", "Australia", "Australia/Perth", 2),
  P("Lima", "Peru", "America/Lima", 2),
  P("Anchorage", "United States", "America/Anchorage", 2),
  P("Mumbai", "India", "Asia/Kolkata", 3),
  P("Tehran", "Iran", "Asia/Tehran", 3),
  P("Kathmandu", "Nepal", "Asia/Kathmandu", 3),
  P("Adelaide", "Australia", "Australia/Adelaide", 3),
  P("Darwin", "Australia", "Australia/Darwin", 3),
  P("St. John's", "Canada", "America/St_Johns", 3),
  P("Kabul", "Afghanistan", "Asia/Kabul", 3),
  P("Yangon", "Myanmar", "Asia/Yangon", 3),
  P("Colombo", "Sri Lanka", "Asia/Colombo", 3),
  P("Kiritimati", "Kiribati", "Pacific/Kiritimati", 3),
  P("Pago Pago", "American Samoa", "Pacific/Pago_Pago", 3),
];

const TIERS: (1 | 2 | 3)[] = [1, 1, 1, 2, 2, 2, 3, 3];

/** The moment the puzzle is set: noon UTC on the puzzle's date (daily and ghost seeds), or today for free play. */
export function instantFor(seed: string, now = new Date()): number {
  const puzzle = /^daily:(\d+):/.exec(seed);
  if (puzzle) {
    const [y, mo, d] = SITE.launchDate.split("-").map(Number);
    return Date.UTC(y!, mo! - 1, d! + Number(puzzle[1]) - 1, 12);
  }
  const m = /(\d{4})-(\d{2})-(\d{2})/.exec(seed);
  if (m) return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12);
  return Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate(), 12);
}

const fmtCache = new Map<string, Intl.DateTimeFormat>();
/** Minutes ahead of UTC for a zone at an instant (e.g. 330 for India). */
export function offsetMinutes(tz: string, at: number): number {
  let f = fmtCache.get(tz);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric" });
    fmtCache.set(tz, f);
  }
  const p = Object.fromEntries(f.formatToParts(new Date(at)).map((x) => [x.type, x.value]));
  const local = Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day), Number(p.hour) % 24, Number(p.minute));
  return Math.round((local - Math.floor(at / 60000) * 60000) / 60000);
}

/** A time of day in minutes plus a day shift (-1, 0, +1). */
export interface Clock {
  min: number;
  day: number;
}
export const clockKey = (c: Clock) => `${c.day}:${c.min}`;
export const hhmm = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const norm = (total: number): Clock => ({ min: ((total % 1440) + 1440) % 1440, day: Math.floor(total / 1440) });

export interface Round {
  index: number;
  from: Place;
  to: Place;
  /** Local time in `from`. */
  at: number;
  /** to - from, minutes */
  diff: number;
  answer: Clock;
  options: Clock[];
}

export function createRounds(seed: string, now?: Date): Round[] {
  const rng = createRng(`localtime:${seed}`);
  const when = instantFor(seed, now);
  const off = new Map(PLACES.map((p) => [p.tz, offsetMinutes(p.tz, when)]));
  const used = new Set<string>();
  return TIERS.map((tier, index) => {
    for (let attempt = 0; attempt < 10_000; attempt++) {
      const from = rng.pick(PLACES.filter((p) => p.tier <= Math.min(tier, 2)));
      const to = rng.pick(PLACES.filter((p) => p.tier === tier || (tier === 3 && attempt > 5000)));
      if (from === to || used.has(from.city) || used.has(to.city)) continue;
      const diff = off.get(to.tz)! - off.get(from.tz)!;
      if (Math.abs(diff) < 60) continue;
      used.add(from.city).add(to.city);
      // Late rounds start late in the evening or early in the morning, so the date flips.
      const hour = index >= 4 ? rng.pick([0, 1, 2, 3, 20, 21, 22, 23]) : rng.int(6, 20);
      const at = hour * 60 + (rng.next() < 0.25 ? 30 : 0);
      const answer = norm(at + diff);
      // Decoys: an hour either side, and the classic mistake of going the wrong way.
      const cands = [at - diff, at + diff + 60, at + diff - 60, at + diff + 120, at + diff - 120, at + diff + (diff % 60 ? 30 : 180)].map(norm);
      const seen = new Set([clockKey(answer)]);
      const decoys: Clock[] = [];
      for (const c of [cands[0]!, ...rng.shuffle(cands.slice(1))]) {
        if (decoys.length < 3 && !seen.has(clockKey(c))) (seen.add(clockKey(c)), decoys.push(c));
      }
      return { index, from, to, at, diff, answer, options: rng.shuffle([answer, ...decoys]) };
    }
    throw new Error(`localtime: no round ${index}`);
  });
}

export interface Answer extends RoundOutcome {
  picked: Clock | null;
  correct: boolean;
  speed: number;
  multiplier: number;
}

export function scoreAnswer(r: Round, picked: Clock | null, ms: number, streak: number): Answer {
  const correct = !!picked && clockKey(picked) === clockKey(r.answer);
  if (!correct) return { picked, correct, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const speed = speedBonus(ms, SPEED);
  const multiplier = comboMultiplier(streak);
  return { picked, correct, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 0.5 + speed / SPEED.max / 2 };
}

/** "−5 h", "+5 h 30 min" */
export function diffLabel(diff: number): string {
  const sign = diff < 0 ? "−" : "+";
  const a = Math.abs(diff);
  return `${sign}${Math.floor(a / 60)} h${a % 60 ? ` ${a % 60} min` : ""}`;
}
