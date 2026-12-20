import { useEffect, useRef, useState } from "react";
import Logo from "../design-system/Logo";
import Icon from "../design-system/Icon";
import { primary, secondary, subtle } from "../design-system/styles";
import { tracks } from "./tracks";

const lessons = [
  "Listen to a short cadence, then identify the note that follows. Build up to melodies in different keys.",
  "Compare two notes an octave apart. Learn to hear where a pitch sits from C2 to C6.",
  "Learn the distances between notes, starting with fifths and octaves. Then try descending and simultaneous pitches.",
  "Start with major and minor triads. Learn to pick out seventh chords and hear which note is in the bass.",
  "Find the home note, follow bass movements, then arrange chords in order using Roman numerals.",
  "Start with C and G. Learn more notes and wider registers without a reference tone.",
  "Compare pitches a few cents apart. As you get more answers right, the difference gets smaller.",
];
const questions = [
  [
    "Can I try a lesson without an account?",
    "Yes. Try a three-question preview on any track. Create an account when you want to save your progress.",
  ],
  [
    "Do I need a musical instrument?",
    "All you need is a browser with sound. Headphones help you hear subtle differences. You can switch between five piano and guitar sounds in Settings.",
  ],
  [
    "How do I unlock the next level?",
    "Each track has 12 levels. At level 1, answer 6 of the last 10 questions correctly without hints. From level 5, you’ll also need practice on different days.",
  ],
  [
    "What happens when I miss a question?",
    "You can listen to your answer and the correct one side by side. Aural uses your past mistakes to choose what to practice next.",
  ],
  [
    "Can I pause daily practice?",
    "Exit between questions and select Continue Training later the same day. Your saved answers stay in your progress history.",
  ],
];
const about = [
  ["Listen closely", "Play the example once. Try singing the last note before you decide.", "head"],
  [
    "Choose an answer",
    "Use the keyboard or tap an answer. A hint is available if you need one.",
    "target",
  ],
  [
    "Hear the difference",
    "Compare the two sounds after a miss. Your results guide future practice.",
    "wave",
  ],
];
const examples = [
  { title: "Perfect fifth", tones: [[60], [67]], tip: "Sing the jump from C up to G." },
  { title: "Major third", tones: [[60], [64]], tip: "Listen for the smaller jump from C to E." },
  {
    title: "Minor third",
    tones: [[60], [63]],
    tip: "The second note is one semitone lower than in a major third.",
  },
];
const pages = ["Home", "Tracks", "How it works", "FAQ"];
type Props = {
  signed: boolean;
  theme: string;
  toggle: () => void;
  play: (tones: number[][]) => void;
  stop: () => void;
  playing: boolean;
  go: (page: string) => void;
  start: () => void;
  error: string;
};
export default function Landing({
  signed,
  theme,
  toggle,
  play,
  stop,
  playing,
  go,
  start,
  error,
}: Props) {
  const [menu, setMenu] = useState(false),
    [example, choose] = useState(0),
    [sound, setSound] = useState("");
  const art = useRef<HTMLDivElement>(null);
  const route = () =>
    ["tracks", "guide", "faq", "privacy"].includes(location.hash.slice(1))
      ? location.hash.slice(1)
      : "home";
  const [page, setPage] = useState(route);
  const home = page === "home";
  const routes = ["home", "tracks", "guide", "faq"];
  useEffect(() => {
    function change() {
      setPage(route());
      setMenu(false);
      window.scrollTo({ top: 0, behavior: "instant" });
    }
    window.addEventListener("hashchange", change);
    return () => window.removeEventListener("hashchange", change);
  }, []);
  useEffect(() => {
    const observer = new IntersectionObserver(
      (list) =>
        list.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add("shown");
            observer.unobserve(e.target);
          }
        }),
      { threshold: 0.04 },
    );
    document.querySelectorAll(".reveal").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [page]);
  function link(id: string, label: string) {
    return (
      <a
        href={"#" + id}
        aria-current={page === id ? "page" : undefined}
        onClick={() => {
          stop();
          setMenu(false);
          if (id === page) window.scrollTo({ top: 0 });
        }}
      >
        {label}
      </a>
    );
  }
  function listen(id: string, tones: number[][]) {
    if (playing && sound === id) {
      stop();
      return;
    }
    setSound(id);
    play(tones);
  }
  const active = playing && sound === "middle";
  const Heading = home ? "h2" : "h1";
  return (
    <div className="public-site">
      <header className="site-head">
        <div className="wide">
          <Logo
            onClick={() => {
              location.hash = "home";
              window.scrollTo({ top: 0 });
              setMenu(false);
            }}
          />
          <nav aria-label="Main navigation" className={menu ? "open" : ""}>
            {pages.map((label, i) => (
              <span key={label}>{link(routes[i], label)}</span>
            ))}
          </nav>
          <div className="actions">
            <button aria-label="Toggle color theme" className={subtle} onClick={toggle}>
              <Icon name={theme === "dark" ? "sun" : "moon"} />
            </button>
            {!signed && (
              <button className={subtle} onClick={() => go("signin")}>
                Sign In
              </button>
            )}
            <button className={primary} onClick={start}>
              {signed ? "Overview" : "Get started"}
            </button>
            <button
              aria-label="Menu"
              className="mobile-menu"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              <Icon name={menu ? "close" : "menu"} />
            </button>
          </div>
        </div>
      </header>
      <main key={page} className="page-enter">
        {home && (
          <section className="hero">
            <div className="wide hero-inner">
              <div className="intro">
                <h1>
                  Train your ears.
                  <br />
                  <span>Find your sound.</span>
                </h1>
                <p>
                  Learn to recognize notes, intervals, and chords by ear with short, personalized
                  music lessons.
                </p>
                <div className="actions">
                  <button className={primary} onClick={start}>
                    Start Training <Icon name="arrow" size={18} />
                  </button>
                  <button className={secondary} onClick={() => go("preview:intervals")}>
                    <Icon name="play" size={17} />
                    Try an exercise
                  </button>
                </div>
                <div className="quick">
                  <Icon name="head" size={17} />
                  No instrument needed
                </div>
              </div>
              <div
                ref={art}
                className={"listening " + (active ? "hearing" : "")}
                onPointerMove={(e) => {
                  const box = e.currentTarget.getBoundingClientRect();
                  e.currentTarget.style.setProperty(
                    "--px",
                    ((e.clientX - box.left) / box.width - 0.5) * 22 + "px",
                  );
                  e.currentTarget.style.setProperty(
                    "--py",
                    ((e.clientY - box.top) / box.height - 0.5) * 18 + "px",
                  );
                }}
                onPointerLeave={() => {
                  art.current?.style.removeProperty("--px");
                  art.current?.style.removeProperty("--py");
                }}
              >
                <img
                  src="/listener.png"
                  alt="A listener enjoying music through purple headphones"
                  fetchPriority="high"
                />
                <button
                  className="soundchip"
                  onClick={() => listen("middle", [[60]])}
                  aria-label={active ? "Stop playback" : "Play middle C"}
                >
                  <span>
                    <Icon name={active ? "pause" : "play"} size={19} />
                  </span>
                  <div>
                    <b>Middle C</b>
                    <small>261.63 Hz</small>
                  </div>
                  <div className="soundbars">
                    {Array.from({ length: 23 }, (_, i) => (
                      <i
                        key={i}
                        style={{
                          height:
                            6 +
                            Math.abs(Math.sin(i * 1.9)) * (9 + 20 * Math.sin((i * Math.PI) / 23)),
                          animationDelay: -i * 0.09 + "s",
                        }}
                      />
                    ))}
                  </div>
                </button>
              </div>
            </div>
          </section>
        )}
        {(home || page === "tracks") && (
          <section className="wide zone catalog">
            <div className="zone-title">
              <Heading>{home ? "What you’ll train" : "Explore the tracks"}</Heading>
              {home && (
                <div>
                  {link("tracks", "View all tracks")}
                  <Icon name="arrow" size={17} />
                </div>
              )}
            </div>
            {!home && (
              <p>Each track has 12 levels. Choose any skill for a three-question preview.</p>
            )}
            <div className={"tiles " + (!home ? "library" : "")}>
              {(home ? [0, 2, 3, 4] : [0, 1, 2, 3, 4, 5, 6]).map((i) => {
                const t = tracks[i];
                return (
                  <button
                    key={t.id}
                    className={"tile tone-" + t.id}
                    onClick={() => go("preview:" + t.id)}
                  >
                    <span className="tile-icon">
                      <Icon name={t.icon} size={27} />
                    </span>
                    <strong>{t.name}</strong>
                    <span>{home ? t.desc : lessons[i]}</span>
                    <span className="tile-play">
                      <Icon name="play" size={14} />
                      {!home && "Try this track"}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>
        )}
        {(home || page === "guide") && (
          <>
            <section className="lesson-demo reveal">
              <div className="wide duo">
                <div>
                  <Heading>{home ? "Hear it for yourself" : "How it works"}</Heading>
                  <p>
                    Two notes can sound close together or far apart. That distance is called an
                    interval. Switch between these examples and listen for the change.
                  </p>
                  <button className={primary} onClick={() => go("preview:intervals")}>
                    Try intervals
                  </button>
                </div>
                <div className="listen-box">
                  <div className="actions">
                    {examples.map((item, i) => (
                      <button
                        key={item.title}
                        aria-pressed={i === example}
                        onClick={() => {
                          choose(i);
                          stop();
                        }}
                      >
                        {item.title}
                      </button>
                    ))}
                  </div>
                  <div className="demo-staff" key={example}>
                    {Array.from({ length: 5 }, (_, i) => (
                      <span aria-hidden="true" key={i} />
                    ))}
                    <b>C</b>
                    <i style={{ bottom: [71, 51, 46][example] + "%" }}>
                      {["G", "E", "E♭"][example]}
                    </i>
                  </div>
                  <div className="actions">
                    <button
                      aria-label="Listen to interval"
                      className={primary}
                      onClick={() => listen("sample", examples[example].tones)}
                    >
                      <Icon name={playing && sound === "sample" ? "pause" : "play"} />
                    </button>
                    <span>{examples[example].tip}</span>
                  </div>
                </div>
              </div>
            </section>
            <section className="wide zone reveal steps">
              <h2>Inside a lesson</h2>
              {about.map(([title, description, icon]) => (
                <article key={title}>
                  <Icon name={icon} size={25} />
                  <h3>{title}</h3>
                  <p>{description}</p>
                </article>
              ))}
            </section>
            <section className="plan-section reveal">
              <div className="wide duo">
                <div className="plan-score">
                  {[
                    ["Pitch memory", 2],
                    ["Notes, octaves & intervals", 5],
                    ["Chords & progressions", 5],
                  ].map(([title, n]) => (
                    <div key={title}>
                      <strong>{title}</strong>
                      <span>{n} questions</span>
                    </div>
                  ))}
                </div>
                <div>
                  <h2>Your daily practice</h2>
                  <p>
                    Start with pitch memory while your ears are fresh. Then work through two sets of
                    five questions chosen from your listening history.
                  </p>
                </div>
              </div>
            </section>
            <section className="wide zone duo reveal">
              <div>
                <h2>Build up to level 12</h2>
                <p>
                  Get six of your last ten answers right to move past level 1. At level 5, aim for
                  16 out of 20 across two practice days.
                </p>
              </div>
              <div className="stairs" aria-hidden="true">
                {Array.from({ length: 12 }, (_, i) => (
                  <i key={i} style={{ height: 28 + i * 11, transitionDelay: i * 45 + "ms" }}>
                    {i + 1}
                  </i>
                ))}
              </div>
            </section>
            <section className="review-band reveal">
              <div className="wide duo">
                <div>
                  <h2>Replay a tricky pair</h2>
                  <p>
                    Confusing major and minor chords? Play them back to back. Listen for the middle
                    note moving down one semitone.
                  </p>
                </div>
                <div className="actions">
                  {["C major", "C minor"].map((label, i) => (
                    <button
                      key={label}
                      onClick={() => listen(label, [[60, 64 - i, 67]])}
                      className={secondary}
                    >
                      <Icon name={playing && sound === label ? "pause" : "play"} size={16} />
                      {label}
                    </button>
                  ))}
                </div>
              </div>
            </section>
          </>
        )}
        {(home || page === "faq") && (
          <section className="wide zone faq reveal">
            <Heading>Frequently asked questions</Heading>
            {questions.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </section>
        )}
        {page === "privacy" && (
          <section className="wide zone faq">
            <h1>Your practice data</h1>
            <p>
              Aural stores your name, email, optional profile photo, username, bio, preferences, and
              practice results with your account. Your answers, listening times, hints, and replays
              help personalize future lessons.
            </p>
            <p>
              A session cookie keeps you signed in. Your browser remembers your playback instrument
              and theme. Preview answers stay separate from your progress. No microphone or audio
              upload is required.
            </p>
          </section>
        )}
        <section className="endcap">
          <h2>Ready to start listening?</h2>
          <button className={primary} onClick={start}>
            {signed ? "Back to overview" : "Start Training"}
          </button>
        </section>
      </main>
      {error && (
        <p role="alert" className="fixed bottom-10 left-5 rounded-xl bg-panel p-4">
          {error}
        </p>
      )}
      <footer className="wide">
        <Logo
          onClick={() => {
            location.hash = "home";
            window.scrollTo({ top: 0 });
          }}
        />
        {link("guide", "How it works")}
        {link("faq", "FAQ")}
        {link("privacy", "Privacy")}
        <small>© {new Date().getFullYear()} Aural</small>
      </footer>
    </div>
  );
}
