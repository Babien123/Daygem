import { describe, expect, it } from "vitest";
import { migrateStorage } from "./migrate-storage";

function mem(init: Record<string, string>): Storage {
  const m = new Map(Object.entries(init));
  return {
    get length() { return m.size; },
    key: (i: number) => [...m.keys()][i] ?? null,
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
    removeItem: (k: string) => void m.delete(k),
    clear: () => m.clear(),
  };
}

describe("migrateStorage", () => {
  it("moves old fivefold keys to daygem keys and leaves others alone", () => {
    const s = mem({ "fivefold:volume": "low", "fivefold:tips:echo": "1", "ff:v1:results": "[]" });
    expect(migrateStorage(s)).toBe(2);
    expect(s.getItem("daygem:volume")).toBe("low");
    expect(s.getItem("daygem:tips:echo")).toBe("1");
    expect(s.getItem("fivefold:volume")).toBeNull();
    expect(s.getItem("ff:v1:results")).toBe("[]");
  });
  it("never overwrites a newer daygem value", () => {
    const s = mem({ "fivefold:volume": "low", "daygem:volume": "high" });
    expect(migrateStorage(s)).toBe(0);
    expect(s.getItem("daygem:volume")).toBe("high");
    expect(s.length).toBe(1);
  });
});
