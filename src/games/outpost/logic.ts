import { createRng } from "@/platform/rng";

/*
 * Outpost: ten turns to grow a frontier town. Each turn you build one of the
 * day's three offered buildings or trade for gold, then everything you own pays
 * out. Offers and events are fixed per day and shown in advance, so it is a
 * planning puzzle with a known best answer, the same for everyone.
 */

export const TURNS = 10;
export const START_GOLD = 5;
export const TRADE_GOLD = 2;
export const MONUMENT_VALUE = 15;
export const MONUMENT_COST = 8;
export const BANK_STEP = 4;
export const BANK_CAP = 3;

export type Kind = "farm" | "mill" | "mine" | "bank" | "monument";
export const KINDS: Kind[] = ["farm", "mill", "mine", "bank", "monument"];
export type EventKind = "drought" | "flood" | "boom" | "tax";

export const BUILDINGS: Record<Kind, { name: string; cost: number; text: string }> = {
  farm: { name: "Farm", cost: 2, text: "+1 gold every turn" },
  mill: { name: "Mill", cost: 4, text: "+1 gold per farm you own, every turn" },
  mine: { name: "Mine", cost: 5, text: "+3 gold every turn" },
  bank: { name: "Bank", cost: 4, text: `+1 gold for every ${BANK_STEP} gold you hold (up to +${BANK_CAP}), every turn` },
  monument: { name: "Monument", cost: MONUMENT_COST, text: `Worth ${MONUMENT_VALUE} gold at the end. Pays nothing before` },
};

export const EVENTS: Record<EventKind, { name: string; text: string }> = {
  drought: { name: "Drought", text: "Farms and mills pay nothing" },
  flood: { name: "Flood", text: "Mines pay nothing" },
  boom: { name: "Boom", text: "Everything pays double" },
  tax: { name: "Tax", text: "Lose a quarter of your gold after payout" },
};

export type Action = Kind | "trade";
export interface Town {
  gold: number;
  farm: number;
  mill: number;
  mine: number;
  bank: number;
  monument: number;
}
export interface Day {
  offers: Kind[][];
  events: (EventKind | null)[];
}

export function createDay(seed: string): Day {
  const rng = createRng(`outpost:${seed}`);
  const offers: Kind[][] = [];
  for (let t = 0; t < TURNS; t++) {
    let pick = rng.shuffle(KINDS).slice(0, 3);
    // Something cheap on the first turn, and no monument before turn 4.
    if (t === 0 && !pick.includes("farm")) pick[0] = "farm";
    if (t < 3) pick = pick.map((k) => (k === "monument" ? (KINDS.find((x) => x !== "monument" && !pick.includes(x)) ?? "farm") : k));
    offers.push(KINDS.filter((k) => pick.includes(k)));
  }
  const events: (EventKind | null)[] = Array(TURNS).fill(null);
  const kinds = rng.shuffle<EventKind>(["drought", "flood", "boom", "tax"]).slice(0, 3);
  const turns = rng.shuffle([2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
  kinds.forEach((k, i) => (events[turns[i]!] = k));
  return { offers, events };
}

export const startTown = (): Town => ({ gold: START_GOLD, farm: 0, mill: 0, mine: 0, bank: 0, monument: 0 });

export function canDo(town: Town, a: Action, offer: Kind[]): boolean {
  if (a === "trade") return true;
  return offer.includes(a) && town.gold >= BUILDINGS[a].cost;
}

export interface Payout {
  farm: number;
  mill: number;
  mine: number;
  bank: number;
  trade: number;
  tax: number;
  total: number;
}

/** Do `a`, then collect this turn's payout under `event`. */
export function step(town: Town, a: Action, event: EventKind | null): { town: Town; payout: Payout } {
  const t = { ...town };
  let trade = 0;
  if (a === "trade") {
    t.gold += TRADE_GOLD;
    trade = TRADE_GOLD;
  } else {
    t.gold -= BUILDINGS[a].cost;
    t[a] += 1;
  }
  const mult = event === "boom" ? 2 : 1;
  const crops = event === "drought" ? 0 : 1;
  const farm = t.farm * crops * mult;
  const mill = t.mill * t.farm * crops * mult;
  const mine = event === "flood" ? 0 : t.mine * 3 * mult;
  const bank = t.bank * Math.min(BANK_CAP, Math.floor(t.gold / BANK_STEP)) * mult;
  t.gold += farm + mill + mine + bank;
  const tax = event === "tax" ? Math.floor(t.gold / 4) : 0;
  t.gold -= tax;
  return { town: t, payout: { farm, mill, mine, bank, trade, tax, total: farm + mill + mine + bank + trade - tax } };
}

export const finalScore = (t: Town) => t.gold + t.monument * MONUMENT_VALUE;

/** The best possible final gold for the day, and one plan that reaches it. */
export function solve(day: Day, from: Town = startTown(), turn = 0): { best: number; plan: Action[] } {
  const memo = new Map<string, { best: number; plan: Action[] }>();
  const go = (town: Town, t: number): { best: number; plan: Action[] } => {
    if (t === TURNS) return { best: finalScore(town), plan: [] };
    const key = `${t}|${town.gold}|${town.farm}|${town.mill}|${town.mine}|${town.bank}|${town.monument}`;
    const hit = memo.get(key);
    if (hit) return hit;
    let res = { best: -1, plan: [] as Action[] };
    const actions: Action[] = [...day.offers[t]!, "trade"];
    for (const a of actions) {
      if (!canDo(town, a, day.offers[t]!)) continue;
      const sub = go(step(town, a, day.events[t]!).town, t + 1);
      if (sub.best > res.best) res = { best: sub.best, plan: [a, ...sub.plan] };
    }
    memo.set(key, res);
    return res;
  };
  return go(from, turn);
}

/** Up to 1000 for matching the best plan, falling off steeply below it. */
export function scoreRun(gold: number, best: number) {
  const ratio = best > 0 ? Math.min(1, gold / best) : 0;
  const points = Math.round(1000 * ratio ** 2) + (gold >= best ? 200 : 0);
  return { ratio, points, perfect: gold >= best };
}
