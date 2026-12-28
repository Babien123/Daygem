/** Where an element stands in the periodic table, what family it belongs to and how its electrons are spread. */

export interface Place {
  col: number;
  row: number;
}

/** Column (0 to 17) and row (0 to 6, and 7 and 8 for the two long rows set apart underneath). */
export function place(z: number): Place {
  if (z === 1) return { col: 0, row: 0 };
  if (z === 2) return { col: 17, row: 0 };
  if (z >= 57 && z <= 71) return { col: z - 55, row: 7 };
  if (z >= 89 && z <= 103) return { col: z - 87, row: 8 };
  const starts = [3, 11, 19, 37, 55, 87, 119];
  const row = starts.findIndex((s, i) => z >= s && z < starts[i + 1]!);
  const n = z - starts[row]!;
  if (row < 2) return { col: n < 2 ? n : n + 10, row: row + 1 };
  // The two last rows jump over the fifteen that are set apart.
  return { col: row < 4 || n < 2 ? n : n - 14, row: row + 1 };
}

export type Kind = "nonmetal" | "noble" | "alkali" | "earth" | "metalloid" | "halogen" | "metal" | "transition" | "lanthanide" | "actinide" | "heavy";

export const KIND: Record<Kind, { name: string; color: string }> = {
  nonmetal: { name: "Nonmetal", color: "#4fd2ff" },
  noble: { name: "Noble gas", color: "#b07cff" },
  alkali: { name: "Alkali metal", color: "#ff5f7a" },
  earth: { name: "Alkaline earth metal", color: "#ff9a42" },
  metalloid: { name: "Metalloid", color: "#c4e84a" },
  halogen: { name: "Halogen", color: "#ff78c8" },
  metal: { name: "Metal", color: "#4fe0a0" },
  transition: { name: "Transition metal", color: "#5a9dff" },
  lanthanide: { name: "Lanthanide", color: "#ff8fae" },
  actinide: { name: "Actinide", color: "#d18cff" },
  heavy: { name: "Superheavy element", color: "#8ea6ff" },
};

const SETS: [Kind, number[]][] = [
  ["nonmetal", [1, 6, 7, 8, 15, 16, 34]],
  ["noble", [2, 10, 18, 36, 54, 86]],
  ["alkali", [3, 11, 19, 37, 55, 87]],
  ["earth", [4, 12, 20, 38, 56, 88]],
  ["metalloid", [5, 14, 32, 33, 51, 52]],
  ["halogen", [9, 17, 35, 53, 85]],
  ["metal", [13, 31, 49, 50, 81, 82, 83, 84]],
];

export function kind(z: number): Kind {
  if (z >= 104) return "heavy";
  if (z >= 89) return "actinide";
  if (z >= 57 && z <= 71) return "lanthanide";
  return SETS.find(([, zs]) => zs.includes(z))?.[0] ?? "transition";
}

/** Subshells in the order they fill: which shell each belongs to and how many electrons it takes. */
const FILL = [[1, 2], [2, 2], [2, 6], [3, 2], [3, 6], [4, 2], [3, 10], [4, 6], [5, 2], [4, 10], [5, 6], [6, 2], [4, 14], [5, 10], [6, 6], [7, 2], [5, 14], [6, 10], [7, 6]] as const;

/** Electrons per shell, innermost first: gold has six shells. */
export function shells(z: number): number[] {
  const out: number[] = [];
  let left = z;
  for (const [shell, room] of FILL) {
    if (left <= 0) break;
    const n = Math.min(room, left);
    out[shell - 1] = (out[shell - 1] ?? 0) + n;
    left -= n;
  }
  return out;
}
