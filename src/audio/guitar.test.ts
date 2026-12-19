import { it, expect } from "vitest";
import { guitarShape } from "./guitar";
import samples from "./samples.json";
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";

it("verifies every local sample against the manifest", () => {
  for (const voice of Object.values(samples))
    for (const entry of voice) {
      expect(
        createHash("sha256")
          .update(readFileSync("public/samples/" + entry.file))
          .digest("hex"),
      ).toBe(entry.hash);
    }
});
it("preserves the specified bass, chord tones and playable fret span", () => {
  const strings = [40, 45, 50, 55, 59, 64];
  function playable(notes: number[], start = 0, frets: number[] = []): boolean {
    if (!notes.length) return frets.length === 0 || Math.max(...frets) - Math.min(...frets) <= 3;
    return strings.some(
      (s, i) =>
        i >= start &&
        notes[0] >= s &&
        notes[0] - s <= 19 &&
        playable(notes.slice(1), i + 1, notes[0] === s ? frets : [...frets, notes[0] - s]),
    );
  }
  for (let root = 48; root < 60; root++)
    for (const shape of [
      [0, 4, 7],
      [0, 3, 7],
      [0, 3, 6],
      [0, 4, 7, 10],
      [0, 4, 7, 11],
      [0, 3, 7, 10],
    ]) {
      for (let i = 0; i < shape.length; i++) {
        const notes = shape.map((n, j) => root + n + (j < i ? 12 : 0)).sort((a, b) => a - b);
        const played = guitarShape(notes);
        expect(played[0] % 12).toBe(notes[0] % 12);
        expect(new Set(played.map((n) => n % 12))).toEqual(new Set(notes.map((n) => n % 12)));
        expect(playable(played)).toBe(true);
      }
    }
});
