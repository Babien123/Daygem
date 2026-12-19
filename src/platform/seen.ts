/**
 * "Shown once" memory for the small set pieces of a day: the card that flips over when you come back
 * from a game, and each gem animation. Kept per puzzle in localStorage, so a moment never plays twice
 * (and never again after a reload). Old days are dropped.
 */
const KEY = "daygem:seen";
const KEEP_DAYS = 3;

export type SeenKind = "card" | "shard" | "fused";
type Store = Record<string, string[]>;

/** Pure: adds a mark and drops puzzles older than the newest few. */
export function withSeen(store: Store, puzzle: number, mark: string): Store {
  const next: Store = {};
  const newest = Math.max(puzzle, ...Object.keys(store).map(Number).filter(Number.isFinite));
  for (const [k, v] of Object.entries(store)) if (Number(k) > newest - KEEP_DAYS) next[k] = v;
  const key = String(puzzle);
  if (puzzle > newest - KEEP_DAYS) next[key] = [...new Set([...(next[key] ?? []), mark])];
  return next;
}

export const seenMark = (kind: SeenKind, id: string | number) => `${kind}:${id}`;

function read(): Store {
  try {
    const raw = window.localStorage.getItem(KEY);
    const v: unknown = raw ? JSON.parse(raw) : {};
    return v && typeof v === "object" ? (v as Store) : {};
  } catch {
    return {};
  }
}

export function seenList(puzzle: number): string[] {
  if (typeof window === "undefined") return [];
  const v = read()[String(puzzle)];
  return Array.isArray(v) ? v : [];
}

export function hasSeen(puzzle: number, kind: SeenKind, id: string | number): boolean {
  return seenList(puzzle).includes(seenMark(kind, id));
}

export function markSeenOnce(puzzle: number, kind: SeenKind, id: string | number): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(withSeen(read(), puzzle, seenMark(kind, id))));
  } catch {
    /* private mode: the moment may play again, nothing breaks */
  }
}

/**
 * Which gem animation a finished daily should get: "shard" when a shard has just been earned and not
 * shown, "fuse" when it was the third, null when this shard's moment has already played.
 */
export function gemMoment(shards: number, seen: readonly string[]): "shard" | "fuse" | null {
  if (shards <= 0) return null;
  if (shards >= 3) return seen.includes(seenMark("fused", 3)) ? null : "fuse";
  return seen.includes(seenMark("shard", shards)) ? null : "shard";
}
