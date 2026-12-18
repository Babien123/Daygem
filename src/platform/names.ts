/** Display-name rules, shared by the browser and the server. */
export const MAX_NAME = 18;

export function cleanName(name: string): string {
  return name.replace(/[^\p{L}\p{N} ._-]/gu, "").replace(/\s+/g, " ").trim().slice(0, MAX_NAME);
}

/*
 * A deliberately tiny blocklist: only the worst hate slurs and nazi slogans, no ordinary swearing
 * (Gustav wants names to stay free). Names are compared after lower-casing, undoing common
 * look-alike swaps (0→o, 1→i, 3→e, 4→a, 5→s, @→a, $→s) and dropping spaces and punctuation.
 */
const BLOCK_ANYWHERE = ["nigger", "nigga", "faggot", "kike", "neger", "svartskalle", "blatte", "siegheil", "heilhitler", "whitepower", "zigenarjavel", "bogjavel"];
const BLOCK_WORD = ["fag", "spic", "chink", "kkk", "1488", "nazi"];

function fold(s: string): string {
  return s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[0134@5$]/g, (c) => ({ "0": "o", "1": "i", "3": "e", "4": "a", "@": "a", "5": "s", $: "s" })[c]!);
}

/** True when a (cleaned) name contains one of the blocked words. */
export function isBlockedName(name: string): boolean {
  const squashed = fold(name).replace(/[^a-z]/g, "");
  if (BLOCK_ANYWHERE.some((w) => squashed.includes(w))) return true;
  const words = name.toLowerCase().split(/[^\p{L}\p{N}]+/u);
  const foldedWords = fold(name).split(/[^a-z0-9]+/);
  return BLOCK_WORD.some((w) => words.includes(w) || foldedWords.includes(fold(w)));
}
