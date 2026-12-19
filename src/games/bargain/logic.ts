import { comboMultiplier, speedBonus, type SpeedCurve } from "@/games/kit/scoring";
import { createRng, type Rng } from "@/platform/rng";
import type { DifficultyId, RoundOutcome } from "@/platform/types";

/**
 * Bargain: quick shop maths. Discounts, tips, tax, change, totals, "what % off is that?" and
 * "which pack is cheaper per item?". Twelve price tags, a few seconds each. The wrong options are
 * the classic slips: the discount instead of the price, subtracting the percent as dollars,
 * borrowing wrong when giving change, adding stacked discounts.
 *
 * All money is kept in whole cents so nothing drifts.
 */

export const ROUNDS = 12;
export const ROUND_MS_BY: Record<DifficultyId, number> = { easy: 16_000, normal: 12_000, hard: 10_000 };

export type Kind = "discount" | "tip" | "tax" | "change" | "total" | "percent" | "stacked" | "split" | "deal";

export interface Deal {
  qty: number;
  /** Price for the pack, cents. */
  price: number;
}

export interface Question {
  kind: Kind;
  /** Short label above the question ("25% off"). */
  tag: string;
  /** The question line. */
  text: string;
  /** Answer options as display strings. For "deal", the two packs. */
  options: string[];
  answer: number;
  deals?: Deal[];
  /** One line on the right working, shown after answering. */
  why: string;
}

export const money = (cents: number): string => {
  const neg = cents < 0;
  const c = Math.abs(Math.round(cents));
  const s = c % 100 === 0 ? `$${c / 100}` : `$${Math.floor(c / 100)}.${String(c % 100).padStart(2, "0")}`;
  return neg ? `−${s}` : s;
};

/** Correct value plus up to three distinct wrong values, all positive, shuffled. */
function choices(rng: Rng, right: number, wrong: number[], near: number, fmt: (n: number) => string): { options: string[]; answer: number } {
  const set = new Set<number>([right]);
  const picks = [right];
  for (const w of wrong) if (w > 0 && !set.has(w) && fmt(w) !== fmt(right) && picks.length < 4) (set.add(w), picks.push(w));
  for (let k = 1; picks.length < 4; k++) {
    const w = right + near * (k % 2 ? Math.ceil(k / 2) : -Math.ceil(k / 2));
    if (w > 0 && !set.has(w)) (set.add(w), picks.push(w));
  }
  const order = rng.shuffle([0, 1, 2, 3]);
  return { options: order.map((i) => fmt(picks[i]!)), answer: order.indexOf(0) };
}

const pct = (n: number) => `${n}%`;

function discount(rng: Rng, hard: boolean): Question {
  const p = hard ? rng.pick([15, 35, 40, 45, 12.5, 30]) : rng.pick([10, 20, 25, 50, 30]);
  const base = (p === 12.5 ? rng.int(2, 12) * 8 : hard ? rng.int(6, 36) * 5 : rng.int(2, 15) * 10) * 100;
  const off = Math.round((base * p) / 100);
  const right = base - off;
  const alt = base - Math.round((base * (p + (p >= 40 ? -10 : 10))) / 100);
  return { kind: "discount", tag: `${pct(p)} off`, text: `${money(base)}, ${pct(p)} off. What do you pay?`, ...choices(rng, right, [off, base - p * 100, alt], 500, money), why: `${pct(p)} of ${money(base)} is ${money(off)}, so ${money(right)}` };
}

function tip(rng: Rng, hard: boolean): Question {
  const p = hard ? rng.pick([15, 18, 12, 22]) : rng.pick([10, 15, 20]);
  const bill = (hard ? rng.int(12, 48) * 5 : rng.int(2, 12) * 10) * 100;
  const t = Math.round((bill * p) / 100);
  const right = bill + t;
  return { kind: "tip", tag: `${pct(p)} tip`, text: `The bill is ${money(bill)}. With a ${pct(p)} tip, the total is?`, ...choices(rng, right, [bill + p * 100, bill + Math.round((bill * (p + 5)) / 100), bill + Math.round((bill * (p - 5)) / 100), t], 200, money), why: `${pct(p)} of ${money(bill)} is ${money(t)}, so ${money(right)}` };
}

