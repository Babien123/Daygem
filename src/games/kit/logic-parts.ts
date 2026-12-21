import { SOLVE_BASE, type PuzzleScore } from "./logic-score";

/**
 * The PointsLine parts for a logic puzzle where the penalty is named (hints, wrong verdicts):
 * "200 solved + 180 par + 240 speed − 60 for 1 hint".
 */
export function namedParts(r: PuzzleScore, penaltyNoun: [string, string], bonusLabel?: string): string[] {
  const parts = [`${SOLVE_BASE} solved`];
  if (bonusLabel && r.bonus) parts.push(`${r.bonus} ${bonusLabel}`);
  const pen = r.penalty ? ` − ${r.penalty} for ${r.mistakes} ${r.mistakes === 1 ? penaltyNoun[0] : penaltyNoun[1]}` : "";
  // PointsLine joins parts with " + ", so the penalty rides on the last part.
  parts.push(`${r.speed} speed${pen}`);
  return parts;
}
