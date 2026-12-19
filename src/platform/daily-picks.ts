/**
 * Daily Sets picked by hand on the admin page (stored in the database, table daily_pick).
 * The schedule reads this map synchronously: the server fills it from the database before it
 * checks a daily (src/server/daily-picks.ts); the browser fills it from a local cache at once and
 * then from /api/daily-picks (src/platform/picks-sync.ts).
 * A picked date wins over FIXED_DAILY and the automatic rotation.
 */
export type Picks = Readonly<Record<string, readonly string[]>>;

let picks: Picks = {};
let version = 0;
const listeners = new Set<() => void>();

const same = (a: Picks, b: Picks) => {
  const ka = Object.keys(a);
  return ka.length === Object.keys(b).length && ka.every((k) => b[k] && a[k]!.join() === b[k]!.join());
};

export function setPicks(next: Picks) {
  if (same(picks, next)) return;
  picks = next;
  version++;
  for (const l of listeners) l();
}

export function pickFor(dateKey: string): readonly string[] | undefined {
  const p = picks[dateKey];
  return p && p.length === 3 ? p : undefined;
}

export const picksStore = {
  subscribe(l: () => void) {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
  version: () => version,
  all: () => picks,
};
