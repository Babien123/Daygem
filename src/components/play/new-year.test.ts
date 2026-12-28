import { expect, test } from "vitest";
import { isNewYearsEve } from "./new-year";

test("fireworks on New Year's Eve and into the night, and on no other day", () => {
  expect(isNewYearsEve(new Date(2026, 11, 30, 23, 59))).toBe(false);
  expect(isNewYearsEve(new Date(2026, 11, 31, 0, 0))).toBe(true);
  expect(isNewYearsEve(new Date(2026, 11, 31, 23, 59))).toBe(true);
  expect(isNewYearsEve(new Date(2027, 0, 1, 3, 59))).toBe(true);
  expect(isNewYearsEve(new Date(2027, 0, 1, 4, 0))).toBe(false);
  expect(isNewYearsEve(new Date(2027, 0, 31, 12, 0))).toBe(false);
});
