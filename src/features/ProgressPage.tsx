import { useState } from "react";
import type { Progress } from "../api/client";
import { acc, avg, getDay, mastery } from "./stats";
import { tracks } from "./tracks";
import Title from "../design-system/Title";
import Trend from "./Trend";
import Mistakes from "./Mistakes";

export default function ProgressPage({ data }: { data?: Progress }) {
  const [period, setPeriod] = useState(0);
  if (!data) return <p role="status">Loading results…</p>;
  const from = new Date(data.today);
  from.setUTCDate(from.getUTCDate() - period + 1);
  const start = getDay(from);
  const results = period
    ? data.history.filter((r) => r.day >= start && r.day <= data.today)
    : data.history;
  const rows = tracks
    .map((t) => {
      const attempts = results.filter((r) => r.id === t.id);
      return {
        ...t,
        count: attempts.length,
        correct: attempts.filter((r) => r.passed).length,
        score: acc(attempts),
      };
    })
    .sort(
      (a, b) => Number(!!b.count) - Number(!!a.count) || b.score - a.score || b.count - a.count,
    );
  const ranked = rows.filter((t) => t.count >= 5);
  const high = ranked[0],
    low = ranked.at(-1);
  const distinct = high && low && high.score !== low.score;
  const time = results.reduce((s, r) => s + (r.practiceSeconds || r.seconds), 0);
  const stats = [
    ["Answers", results.length],
    ["Accuracy", results.length ? acc(results) + "%" : "—"],
    ["Practice time", time >= 60 ? Math.floor(time / 60) + " min" : Math.round(time) + " sec"],
    ["Avg. response", results.length ? avg(results) + "s" : "—"],
  ];
  return (
    <div className="analytics">
      <div className="row-title flex-wrap">
        <Title title="Your progress" />
        <div className="period" role="group" aria-label="Practice period">
          {[7, 30, 0].map((n) => (
            <button key={n} aria-pressed={period === n} onClick={() => setPeriod(n)}>
              {n ? n + " days" : "All time"}
            </button>
          ))}
        </div>
      </div>
      <div className="stats-grid">
        {stats.map(([key, val]) => (
          <div key={key}>
            <span>{key}</span>
            <strong>{val}</strong>
          </div>
        ))}
      </div>
      <div className="insights" key={period}>
        <section>
          <h2>Accuracy by track</h2>
          <p>Correct answers out of all attempts, including hints and timeouts.</p>
          <ul className="track-plot">
            {rows.map((t, i) => (
              <li key={t.id} style={{ animationDelay: i * 45 + "ms" }}>
                <span>{t.name}</span>
                <small>{t.count ? t.correct + " / " + t.count : "Untried"}</small>
                <div>
                  <i
                    className={
                      t.count < 5
                        ? "sample"
                        : distinct && t.score === high.score
                          ? "best"
                          : distinct && t.score === low.score
                            ? "focus"
                            : ""
                    }
                    style={{ width: t.score + "%" }}
                  />
                </div>
                <b>{t.count ? t.score + "%" : "—"}</b>
              </li>
            ))}
          </ul>
        </section>
        <section aria-live="polite">
          <h2>Strengths & gaps</h2>
          <p>Tracks with at least five answers count toward this comparison.</p>
          {distinct ? (
            <>
              {[high, low].map((t, i) => (
                <div key={t.id} className={"insight " + (i ? "focus" : "best")}>
                  <small>{i ? "Lowest accuracy" : "Highest accuracy"}</small>
                  <strong>
                    {ranked
                      .filter((x) => x.score === t.score)
                      .map((x) => x.name)
                      .join(", ")}
                  </strong>
                  <b>{t.score}%</b>
                </div>
              ))}
            </>
          ) : (
            <div className="insight">
              <strong>{ranked.length > 1 ? "Even performance" : "More answers needed"}</strong>
              <p>
                {ranked.length > 1
                  ? "All qualifying tracks have " + high.score + "% accuracy."
                  : ranked.length + " of 2 tracks have enough answers for comparison."}
              </p>
            </div>
          )}
          <h3>Most frequent mistakes</h3>
          <Mistakes results={results} />
        </section>
      </div>
      <div className="trends grid gap-5 lg:grid-cols-2">
        <section>
          <h2>Response time</h2>
          <p>Daily average · Last 7 days</p>
          <Trend today={data.today} results={data.history} />
        </section>
        <section>
          <h2>Absolute pitch</h2>
          <p>Benchmark accuracy · Last 4 months</p>
          <Trend today={data.today} results={data.benchmarks} monthly />
        </section>
      </div>
      <section>
        <h2>Skill details</h2>
        <p>
          {data.skills.length
            ? "All-time mastery · " + mastery(data.skills) + "% average"
            : "No skill scores recorded yet."}
        </p>
        <ul className="divide-y divide-line">
          {data.skills
            .slice()
            .sort((a, b) => a.mastery - b.mastery)
            .map((s) => (
              <li key={s.code} className="flex items-center justify-between gap-3 py-3 text-sm">
                <span>
                  {s.code
                    .replace("FUNC:MAJ:", "Major · ")
                    .replace("FUNC:MIN:", "Minor · ")
                    .replace("TRANS:", "Transition · ")
                    .replace(">", " → ")
                    .replace(":", " · ")}
                </span>
                <span className="text-right tabular-nums">
                  {s.mastered ? "Mastered · " : ""}
                  {Math.round(s.mastery * 100)}% · {s.attempts} {s.attempts === 1 ? "try" : "tries"}
                </span>
              </li>
            ))}
        </ul>
      </section>
    </div>
  );
}
