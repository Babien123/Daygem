import { describe, expect, it } from "vitest";

/**
 * Fuzz: every game's seeded generator, across many seeds and every difficulty, must finish quickly,
 * never throw, be deterministic and never produce holes (undefined / NaN) in what it returns.
 */
const mods = import.meta.glob("../*/logic.ts", { eager: true }) as Record<string, Record<string, unknown>>;
const SEEDS = Number(process.env.FUZZ_SEEDS ?? 60);
const DIFFS = ["easy", "normal", "hard"] as const;

function holes(v: unknown, path = "", seen = new Set<unknown>(), out: string[] = []): string[] {
  if (out.length > 3) return out;
  if (v === undefined) out.push(`${path} is undefined`);
  else if (typeof v === "number" && !Number.isFinite(v)) out.push(`${path} is ${v}`);
  else if (v && typeof v === "object" && !seen.has(v)) {
    seen.add(v);
    if (Array.isArray(v)) v.forEach((x, i) => holes(x, `${path}[${i}]`, seen, out));
    else for (const [k, x] of Object.entries(v)) if (typeof x !== "function") holes(x, `${path}.${k}`, seen, out);
  }
  return out;
}

describe("game generators fuzz", () => {
  for (const [file, mod] of Object.entries(mods)) {
    const game = file.split("/")[1]!;
    const gens = Object.entries(mod).filter(([k, f]) => /^create[A-Z]/.test(k) && typeof f === "function") as [string, (...a: unknown[]) => unknown][];
    for (const [name, fn] of gens) {
      it(`${game}.${name}`, () => {
        const takesDifficulty = /difficulty/.test(fn.toString().split(")")[0]!);
        for (let s = 0; s < SEEDS; s++) {
          for (const d of takesDifficulty ? DIFFS : ([undefined] as const)) {
            const seed = `fuzz-${s}`;
            const args = takesDifficulty ? [seed, d] : [seed];
            const a = name === "createSums" && takesDifficulty ? fn(seed, undefined, d) : fn(...args);
            const h = holes(a);
            expect(h, `${game}.${name}(${seed}${d ? `, ${d}` : ""})`).toEqual([]);
            if (s < 5) expect(fn(...(name === "createSums" && takesDifficulty ? [seed, undefined, d] : args))).toEqual(a);
          }
        }
      }, 60_000);
    }
  }
});
