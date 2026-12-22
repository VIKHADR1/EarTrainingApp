import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, SessionChanged, type Result, type Question, type Kind, type Settings } from "./api/client";
import { acc, avg } from "./features/stats";
import { instruments, sound, stop, unlock, preload } from "./audio/player";
import type { FormEvent, ReactNode } from "react";

import ProgressPage from "./features/ProgressPage";
import Profile from "./features/Profile";
import Dashboard from "./features/Dashboard";
import Landing from "./features/Landing";
import Icon from "./design-system/Icon";
import Meter from "./design-system/Meter";
import Stat from "./design-system/Stat";
import Title from "./design-system/Title";
import Shell from "./design-system/Shell";
import Turntable from "./design-system/Turntable";
import type { Audition } from "./features/PitchCover";
import Frame from "./design-system/Frame";
import Wave from "./design-system/Wave";
import ConnectionDialog from "./design-system/ConnectionDialog";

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
    retry: 2,
    networkMode: "always",
    staleTime: Infinity,
  });
  const signed = !!bootstrap.data?.settings;
  const registrationEnabled = bootstrap.data?.registrationEnabled ?? false;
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
  const [destination, setDestination] = useState<string | null>(null);
  const [sessionChanged, setSessionChanged] = useState(false);
  const connecting = !bootstrap.data && (!!destination || page === "reset");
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
  const instrument = profile.playback ?? instruments[0];
  const { drums = false, pick = false } = profile;
  const savedSettings = useRef<Settings | null>(null);
  function accept(saved: Settings) {
    savedSettings.current = saved;
    setProfile(saved);
    localStorage.setItem("theme", saved.mode);
  }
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

  const absolute = history.filter((r) => r.id === "absolute");
  const nextId = data?.recommended || "notes";
  const total = feedback?.total || q?.total || session.length;

  const signing = ["signin", "signup", "forgot", "reset"].includes(page);
  const toggle = () => {
    const mode = theme === "dark" ? "Light" : "Dark";
    if (signed && page !== "settings" && profile.onboarded)
      void run(async () => accept(await api.save({ ...profile, mode })));
    else update({ mode });
  };
  function update(fields: Partial<Settings>) {
    setProfile((p) => ({ ...p, ...fields }));
    if (fields.mode && !signed) localStorage.setItem("theme", fields.mode);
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
    if (saved) accept(saved);
    if (destination) {
      setDestination(null);
      if (saved && !destination.startsWith("preview:")) {
        setPage(saved.onboarded ? "dashboard" : "onboarding");
      } else {
        go(destination);
      }
    } else if (saved && !resetToken && !location.hash) {
      setPage(saved.onboarded ? "dashboard" : "onboarding");
    }
  }, [bootstrap.data, resetToken, destination]);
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
  }, [instrument, page]);
  async function run(action: () => Promise<void>) {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    setNotice("");
    try {
      await action();
    } catch (error) {
      if (error instanceof SessionChanged) setSessionChanged(true);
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
    if (!bootstrap.data && page === "landing" && p !== "landing") {
      silence();
      setDestination(p);
      if (bootstrap.isError) void bootstrap.refetch();
      return;
    }
    if (p.startsWith("preview:")) {
      start(p.split(":")[1], "preview");
      return;
    }
    if (p === "dashboard" && signed && !profile.onboarded && page !== "onboarding")
      p = "onboarding";
    if (page === "settings" && p !== page && savedSettings.current)
      setProfile(savedSettings.current);
    silence();
    setNotice("");
    setPage(p);
  }
  function play(
    tones: number[][],
    previewVoice: Audition | false = false,
    problem?: Question,
    bass = false,
    after?: () => void,
  ) {
    silence();
    const id = generation.current;
    setPlaying(true);
    const harmony = problem?.track === "chords" || problem?.track === "progressions";
    void sound(tones, previewVoice ? previewVoice.instrument : instrument, {
      bpm: problem ? Math.round((problem.bpm * tempo) / 100) : tempo,
      volume: previewVoice ? previewVoice.volume : volume,
      harmony,
      bass,
      beats: problem?.beats,
      drums: harmony && !bass && drums,
      pick:
        harmony && !bass && (pick || (problem?.track === "progressions" && problem.level === 11)),
    })
      .then((duration) => {
        if (id !== generation.current) return;
        audioTimer.current = window.setTimeout(() => {
          setPlaying(false);
          after?.();
        }, duration);
      })
      .catch(() => {
        if (id !== generation.current) return;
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
        accept(saved);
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
        acceptedTerms: page === "signup" && form.get("acceptedTerms") === "on",
      });
      cache.setQueryData(["identity"], identity);
      const saved = identity.settings!;
      accept(saved);
      setStep(0);
      go(saved.onboarded ? "dashboard" : "onboarding");
    });
  }
  function logout() {
    void run(async () => {
      const identity = await api.logout();
      cache.setQueryData(["identity"], identity);
      cache.removeQueries({ queryKey: ["progress"] });
      savedSettings.current = null;
      update({
        name: "",
        email: "",
        onboarded: false,
        avatar: "",
        username: "",
        bio: "",
        playback: instruments[0],
        drums: false,
        pick: false,
      });
      setSession([]);
      setQuestion(null);
      go("landing");
    });
  }
  function changePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget,
      fields = new FormData(form);
    if (fields.get("password") !== fields.get("confirm")) {
      setNotice("New passwords do not match.");
      return;
    }
    void run(async () => {
      await api.password(String(fields.get("current")), String(fields.get("password")));
      form.reset();
      setNotice("Password updated.");
    });
  }
  useEffect(() => {
    const ripple = (e: MouseEvent) => {
      if (!(e.target instanceof Element) || !e.target.closest("button,a,summary") || !e.detail)
        return;
      const spot = document.createElement("span");
      spot.className = "click-ink";
      spot.style.left = e.clientX + "px";
      spot.style.top = e.clientY + "px";
      document.body.appendChild(spot);
      window.setTimeout(() => spot.remove(), 550);
    };
    document.addEventListener("click", ripple);
    return () => document.removeEventListener("click", ripple);
  }, []);
  useEffect(() => {
    if (!["Profile saved.", "Settings saved.", "Password updated."].includes(notice)) return;
    const timer = window.setTimeout(() => setNotice(""), 3600);
    return () => window.clearTimeout(timer);
  }, [notice]);
  let view: ReactNode;
  if (page === "landing")
    view = (
      <Landing
        signed={signed}
        go={go}
        theme={theme}
        toggle={toggle}
        initialVolume={volume}
        play={(tones, voice) => play(tones, voice ?? { instrument: instruments[0], volume })}
        stop={silence}
        error={audioError}
        playing={playing}
        start={startFlow}
        registrationEnabled={registrationEnabled || !bootstrap.data}
      />
    );
  else if (signing)
    view = (
      <Frame go={go} theme={theme} toggle={toggle}>
        <div className="account-stage">
          <Turntable />
          <main id="main-content">
            <Title
              title={
                page === "signin"
                  ? "Sign in"
                  : page === "signup"
                    ? "Create an account"
                    : "Reset your password"
              }
            />
            {page === "signup" && !registrationEnabled ? (
              <section className="mt-7 space-y-4" role="status">
                <p className="font-semibold">New account creation is paused.</p>
                <p className="text-sm text-muted">
                  Existing account holders can still sign in.
                </p>
                <p className="text-sm text-muted">
                  Review the{" "}
                  <a
                    className="text-accent underline"
                    href="/#privacy"
                    target="_blank"
                    rel="noreferrer"
                  >
                    draft Privacy Notice
                  </a>{" "}
                  and{" "}
                  <a
                    className="text-accent underline"
                    href="/#terms"
                    target="_blank"
                    rel="noreferrer"
                  >
                    draft Terms of Use
                  </a>
                  .
                </p>
                <button type="button" className={secondary} onClick={() => go("landing")}>
                  Return to Aural
                </button>
              </section>
            ) : (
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
                {page === "signup" && (
                  <label className="flex items-start gap-3 text-sm">
                    <input
                      className="mt-1 h-4 w-4 accent-accent"
                      type="checkbox"
                      name="acceptedTerms"
                      required
                    />
                    <span>
                      I agree to the{" "}
                      <a
                        className="text-accent underline"
                        href="/#terms"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Terms of Use
                      </a>
                      , acknowledge the{" "}
                      <a
                        className="text-accent underline"
                        href="/#privacy"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Privacy Notice
                      </a>
                      , and accept the{" "}
                      <a
                        className="text-accent underline"
                        href="/#cookies"
                        target="_blank"
                        rel="noreferrer"
                      >
                        essential sign-in cookie
                      </a>
                      .
                    </span>
                  </label>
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
            )}
          </main>
        </div>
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
        <main
          id="main-content"
          key={step}
          className="setup mx-auto max-w-[610px] px-5 py-12 sm:py-18"
        >
          <div className="mb-8">
            <p className="mb-2 text-sm text-muted">Step {step + 1} of 4</p>
            <Meter value={(step + 1) * 25} label="Setup progress" />
          </div>
          <Title
            title={titles[step]}
            description={
              step === 3
                ? "10 questions across five listening skills. We’ll use your answers to choose your starting levels."
                : undefined
            }
          />
          {step === 0 && (
            <div className="mt-6 py-7 text-accent">
              <Wave active />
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
                    accept(await api.save({ ...profile, onboarded: true }));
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
        <main
          id="main-content"
          className="results mx-auto max-w-[730px] px-5 py-12 sm:px-8 sm:py-16"
        >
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
          <div className="result-stats mt-6 grid grid-cols-2 gap-5 py-5 sm:grid-cols-3">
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
      inner = <Dashboard data={data} name={name} goal={goal} start={start} go={go} />;
    else if (page === "tracks")
      inner = (
        <>
          <div className="row-title flex-wrap">
            <Title title="Learning tracks" />
            <button className={primary} onClick={() => start(nextId, "repair")}>
              Fix My Weaknesses <Icon name="arrow" size={17} />
            </button>
          </div>
          <h2 className="mt-8 mb-3 text-xl font-semibold">Relative Pitch</h2>
          <TrackRows
            gates={data?.gates}
            levels={levels}
            items={tracks.slice(0, 5)}
            results={history}
            start={start}
          />
          <h2 className="mt-7 mb-3 text-xl font-semibold">Independent practice</h2>
          <TrackRows
            gates={data?.gates}
            levels={levels}
            items={tracks.slice(5)}
            results={history}
            start={start}
          />
          <p className="mt-4 text-sm text-muted">
            Each track has 12 levels. Only answers without hints count toward your next level.
          </p>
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
                    "Two notes",
                    "Three notes",
                    "Four notes",
                    "Five notes",
                    "Six notes",
                    "Naturals",
                    "Eight notes",
                    "Nine notes",
                    "Ten notes",
                    "Chromatic",
                    "Two registers",
                    "Three registers",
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
    else if (page === "progress") inner = <ProgressPage data={data} />;
    else if (page === "profile")
      inner = (
        <Profile
          profile={profile}
          busy={busy}
          save={(next) =>
            void run(async () => {
              accept(await api.save(next));
              setNotice("Profile saved.");
            })
          }
        >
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
              <label>
                Confirm new password
                <input
                  name="confirm"
                  className={field}
                  type="password"
                  autoComplete="new-password"
                  required
                  maxLength={72}
                />
              </label>
              <p className="text-sm text-muted">
                Changing your password signs you out on other devices.
              </p>
              <button className={secondary} disabled={busy}>
                Update password
              </button>
            </form>
          </details>
          <button className={subtle + " text-accent"} onClick={logout}>
            Sign out
          </button>
        </Profile>
      );
    else
      inner = (
        <>
          <Title
            title="Settings"
            description="Preview changes here. Save before leaving to apply them across your devices."
          />
          <div className="settings-layout">
            <section className="surface">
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
              <label className="flex min-h-11 items-center gap-2 self-end text-sm font-semibold">
                <input
                  type="checkbox"
                  className="size-5 accent-brand"
                  checked={!motion}
                  onChange={(e) => update({ motion: !e.target.checked })}
                />{" "}
                Reduce animations
              </label>
            </section>

            <section className="surface">
              <h2 className="text-xl font-semibold">Account & data</h2>
              <p className="mt-2 text-sm break-all text-muted">{email}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <button className={secondary} onClick={() => go("profile")}>
                  Edit profile & password
                </button>
                <button
                  className={secondary}
                  disabled={!data}
                  onClick={() => {
                    const url = URL.createObjectURL(
                      new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }),
                    );
                    const link = document.createElement("a");
                    link.href = url;
                    link.download = "aural-progress-" + day + ".json";
                    link.click();
                    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
                  }}
                >
                  Download practice data
                </button>
                <button className={subtle} onClick={logout}>
                  Sign out
                </button>
              </div>
            </section>

            <section className="surface">
              <h2 className="text-xl font-semibold">Audio</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold">
                  Playback instrument
                  <select
                    className={field}
                    value={instrument}
                    onChange={(e) => update({ playback: e.target.value })}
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
                    onChange={(e) => update({ pick: e.target.checked })}
                  />
                  Fingerpick chords
                </label>
                <label className="flex min-h-11 items-center gap-2 text-sm">
                  <input
                    className="size-5 accent-brand"
                    type="checkbox"
                    checked={drums}
                    onChange={(e) => update({ drums: e.target.checked })}
                  />
                  Drum accompaniment
                </label>
              </div>
            </section>

            <section className="surface">
              <h2 className="text-xl font-semibold">Preferences</h2>
              <div className="mt-4 grid gap-4 sm:grid-cols-2">
                <label className="text-sm font-semibold">
                  Time zone
                  <select
                    className={field}
                    value={zone}
                    onChange={(e) => update({ zone: e.target.value })}
                  >
                    {[
                      ...new Set([
                        zone,
                        "UTC",
                        Intl.DateTimeFormat().resolvedOptions().timeZone,
                        ...Intl.supportedValuesOf("timeZone"),
                      ]),
                    ].map((z) => (
                      <option key={z}>{z}</option>
                    ))}
                  </select>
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
              </div>
            </section>
            <div className="flex flex-wrap gap-2 sm:col-span-full">
              <button
                disabled={busy}
                className={primary}
                onClick={() =>
                  void run(async () => {
                    accept(await api.save(profile));
                    await progress.refetch();
                    setNotice("Settings saved.");
                  })
                }
              >
                Save settings
              </button>
              <button
                className={subtle}
                disabled={busy}
                onClick={() => {
                  if (savedSettings.current) setProfile(savedSettings.current);
                  setNotice("");
                }}
              >
                Revert changes
              </button>
              <button
                className={subtle}
                disabled={busy}
                onClick={() => {
                  update({
                    playback: instruments[0],
                    drums: false,
                    pick: false,
                    volume: 80,
                    tempo: 100,
                    motion: true,
                    mode: "System",
                    goal: 10,
                    zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
                  });
                  setNotice("Default preferences selected. Save to apply.");
                }}
              >
                Restore defaults
              </button>
            </div>
          </div>
        </>
      );
    view = (
      <Shell
        avatar={profile.avatar}
        username={profile.username}
        name={name}
        theme={theme}
        toggle={toggle}
        page={page}
        go={go}
      >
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
      <a className="skip-link" href="#main-content">
        Skip to main content
      </a>
      <div
        key={page}
        className={
          page === "landing"
            ? ""
            : page === "exercise"
              ? "frame exercise-frame"
              : "frame page-enter"
        }
      >
        {view}
      </div>
      {(connecting || busy || (signed && page === "dashboard" && progress.isLoading)) && (
        <ConnectionDialog
          connecting={connecting}
          failed={connecting && bootstrap.isError}
          onRetry={() => void bootstrap.refetch()}
          onBack={connecting ? () => {
            setDestination(null);
            if (page !== "landing") go("landing");
          } : undefined}
        />
      )}
      {sessionChanged && (
        <ConnectionDialog
          connecting
          failed
          sessionChanged
          onRetry={() => location.reload()}
        />
      )}
      {((!signing && notice) || (signed && progress.isError)) && !sessionChanged && (
        <div
          role="status"
          className="app-notice fixed inset-x-4 top-2 z-40 mx-auto flex max-w-sm items-center justify-between gap-3 rounded-2xl px-4 py-1 text-sm sm:top-4"
        >
          {notice || progress.error?.message}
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
