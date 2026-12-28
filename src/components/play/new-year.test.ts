import { expect, test } from "vitest";
import { freshYear, isNewYearsEve } from "./new-year";

test("fireworks on New Year's Eve and into the night, and on no other day", () => {
  expect(isNewYearsEve(new Date(2026, 11, 30, 23, 59))).toBe(false);
  expect(isNewYearsEve(new Date(2026, 11, 31, 0, 0))).toBe(true);
  expect(isNewYearsEve(new Date(2026, 11, 31, 23, 59))).toBe(true);
  expect(isNewYearsEve(new Date(2027, 0, 1, 3, 59))).toBe(true);
  expect(isNewYearsEve(new Date(2027, 0, 1, 4, 0))).toBe(false);
  expect(isNewYearsEve(new Date(2027, 0, 31, 12, 0))).toBe(false);
});

test("the greeting on Home: from midnight until four", () => {
  expect(freshYear(new Date(2026, 11, 31, 23, 59, 59))).toBe(null);
  expect(freshYear(new Date(2027, 0, 1, 0, 0))).toBe(2027);
  expect(freshYear(new Date(2027, 0, 1, 4, 0))).toBe(null);
});