function tax(rng: Rng, hard: boolean): Question {
  const p = hard ? rng.pick([6, 8, 7, 12, 15]) : rng.pick([10, 20, 5]);
  const net = (hard ? rng.int(9, 45) * 5 : rng.int(2, 15) * 10) * 100;
  const t = Math.round((net * p) / 100);
  const right = net + t;
  return { kind: "tax", tag: `+${pct(p)} tax`, text: `${money(net)} before tax. With ${pct(p)} tax added, it costs?`, ...choices(rng, right, [net + p * 100, net + p * 10, net + Math.round((net * (p + 2)) / 100), net - t], 100, money), why: `${pct(p)} of ${money(net)} is ${money(t)}, so ${money(right)}` };
}

function change(rng: Rng, hard: boolean): Question {
  const paid = rng.pick(hard ? [50, 100, 20] : [10, 20]) * 100;
  let cost = rng.int(Math.round(paid * 0.25), paid - 105);
  if (!hard) cost = Math.round(cost / 5) * 5;
  if (cost % 10 === 0) cost += 5;
  const right = paid - cost;
  // Classic slips: borrowing wrong in the dollars or in the cents.
  return { kind: "change", tag: `Change`, text: `It costs ${money(cost)}. You pay with ${money(paid)}. Your change?`, ...choices(rng, right, [right + 100, right - 100, right + 10, right - 10, right + 90], 100, money), why: `${money(paid)} − ${money(cost)} = ${money(right)}` };
}

function total(rng: Rng, hard: boolean): Question {
  const n = rng.int(2, hard ? 7 : 5);
  const each = hard ? rng.int(11, 79) * 5 : rng.int(3, 18) * 25;
  const extra = hard ? rng.int(11, 79) * 5 : rng.int(2, 12) * 50;
  const right = n * each + extra;
  const [many, one] = rng.pick([["coffees", "a muffin"], ["tickets", "a popcorn"], ["notebooks", "a pen"], ["bagels", "a juice"], ["stamps", "an envelope"]] as const);
  return { kind: "total", tag: `Basket`, text: `${n} ${many} at ${money(each)} each and ${one} at ${money(extra)}. Total?`, ...choices(rng, right, [(n - 1) * each + extra, n * each + extra - 100, n * each + extra + 50, n * (each + extra)], 100, money), why: `${n} × ${money(each)} = ${money(n * each)}, plus ${money(extra)}` };
}

function percent(rng: Rng, hard: boolean): Question {
  const p = hard ? rng.pick([15, 35, 40, 60, 12, 45]) : rng.pick([10, 20, 25, 50, 75]);
  const was = (hard ? rng.int(2, 16) * 25 : rng.int(1, 10) * 20) * 100;
  const now = was - (was * p) / 100;
  if (!Number.isInteger(now)) return percent(rng, hard);
  const naive = Math.round(((was - now) / now) * 100);
  return { kind: "percent", tag: `How much off?`, text: `Was ${money(was)}, now ${money(now)}. What percent off?`, ...choices(rng, p, [naive, 100 - p, p + 5, p - 5, p + 10], 5, pct), why: `${money(was - now)} off ${money(was)} is ${pct(p)}` };
}

function stacked(rng: Rng): Question {
  const [a, b] = rng.pick([[20, 10], [50, 20], [30, 10], [20, 25], [40, 50], [10, 10], [50, 50], [25, 20]] as const);
  const base = rng.int(1, 6) * 4000;
  const right = Math.round((base * (100 - a) * (100 - b)) / 10000);
  return { kind: "stacked", tag: `${a}% + ${b}% off`, text: `${money(base)}, ${pct(a)} off, then ${pct(b)} off the new price. You pay?`, ...choices(rng, right, [Math.round((base * (100 - a - b)) / 100), Math.round((base * (100 - a)) / 100), right + 200], 200, money), why: `${money(base)} → ${money(Math.round((base * (100 - a)) / 100))} → ${money(right)}, not ${pct(a + b)} off` };
}

function split(rng: Rng, hard: boolean): Question {
  const people = rng.int(3, hard ? 6 : 4);
  const p = rng.pick([10, 20]);
  // Built so the tip and every share come out in whole dollars.
  const j = p === 20 ? rng.int(2, hard ? 7 : 5) : rng.int(1, hard ? 4 : 3);
  const bill = people * (p === 20 ? 500 : 1000) * j;
  const totalWithTip = (bill * (100 + p)) / 100;
  const share = totalWithTip / people;
  return { kind: "split", tag: `Split ${people} ways`, text: `Dinner is ${money(bill)}, plus a ${pct(p)} tip, split ${people} ways. Each pays?`, ...choices(rng, share, [Math.round(bill / people), Math.round(bill / people) + p * 100, share + 200], 100, money), why: `${money(bill)} + ${pct(p)} = ${money(totalWithTip)}, ÷ ${people} = ${money(share)}` };
}

