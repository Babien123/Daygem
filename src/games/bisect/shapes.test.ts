import { describe, expect, it } from "vitest";
import { area } from "./geometry";
import { outlineOf, SHAPES } from "./shapes";

describe("bisect shapes", () => {
  it("every shape merges into one solid outline", () => {
    for (const def of SHAPES) {
      const ring = outlineOf(def);
      expect(ring.length, def.name).toBeGreaterThan(6);
      expect(area(ring), def.name).toBeGreaterThan(600);
    }
  });
});
