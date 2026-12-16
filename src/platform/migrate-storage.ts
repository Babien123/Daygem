/**
 * One-time move of settings saved under the old working name ("fivefold:*") to "daygem:*",
 * so nobody loses their sound level, difficulty picks or seen tips after the rename.
 * Results and the player profile live under the neutral "ff:v1:*" keys and need no move.
 */
export const OLD_PREFIX = "fivefold:";
export const NEW_PREFIX = "daygem:";

export function migrateStorage(store: Storage): number {
  let moved = 0;
  const old: string[] = [];
  for (let i = 0; i < store.length; i++) {
    const k = store.key(i);
    if (k && k.startsWith(OLD_PREFIX)) old.push(k);
  }
  for (const k of old) {
    const next = NEW_PREFIX + k.slice(OLD_PREFIX.length);
    const v = store.getItem(k);
    if (v !== null && store.getItem(next) === null) {
      store.setItem(next, v);
      moved++;
    }
    store.removeItem(k);
  }
  return moved;
}

if (typeof window !== "undefined") {
  try {
    migrateStorage(window.localStorage);
  } catch {
    /* storage blocked: nothing to move */
  }
}
