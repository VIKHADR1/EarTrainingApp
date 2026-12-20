import type { Progress, Result } from "../api/client";

export function mastery(skills: Progress["skills"], track?: string) {
  const items = track ? skills.filter((s) => s.code.startsWith(track + ":")) : skills;
  return items.length
    ? Math.round((100 * items.reduce((sum, s) => sum + s.mastery, 0)) / items.length)
    : 0;
}
export const acc = (values: Result[]) =>
  values.length ? Math.round((values.filter((r) => r.passed).length / values.length) * 100) : 0;
export const avg = (values: Result[]) =>
  values.length ? (values.reduce((n, r) => n + r.seconds, 0) / values.length).toFixed(1) : "0.0";
export const getDay = (d: Date) => d.toISOString().slice(0, 10);
export function streak(values: Result[], today: string) {
  const used = new Set(values.map((r) => r.day)),
    day = new Date(today);
  if (!used.has(today)) day.setUTCDate(day.getUTCDate() - 1);
  let n = 0;
  while (used.has(getDay(day))) {
    n++;
    day.setUTCDate(day.getUTCDate() - 1);
  }
  return n;
}
export function series(results: Result[], monthly: boolean, today: string) {
  return Array.from({ length: monthly ? 4 : 7 }, (_, i) => {
    const d = new Date(today);
    if (monthly) d.setUTCMonth(d.getUTCMonth() - 3 + i, 1);
    else d.setUTCDate(d.getUTCDate() - 6 + i);
    const attempts = results.filter((r) =>
      monthly ? r.day.startsWith(getDay(d).slice(0, 7)) : r.day === getDay(d),
    );
    return {
      label: d.toLocaleDateString(undefined, {
        timeZone: "UTC",
        ...(monthly ? { month: "short" } : { weekday: "short" }),
      }),
      value: monthly ? acc(attempts) : Number(avg(attempts)),
      count: attempts.length,
    };
  });
}
export function latestTracks(history: Result[]) {
  return [
    ...new Set(
      history
        .slice()
        .reverse()
        .map((row) => row.id),
    ),
  ].slice(0, 3);
}
