import { createRng, type Rng } from "@/platform/rng";

/**
 * Suspect: a crowd of little figures, each with a coat colour, a hat, maybe glasses, maybe a bag.
 * A description lists 2 to 4 of those traits. Exactly one figure fits all of them; many fit all but one.
 */

export const ROUNDS = 8;

export const COATS = ["red", "blue", "green", "yellow", "white"] as const;
export const HATS = ["none", "cap", "tophat", "beanie"] as const;
export type Coat = (typeof COATS)[number];
export type Hat = (typeof HATS)[number];

export interface Person {
  coat: Coat;
  hat: Hat;
  glasses: boolean;
  bag: boolean;
  skin: number; // 0..2, decoration only
  /** position of the figure's centre in % of the scene, and its scale */
  x: number;
  y: number;
  scale: number;
  flip: boolean;
}

export type Trait = "coat" | "hat" | "glasses" | "bag";
export interface Clue {
  trait: Trait;
  /** The value the suspect has for this trait. */
  value: Coat | Hat | boolean;
  text: string;
}

export interface Lineup {
  index: number;
  people: Person[];
  clues: Clue[];
  answer: number;
  cols: number;
  rows: number;
  timeMs: number;
}

const SIZES = [12, 15, 18, 20, 24, 24, 28, 30] as const;
const CLUES = [2, 2, 3, 3, 3, 4, 4, 4] as const;

const HAT_TEXT: Record<Hat, string> = { none: "No hat", cap: "Cap", tophat: "Top hat", beanie: "Beanie" };
export function clueText(trait: Trait, value: Clue["value"]): string {
  if (trait === "coat") return `${String(value)[0]!.toUpperCase()}${String(value).slice(1)} coat`;
  if (trait === "hat") return HAT_TEXT[value as Hat];
  if (trait === "glasses") return value ? "Glasses" : "No glasses";
  return value ? "A bag" : "No bag";
}

export const fits = (p: Pick<Person, Trait>, c: Clue) => p[c.trait] === c.value;
export const fitsAll = (p: Pick<Person, Trait>, clues: readonly Clue[]) => clues.every((c) => fits(p, c));

function randomLooks(rng: Rng): Pick<Person, Trait | "skin"> {
  return { coat: rng.pick(COATS), hat: rng.pick(HATS), glasses: rng.next() < 0.4, bag: rng.next() < 0.4, skin: rng.int(0, 2) };
}

/** A value of `trait` other than `v`. */
function other(rng: Rng, trait: Trait, v: Clue["value"]): Clue["value"] {
  if (trait === "coat") return rng.pick(COATS.filter((c) => c !== v));
  if (trait === "hat") return rng.pick(HATS.filter((h) => h !== v));
  return !v;
}

export function createLineups(seed: string): Lineup[] {
  const rng = createRng(`suspect:${seed}`);
  return Array.from({ length: ROUNDS }, (_, index) => {
    const n = SIZES[index]!;
    const target = randomLooks(rng);
    // From round 4, "no" clues may appear (no hat, no glasses, no bag).
    if (index < 3) {
      if (target.hat === "none") target.hat = rng.pick(HATS.slice(1));
    }
    const traits = rng.shuffle<Trait>(["coat", "hat", "glasses", "bag"]).slice(0, CLUES[index]!);
    // Booleans early on are stated positively.
    if (index < 3) for (const t of traits) if (t === "glasses" || t === "bag") target[t] = true;
    const order: Trait[] = ["coat", "hat", "glasses", "bag"];
    const clues: Clue[] = traits
      .sort((a, b) => order.indexOf(a) - order.indexOf(b))
      .map((trait) => ({ trait, value: target[trait], text: clueText(trait, target[trait]) }));

    const looks: Pick<Person, Trait | "skin">[] = [target];
    let guard = 0;
    while (looks.length < n && guard++ < 5000) {
      let p = randomLooks(rng);
      // Most of the crowd are near misses: copy the suspect and break exactly one clue.
      if (rng.next() < 0.7) {
        p = randomLooks(rng);
        for (const c of clues) (p as Record<Trait, unknown>)[c.trait] = c.value;
        const broken = rng.pick(clues);
        (p as Record<Trait, unknown>)[broken.trait] = other(rng, broken.trait, broken.value);
      }
      if (!fitsAll(p, clues)) looks.push(p);
    }
    const shuffled = rng.shuffle(looks);
    const answer = shuffled.indexOf(target);

    const cols = n <= 12 ? 4 : n <= 18 ? 5 : 6;
    const rows = Math.ceil(n / cols);
    const people: Person[] = shuffled.map((l, i) => {
      const r = Math.floor(i / cols);
      const c = i % cols;
      // Odd rows are offset half a cell so the crowd doesn't read as a grid.
      const offset = r % 2 ? 0.25 : -0.25;
      const cx = Math.min(cols - 0.5, Math.max(0.5, c + 0.5 + offset + rng.range(-0.1, 0.1)));
      return {
        ...l,
        x: round2((cx / cols) * 100),
        y: round2(7 + ((r + 0.5 + rng.range(-0.1, 0.1)) / rows) * 86),
        scale: round2(rng.range(0.9, 1.05)),
        flip: rng.next() < 0.5,
      };
    });
    return { index, people, clues, answer, cols, rows, timeMs: 8000 + 320 * n };
  });
}

const round2 = (v: number) => Math.round(v * 100) / 100;
