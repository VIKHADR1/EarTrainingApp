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
  registrationEnabled: boolean;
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
  registrationEnabled,
  error,
}: Props) {
  const [menu, setMenu] = useState(false),
    [example, choose] = useState(0),
    [sound, setSound] = useState(""),
    [cookieNoticeDismissed, setCookieNoticeDismissed] = useState(false);
  const art = useRef<HTMLDivElement>(null);
  const route = () =>
    ["tracks", "guide", "faq", "privacy", "terms", "cookies", "accessibility"].includes(
      location.hash.slice(1),
    )
      ? location.hash.slice(1)
      : "home";
  const [page, setPage] = useState(route);
  const home = page === "home";
  const routes = ["home", "tracks", "guide", "faq"];
  const action = () => {
    if (!signed && !registrationEnabled) go("preview:intervals");
    else start();
  };
  const actionLabel = signed ? "Overview" : registrationEnabled ? "Get started" : "Try an exercise";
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
            <button className={primary} onClick={action}>
              {actionLabel}
            </button>
            <button
              aria-label={menu ? "Close navigation menu" : "Open navigation menu"}
              className="mobile-menu"
              aria-expanded={menu}
              onClick={() => setMenu(!menu)}
            >
              <Icon name={menu ? "close" : "menu"} />
            </button>
          </div>
        </div>
      </header>
      <main id="main-content" key={page} className="page-enter">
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
                  <button className={primary} onClick={action}>
                    {registrationEnabled || signed ? "Start Training" : "Try an exercise"}{" "}
                    <Icon name="arrow" size={18} />
                  </button>
                  <button className={secondary} onClick={() => go("preview:intervals")}>
                    <Icon name="play" size={17} />
                    Try an exercise
                  </button>
                </div>
                {!signed && !registrationEnabled && (
                  <p className="mt-4 max-w-md text-sm text-muted">
                    New accounts are paused while child privacy and safety safeguards are finalized.
                    You can try a lesson without an account.
                  </p>
                )}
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
          <section className="legal-page wide zone">
            <p className="legal-draft">
              Draft for review · Version 2026-12-20-draft · Not ready for public launch
            </p>
            <h1>Privacy Notice</h1>
            <p>
              This draft describes the current Aural app. It is not legal advice. Before launch, the
              operator must confirm its legal identity, service regions, child safeguards,
              providers, retention rules, and applicable laws.
            </p>
            <h2>Who operates Aural</h2>
            <p>
              Aural is the product name, not a confirmed legal entity. The app is operated from
              Chiang Mai, Thailand. Legal operator name and complete postal address:{" "}
              <strong>[to be provided]</strong>. Privacy contact:{" "}
              <a href="mailto:saisithuphyo123@gmail.com">saisithuphyo123@gmail.com</a>.
            </p>
            <h2>What the app processes</h2>
            <ul>
              <li>
                Account essentials: display name, email address, and a password stored as a one-way
                hash. The email is used to sign in and, if configured, deliver password recovery.
              </li>
              <li>
                Practice and service settings: time zone, instrument and display preferences, goals,
                lesson sessions, selected answers, correctness, hints, replays, and response timing.
                These power account access, progress history, and personalized practice.
              </li>
              <li>
                Optional profile information: username, short bio, and a profile image you choose to
                upload. These are not required for lessons; leave them blank if you do not need
                them.
              </li>
              <li>
                Security and service data: session identifiers, password-reset token digests and
                expiry, and short-lived in-memory request-rate limits. Network infrastructure may
                process connection details to deliver and protect the service.
              </li>
            </ul>
            <p>
              Aural does not request microphone access or upload recordings. The unauthenticated
              exercise preview is kept separate from account progress. Do not enter sensitive
              personal information in profile fields.
            </p>
            <h2>Purpose, providers, and analytics</h2>
            <p>
              The app uses the information above to provide sign-in, lessons, saved progress,
              account settings, security, and recovery where email delivery is configured. This
              build has no analytics or advertising tracker and no third-party embedded media. The
              operator’s host, database, and any configured email provider may process data to run
              the service; their names, locations, and contracts must be confirmed for each
              deployment before launch.
            </p>
            <h2>Storage, retention, and requests</h2>
            <p>
              Account and practice records remain in the deployment database. The current app has no
              self-service account deletion or automated retention schedule. Contact the privacy
              address to request access, correction, or deletion; requests and timelines depend on
              applicable law and identity verification. The operator must define and implement a
              retention and deletion process before public launch.
            </p>
            <h2>Children and legal regions</h2>
            <p>
              Aural is intended to include children, but this build does not define an age range or
              provide parent/guardian authorization. New account creation is disabled until those
              safeguards are finalized. Do not enable child registrations before the age policy,
              guardian process, and required notices are reviewed by qualified counsel.
            </p>
            <p>
              The operator is based in Thailand; the countries where the service will be offered are
              undecided. Thailand’s Personal Data Protection Act and the privacy, child-safety,
              consumer, and cross-border transfer rules of each service region require review. This
              draft does not determine which laws apply or claim compliance.
            </p>
            <h2>Security and changes</h2>
            <p>
              The app uses hashed passwords and an HttpOnly, SameSite session cookie. Security
              measures reduce risk but cannot guarantee absolute security. This notice must be
              updated when the service, providers, or applicable requirements change.
            </p>
          </section>
        )}
        {page === "terms" && (
          <section className="legal-page wide zone">
            <p className="legal-draft">
              Draft for review · Version 2026-12-20-draft · Not ready for public launch
            </p>
            <h1>Terms of Use</h1>
            <p>
              These draft terms need review and completion before account registration or public
              launch. They are not legal advice. Confirm the operator’s legal name, contact and
              address, service regions, children’s rules, governing law, and consumer disclosures.
            </p>
            <h2>About the service</h2>
            <p>
              Aural provides browser-based ear-training exercises, locally served instrument sounds,
              and saved practice progress. It is a practice tool, not a formal credential,
              professional assessment, or guarantee of musical results.
            </p>
            <h2>Accounts and children</h2>
            <p>
              Keep sign-in details secure and provide accurate account information. The intended
              audience may include children, but no age range or parent/guardian authorization
              process is defined. Registration is disabled until these safeguards are reviewed. Do
              not enable registration for children until suitable rules and processes are in place.
            </p>
            <h2>Acceptable use and submitted content</h2>
            <p>
              Use the service lawfully and do not interfere with its security or availability. You
              are responsible for material you add to your profile. Upload only images you created
              or have permission to use, and do not include another person’s personal information
              without authorization.
            </p>
            <h2>Ownership and copyright</h2>
            <p>
              Aural’s software, branding, lesson presentation, and artwork may be protected by
              intellectual-property laws. The generated practice audio is documented as CC0 in the
              project’s licenses. Before public release, the operator must verify rights and
              attribution for the listener illustration, fonts, icons, and all other assets. Nothing
              here grants rights beyond applicable law and any separately stated license.
            </p>
            <h2>Availability and liability</h2>
            <p>
              The service may change or be unavailable. Any warranty, liability, suspension, and
              dispute terms must be tailored to the operator and applicable consumer-protection
              laws; no jurisdiction-specific limitation is asserted in this draft.
            </p>
            <h2>Operator and governing law</h2>
            <p>
              Operator:{" "}
              <strong>[legal entity/name and complete postal address to be provided]</strong>,
              Chiang Mai, Thailand. Contact:{" "}
              <a href="mailto:saisithuphyo123@gmail.com">saisithuphyo123@gmail.com</a>. Governing
              law and dispute venue:{" "}
              <strong>[complete after legal review of service regions]</strong>.
            </p>
          </section>
        )}
        {page === "cookies" && (
          <section className="legal-page wide zone">
            <p className="legal-draft">
              Draft for review · Version 2026-12-20-draft · Essential storage only
            </p>
            <h1>Cookie Policy</h1>
            <p>
              Aural currently uses only storage needed for the service. It does not use advertising
              or analytics cookies, and it does not embed third-party media.
            </p>
            <h2>Strictly necessary session cookie</h2>
            <p>
              The API sets an <code>AURAL_SESSION</code> cookie to keep an account signed in. It is
              HttpOnly and SameSite=Lax; production deployments should use HTTPS so it is Secure.
              The server session expires after 12 hours. Signing out invalidates the session.
            </p>
            <h2>Browser storage</h2>
            <p>
              The browser stores a theme preference in local storage. This is not a cookie and is
              not used for analytics or advertising. No optional cookie categories are active, so
              there is no tracking preference to opt into. The notice can be dismissed for the
              current page visit; that action does not authorize analytics or third-party tracking.
            </p>
            <h2>Changes</h2>
            <p>
              If optional analytics, advertising, or external embeds are added later, this policy
              and the consent controls must be reviewed and updated before they are enabled.
            </p>
          </section>
        )}
        {page === "accessibility" && (
          <section className="legal-page wide zone">
            <p className="legal-draft">Accessibility statement · Ongoing work</p>
            <h1>Accessibility</h1>
            <p>
              Aural aims to support keyboard use, visible focus, reduced-motion preferences,
              responsive layouts, and screen-reader labels. This is an ongoing goal, not a claim of
              conformance or certification to WCAG.
            </p>
            <h2>Using the app</h2>
            <ul>
              <li>
                Use Tab and Shift+Tab to move between controls and Enter or Space to activate.
              </li>
              <li>Lesson answers support number keys 1–9, Backspace, Space, and Enter.</li>
              <li>
                Decorative images are hidden from assistive technology; meaningful images have text
                alternatives.
              </li>
              <li>Forms use visible labels, required-field validation, and clear action names.</li>
              <li>Reduced-motion settings and the operating-system preference reduce animation.</li>
            </ul>
            <h2>Report an accessibility issue</h2>
            <p>
              Email <a href="mailto:saisithuphyo123@gmail.com">saisithuphyo123@gmail.com</a> with
              the page, device/browser, assistive technology if relevant, and what you were trying
              to do. Please avoid sending sensitive account information.
            </p>
          </section>
        )}
        <section className="endcap">
          <h2>Ready to start listening?</h2>
          <button className={primary} onClick={action}>
            {signed
              ? "Back to overview"
              : registrationEnabled
                ? "Start Training"
                : "Try an exercise"}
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
        {link("privacy", "Privacy Notice")}
        {link("terms", "Terms of Use")}
        {link("cookies", "Cookie Policy")}
        {link("accessibility", "Accessibility")}
        <small>© {new Date().getFullYear()} Aural</small>
      </footer>
      {!cookieNoticeDismissed && (
        <aside className="cookie-notice" role="region" aria-label="Cookie notice">
          <p>
            Aural uses an essential sign-in cookie only. No analytics, advertising, or third-party
            embeds are active. Read the {link("cookies", "Cookie Policy")}.
          </p>
          <button className={secondary} onClick={() => setCookieNoticeDismissed(true)}>
            Dismiss cookie notice
          </button>
        </aside>
      )}
    </div>
  );
}