function deal(rng: Rng, gap: [number, number]): Question {
  for (;;) {
    const unit = rng.int(40, 300);
    const q1 = rng.int(2, 6);
    let q2 = rng.int(3, 12);
    if (q2 === q1) q2 += 2;
    const p1 = Math.round((unit * q1) / 5) * 5;
    const d = rng.range(gap[0], gap[1]) * (rng.next() < 0.5 ? 1 : -1);
    const p2 = Math.round((unit * (1 + d) * q2) / 5) * 5;
    const u1 = p1 / q1;
    const u2 = p2 / q2;
    const diff = Math.abs(u1 - u2) / Math.min(u1, u2);
    if (diff < gap[0] * 0.8 || diff > gap[1] * 1.3) continue;
    // The bigger pack shouldn't always win: about half the time the small one is cheaper per item.
    const deals = rng.next() < 0.5 ? [{ qty: q1, price: p1 }, { qty: q2, price: p2 }] : [{ qty: q2, price: p2 }, { qty: q1, price: p1 }];
    const ua = deals[0]!.price / deals[0]!.qty;
    const ub = deals[1]!.price / deals[1]!.qty;
    const answer = ua < ub ? 0 : 1;
    const each = (d: Deal) => money(Math.round(d.price / d.qty));
    return {
      kind: "deal",
      tag: "Better deal?",
      text: "Which is cheaper per item?",
      options: deals.map((x) => `${x.qty} for ${money(x.price)}`),
      deals,
      answer,
      why: `About ${each(deals[0]!)} vs ${each(deals[1]!)} each`,
    };
  }
}

/** Twelve questions, each kind at most twice, getting harder: easy numbers first, slips and stacked deals later. */
export function createQuestions(seed: string, difficulty: DifficultyId = "normal"): Question[] {
  const rng = createRng(`bargain:${seed}:${difficulty}`);
  const early: Kind[] = ["discount", "tip", "change", "deal", "total", "tax"];
  const late: Kind[] = ["discount", "percent", "stacked", "split", "deal", "change", "tip", "tax"];
  const plan = [...rng.shuffle(early).slice(0, 5), ...rng.shuffle(late).slice(0, 7)];
  // Never the same kind twice in a row.
  for (let i = 1; i < plan.length; i++) {
    if (plan[i] === plan[i - 1]) {
      const j = plan.findIndex((k, n) => n > i && k !== plan[i] && k !== plan[i - 2]);
      if (j > 0) [plan[i], plan[j]] = [plan[j]!, plan[i]!];
    }
  }
  return plan.map((kind, i) => {
    const hard = difficulty === "hard" ? i >= 2 : difficulty === "easy" ? false : i >= 5;
    switch (kind) {
      case "discount":
        return discount(rng, hard);
      case "tip":
        return tip(rng, hard);
      case "tax":
        return tax(rng, hard);
      case "change":
        return change(rng, hard);
      case "total":
        return total(rng, hard);
      case "percent":
        return percent(rng, hard);
      case "stacked":
        return stacked(rng);
      case "split":
        return split(rng, hard);
      default:
        return deal(rng, hard ? [0.03, 0.07] : [0.08, 0.2]);
    }
  });
}

export interface Answer extends RoundOutcome {
  picked: number | null;
  right: boolean;
  speed: number;
  multiplier: number;
}

export function scoreAnswer(q: Question, picked: number | null, ms: number, streak: number, roundMs: number): Answer {
  const right = picked === q.answer;
  if (!right) return { picked, right, speed: 0, multiplier: 1, points: 0, quality: 0 };
  const curve: SpeedCurve = { max: 80, windowMs: roundMs, fastestMs: 1800, power: 1.5 };
  const speed = speedBonus(ms, curve);
  const multiplier = comboMultiplier(streak);
  return { picked, right, speed, multiplier, points: Math.round((100 + speed) * multiplier), quality: 1 };
}
