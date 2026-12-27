/**
 * What just happened in the game being played, for the light behind it (components/play/Fog.tsx).
 * The sound effects send it (platform/sfx.ts), so every game takes part without knowing about the light.
 * `level` is how big it was: 0 to 5 for a right answer in a combo.
 */
export type FxKind = "good" | "bad" | "near" | "hit" | "tick" | "win" | "count";

type Listener = (kind: FxKind, level: number) => void;
const listeners = new Set<Listener>();

export function fx(kind: FxKind, level = 0) {
  for (const l of listeners) l(kind, level);
}

export function onFx(l: Listener) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}
