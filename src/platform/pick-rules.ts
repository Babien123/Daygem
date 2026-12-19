import { gameById } from "@/games/registry";
import type { Picks } from "./daily-picks";

export const DATE_KEY = /^\d{4}-\d{2}-\d{2}$/;

/** A pick is three different live games. */
export function isValidTrio(ids: unknown): ids is [string, string, string] {
  return Array.isArray(ids) && ids.length === 3 && new Set(ids).size === 3 && ids.every((id) => typeof id === "string" && gameById(id)?.status === "live");
}

/** Keeps only well-formed dates with a valid trio (a game removed since stays out). */
export function cleanPicks(raw: unknown): Picks {
  const out: Record<string, readonly string[]> = {};
  if (raw && typeof raw === "object") {
    for (const [k, v] of Object.entries(raw as Record<string, unknown>)) if (DATE_KEY.test(k) && isValidTrio(v)) out[k] = v;
  }
  return out;
}
