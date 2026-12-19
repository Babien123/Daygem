import { describe, expect, it } from "vitest";
import { gemMoment, seenMark, withSeen } from "./seen";

describe("seen store", () => {
  it("adds a mark once and keeps other puzzles", () => {
    let s = withSeen({}, 15, "card:outline");
    s = withSeen(s, 15, "card:outline");
    s = withSeen(s, 15, "shard:1");
    expect(s).toEqual({ "15": ["card:outline", "shard:1"] });
    expect(withSeen(s, 16, "card:echo")).toEqual({ "15": ["card:outline", "shard:1"], "16": ["card:echo"] });
  });
  it("drops days older than the newest few", () => {
    const s = withSeen({ "10": ["x"], "14": ["y"] }, 16, "z");
    expect(Object.keys(s).sort()).toEqual(["14", "16"]);
  });
});

describe("gemMoment (shard status)", () => {
  it("first and second shard fly in once each", () => {
    expect(gemMoment(0, [])).toBeNull();
    expect(gemMoment(1, [])).toBe("shard");
    expect(gemMoment(1, [seenMark("shard", 1)])).toBeNull();
    expect(gemMoment(2, [seenMark("shard", 1)])).toBe("shard");
    expect(gemMoment(2, [seenMark("shard", 1), seenMark("shard", 2)])).toBeNull();
  });
  it("the third fuses the gem, once", () => {
    expect(gemMoment(3, [seenMark("shard", 2)])).toBe("fuse");
    expect(gemMoment(3, [seenMark("fused", 3)])).toBeNull();
  });
});
