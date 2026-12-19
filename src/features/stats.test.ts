import { it, expect } from "vitest";
import { acc, streak, series, mastery } from "./stats";
import type { Result } from "../api/client";

const sample = (day: string, passed = true) => ({ day, passed, seconds: 2 }) as Result;
it("uses server mastery independently from raw accuracy", () => {
  const common = { attempts: 10, confused: "", mastered: false, priority: 0.2 };
  const skills = [
    { ...common, code: "notes:C", mastery: 0.65 },
    { ...common, code: "chords:Major", mastery: 0.75 },
  ];
  expect(mastery(skills)).toBe(70);
  expect(mastery(skills, "notes")).toBe(65);
  expect(mastery(skills, "absolute")).toBe(0);
});
it("handles empty and small profiles and counts hinted answers as misses", () => {
  expect(acc([])).toBe(0);
  expect(streak([], "2026-01-01")).toBe(0);
  expect(acc([sample("2026-01-02"), sample("2026-01-02", false)])).toBe(50);
});
it("uses calendar days across daylight changes and separate months across year boundaries", () => {
  const rows = ["2025-12-31", "2026-01-31", "2026-03-07", "2026-03-08"].map((d) => sample(d));
  expect(streak(rows, "2026-03-09")).toBe(2);
  expect(series(rows, true, "2026-03-31").map((r) => r.count)).toEqual([1, 1, 0, 2]);
  expect(series(rows, false, "2026-03-09").map((r) => r.value)).toEqual([0, 0, 0, 0, 2, 2, 0]);
});
