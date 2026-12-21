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
  gates,
}: {
  gates?: Progress["gates"];
  skills?: Progress["skills"];
  levels: Record<string, number>;
  items: typeof tracks;
  results: Result[];
  start: (id: string) => void;
}) {
  return (
    <div className="track-list">
      {items.map((t, i) => {
        const attempts = results.filter((r) => r.id === t.id),
          level = levels[t.id] || 1;
        const score = skills ? mastery(skills, t.id) : acc(attempts);
        return (
          <div
            key={t.id}
            style={{ animationDelay: i * 55 + "ms" }}
            className={"track-row tone-" + t.id}
          >
            <span className="tile-icon" aria-hidden="true">
              <Icon name={t.icon} className="instrument" size={25} />
            </span>
            <div className="track-heading">
              <h3 className="min-w-[110px] flex-1 font-semibold">{t.name}</h3>
              {gates && <span>{t.desc}</span>}
            </div>
            <div className="track-score">
              <div className="mb-1.5 flex items-center justify-between gap-2 text-sm text-muted">
                <span>Level {level} / 12</span>
                <span>
                  {score}%{gates && (skills ? " mastery" : " accuracy")}
                </span>
              </div>
              {gates && (
                <div className="levels" aria-hidden="true">
                  {Array.from({ length: 12 }, (_, n) => (
                    <i
                      key={n}
                      className={n < level ? "unlocked" : ""}
                      style={{ animationDelay: n * 42 + "ms" }}
                    />
                  ))}
                </div>
              )}
              {!gates && (
                <Meter value={score} label={`${t.name} ${skills ? "mastery" : "accuracy"}`} />
              )}
            </div>
            <button
              className={subtle}
              aria-label={`${attempts.length ? "Continue" : "Start"} ${t.name}`}
              onClick={() => start(t.id)}
            >
              {attempts.length ? "Continue" : "Start"} <Icon name="arrow" size={16} />
            </button>
            {gates && (
              <div className="gate-info">
                {gates[t.id] ? (
                  <>
                    Next level · {gates[t.id].hits} correct in your last {gates[t.id].answers}{" "}
                    answers{gates[t.id].days > 1 ? " across " + gates[t.id].days + " days" : ""}
                  </>
                ) : (
                  "Final level reached"
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
