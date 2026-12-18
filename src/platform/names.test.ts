import { describe, expect, it } from "vitest";
import { cleanName, isBlockedName } from "./names";

describe("display names", () => {
  it("blocks the worst slurs, also with look-alike letters and spacing", () => {
    for (const n of ["nigger", "N1gg3r", "n i g g a", "Faggot99", "Heil Hitler", "svartskalle", "KKK", "1488", "spic"]) expect(isBlockedName(cleanName(n)), n).toBe(true);
  });
  it("leaves ordinary names and ordinary swearing alone", () => {
    for (const n of ["Gustav", "Spicy Pete", "Fagerström", "Nigeria Fan", "Kikki", "fan", "Shit happens", "Jävlar", "Chinook", "Skkid"]) expect(isBlockedName(cleanName(n)), n).toBe(false);
  });
});
