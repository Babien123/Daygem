import { createRng } from "@/platform/rng";

/*
 * Auction: eight antiques go under the hammer. You and three rival collectors
 * each have 40 coins and bid in secret; the highest bid wins the lot and pays.
 * Three of a kind completes a set worth a bonus. Coins left at the end are
 * worth nothing, so spend them, but not all on the first shiny thing.
 */

export const LOTS = 8;
export const BUDGET = 40;
export const SET_BONUS = 12;
export type Col = "maps" | "clocks" | "vases";
export const COLS: Col[] = ["maps", "clocks", "vases"];
export const COLLECTION: Record<Col, { name: string; color: string; items: string[] }> = {
  maps: { name: "Maps", color: "#9fc0f2", items: ["Sea chart", "Star atlas", "Silk road scroll", "Harbour plan", "Island survey", "River map", "Mountain pass", "Old world globe"] },
  clocks: { name: "Clocks", color: "#f0c866", items: ["Pocket watch", "Brass carriage clock", "Cuckoo clock", "Sundial", "Hourglass", "Ship's chronometer", "Mantel clock", "Water clock"] },
  vases: { name: "Vases", color: "#f2a0b4", items: ["Blue glaze urn", "Crackle vase", "Amphora", "Lacquer jar", "Twin-handled ewer", "Moon flask", "Painted pitcher", "Ash-glaze bottle"] },
};

export interface Lot {
  col: Col;
  name: string;
  value: number;
}

export type Persona = "magpie" | "miser" | "curator";
export interface Rival {
  persona: Persona;
  name: string;
  /** The curator's favourite collection. */
  fav: Col;
}
export const PERSONA_TEXT: Record<Persona, string> = {
  magpie: "Goes big on valuable lots",
  miser: "Bids low early, saves for the end",
  curator: "Wants one collection badly",
};

export interface Day {
  lots: Lot[];
  rivals: Rival[];
}

export function createDay(seed: string): Day {
  const rng = createRng(`auction:${seed}`);
  // At least two of every collection, so every set is in play.
  const cols = rng.shuffle<Col>([...COLS, ...COLS, rng.pick(COLS), rng.pick(COLS)]);
  const used: Record<Col, string[]> = { maps: [], clocks: [], vases: [] };
  const lots = cols.map((col): Lot => {
    const name = rng.pick(COLLECTION[col].items.filter((n) => !used[col].includes(n)));
    used[col].push(name);
    return { col, name, value: rng.int(2, 9) };
  });
  const names = rng.shuffle(["Ada", "Bram", "Cleo", "Dov", "Edda", "Fenn", "Gia", "Hale"]);
  const rivals: Rival[] = (["magpie", "miser", "curator"] as Persona[]).map((persona, i) => ({ persona, name: names[i]!, fav: rng.pick(COLS) }));
  return { lots, rivals };
}

export interface Bidder {
  coins: number;
  won: Lot[];
}
export const freshBidders = (): Bidder[] => Array.from({ length: 4 }, () => ({ coins: BUDGET, won: [] }));

export function pointsOf(won: Lot[]): { items: number; sets: number; total: number } {
  const items = won.reduce((t, l) => t + l.value, 0);
  const sets = COLS.reduce((t, c) => t + Math.floor(won.filter((l) => l.col === c).length / 3), 0) * SET_BONUS;
  return { items, sets, total: items + sets };
}

/** What lot `i` is worth to someone who already owns `won`. */
export function worthTo(won: Lot[], lot: Lot): number {
  const have = won.filter((l) => l.col === lot.col).length % 3;
  return lot.value + (have === 2 ? SET_BONUS : have === 1 ? 4 : 0);
}

export function rivalBid(day: Day, r: number, bidders: Bidder[], i: number): number {
  const rival = day.rivals[r]!;
  const me = bidders[r + 1]!;
  if (me.coins <= 0) return 0;
  const lot = day.lots[i]!;
  const left = LOTS - i;
  const fair = me.coins / left;
  const avg = day.lots.slice(i).reduce((t, l) => t + l.value, 0) / left;
  let mult = 1;
  if (rival.persona === "magpie") mult = lot.value >= 7 ? 1.6 : 0.9;
  if (rival.persona === "miser") mult = left <= 3 ? 1.5 : 0.65;
  if (rival.persona === "curator") mult = lot.col === rival.fav ? 1.9 : 0.45;
  const noise = createRng(`auction-bid:${r}:${i}:${lot.name}`).int(-1, 1);
  const want = (fair * (worthTo(me.won, lot) / Math.max(1, avg)) * mult) / 1.15 + noise;
  return Math.max(0, Math.min(me.coins, Math.round(want)));
}

/**
 * Highest bid wins. Ties go to whoever has more coins left; if still tied,
 * you win (you're the one in the room).
 */
export function resolve(bids: number[], bidders: Bidder[]): number | null {
  const top = Math.max(...bids);
  if (top <= 0) return null;
  const tied = bids.flatMap((b, k) => (b === top ? [k] : []));
  const most = Math.max(...tied.map((k) => bidders[k]!.coins));
  const rich = tied.filter((k) => bidders[k]!.coins === most);
  return rich[0]!;
}

export function playLot(day: Day, bidders: Bidder[], i: number, yourBid: number): { bidders: Bidder[]; bids: number[]; winner: number | null } {
  const bids = [Math.max(0, Math.min(bidders[0]!.coins, Math.round(yourBid))), ...day.rivals.map((_, r) => rivalBid(day, r, bidders, i))];
  const winner = resolve(bids, bidders);
  const next = bidders.map((b, k) => (k === winner ? { coins: b.coins - bids[k]!, won: [...b.won, day.lots[i]!] } : b));
  return { bidders: next, bids, winner };
}

/** 10 per point you collect, plus 300 for finishing first (150 if you share first). */
export function scoreAuction(bidders: Bidder[]) {
  const totals = bidders.map((b) => pointsOf(b.won).total);
  const mine = totals[0]!;
  const best = Math.max(...totals.slice(1));
  const place = 1 + totals.slice(1).filter((t) => t > mine).length;
  const bonus = mine > best ? 300 : mine === best ? 150 : 0;
  return { mine, totals, place, bonus, points: mine * 10 + bonus };
}
