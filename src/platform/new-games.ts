/**
 * Games that show a "New" badge in the library until a player has tried them, and only for a few
 * weeks after they launch. Add a batch here when new games go live; old batches drop off by date.
 */
export interface NewBatch {
  /** First day the batch was live (YYYY-MM-DD). */
  since: string;
  /** Last day the badge shows (YYYY-MM-DD). About four weeks is enough to be noticed. */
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
];

/** Is this game in a batch whose badge window includes `dateKey`? (Whether the player has tried it is checked separately.) */
export function isNewGame(id: string, dateKey: string, batches: readonly NewBatch[] = NEW_BATCHES): boolean {
  return batches.some((b) => dateKey >= b.since && dateKey <= b.until && b.ids.includes(id));
}

/** All games that count as new on `dateKey`. */
export function newGameIds(dateKey: string, batches: readonly NewBatch[] = NEW_BATCHES): Set<string> {
  return new Set(batches.filter((b) => dateKey >= b.since && dateKey <= b.until).flatMap((b) => b.ids));
}
