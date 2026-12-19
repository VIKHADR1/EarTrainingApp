import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Result, type Question, type Kind, type Settings } from "./api/client";
import { acc, avg, streak, mastery } from "./features/stats";
import { instruments, sound, stop, unlock, preload } from "./audio/player";
import type { FormEvent, ReactNode } from "react";

import Landing from "./features/Landing";
import Icon from "./design-system/Icon";
import Meter from "./design-system/Meter";
import Stat from "./design-system/Stat";
import Title from "./design-system/Title";
import Shell from "./design-system/Shell";
import Frame from "./design-system/Frame";
import Wave from "./design-system/Wave";
import Resonance from "./design-system/Resonance";
import Exercise from "./features/Exercise";
import TrackRows from "./features/TrackRows";
import Mistakes from "./features/Mistakes";
import Trend from "./features/Trend";
import { field, subtle, primary, secondary } from "./design-system/styles";

import { notes, tracks } from "./features/tracks";

const modes = ["Light", "Dark", "System"] as const;

export default function App() {
  const cache = useQueryClient();
  const bootstrap = useQuery({
    queryKey: ["identity"],
    queryFn: api.bootstrap,
    retry: 1,
    staleTime: Infinity,
  });
  const signed = !!bootstrap.data?.settings;
  const progress = useQuery({
    queryKey: ["progress"],
    queryFn: api.progress,
    enabled: signed,
    staleTime: 15000,
    retry: 1,
  });
  const [resetToken] = useState(() =>
    location.hash.startsWith("#reset=") ? location.hash.slice(7) : "",
  );
  const [page, setPage] = useState(resetToken ? "reset" : "landing");
  const [profile, setProfile] = useState<Settings>({
    name: "",
    email: "",
    zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    goal: 10,
    mode: localStorage.getItem("theme") || "System",
    motion: true,
    practiceInstrument: "Piano",
    volume: 80,
    tempo: 100,
    onboarded: false,
  });
  const { name, email, mode, motion, zone, practiceInstrument, goal, volume, tempo } = profile;
  const [instrument, setInstrument] = useState(
    () => instruments.find((i) => i === localStorage.getItem("instrument")) || instruments[0],
  );
  const [drums, setDrums] = useState(false),
    [pick, setPick] = useState(false);
  const [systemDark, setSystemDark] = useState(false);
  const [notice, setNotice] = useState(""),
    [step, setStep] = useState(0),
    [sessionId, setSessionId] = useState("notes");
  const [sessionType, setSessionType] = useState<Kind>("regular");
  const [q, setQuestion] = useState<Question | null>(null);
  const [answers, setAnswers] = useState<string[]>([]),
    [feedback, setFeedback] = useState<Result | null>(null);
  const [hint, setHint] = useState(false),
    [session, setSession] = useState<Result[]>([]);
  const [playing, setPlaying] = useState(false),
    [audioError, setAudioError] = useState("");
  const [ready, setReady] = useState(false),
    [remaining, setRemaining] = useState(0),
    [busy, setBusy] = useState(false);
  const started = useRef(0),
    audioTimer = useRef<number | undefined>(undefined),
    content = useRef<HTMLDivElement>(null);
  const locked = useRef(false),
    booted = useRef(false),
    generation = useRef(0);
  const theme = mode === "Dark" || (mode === "System" && systemDark) ? "dark" : "light";
  const preview = sessionType === "preview";
  const data = progress.data;
  const history = data?.history || [],
    benchmarks = data?.benchmarks || [],
    levels = data?.levels || {};
  const day = data?.today || new Date().toISOString().slice(0, 10);
  const today = history.filter((r) => r.day === day);
  const absolute = history.filter((r) => r.id === "absolute");
  const nextId = data?.recommended || "notes";
  const weak = tracks.find((t) => t.id === nextId && history.some((r) => r.id === nextId));
  const minutes = Math.floor(today.reduce((n, r) => n + (r.practiceSeconds ?? r.seconds), 0) / 60);
  const days = streak(history, day);
  const streakText = days === 1 ? "1 day" : days + " days";
  const total = feedback?.total || q?.total || session.length;
  const dailyDone = !!data?.daily && data.dailyPosition === data.dailyTotal;
  const signing = ["signin", "signup", "forgot", "reset"].includes(page);
  const toggle = () => update({ mode: theme === "dark" ? "Light" : "Dark" });
  function update(fields: Partial<Settings>) {
    setProfile((p) => ({ ...p, ...fields }));
    if (fields.mode) localStorage.setItem("theme", fields.mode);
  }
  useEffect(() => {
    if (resetToken) window.history.replaceState(null, "", location.pathname);
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const change = () => setSystemDark(media.matches);
    change();
    media.addEventListener("change", change);
    return () => {
      media.removeEventListener("change", change);
      window.clearTimeout(audioTimer.current);
      stop();
    };
  }, [resetToken]);
  useEffect(() => {
    if (!bootstrap.data || booted.current) return;
    booted.current = true;
    const saved = bootstrap.data.settings;
    if (saved) {
      setProfile(saved);
      if (!resetToken) setPage(saved.onboarded ? "dashboard" : "onboarding");
    }
  }, [bootstrap.data, resetToken]);
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  useEffect(() => {
    document.documentElement.dataset.motion = motion ? "on" : "off";
  }, [motion]);
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
    if (page !== "landing") content.current?.focus({ preventScroll: true });
  }, [page, q?.questionId]);
  useEffect(() => {
    if (page === "exercise" || page === "settings")
      void preload(instrument).catch(() =>
        setAudioError("Could not load the instrument. Check your connection and try again."),
      );
    localStorage.setItem("instrument", instrument);
  }, [instrument, page]);
  async function run(action: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setNotice("");
    try {
      await action();
    } catch (error) {
      setNotice(error instanceof Error ? error.message : "Please try again.");
    } finally {
      locked.current = false;
      setBusy(false);
    }
  }
  function silence() {
    generation.current++;
    stop();
    window.clearTimeout(audioTimer.current);
    setPlaying(false);
    setAudioError("");
  }
  function go(p: string) {
    if (p.startsWith("preview:")) {
      start(p.split(":")[1], "preview");
      return;
    }
    if (p === "dashboard" && signed && !profile.onboarded && page !== "onboarding")
      p = "onboarding";
    silence();
    setNotice("");
    setPage(p);
  }
  function play(
    tones: number[][],
    reference = false,
    problem?: Question,
    bass = false,
    after?: () => void,
  ) {
    silence();
    const id = generation.current;
    setPlaying(true);
    const harmony = problem?.track === "chords" || problem?.track === "progressions";
    void sound(tones, reference ? instruments[0] : instrument, {
      bpm: problem ? Math.round((problem.bpm * tempo) / 100) : tempo,
      volume,
      harmony,
      bass,
      beats: problem?.beats,
      drums: harmony && !bass && drums,
      pick: harmony && !bass && (pick || problem?.level === 7),
    })
      .then((duration) => {
        if (id !== generation.current) return;
        audioTimer.current = window.setTimeout(() => {
          setPlaying(false);
          after?.();
        }, duration);
      })
      .catch(() => {
        setPlaying(false);
        setAudioError("Audio unavailable. Check your browser sound settings and try again.");
      });
  }
  function show(question: Question) {
    silence();
    setQuestion(question);
    setAnswers([]);
    setFeedback(null);
    setHint(question.hinted);
    const resumed = question.replays === 0;
    setReady(resumed);
    started.current = resumed ? performance.now() : 0;
    setRemaining(question.deadline);
    setPage("exercise");
  }
  function start(id: string, type: Kind = "regular") {
    void run(async () => {
      if (page === "onboarding") {
        const saved = await api.save({ ...profile, onboarded: true });
        setProfile(saved);
      }
      const first = await api.start(id, type);
      setSessionId(id);
      setSessionType(type);
      setSession([]);
      show(first);
    });
  }
  function listen(mode?: "bass" | number) {
    if (!q || playing || busy || (!feedback && q.replays === 0)) return;
    void unlock().catch(() => setAudioError("Tap Play audio to unlock sound."));
    void run(async () => {
      await preload(instrument);
      if (!feedback) {
        const updated = await api.action(q, false, preview);
        setQuestion(updated);
      }
      play(typeof mode === "number" ? [q.tones[mode]] : q.tones, false, q, mode === "bass", () => {
        if (!feedback) {
          if (!started.current) started.current = performance.now();
          setReady(true);
        }
      });
    });
  }
  function requestHint(showHint: boolean) {
    if (!q) return;
    if (!showHint || q.hinted) {
      setHint(showHint);
      return;
    }
    void run(async () => {
      setQuestion(await api.action(q, true, preview));
      setHint(true);
    });
  }
  function submit(timeout = false) {
    if (!q || feedback || !ready || (!timeout && answers.length !== q.slots)) return;
    const ms = Math.min(600000, Math.round(performance.now() - started.current));
    void run(async () => {
      const result = await api.submit(
        q,
        timeout ? [""] : answers,
        timeout ? q.deadline : ms,
        preview,
      );
      setFeedback(result);
      setSession((s) => [...s, result]);
      silence();
      if (q.track === "absolute")
        play(
          [
            [48, 55, 64],
            [51, 59, 66],
          ],
          false,
        );
    });
  }
  useEffect(() => {
    if (page !== "exercise" || !q?.deadline || feedback || !ready || busy || notice) return;
    const timer = window.setInterval(() => {
      const left = Math.max(0, q.deadline - (performance.now() - started.current));
      setRemaining(left);
      if (left === 0) {
        window.clearInterval(timer);
        submit(true);
      }
    }, 50);
    return () => window.clearInterval(timer);
  });
  function next() {
    if (!q || !feedback) return;
    void run(async () => {
      silence();
      if (feedback.complete) {
        if (!preview) {
          setSession(await api.summary(q.sessionId));
          await progress.refetch();
        }
        go("summary");
      } else show(await api.next(q.sessionId, preview));
    });
  }
  function compare(mode: "your" | "correct" | "both") {
    if (!q || !feedback) return;
    play(
      mode === "your"
        ? feedback.comparison
        : mode === "correct"
          ? q.tones
          : [...feedback.comparison, [], ...q.tones],
      false,
      q,
    );
  }
  function exit() {
    if (!q) return;
    void run(async () => {
      if (!preview) {
        if (sessionType !== "daily" && !feedback?.complete) await api.abandon(q.sessionId);
        await progress.refetch();
      }
      go(
        preview
          ? "landing"
          : sessionType === "placement"
            ? "onboarding"
            : sessionType === "daily"
              ? "dashboard"
              : "tracks",
      );
    });
  }
  const startFlow = () => go(signed ? "dashboard" : "signup");
  function auth(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const mail = String(form.get("email") || ""),
      password = String(form.get("password"));
    void run(async () => {
      if (page === "forgot") {
        await api.forgot(mail);
        setNotice("If the address is registered, a reset link will arrive by email.");
        return;
      }
      if (page === "reset") {
        await api.reset(resetToken, password);
        go("signin");
        setNotice("Password updated. Sign in to continue.");
        return;
      }
      const identity = await api.authenticate(page === "signup", {
        email: mail,
        password,
        name: String(form.get("name") || ""),
        zone,
      });
      cache.setQueryData(["identity"], identity);
      const saved = identity.settings!;
      setProfile(saved);
      setStep(0);
      go(saved.onboarded ? "dashboard" : "onboarding");
    });
  }
  function logout() {
    void run(async () => {
      const identity = await api.logout();
      cache.setQueryData(["identity"], identity);
      cache.removeQueries({ queryKey: ["progress"] });
      update({ name: "", email: "", onboarded: false });
      setSession([]);
      setQuestion(null);
      go("landing");
    });
  }
  function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget,
      fields = new FormData(form);
    void run(async () => {
      await api.password(String(fields.get("current")), String(fields.get("password")));
      form.reset();
      setNotice("Password updated.");
    });
  }
  let view: ReactNode;
  if (page === "landing")
    view = (
      <Landing
        signed={signed}
        go={go}
        theme={theme}
        toggle={toggle}
        play={() => void play([[60]], true)}
        playing={playing}
        start={startFlow}
      />
    );
  else if (signing)
    view = (
      <Frame go={go} theme={theme} toggle={toggle}>
        <main className="mx-auto max-w-[480px] px-5 py-12 sm:py-20">
          <Title
            title={
              page === "signin"
                ? "Sign in"
                : page === "signup"
                  ? "Create an account"
                  : "Reset your password"
            }
          />
          <form onSubmit={auth} key={page} className="mt-7 space-y-4 border-t border-line pt-6">
            {page === "signup" && (
              <label className="block text-sm font-semibold">
                Name
                <input className={field} name="name" autoComplete="name" required />
              </label>
            )}
            {page !== "reset" && (
              <label className="block text-sm font-semibold">
                Email
                <input
                  className={field}
                  type="email"
                  name="email"
                  autoComplete="email"
                  defaultValue={email}
                  required
                  placeholder="you@example.com"
                />
              </label>
            )}
            {page !== "forgot" && (
              <label className="block text-sm font-semibold">
                Password
                <input
                  className={field}
                  type="password"
                  name="password"
                  minLength={8}
                  maxLength={72}
                  autoComplete={page === "signin" ? "current-password" : "new-password"}
                  required
                  placeholder="At least 8 characters"
                />
              </label>
            )}
            <p className="text-sm text-muted">
              {page === "forgot"
                ? "We’ll email a link to reset your password."
                : page === "signin"
                  ? "Sign in to continue your practice."
                  : "Use at least 8 characters."}
            </p>
            {notice && (
              <p className="rounded-lg bg-wash p-3 text-sm" role="status">
                {notice}
              </p>
            )}
            <button
              className={`${primary} w-full`}
              type="submit"
              disabled={busy || !bootstrap.data}
            >
              {page === "signin"
                ? "Sign In"
                : page === "signup"
                  ? "Create Account"
                  : page === "reset"
                    ? "Set new password"
                    : "Send reset link"}{" "}
              <Icon name="arrow" size={17} />
            </button>
            <div className="flex flex-wrap justify-between gap-1">
              {page === "signin" ? (
                <>
                  <button
                    type="button"
                    className={`${subtle} text-accent`}
                    onClick={() => go("signup")}
                  >
                    Create account
                  </button>
                  <button
                    type="button"
                    className={`${subtle} text-accent`}
                    onClick={() => go("forgot")}
                  >
                    Forgot password?
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  className={`${subtle} text-accent`}
                  onClick={() => go("signin")}
                >
                  Back to sign in
                </button>
              )}
            </div>
          </form>
        </main>
      </Frame>
    );
  else if (page === "onboarding") {
    const titles = [
      `Welcome, ${name}.`,
      "What do you play?",
      "Daily practice goal",
      "Placement test",
    ];
    view = (
      <Frame go={go} theme={theme} toggle={toggle}>
        <main className="mx-auto max-w-[610px] px-5 py-12 sm:py-18">
          <div className="mb-8">
            <p className="mb-2 text-sm text-muted">Step {step + 1} of 4</p>
            <Meter value={(step + 1) * 25} label="Setup progress" />
          </div>
          <Title
            title={titles[step]}
            description={
              step === 3
                ? "A short listening test across five skills. Allow about 10 minutes."
                : undefined
            }
          />
          {step === 0 && (
            <div className="mt-6 py-7 text-accent">
              <Wave />
            </div>
          )}
          {step === 1 && (
            <div className="mt-6 grid grid-cols-2 gap-2">
              {["Piano", "Guitar", "Voice", "Strings", "Wind / Brass", "Other"].map((n) => (
                <button
                  className={`${secondary} ${practiceInstrument === n ? "border-accent bg-wash text-accent" : ""}`}
                  aria-pressed={practiceInstrument === n}
                  onClick={() => update({ practiceInstrument: n })}
                  key={n}
                >
                  {n}
                </button>
              ))}
            </div>
          )}
          {step === 2 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {[5, 10, 15, 20].map((n) => (
                <button
                  className={`${secondary} ${goal === n ? "border-accent bg-wash text-accent" : ""}`}
                  aria-pressed={goal === n}
                  onClick={() => update({ goal: n })}
                  key={n}
                >
                  {n} min
                </button>
              ))}
            </div>
          )}
          {step === 3 && (
            <p className="mt-5 flex gap-2 text-sm text-muted">
              <Icon name="head" size={18} /> For the clearest sound, use headphones.
            </p>
          )}
          <div className="mt-7 flex flex-wrap justify-between gap-2">
            <button className={subtle} onClick={() => (step ? setStep(step - 1) : logout())}>
              <Icon name="back" size={17} /> Back
            </button>
            {step === 3 && (
              <button
                className={subtle}
                disabled={busy}
                onClick={() =>
                  void run(async () => {
                    setProfile(await api.save({ ...profile, onboarded: true }));
                    go("dashboard");
                  })
                }
              >
                Skip placement
              </button>
            )}
            <button
              className={primary}
              onClick={() => (step === 3 ? start("notes", "placement") : setStep(step + 1))}
            >
              {step === 3 ? "Start placement" : "Continue"} <Icon name="arrow" size={17} />
            </button>
          </div>
        </main>
      </Frame>
    );
  } else if (page === "exercise" && q)
    view = (
      <Frame go={(p) => (p === "landing" ? exit() : go(p))} theme={theme} toggle={toggle}>
        <Exercise
          q={q}
          options={q.options.map((i) => bootstrap.data!.catalog[i])}
          answer={answers}
          setAnswer={setAnswers}
          submit={() => submit()}
          next={next}
          back={exit}
          playing={playing}
          listen={listen}
          listenAnswer={compare}
          audioError={audioError}
          feedback={feedback}
          hint={hint}
          setHint={requestHint}
          ready={ready}
          busy={busy}
          remaining={remaining}
        />
      </Frame>
    );
  else if (page === "summary")
    view = (
      <Frame go={go} theme={theme} toggle={toggle}>
        <main className="mx-auto max-w-[730px] px-5 py-12 sm:px-8 sm:py-16">
          <Title
            title={sessionType === "placement" ? "Placement results" : "Session results"}
            description={
              sessionType === "placement"
                ? `Recommended next: ${tracks.find((t) => t.id === nextId)?.name}.`
                : tracks
                    .filter((t) => session.some((r) => r.id === t.id))
                    .map((t) => t.name)
                    .join(", ")
            }
          />
          <div className="mt-6 grid grid-cols-2 gap-5 border-y border-line py-5 sm:grid-cols-3">
            <Stat label="Accuracy" value={`${acc(session)}%`} />
            <Stat label="Questions completed" value={`${session.length}/${total}`} />
            <Stat label="Avg. response" value={`${avg(session)}s`} />
          </div>
          <p className="mt-4 text-sm text-muted">
            {session.filter((r) => r.passed).length} correct ·{" "}
            {session.filter((r) => !r.passed).length} incorrect
          </p>
          {session.some((r) => !r.passed) && (
            <section className="mt-5">
              <h2 className="font-semibold">To review</h2>
              <Mistakes results={session} />
            </section>
          )}
          <div className="mt-7 flex flex-wrap gap-3">
            <button
              className={secondary}
              onClick={() =>
                go(
                  sessionType === "preview"
                    ? "landing"
                    : sessionType === "placement"
                      ? "dashboard"
                      : "progress",
                )
              }
            >
              Finish
            </button>
            <button
              className={primary}
              onClick={() =>
                sessionType === "preview"
                  ? startFlow()
                  : sessionType === "placement"
                    ? start(nextId)
                    : sessionType === "daily"
                      ? go("dashboard")
                      : start(sessionId)
              }
            >
              Continue <Icon name="arrow" size={17} />
            </button>
          </div>
        </main>
      </Frame>
    );
  else {
    let inner: ReactNode;
    if (page === "dashboard")
      inner = (
        <>
          <Title title="Today’s practice" />
          <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1fr)_minmax(215px,.47fr)] lg:gap-10">
            <section className="relative isolate flex min-h-56 items-end overflow-hidden rounded-xl bg-stage p-5 text-stage-ink sm:p-8">
              <div className="pointer-events-none absolute inset-y-0 -right-[16%] w-[96%] opacity-65 sm:-right-[11%] sm:w-[83%]">
                <Resonance />
              </div>
              <div className="absolute inset-0 bg-linear-to-r from-stage via-stage/65 to-transparent" />
              <div className="relative">
                <h2 className="text-[clamp(2rem,5.4vw,4.1rem)] leading-[.98] font-medium tracking-[-.065em]">
                  {dailyDone
                    ? tracks.find((t) => t.id === nextId)?.name
                    : data?.daily
                      ? "Daily practice"
                      : "Absolute Pitch"}
                </h2>
                <button
                  className={`${primary} mt-5 focus-visible:outline-mist`}
                  onClick={() => start(nextId, dailyDone ? "regular" : "daily")}
                >
                  <Icon name="play" size={16} /> Continue Training
                </button>
                {!dailyDone && (
                  <p className="mt-3 text-sm text-mist">
                    {data?.daily
                      ? data.dailyPosition + " / " + data.dailyTotal + " complete"
                      : "Daily plan · Pitch memory first, then relative pitch and harmony"}
                  </p>
                )}
              </div>
            </section>
            <div className="divide-y divide-line border-y border-line">
              {[
                ["Streak", streakText, "fire"],
                ["Daily practice", `${minutes} / ${goal} min`, "clock"],
                ["Accuracy", `${acc(history)}%`, "chart"],
              ].map(([label, value, icon]) => (
                <div
                  key={label}
                  className="flex min-h-[72px] items-center justify-between gap-3 py-3"
                >
                  <span className="flex items-center gap-2 text-sm text-muted">
                    <Icon name={icon} size={17} />
                    {label}
                  </span>
                  <strong className="text-base font-semibold tabular-nums">{value}</strong>
                </div>
              ))}
            </div>
          </div>
          <section className="mt-10">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-2xl font-semibold tracking-tight">Learning tracks</h2>
              <button className={`${subtle} text-accent`} onClick={() => go("tracks")}>
                All tracks <Icon name="arrow" size={16} />
              </button>
            </div>
            <TrackRows
              levels={levels}
              items={[tracks[0], tracks[2], tracks[5]]}
              results={history}
              start={start}
            />
          </section>
          {weak && acc(history.filter((r) => r.id === weak.id)) < 100 && (
            <p className="mt-5 text-sm text-muted">
              Skill to revisit: <strong className="text-ink">{weak.name}</strong>
            </p>
          )}
        </>
      );
    else if (page === "tracks")
      inner = (
        <>
          <Title title="Learning tracks" />
          <h2 className="mt-8 mb-3 text-xl font-semibold">Relative Pitch</h2>
          <TrackRows levels={levels} items={tracks.slice(0, 5)} results={history} start={start} />
          <h2 className="mt-7 mb-3 text-xl font-semibold">Independent practice</h2>
          <TrackRows levels={levels} items={tracks.slice(5)} results={history} start={start} />
          <details className="mt-4 text-sm text-muted">
            <summary className="flex min-h-11 cursor-pointer items-center gap-2">
              <Icon name="lock" size={17} /> Level 2 requirements
            </summary>
            <p className="pb-3">
              Reach {Math.round((data?.gateAccuracy ?? 0.85) * 100)}% first-try accuracy over your
              last {data?.gateAnswers ?? 40} answers at the current level across{" "}
              {data?.gateDays ?? 3} or more practice days. Hints count as misses.
            </p>
          </details>
        </>
      );
    else if (page === "absolute")
      inner = (
        <>
          <Title
            label="Independent training track"
            title="Absolute Pitch."
            description="Recognize a note by its pitch alone, without a reference tone."
          />
          <section className="mt-7 border-y border-line py-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <Stat
                label="Current level"
                value={
                  String(levels.absolute || 1).padStart(2, "0") +
                  " · " +
                  [
                    "Foundations",
                    "Three notes",
                    "Five notes",
                    "Naturals",
                    "Chromatic",
                    "Wider registers",
                  ][(levels.absolute || 1) - 1]
                }
              />
              <button className={primary} onClick={() => start("absolute")}>
                Identify notes <Icon name="arrow" size={17} />
              </button>
            </div>
            <p className="mt-5 mb-2 text-sm text-muted">
              Training accuracy · {acc(absolute)}% ·{" "}
              {
                absolute.filter(
                  (r) =>
                    !r.passed &&
                    [1, 11].includes(Math.abs(notes.indexOf(r.given) - notes.indexOf(r.correct))) &&
                    notes.includes(r.given),
                ).length
              }{" "}
              semitone misses
            </p>
            <Meter value={acc(absolute)} label="Absolute Pitch accuracy" />
          </section>
          <h2 className="mt-7 text-xl font-semibold">Recognized notes</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {notes.map((n) => (
              <span
                key={n}
                className={`grid size-11 place-items-center rounded-full text-sm font-semibold ${absolute.some((r) => r.passed && r.correct === n) ? "bg-wash text-accent" : "text-muted"}`}
              >
                {n}
              </span>
            ))}
          </div>
          <div className="mt-7 grid gap-6 sm:grid-cols-2">
            <section className="border-t border-line pt-5">
              <h2 className="font-semibold">Commonly confused notes</h2>
              <Mistakes results={absolute} />
            </section>
            <section className="border-t border-line pt-5">
              <h2 className="font-semibold">Monthly benchmarks</h2>
              <Trend today={day} results={benchmarks} monthly />
              <button
                className={secondary + " mt-4"}
                disabled={benchmarks.some((r) => r.day.startsWith(day.slice(0, 7)) && r.complete)}
                onClick={() => start("absolute", "benchmark")}
              >
                12-note benchmark
              </button>
              <p className="mt-2 text-sm text-muted">
                One ungraded test each month. It won’t change your level.
              </p>
            </section>
          </div>
        </>
      );
    else if (page === "progress")
      inner = (
        <>
          <div className="flex flex-wrap items-end justify-between gap-4">
            <Title
              label="Listening analytics"
              title="Your progress."
              description="See how your ear is developing, one practice session at a time."
            />
            <button className={primary} onClick={() => start(nextId, "repair")}>
              Fix My Weaknesses <Icon name="arrow" size={17} />
            </button>
          </div>
          <div className="my-6 grid grid-cols-2 gap-5 border-y border-line py-6 sm:grid-cols-3">
            <Stat label="Overall mastery" value={`${mastery(data?.skills ?? [])}%`} />
            <Stat label="Practice streak" value={streakText} />
            <Stat label="Avg. response" value={`${avg(history)}s`} />
          </div>
          <h2 className="mb-3 text-xl font-semibold">Mastery by skill</h2>
          <TrackRows
            levels={levels}
            items={tracks}
            results={history}
            skills={data?.skills ?? []}
            start={start}
          />
          {data && (
            <p className="mt-3 text-sm text-muted">
              To advance, reach {Math.round(data.gateAccuracy * 100)}% first-try accuracy over the
              last {data.gateAnswers} answers at your level across at least {data.gateDays} days.
            </p>
          )}
          <div className="mt-7 grid gap-6 lg:grid-cols-2">
            <section className="border-t border-line pt-5">
              <h2 className="font-semibold">Response-time trend</h2>
              <Trend today={day} results={history} />
            </section>
            <section className="border-t border-line pt-5">
              <h2 className="font-semibold">Absolute-pitch benchmarks</h2>
              <Trend today={day} results={benchmarks} monthly />
            </section>
            <section className="border-t border-line pt-5 lg:col-span-2">
              <h2 className="font-semibold">Common mistakes and confusing pairs</h2>
              <Mistakes results={history} />
            </section>
            <section className="border-t border-line pt-5 lg:col-span-2">
              <h2 className="font-semibold">Skill details</h2>
              {!data?.skills.length && (
                <p className="mt-3 text-sm text-muted">
                  Complete an exercise to see mastery by item.
                </p>
              )}
              <ul className="divide-y divide-line">
                {data?.skills.map((s) => (
                  <li key={s.code} className="flex items-center justify-between gap-4 py-3 text-sm">
                    <span>
                      {s.code
                        .replace("FUNC:MAJ:", "Major · ")
                        .replace("FUNC:MIN:", "Minor · ")
                        .replace("TRANS:", "Transition · ")
                        .replace(">", " → ")
                        .replace(":", " · ")}
                    </span>
                    <span className="tabular-nums">
                      {s.mastered ? "Mastered · " : ""}
                      {Math.round(s.mastery * 100)}% · {s.attempts} tries
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </>
      );
    else
      inner = (
        <>
          <Title title="Settings" />
          <div className="mt-7 divide-y divide-line border-y border-line">
            <section className="py-5">
              <h2 className="text-xl font-semibold">Appearance</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {modes.map((m) => (
                  <button
                    key={m}
                    aria-pressed={mode === m}
                    className={`${secondary} ${mode === m ? "border-accent bg-wash text-accent" : ""}`}
                    onClick={() => update({ mode: m })}
                  >
                    {m === "System" ? "System default" : `${m} mode`}
                  </button>
                ))}
              </div>
            </section>
            <section className="py-5">
              <h2 className="text-xl font-semibold">Audio</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold">
                  Playback instrument
                  <select
                    className={field}
                    value={instrument}
                    onChange={(e) => setInstrument(e.target.value)}
                  >
                    {instruments.map((i) => (
                      <option key={i}>{i}</option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-semibold">
                  Tempo
                  <select
                    className={field}
                    value={tempo}
                    onChange={(e) => update({ tempo: Number(e.target.value) })}
                  >
                    {[70, 85, 100, 115, 130].map((n) => (
                      <option value={n} key={n}>
                        {n} BPM
                      </option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-semibold">
                  Volume · {volume}%
                  <input
                    className="block h-11 w-full accent-brand"
                    type="range"
                    min={10}
                    max={100}
                    value={volume}
                    onChange={(e) => update({ volume: Number(e.target.value) })}
                  />
                </label>
                <div>
                  <button className={secondary} onClick={() => void play([[60], [64], [67]])}>
                    <Icon name="play" size={17} /> {playing ? "Playing example" : "Test playback"}
                  </button>
                  {audioError && (
                    <p role="status" className="mt-2 text-sm text-muted">
                      {audioError}
                    </p>
                  )}
                </div>
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input
                    className="size-5 accent-brand"
                    type="checkbox"
                    checked={pick}
                    onChange={(e) => setPick(e.target.checked)}
                  />
                  Fingerpick chords
                </label>
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input
                    className="size-5 accent-brand"
                    type="checkbox"
                    checked={drums}
                    onChange={(e) => setDrums(e.target.checked)}
                  />
                  Drum accompaniment
                </label>
              </div>
            </section>
            <section className="py-5">
              <h2 className="text-xl font-semibold">Account</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold">
                  Profile name
                  <input
                    className={field}
                    value={name}
                    onChange={(e) => update({ name: e.target.value })}
                  />
                </label>
                <label className="text-sm font-semibold">
                  Email
                  <input className={field} type="email" value={email} readOnly />
                </label>
              </div>
              <p className="mt-3 text-sm text-muted">Your sign-in email is read-only.</p>
              <details className="mt-3">
                <summary className="min-h-11 cursor-pointer text-sm font-semibold">
                  Change password
                </summary>
                <form className="grid gap-3 sm:grid-cols-2" onSubmit={changePassword}>
                  <label>
                    Current password
                    <input
                      name="current"
                      className={field}
                      type="password"
                      autoComplete="current-password"
                      required
                    />
                  </label>
                  <label>
                    New password
                    <input
                      name="password"
                      className={field}
                      type="password"
                      autoComplete="new-password"
                      minLength={8}
                      maxLength={72}
                      required
                    />
                  </label>
                  <button className={secondary} disabled={busy}>
                    Update password
                  </button>
                </form>
              </details>
              <button className={subtle + " text-accent"} onClick={logout}>
                Sign out
              </button>
            </section>
            <section className="py-5">
              <h2 className="text-xl font-semibold">Preferences</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold">
                  Timezone
                  <input
                    className={field}
                    value={zone}
                    onChange={(e) => update({ zone: e.target.value })}
                  />
                </label>
                <label className="text-sm font-semibold">
                  Your instrument
                  <select
                    className={field}
                    value={practiceInstrument}
                    onChange={(e) => update({ practiceInstrument: e.target.value })}
                  >
                    {["Piano", "Guitar", "Voice", "Strings", "Wind / Brass", "Other"].map((n) => (
                      <option key={n}>{n}</option>
                    ))}
                  </select>
                </label>
                <label className="text-sm font-semibold">
                  Daily practice goal
                  <select
                    className={field}
                    value={goal}
                    onChange={(e) => update({ goal: Number(e.target.value) })}
                  >
                    {[5, 10, 15, 20].map((n) => (
                      <option key={n} value={n}>
                        {n} minutes
                      </option>
                    ))}
                  </select>
                </label>
                <label className="flex min-h-11 items-center gap-2 self-end text-sm font-semibold">
                  <input
                    type="checkbox"
                    className="size-5 accent-brand"
                    checked={!motion}
                    onChange={(e) => update({ motion: !e.target.checked })}
                  />{" "}
                  Reduce animations
                </label>
              </div>
              <button
                disabled={busy}
                className={primary + " mt-5"}
                onClick={() =>
                  void run(async () => {
                    setProfile(await api.save(profile));
                    setNotice("Settings saved.");
                  })
                }
              >
                Save settings
              </button>
            </section>
          </div>
        </>
      );
    view = (
      <Shell page={page} go={go}>
        {inner}
      </Shell>
    );
  }
  return (
    <div
      tabIndex={-1}
      ref={content}
      className="min-h-screen outline-none transition-colors"
      aria-busy={busy}
    >
      {view}
      {busy && (
        <div
          className="fixed top-0 left-0 z-50 h-1 w-full animate-pulse bg-brand"
          role="status"
          aria-label="Loading"
        />
      )}
      {((!signing && notice) || bootstrap.isError || (signed && progress.isError)) && (
        <div
          role="status"
          className="fixed inset-x-4 bottom-24 z-40 mx-auto flex max-w-xl items-center justify-between gap-3 rounded-xl border border-line bg-panel px-4 py-2 text-sm md:bottom-6"
        >
          {notice || bootstrap.error?.message || progress.error?.message}
          {notice ? (
            <button className={subtle} onClick={() => setNotice("")}>
              Dismiss
            </button>
          ) : (
            <button className={subtle} onClick={() => location.reload()}>
              Retry
            </button>
          )}
        </div>
      )}
    </div>
  );
}
