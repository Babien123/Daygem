import type { DifficultyId, GameMeta } from "./types";

/**
 * Which board a run belongs to. Scores on Hard or with another theme can't be compared with the
 * standard game, so each combination has its own boards. "" is the standard one (Normal, the first
 * theme), which is also what every daily uses.
 *   ""  "hard"  "@europe"  "easy@europe"
 */
type Options = Pick<GameMeta, "difficulties" | "themes">;

/** The variant key, or null when the game has no such difficulty or theme. */
export function variantOf(game: Options, o: { difficulty?: unknown; theme?: unknown }): string | null {
  const d = o.difficulty ?? "normal";
  if (d !== "normal" && !game.difficulties?.some((x) => x.id === d)) return null;
  const standard = game.themes?.[0]?.id;
  const t = o.theme ?? standard;
  if (t !== standard && !game.themes?.some((x) => x.id === t)) return null;
  return `${d === "normal" ? "" : String(d)}${t === standard ? "" : `@${String(t)}`}`;
}

export function parseVariant(v: string): { difficulty: DifficultyId; theme?: string } {
  const [d, t] = v.split("@");
  return { difficulty: (d || "normal") as DifficultyId, ...(t ? { theme: t } : {}) };
}

export function isVariant(game: Options, v: unknown): v is string {
  return typeof v === "string" && v.length < 64 && variantOf(game, parseVariant(v)) === v;
}

/** "Hard · Europe", or null for the standard board. */
export function variantLabel(game: Options, v: string): string | null {
  if (!v) return null;
  const { difficulty, theme } = parseVariant(v);
  const parts: string[] = [];
  if (difficulty !== "normal") parts.push(game.difficulties?.find((x) => x.id === difficulty)?.label ?? difficulty);
  if (theme) parts.push(game.themes?.find((x) => x.id === theme)?.label ?? theme);
  return parts.join(" · ");
}
