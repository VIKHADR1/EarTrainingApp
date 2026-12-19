import type { Result } from "../api/client";

export default function Mistakes({ results }: { results: Result[] }) {
  const mistakes = new Map<string, number>();
  results
    .filter((r) => !r.passed)
    .forEach((r) => {
      const k = `${r.hinted ? "Hint" : r.given} → ${r.correct}`;
      mistakes.set(k, (mistakes.get(k) || 0) + 1);
    });
  return mistakes.size ? (
    <ul className="divide-y divide-line">
      {Array.from(mistakes)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([k, n]) => (
          <li key={k} className="flex items-center justify-between gap-3 py-3 text-sm">
            <span>{k}</span>
            <span className="shrink-0 text-muted">
              {n} {n === 1 ? "miss" : "misses"}
            </span>
          </li>
        ))}
    </ul>
  ) : (
    <p className="mt-3 text-sm text-muted">No missed answers to review yet.</p>
  );
}
