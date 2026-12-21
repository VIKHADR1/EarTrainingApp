import { useEffect } from "react";
import type { Result, Question } from "../api/client";
import Icon from "../design-system/Icon";
import SoundRibbon from "../design-system/SoundRibbon";
import Wave from "../design-system/Wave";
import Meter from "../design-system/Meter";
import Piano from "../design-system/Piano";
import { subtle, primary, secondary } from "../design-system/styles";

export default function Exercise({
  q,
  options,
  answer,
  setAnswer,
  submit,
  next,
  back,
  playing,
  listen,
  listenAnswer,
  audioError,
  feedback,
  hint,
  setHint,
  ready,
  busy,
  remaining,
}: {
  q: Question;
  options: string[];
  answer: string[];
  setAnswer: (v: string[]) => void;
  submit: () => void;
  next: () => void;
  back: () => void;
  playing: boolean;
  listen: (mode?: "bass" | number) => void;
  listenAnswer: (mode: "your" | "correct" | "both") => void;
  audioError: string;
  feedback: Result | null;
  hint: boolean;
  setHint: (v: boolean) => void;
  ready: boolean;
  busy: boolean;
  remaining: number;
}) {
  const { track: id, index, slots: need } = q;
  const total = feedback?.total ?? q.total;
  const isProgression = need > 1;
  const correct = feedback?.passed;
  const set = (o: string) => setAnswer(isProgression ? [...answer, o].slice(0, need) : [o]);
  const replayDisabled = playing || busy || (!feedback && q.replays === 0);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      if (e.code === "Space" && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        if (!replayDisabled) listen();
      }
      if (e.key === "Enter" && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        if (feedback) next();
        else if (ready && answer.length === need) submit();
      }
      if (!feedback && /^[1-9]$/.test(e.key) && options[Number(e.key) - 1])
        set(options[Number(e.key) - 1]);
      if (!feedback && e.key === "Backspace") setAnswer(answer.slice(0, -1));
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  return (
    <main
      id="main-content"
      key={q.questionId}
      className="mx-auto w-full max-w-[1100px] px-5 pt-6 pb-12 sm:px-8 sm:pt-9"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <button className={subtle} onClick={back}>
          <Icon name="back" size={17} /> Exit
        </button>
        <span className="text-sm font-semibold text-muted">
          Level {q.level} · Question {index + 1} of {total}
        </span>
      </div>
      <Meter
        value={Math.round(((index + (feedback ? 1 : 0)) / total) * 100)}
        label="Session progress"
      />
      <h1 className="mt-9 text-[clamp(1.8rem,5vw,3.1rem)] leading-[1.12] font-semibold tracking-[-.055em]">
        {q.prompt}
      </h1>
      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)] md:items-start md:gap-10">
        <div
          data-playing={playing}
          className="sound-stage rounded-xl bg-stage px-4 py-6 text-center text-stage-ink sm:py-8"
        >
          <SoundRibbon />
          <div className="mb-4 text-mist">
            <Wave active={playing} />
          </div>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <button
              disabled={replayDisabled}
              onClick={() => listen()}
              className={`${primary} focus-visible:outline-mist`}
            >
              <Icon name="play" size={17} />
              {playing ? "Playing audio" : "Play audio"}
            </button>
            <button
              disabled={replayDisabled || !ready}
              onClick={() => listen()}
              className="inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold hover:bg-brand"
            >
              <Icon name="replay" size={17} /> Replay
            </button>
          </div>
          {ready && !feedback && (
            <p className="mt-3 text-sm text-mist tabular-nums">
              {q.deadline
                ? (remaining / 1000).toFixed(1) + "s remaining"
                : q.replays
                  ? "Sing your answer before replaying · " + q.replays + " left"
                  : "No replays left"}
            </p>
          )}
          {id === "progressions" && q.level >= 5 && ready && (
            <div className="mt-3 flex flex-wrap justify-center gap-1">
              <button disabled={replayDisabled} className={subtle} onClick={() => listen("bass")}>
                Bass only
              </button>
              {q.tones.map((_, i) => (
                <button
                  key={i}
                  aria-label={"Replay chord " + (i + 1)}
                  disabled={replayDisabled}
                  className={subtle + " min-w-11"}
                  onClick={() => listen(i)}
                >
                  {i + 1}
                </button>
              ))}
            </div>
          )}
          {audioError && (
            <p role="status" className="mt-3 text-sm">
              {audioError}
            </p>
          )}
        </div>
        {!feedback ? (
          <div className="min-w-0 md:pt-2">
            {isProgression && (
              <p className="mb-3 text-sm font-semibold">
                Add the {id === "notes" ? "notes" : "chords"} in order.
              </p>
            )}
            {isProgression && (
              <div className="mb-3 grid grid-cols-3 gap-2">
                {Array.from({ length: need }, (_, i) => (
                  <button
                    key={i}
                    aria-label={`Remove ${id === "notes" ? "note" : "chord"} ${i + 1}${answer[i] ? `: ${answer[i]}` : ""}`}
                    disabled={!answer[i]}
                    className={`${secondary} ${answer[i] ? "bg-wash text-accent" : "text-muted"}`}
                    onClick={() => setAnswer(answer.filter((_, j) => j !== i))}
                  >
                    {answer[i] || `${id === "notes" ? "Note" : "Chord"} ${i + 1}`}
                  </button>
                ))}
              </div>
            )}
            <div className="answers flex flex-wrap gap-2">
              {options.map((o, i) => (
                <button
                  key={o}
                  style={{ animationDelay: i * 25 + "ms" }}
                  aria-pressed={!isProgression ? answer.includes(o) : undefined}
                  disabled={isProgression && answer.length === need}
                  onClick={() => set(o)}
                  className={`${secondary} min-h-11 min-w-11 disabled:opacity-55 ${!isProgression && answer.includes(o) ? "border-accent bg-wash text-accent" : ""}`}
                >
                  {o}
                </button>
              ))}
            </div>
            {(id === "notes" || id === "absolute") && (
              <div className="mt-4">
                <Piano
                  selected={answer[0]}
                  onNote={(n) => {
                    if (options.includes(n)) set(n);
                  }}
                />
              </div>
            )}
            <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
              <button
                onClick={() => setHint(!hint)}
                aria-expanded={hint}
                className={`${subtle} text-accent`}
              >
                <Icon name="bulb" size={18} /> {hint ? "Hide hint" : "Hint"}
              </button>
              <button
                className={primary}
                disabled={!ready || busy || answer.length !== need}
                onClick={submit}
              >
                Submit answer <Icon name="arrow" size={17} />
              </button>
            </div>
            {hint && (
              <p role="status" className="mt-3 rounded-lg bg-wash p-3 text-sm">
                {q.hint}
              </p>
            )}
          </div>
        ) : (
          <div aria-live="polite" className="min-w-0 animate-[appear_.22s_ease-out] py-2">
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <span
                className={`relative grid size-7 place-items-center rounded-full ${correct ? "bg-[#d6f4e2] text-[#135935]" : "bg-[#fae3d9] text-[#812e21]"}`}
              >
                {correct && (
                  <span aria-hidden="true" className="burst">
                    {Array.from({ length: 10 }, (_, i) => (
                      <i key={i} style={{ rotate: i * 36 + "deg" }} />
                    ))}
                  </span>
                )}
                <Icon name={correct ? "check" : "close"} size={16} />
              </span>
              {correct ? "That’s right." : "Not quite."}
            </h2>
            {correct ? (
              <p className="mt-3 text-sm text-muted">
                Answer: <strong className="text-ink">{feedback.correct}</strong>
              </p>
            ) : (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                <p className="text-sm text-muted">
                  You chose: <strong className="text-ink">{feedback.given}</strong>
                </p>
                <p className="text-sm text-muted">
                  Correct: <strong className="text-ink">{feedback.correct}</strong>
                </p>
              </div>
            )}
            {feedback.names.length > 0 && (
              <p className="mt-3 text-sm">{feedback.names.join(" · ")}</p>
            )}
            {!correct && <p className="mt-3 text-sm text-muted">{feedback.cue}</p>}
            <div className="mt-4 flex flex-wrap gap-2">
              {!correct && (
                <>
                  {feedback.comparison.length > 0 && (
                    <button className={secondary} onClick={() => listenAnswer("your")}>
                      Hear your answer
                    </button>
                  )}
                  <button className={secondary} onClick={() => listenAnswer("correct")}>
                    <Icon name="head" size={17} /> Hear correct answer
                  </button>
                  {feedback.comparison.length > 0 && (
                    <button className={secondary} onClick={() => listenAnswer("both")}>
                      Compare both
                    </button>
                  )}
                </>
              )}
              <button className={`${primary} sm:ml-auto`} autoFocus disabled={busy} onClick={next}>
                {feedback.complete ? "See results" : "Next question"}{" "}
                <Icon name="arrow" size={17} />
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
