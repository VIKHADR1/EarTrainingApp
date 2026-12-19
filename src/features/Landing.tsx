import Logo from "../design-system/Logo";
import Icon from "../design-system/Icon";
import Wave from "../design-system/Wave";
import Resonance from "../design-system/Resonance";
import { features } from "./tracks";
import { wrap, subtle, heading, primary, secondary } from "../design-system/styles";

export default function Landing({
  signed,
  go,
  theme,
  toggle,
  play,
  playing,
  start,
}: {
  signed: boolean;
  go: (p: string) => void;
  theme: string;
  toggle: () => void;
  play: () => void;
  playing: boolean;
  start: () => void;
}) {
  return (
    <>
      <header className="border-b border-line">
        <div className={`${wrap} flex min-h-[76px] items-center justify-between gap-4`}>
          <Logo onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} />
          <nav aria-label="Main navigation" className="hidden items-center gap-6 sm:flex">
            <a className={`${subtle} text-muted`} href="#features">
              Features
            </a>
            <a className={`${subtle} text-muted`} href="#how-it-works">
              How It Works
            </a>
          </nav>
          <div className="flex items-center gap-1.5 sm:gap-3">
            <button
              aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}
              className={`${subtle} w-11`}
              onClick={toggle}
            >
              <Icon name={theme === "dark" ? "sun" : "moon"} size={19} />
            </button>
            <button className={subtle} onClick={() => go(signed ? "dashboard" : "signin")}>
              {signed ? "Overview" : "Sign In"}
            </button>
          </div>
        </div>
      </header>
      <main>
        <section className={`${wrap} pt-10 pb-11 sm:pt-14 xl:pt-16`}>
          <div className="mb-8 grid items-end gap-5 sm:mb-9 lg:grid-cols-[minmax(0,1fr)_230px] xl:grid-cols-[minmax(0,1fr)_284px]">
            <h1 className="text-[clamp(2.65rem,7.9vw,7.4rem)] leading-[.92] font-medium tracking-[-.085em]">
              Train your ears.
              <br />
              Understand <span className="text-accent">music.</span>
            </h1>
            <div className="flex flex-wrap items-center gap-x-6 gap-y-4 lg:block lg:pb-1">
              <p className="max-w-[230px] text-base leading-relaxed text-muted">
                Ear training for notes, intervals, and harmony.
              </p>
              <button className={`${primary} lg:mt-5`} onClick={start}>
                Start Training <Icon name="arrow" size={17} />
              </button>
            </div>
          </div>
          <div className="relative isolate flex min-h-60 flex-col justify-end overflow-hidden rounded-xl bg-stage bg-[radial-gradient(ellipse_at_52%_45%,var(--stage-glow),transparent_68%)] text-stage-ink sm:min-h-[300px] xl:min-h-[350px]">
            <div className="pointer-events-none absolute inset-x-0 top-0 bottom-14 sm:inset-y-0 sm:left-20 sm:right-10">
              <Resonance active={playing} />
            </div>
            <div className="relative flex items-center justify-between gap-3 px-4 pb-4 sm:px-6 sm:pb-6">
              <button
                aria-label="Play middle C"
                onClick={play}
                className="inline-flex min-h-11 items-center gap-2 rounded-full border border-mist/55 bg-stage px-3.5 text-sm font-semibold text-stage-ink transition hover:bg-brand"
              >
                <Icon name={playing ? "wave" : "play"} size={17} className="text-mist" /> Middle C
              </button>
              <span className="font-mono text-sm text-mist">261.63 Hz</span>
            </div>
          </div>
        </section>
        <section id="features" className="scroll-mt-4 border-y border-line bg-wash">
          <div className={`${wrap} grid gap-6 py-10 md:grid-cols-[.73fr_1.27fr] md:py-13`}>
            <h2 className={heading}>What you’ll train</h2>
            <div className="divide-y divide-line border-y border-line">
              {features.map((f, i) => (
                <button
                  key={f.id}
                  onClick={() => go(`preview:${f.id}`)}
                  className="group flex min-h-14 w-full items-center gap-4 py-3 text-left transition hover:text-accent"
                >
                  <span className="font-mono text-sm text-muted">0{i + 1}</span>
                  <Icon name={f.icon} size={20} className="shrink-0 text-accent" />
                  <span className="flex-1 text-base font-semibold">{f.name}</span>
                  <Icon
                    name="arrow"
                    size={16}
                    className="shrink-0 text-muted transition group-hover:translate-x-0.5 group-hover:text-accent"
                  />
                </button>
              ))}
            </div>
          </div>
        </section>
        <section
          id="how-it-works"
          className={`${wrap} grid scroll-mt-4 gap-10 py-16 lg:grid-cols-[.85fr_1.15fr] lg:items-center lg:py-24`}
        >
          <div>
            <h2 className={heading}>How it works</h2>
            <ol className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm font-semibold text-muted">
              {["Listen", "Identify", "Improve"].map((title, i) => (
                <li key={title} className="flex items-center gap-3">
                  {i > 0 && <Icon name="arrow" size={15} />}
                  <span>{title}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="border-t border-line pt-6 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-10">
            <h3 className="text-2xl font-semibold tracking-tight">What interval do you hear?</h3>
            <div className="my-4 py-2 text-accent">
              <Wave />
            </div>
            <button className={secondary} onClick={() => go("preview:intervals")}>
              <Icon name="play" size={16} /> Try an exercise
            </button>
          </div>
        </section>
        <div className="border-y border-line py-10 text-center">
          <button className={primary} onClick={start}>
            Start Training <Icon name="arrow" size={17} />
          </button>
        </div>
      </main>
      <footer className={`${wrap} flex flex-wrap items-center justify-between gap-3 py-5`}>
        <Logo onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })} />
        <span className="text-sm text-muted">© {new Date().getFullYear()} Aural</span>
      </footer>
    </>
  );
}
