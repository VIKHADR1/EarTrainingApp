import Icon from "../design-system/Icon";
import Meter from "../design-system/Meter";
import { acc, mastery } from "./stats";
import { tracks } from "./tracks";
import type { Progress, Result } from "../api/client";
import { subtle } from "../design-system/styles";

export default function TrackRows({
  items,
  results,
  start,
  levels,
  skills,
}: {
  skills?: Progress["skills"];
  levels: Record<string, number>;
  items: typeof tracks;
  results: Result[];
  start: (id: string) => void;
}) {
  return (
    <div className="divide-y divide-line border-y border-line">
      {items.map((t) => {
        const attempts = results.filter((r) => r.id === t.id),
          level = levels[t.id] || 1;
        const score = skills ? mastery(skills, t.id) : acc(attempts);
        return (
          <div key={t.id} className="flex flex-wrap items-center gap-3 py-3 sm:gap-4">
            <span className="grid w-8 shrink-0 place-items-center text-accent">
              <Icon name={t.icon} />
            </span>
            <h3 className="min-w-[110px] flex-1 font-semibold">{t.name}</h3>
            <div className="order-last w-full sm:order-none sm:w-36">
              <div className="mb-1.5 flex items-center justify-between gap-2 text-sm text-muted">
                <span>Level {level}</span>
                <span>{score}%</span>
              </div>
              <Meter value={score} label={`${t.name} ${skills ? "mastery" : "accuracy"}`} />
            </div>
            <button
              className={subtle}
              aria-label={`${attempts.length ? "Continue" : "Start"} ${t.name}`}
              onClick={() => start(t.id)}
            >
              {attempts.length ? "Continue" : "Start"} <Icon name="arrow" size={16} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
