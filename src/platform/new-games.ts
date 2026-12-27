/**
 * Games that count as recently launched, for a few weeks after they go live (the /explore?category=new
 * list, the "all tried" toast, the admin daily picker). Covers carry no "New" label. Add a batch here when new games go live; old batches drop off by date.
 */
export interface NewBatch {
  /** First day the batch was live (YYYY-MM-DD). */
  since: string;
  /** Last day the batch counts as new (YYYY-MM-DD). About four weeks. */
  until: string;
  ids: readonly string[];
}

export const NEW_BATCHES: readonly NewBatch[] = [
  {
    // The 50-game batch: five new games in each of ten categories (2026-12-19).
    since: "2026-12-19",
    until: "2027-01-16",
    ids: [
      // memory
      "pairs", "retrace", "seenit", "rewind", "snapshot",
      // reaction
      "whack", "countup", "arrows", "twins", "catch",
      // logic
      "sixes", "pixels", "gridlock", "codebreak", "bridges",
      // spatial
      "pipes", "reflect", "net", "viewpoint", "roll",
      // observation
      "spot", "lookout", "pairup", "samesame", "stray",
      // estimation
      "pour", "midway", "eclipse", "blend", "yardstick",
      // knowledge
      "currency", "factorfiction", "bookshelf", "landmarks", "patent",
      // words
      "ladder", "wheel", "crack", "halves", "vowelless",
      // numbers
      "factor", "signs", "solve", "bargain", "magic",
      // sound
      "lanes", "contour", "notecount", "rushdrag", "oddbeat",
    ],
  },
  {
    // New strategy and arcade games that went live the same day.
    since: "2026-12-19",
    until: "2027-01-16",
    ids: ["sow", "nested", "breach", "crumble", "salvo", "fourup", "detour", "twist", "coil", "flutter", "shatter", "putt", "stick"],
  },
  {
    // The 57-game batch: geography to 20, every other category to 15 (PR 30).
    since: "2026-12-20",
    until: "2027-01-17",
    ids: ["bounce", "campsite", "carom", "cast", "chain", "checkout", "daylight", "dials", "dropout", "epochs", "floorplan", "formula", "fulcrum", "fuse", "gears", "grapple", "groovebox", "haul", "herd", "hidden", "hunch", "inlay", "junction", "kaleido", "lamplight", "lantern", "leapfrog", "liars", "lob", "mill", "mirrors", "odometer", "parry", "ripple", "rollcall", "rover", "safe", "shadow", "slice", "slices", "snare", "sour", "span", "spill", "spin", "stairs", "stargaze", "stepping", "suspect", "swell", "tangle", "tether", "tilt", "tube", "tumble", "weave", "zoomout"],
  },
  {
    // The two flag games with themes (World, continents, Islands, Lookalikes).
    since: "2026-12-20",
    until: "2027-01-17",
    ids: ["flags", "flagrush"],
  },
  {
    // Find the Flag: Flags turned around (country name, four flags).
    since: "2026-12-21",
    until: "2027-01-18",
    ids: ["findflag"],
  },
];

/** Is this game in a batch whose window includes `dateKey`? (Whether the player has tried it is checked separately.) */
export function isNewGame(id: string, dateKey: string, batches: readonly NewBatch[] = NEW_BATCHES): boolean {
  return batches.some((b) => dateKey >= b.since && dateKey <= b.until && b.ids.includes(id));
}

/** All games that count as new on `dateKey`. */
export function newGameIds(dateKey: string, batches: readonly NewBatch[] = NEW_BATCHES): Set<string> {
  return new Set(batches.filter((b) => dateKey >= b.since && dateKey <= b.until).flatMap((b) => b.ids));
}

export interface ShelfGame {
  id: string;
  category: string;
}

/**
 * The home page's "New" shelf: games from current batches, untried ones first, newest batch first,
 * and within a batch dealt one category at a time (so the first cards aren't five memory games in a
 * row). The deal rotates every day, so the shelf looks a little different each visit. Tried games go
 * to the back. `games` maps ids to live games (unknown or retired ids drop out); `skip` hides ids,
 * e.g. today's daily set, which is already on screen.
 */
export function newShelf(
  dateKey: string,
  games: (id: string) => ShelfGame | undefined,
  played: ReadonlySet<string>,
  skip: ReadonlySet<string> = new Set(),
  batches: readonly NewBatch[] = NEW_BATCHES,
): { untried: ShelfGame[]; tried: ShelfGame[]; total: number; triedCount: number } {
  const seen = new Set<string>();
  const current = batches.filter((b) => dateKey >= b.since && dateKey <= b.until);
  // Newest batch first; same-day batches stay in file order.
  const byDate = [...current].sort((a, b) => (a.since === b.since ? 0 : a.since < b.since ? 1 : -1));
  const groups = new Map<string, ShelfGame[]>();
  for (const b of byDate) {
    for (const id of b.ids) {
      const g = games(id);
      if (!g || seen.has(id)) continue;
      seen.add(id);
      const list = groups.get(b.since) ?? [];
      list.push(g);
      groups.set(b.since, list);
    }
  }
  const day = dayNumber(dateKey);
  const ordered: ShelfGame[] = [];
  for (const list of groups.values()) ordered.push(...deal(list, day));
  const visible = ordered.filter((g) => !skip.has(g.id));
  return {
    untried: visible.filter((g) => !played.has(g.id)),
    tried: visible.filter((g) => played.has(g.id)),
    total: ordered.length,
    triedCount: ordered.filter((g) => played.has(g.id)).length,
  };
}

const dayNumber = (dateKey: string) => Math.round(Date.parse(`${dateKey}T00:00:00Z`) / 86_400_000) || 0;

/** Round-robin over categories; which category leads and which game of each comes first shift daily. */
function deal(list: ShelfGame[], day: number): ShelfGame[] {
  const cats: string[] = [];
  const byCat = new Map<string, ShelfGame[]>();
  for (const g of list) {
    if (!byCat.has(g.category)) {
      cats.push(g.category);
      byCat.set(g.category, []);
    }
    byCat.get(g.category)!.push(g);
  }
  const rot = <T,>(a: T[], n: number) => (a.length ? [...a.slice(n % a.length), ...a.slice(0, n % a.length)] : a);
  const order = rot(cats, day);
  const queues = order.map((c) => rot(byCat.get(c)!, day));
  const out: ShelfGame[] = [];
  for (let i = 0; out.length < list.length; i++) {
    for (const q of queues) {
      const g = q[i];
      if (g) out.push(g);
    }
  }
  return out;
}

/** Live game ids among the current batches, and how many of them `played` covers. */
export function newProgress(dateKey: string, isLive: (id: string) => boolean, played: ReadonlySet<string>, batches: readonly NewBatch[] = NEW_BATCHES) {
  const ids = [...newGameIds(dateKey, batches)].filter(isLive);
  const tried = ids.filter((id) => played.has(id)).length;
  // Changes when a batch starts or ends, so "all tried" is celebrated once per line-up.
  const key = batches
    .filter((b) => dateKey >= b.since && dateKey <= b.until)
    .map((b) => `${b.since}:${b.ids.length}`)
    .join("|");
  return { total: ids.length, tried, allTried: ids.length > 0 && tried === ids.length, key };
}
