import type { Kind, Progress } from "../api/client";
import { tracks } from "./tracks";
import { acc, streak, latestTracks, getDay } from "./stats";
import TrackRows from "./TrackRows";
import Turntable from "../design-system/Turntable";
import Icon from "../design-system/Icon";
import { primary } from "../design-system/styles";

export default function Dashboard({
  name,
  goal,
  data,
  start,
  go,
}: {
  name: string;
  goal: number;
  data?: Progress;
  start: (id: string, kind?: Kind) => void;
  go: (p: string) => void;
}) {
  if (!data) return <p role="status">Loading your practice…</p>;
  const { history, today, levels, dailyPosition, dailyTotal } = data;
  const recent = latestTracks(history);
  const rows = recent.length
    ? recent.map((id) => tracks.find((t) => t.id === id)!)
    : [tracks[0], tracks[2], tracks[5]];
  const days = streak(history, today);
  const done = dailyTotal > 0 && dailyPosition >= dailyTotal;
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() + i - 6);
    const attempts = history.filter((r) => r.day === getDay(d));
    return {
      name: d.toLocaleDateString("en", { weekday: "short", timeZone: "UTC" }),
      count: attempts.length,
      seconds: attempts.reduce((total, r) => total + (r.practiceSeconds || r.seconds), 0),
    };
  });
  const current = week[6],
    max = Math.max(...week.map((d) => d.count), 10);
  const ratio = Math.min(1, current.seconds / 60 / goal);
  const stats = [
    ["Practice streak", days + " " + (days === 1 ? "day" : "days"), "fire", "chords"],
    ["Today’s answers", current.count, "note", "notes"],
    ["Accuracy", history.length ? acc(history) + "%" : "—", "target", "intervals"],
    ["Skills mastered", data.skills.filter((s) => s.mastered).length, "chart", "progressions"],
  ];
  return (
    <>
      <h1>
        {history.length ? "Welcome back" : "Welcome"}, {name.split(" ")[0]}!
      </h1>
      <p className="text-muted mt-1">
        {done
          ? "You’ve finished today’s practice. Pick any track to keep going."
          : "Ready to train your ears?"}
      </p>
      <div className="dashboard-grid">
        <section className="daily-banner">
          <div>
            <small>{done ? "Recommended next" : "Today’s practice"}</small>
            <h2>
              {done ? tracks.find((t) => t.id === data.recommended)?.name : "Daily ear training"}
            </h2>
            <p>
              {!dailyTotal
                ? "12 questions across 6 tracks"
                : dailyPosition + " of " + dailyTotal + " questions complete"}
            </p>
            <button
              className={primary}
              onClick={() => start(data.recommended, done ? "regular" : "daily")}
            >
              <Icon name="play" size={15} />
              Continue Training
            </button>
          </div>
          <Turntable />
        </section>
        <section className="surface goal">
          <div className="row-title">
            <h2>Daily goal</h2>
            <button onClick={() => go("settings")}>Edit</button>
          </div>
          <div className="goal-dial">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              <circle cx="50" cy="50" r="45" />
              <circle
                cx="50"
                cy="50"
                r="45"
                strokeDasharray="283"
                strokeDashoffset={283 * (1 - ratio)}
              />
            </svg>
            <strong>{Math.floor(ratio * 100)}%</strong>
          </div>
          <p>
            {Math.floor(current.seconds / 60)} of {goal} minutes
          </p>
        </section>
        <section className="surface recent">
          <div className="row-title">
            <h2>{recent.length ? "Recent tracks" : "Learning tracks"}</h2>
            <button onClick={() => go("tracks")}>All tracks</button>
          </div>
          <TrackRows items={rows} start={start} results={history} levels={levels} />
        </section>
        <div className="daily-details">
          <div className="stats-grid">
            {stats.map(([label, value, icon, tone]) => (
              <div key={label} className={"tone-" + tone}>
                <span>{label}</span>
                <strong>{value}</strong>
                <div className="tile-icon">
                  <Icon name={String(icon)} size={22} />
                </div>
              </div>
            ))}
          </div>

          <section className="surface activity">
            <div className="row-title">
              <h2>Last 7 days</h2>
              <button onClick={() => go("progress")}>Details</button>
            </div>
            <p>{week.reduce((n, d) => n + d.count, 0)} questions answered</p>
            <div className="bars">
              {week.map((d, i) => (
                <div key={d.name} title={d.name + " · " + d.count + " answers"}>
                  <span>{d.count}</span>
                  <i
                    style={{
                      height: Math.max(3, (110 * d.count) / max),
                      animationDelay: i * 0.065 + "s",
                    }}
                  />
                  {d.name}
                </div>
              ))}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
