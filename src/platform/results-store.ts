import type { GameResult } from "./types";

/**
 * Local results store (stage 1). Stage 3 replaces the storage backend with the
 * API, keeping this interface so pages do not change.
 */

const KEY = "ff:v1:results";
const listeners = new Set<() => void>();
let cache: GameResult[] | null = null;

function read(): GameResult[] {
  if (cache) return cache;
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    cache = Array.isArray(parsed) ? (parsed as GameResult[]) : [];
  } catch {
    cache = [];
  }
  return cache;
}

function write(next: GameResult[]) {
  cache = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage full or disabled: keep in memory for this session */
  }
  listeners.forEach((l) => l());
}

export const resultsStore = {
  subscribe(listener: () => void) {
    listeners.add(listener);
    const onStorage = (e: StorageEvent) => {
      if (e.key === KEY) {
        cache = null;
        listener();
      }
    };
    window.addEventListener("storage", onStorage);
    return () => {
      listeners.delete(listener);
      window.removeEventListener("storage", onStorage);
    };
  },
  getSnapshot: read,
  getServerSnapshot: (): GameResult[] => EMPTY,

  /**
   * Saves a result. A daily can be played any number of times and the best run is the day's result,
   * so there is always at most one "daily" row per puzzle and game: the other runs become practice.
   */
  save(result: GameResult): void {
    const all = read();
    const best = result.mode === "daily" ? dailyResult(all, result.puzzle!, result.gameId) : undefined;
    if (!best) write([...all, result]);
    else if (result.score > best.score) write([...all.map((r) => (r === best ? asPractice(r) : r)), result]);
    else write([...all, asPractice(result)]);
  },

  clear() {
    write([]);
  },
};

const EMPTY: GameResult[] = [];

const asPractice = ({ puzzle: _p, replay: _r, ...r }: GameResult): GameResult => ({ ...r, mode: "practice" });

export function dailyResult(all: readonly GameResult[], puzzle: number, gameId: string) {
  return all.find((r) => r.mode === "daily" && r.puzzle === puzzle && r.gameId === gameId);
}

export function bestScore(all: readonly GameResult[], gameId: string): number | null {
  const scores = all.filter((r) => r.gameId === gameId).map((r) => r.score);
  return scores.length ? Math.max(...scores) : null;
}

/** Consecutive puzzles with at least one daily result, ending today or yesterday. */
export function currentStreak(all: readonly GameResult[], todayPuzzle: number): number {
  const played = new Set(all.filter((r) => r.mode === "daily").map((r) => r.puzzle));
  let p = played.has(todayPuzzle) ? todayPuzzle : todayPuzzle - 1;
  let streak = 0;
  while (played.has(p)) {
    streak++;
    p--;
  }
  return streak;
}
