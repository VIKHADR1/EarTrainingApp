import { series } from "./stats";
import type { Result } from "../api/client";

export default function Trend({
  results,
  monthly = false,
  today,
}: {
  today: string;
  results: Result[];
  monthly?: boolean;
}) {
  const points = series(results, monthly, today);
  const max = monthly ? 100 : Math.max(5, ...points.map((p) => p.value));
  return (
    <div
      className="mt-5 flex gap-1 sm:gap-3"
      role="list"
      aria-label={monthly ? "Monthly pitch accuracy" : "Daily average response time"}
    >
      {points.map((p, i) => (
        <div
          role="listitem"
          aria-label={`${p.label}: ${p.count ? `${p.value}${monthly ? "%" : " seconds"}` : "no attempts"}`}
          key={i}
          className="flex min-w-0 flex-1 flex-col items-center gap-1"
        >
          <span className="text-[12px] text-muted">
            {p.count ? `${p.value}${monthly ? "%" : "s"}` : "—"}
          </span>
          <div className="relative flex h-25 w-full max-w-12 items-end rounded-md bg-wash">
            <div
              className="w-full rounded-md bg-accent"
              style={{ animationDelay: i * 65 + "ms", height: `${(p.value / max) * 100}%` }}
            />
          </div>
          <span className="text-[12px] text-muted">{p.label}</span>
        </div>
      ))}
    </div>
  );
}
