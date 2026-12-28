import { describe, expect, it } from "vitest";
import land from "@/games/data/dropin-land.json";
import { WORLD } from "./atlas";
import { coastOf } from "./MapBoard";

/** Every step from one point to the next. Outlines close, lines do not. */
const steps = (d: string, closed: boolean) =>
  (d.match(/M[^M]*/g) ?? []).flatMap((part) => {
    const p = part.match(/-?[\d.]+,-?[\d.]+/g)!;
    return p.map((at, i) => [at, p[i + 1] ?? (closed ? p[0]! : at)] as const).filter(([a, b]) => a !== b).map((s) => s.join(" "));
  });

describe("the coast under a map", () => {
  it("leaves out the border two countries share", () => {
    const { land, lines } = coastOf("M0,0L2,0L2,2L0,2ZM2,0L4,0L4,2L2,2Z");
    expect(land).toBe("M0,0L2,0L4,0L4,2L2,2L0,2Z");
    expect(lines).toEqual(["M0,0L2,0L4,0L4,2L2,2L0,2L0,0"]);
  });

  it("cuts the lines where they enter another square, and leaves no gap", () => {
    expect(coastOf("M0,0L15,0L15,5L0,5Z", 10).lines).toEqual(["M0,0L15,0M0,5L0,0", "M15,0L15,5L0,5"]);
  });

  it.each([
    ["the world", WORLD.countries.map((c) => c.d).join("")],
    ["Drop In's land", (land as { d: string }).d],
  ])("follows %s all the way round, with no short cut over the sea", (_, d) => {
    const own = steps(d, true);
    const all = new Set(own);
    const outer = own.filter((s) => !all.has(s.split(" ").reverse().join(" ")));
    const coast = coastOf(d);
    expect(steps(coast.lines.join(""), false).sort()).toEqual(outer.sort());
    expect(steps(coast.land, true).sort()).toEqual(outer);
  });
});
