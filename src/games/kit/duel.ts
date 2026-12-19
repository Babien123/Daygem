/*
 * Shared rules for the strategy games played against the computer.
 * Every duel scores the same way so results compare across games:
 * a win is 600 plus a bonus for how convincingly you won, a draw is 400,
 * and a loss still pays a little for what you achieved.
 */

export type DuelResult = "win" | "draw" | "loss";

export interface DuelOutcome {
  result: DuelResult;
  points: number;
  /** 0..1, for the share squares. */
  quality: number;
}

/** bonus and consolation are game-specific; both are clamped so a loss never beats a draw. */
export function duelOutcome(result: DuelResult, bonus: number, consolation: number): DuelOutcome {
  const b = Math.max(0, Math.round(bonus));
  const c = Math.max(0, Math.min(380, Math.round(consolation)));
  if (result === "win") return { result, points: 600 + b, quality: Math.min(1, 0.75 + b / 1200) };
  if (result === "draw") return { result, points: 400, quality: 0.5 };
  return { result, points: c, quality: Math.min(0.45, c / 850) };
}

/** A small deterministic hash used to break ties the same way for every player. */
export function tieBreak(seed: string, ...parts: number[]): number {
  let h = 0x811c9dc5;
  const s = `${seed}|${parts.join(",")}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0) / 4294967296;
}
