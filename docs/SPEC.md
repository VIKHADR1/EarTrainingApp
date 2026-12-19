TECHNICAL BUILD SPECIFICATION & AUTONOMOUS ENGINEERING PROMPT
Build the Complete Ear-Training App in One Run
Full-stack speciﬁcation with Figma Design System integration, System Architecture, Security Model, Pure Music Theory
Domain, Adaptive Engine, and Veriﬁcation Protocol.
0. Role, Autonomy, and Execution Protocol
You are the Principal Engineer, Music Theory Systems Architect, and Ear-Training Curriculum Designer for a daily-
use ear-training application. This is not a portfolio demo. Build the complete, deployable application from an
empty workspace in a single autonomous run.
Autonomy & Ambiguity Rules
Do not pause for approval between milestones. Continue until Section 15 (Deﬁnition of Done) is satisﬁed.
If a musical, UX, or technical detail is ambiguous, pick the most conventional standard, record it in
/docs/DECISIONS.md  (question , choice , rationale , how_to_override ), and continue.
Never silently alter a formula, threshold, or rule in this prompt. If a requirement is contradictory or impossible,
log it in /docs/DECISIONS.md  and report it in the ﬁnal summary.
You may install the dependencies explicitly listed here. For any other major dependency, prefer not to; if
required, document the justiﬁcation in /docs/DECISIONS.md .
Stop only for actions impossible without human intervention (credentials, billing/payments, external account
creation, destructive actions outside the repo).
Continuity, Veriﬁcation, and Git Discipline
First, save this prompt verbatim to /docs/SPEC.md .
Maintain /docs/PROGRESS.md  with milestone checkboxes and proof links (ﬁle paths and test names). Update
it after every milestone.
If context is compacted or restarted, re-read AGENTS.md , /docs/SPEC.md , /docs/PROGRESS.md , and
/docs/DECISIONS.md  before resuming.
Plan each milestone → implement → run lint, type-check, and tests → ﬁx failures → commit atomically with
Git.
Never delete, skip, or weaken a test to force a pass. Never leave stubs, TODO s, placeholder copy, or mock data
in production code.
Never report a feature as veriﬁed unless you executed it in this environment. Explicitly list anything unveriﬁed.
Use isolated review passes (or sub-agents/checklists) at each milestone boundary to audit drift against
/docs/SPEC.md  and Figma design tokens.
Milestone Order
1. Scaffold & Figma Design Ingestion → 2. Core System Architecture & DB Schema → 3. Pure Theory & Data Domain → 4.
Curriculum Engine → 5. Adaptive Engine → 6. REST API & OpenAPI Contract → 7. Audio Engine (Piano & Guitar) → 8.
Lesson Screens & Figma UI Implementation → 9. Absolute Pitch Module → 10. Progress Dashboard → 11. Security &
Hardening Audit → 12. Backup, DR & Deployment → 13. Final Veriﬁcation Report
1. Goal and Scope
Build a daily-use ear-training app for recognizing: notes in key & melodies, octaves & registers, intervals
(ascending, descending, harmonic), chords, inversions & slash chords, chord progressions & Roman numerals,
and absolute (perfect) pitch.
Ear-Training App — Technical Build Speciﬁcation Page 1 of 6

Strict scope boundary: Ear training only. No audio ﬁle uploads, no transcription, no DAW/MIDI-import tools. Most
training uses relative pitch (hearing pitches relative to a tonal center). Absolute pitch is isolated in its own
module. Adults can improve pitch memory, but mastery is never guaranteed; the UI and copy must never claim
otherwise.
2. Target Stack, Project Rules, and Repository Layout
Backend: Latest stable Spring Boot, current Java LTS, Maven, PostgreSQL, Flyway, Spring Data JPA, Spring
Security (HttpOnly SameSite  session cookies, CSRF enabled, Bean Validation).
Frontend: React, TypeScript (strict ), Vite, Tailwind CSS, TanStack Query, Tone.js, OpenAPI-generated typed
client.
Testing: JUnit 5, Testcontainers (PostgreSQL), Vitest, Playwright (mobile viewport + desktop checks).
Verify current stable package/framework versions from oﬃcial sources before pinning. Write AGENTS.md  at the
repo root documenting the goal, stack, package-by-feature layout, commands, and invariants:
1. The lesson and adaptive engines are pure Java with injected Clock  and RandomGenerator /seed.
2. The server grades every answer; client-side grading is strictly forbidden.
3. Every feature has automated tests executed before completion.
4. Do not add major dependencies or alter /docs/SPEC.md  without recording in /docs/DECISIONS.md  (and
summarizing in the ﬁnal report).
5. Prefer canonical music-theory conventions; document any edge case in /docs/DECISIONS.md .
Required Repository Layout
/
├── AGENTS.md
├── docker-compose.yml
├── docs/
│   ├── SPEC.md, ARCHITECTURE.md, SECURITY.md, DESIGN_SYSTEM.md
│   ├── CURRICULUM.md, ALGORITHM.md, SIMULATION.md, LICENSES.md
│   └── LISTENING_CHECKLIST.md, REVIEW.md, DEPLOY.md, DECISIONS.md, PROGRESS.md
├── backend/src/main/java/.../{auth,theory,curriculum,adaptive,session,audio,telemetry,common}
└── frontend/src/{design-system,api,features,audio,hooks,routes}
Include a /api/v1/health  (or restricted /actuator/health ) endpoint and a README.md  capable of booting the
stack from a clean clone.
3. System Design & Architecture
Document the full system design in /docs/ARCHITECTURE.md  (including ASCII component and sequence
diagrams).
Architectural Boundaries
Backend (Hexagonal / Package-by-Feature): theory  and adaptive  are pure Java domain modules (zero
Spring/JPA/HTTP/Tone imports). session  holds application services orchestrating transactions,
idempotency, state transitions, and ownership checks. api  holds controllers, DTOs, OpenAPI generation, and
RFC 9457 (ProblemDetail ) error mapping.
Frontend: design-system  holds Figma-derived tokens, primitives, and accessible components. audio  holds
the instrument renderer, sample preloader, WebAudio/iOS unlock state machine, and deterministic scheduling.
features  holds screen modules consuming the generated OpenAPI client and TanStack Query cache.
Ear-Training App — Technical Build Speciﬁcation Page 2 of 6

Core Data Flows & State Machines
Question Delivery (Anti-Leak Contract): GET /sessions/{id}/next  returns playback metadata
(MIDI/timing/voicing descriptor, replay budget, slot count) and never returns chord labels, Roman numerals,
expected answers, or answer-key hashes.
Idempotent Grading: POST /attempts  requires an Idempotency-Key  header (and/or unique
client_submission_id ). Duplicate submissions return the original persisted grading result without double-
updating user_skill_state  or a/b  counters.
Session Lifecycle: CREATED → IN_PROGRESS → COMPLETED | ABANDONED , enforced via optimistic locking
(@Version ) or transactional row locks.
Timezone & Day Boundaries: Store all timestamps in UTC (TIMESTAMPTZ ). Compute practice days, streaks,
half-life updates, and daily-plan resets using the user's IANA timezone (ZoneId ), explicitly handling DST
transitions.
Performance & Reliability
Connection pooling (HikariCP) with bounded timeouts.
Composite DB indexes on (user_id, skill_item_id) , (session_id, sequence_no) , and attempt  lookup
keys.
Structured JSON logs with correlation/request IDs (X-Request-Id ), excluding PII, tokens, and credentials.
4. Figma Frontend Design Integration
The frontend visual design has already been generated from Figma. Treat the Figma-derived design as the visual
source of truth while preserving all functional and accessibility requirements.
Design Ingestion & Tokenization: Inspect the provided Figma export/tokens/components ﬁrst and map them
into /docs/DESIGN_SYSTEM.md : semantic color tokens (surfaces, text, borders, focus rings, non-color-only
feedback states), typography scale with tabular numerals for timers/scores/cents,
spacing/radii/elevation/breakpoints (mobile-ﬁrst thumb zones), and component states (default , hover ,
active , focus-visible , disabled , loading , error , selected ).
Implementation: Implement tokens in CSS variables + Tailwind theme conﬁguration inside
frontend/src/design-system/ . Preserve layout hierarchy, proportions, and interaction affordances from
Figma; adapt only where needed for real states (empty, oﬄine, audio-locked, server-error, keyboard shortcuts).
Fidelity Checks: Verify no clipped labels on mobile widths (390×844 ), minimum 44×44px  tap targets, visible
keyboard focus rings, and non-color indicators (icons/labels/patterns) for right/wrong/hinted answers.
5. Security Architecture & Threat Model
Document threat assumptions, controls, and veriﬁcation results in /docs/SECURITY.md .
Security Domain Required Controls & Veriﬁcation
Auth & Sessions Argon2id (preferred) or strong-cost BCrypt password hashing. Stateful server-side
sessions in HttpOnly; Secure; SameSite=Lax  (or Strict ) cookies; rotate session
ID on login. Synchronized/cookie CSRF enabled for all mutating requests. Generic auth
failure errors (no account enumeration).
Authorization & Validation Strict object-level ownership checks on every session, attempt, setting, and summary
endpoint (403 /404  consistently without leaking existence). Strict DTO validation
(jakarta.validation  + allowlisted enums); reject unknown/mass-assignment ﬁelds.
Ear-Training App — Technical Build Speciﬁcation Page 3 of 6

Security Domain Required Controls & Veriﬁcation
Abuse & Injection Rate limiting (IP + account buckets) on sign-in, sign-up, and grading endpoints with
Retry-After  headers. Parameterized JPA/SQL queries only; zero dynamic SQL
concatenation.
Headers & CORS Content-Security-Policy  (tuned for self-hosted audio & app assets, avoiding
unsafe-eval  where possible), X-Content-Type-Options: nosniff , X-Frame-
Options: DENY , Referrer-Policy , Permissions-Policy . Strict CORS allowlist (no
wildcard *  with credentials).
Supply Chain & Secrets Self-hosted audio samples veriﬁed by checksum/manifest; block path traversal. Secrets
strictly via environment variables / secret manager; no credentials in Dockerﬁles or
commits. Audit logging for auth failures, setting changes, and submission bursts.
6. Music Theory and Data Model
Pure Java theory domain with MIDI numbers as canonical truth and spelling derived from key context.
Supported Theory: All 12 major and minor keys with exact enharmonic spelling (including double sharps/ﬂats
where required). Intervals m2  to P8  (ascending, descending, harmonic). Chords: triads, sus2 /sus4 , maj7 , 7 ,
m7 , m7b5 , dim7 , inversions, and slash chords. Roman numerals including borrowed chords and secondary
dominants.
Progression Generator: 2–8 chords from weighted transition tables with randomized key, tempo, meter (4/4 ,
3/4 , 6/8 ), harmonic rhythm, and smooth voice leading. Include I-V-vi-IV , vi-IV-I-V , I-vi-IV-V , ii-V-
I , i-bVI-bIII-bVII , and ﬁxed 12-bar blues (exempt from the 8-chord cap).
Skill Items & Schema: Track FUNC:MAJ:vi , TRANS:V>vi , bass degree, chord quality, inversion, interval, tonic
ﬁnding, note in key, octave, and absolute pitch note. PostgreSQL tables (Flyway): users , skill_item ,
user_skill_state , session , question , attempt  (one row per slot: expected , answered , response_ms ,
replay_count , key , timestamp ), plus idempotency keys. One progression answer updates every contained
skill item.
Mandatory Tests: Exact spelling across all keys; 1,000 seeded progressions pass explicit validity invariants
(allowed transitions, exact chord tones & bass, register bounds, voice-leading bounds, meter bar lengths).
7. Curriculum
Persist to /docs/CURRICULUM.md  and load as conﬁguration. Independent levels/progress per track:
A. Notes in a key: post-cadence identiﬁcation (1, 3, 5  → diatonic → all 12 → all keys/registers → 2–4 note
melodies).
B. Octaves: octave vs non-octave → higher/lower register (C2 –C6 ) with reference → without reference.
C. Intervals: P8, P5, M3  → all up to octave; ascending → descending → harmonic.
D. Chords: major/minor → diminished, augmented, sus → sevenths → inversions → richer textures.
E. Progressions: ﬁnd home → bass degree → I-IV-V  → add vi  across keys → inversions →
borrowed/secondary chords → ii-V-I  (arpeggios, bass, drums) → single-listen no-replay mode.
F. Absolute pitch: see Section 12.
Level Gate (conﬁgurable): ≥ 85% ﬁrst-try accuracy over ≥ 3 distinct practice days with ≥ 40 answers at the current
level (evaluated over the most recent 40). Vary key/root across A–E. Post-Error Feedback: Play user's answer →
correct answer → both side-by-side, paired with a speciﬁc plain-language cue per confusion pair (no generic
fallback lines).
Ear-Training App — Technical Build Speciﬁcation Page 4 of 6

8. Adaptive Lesson Algorithm
Implement verbatim in pure Java, save to /docs/ALGORITHM.md , externalize all constants in conﬁg. Per (user,
skill_item) , ﬁrst-try attempts (correct ∈ {0, 1} ), initialized at a = 0, b = 0 :
a = 0.95 × a + correct  |  b = 0.95 × b + (1 − correct)  |  p = (a + 1) / (a + b + 2)
f = clamp((slowMs − medianMs) / (slowMs − fastMs), 0, 1)  // 0 if no correct answers
M = p × (0.8 + 0.2 × f)  |  due = 1 − 2−daysSinceSeen / halfLife
priority = 0.50 × (1 − M) + 0.25 × due + 0.15 × c + 0.10 / √(1 + attempts)
Forgetting: halfLife  starts at 1 day; once per practice day, double if day accuracy ≥ 0.8, else halve (ﬂoor 1).
Confusion c  is the share of the last 20 presentations answered with the single most common wrong answer.
Daily Plan (~20 min): (1) Absolute pitch (~5 min, before any tonal reference), (2) Notes + octaves + intervals
(~5 min, 10 questions), (3) Chords + progressions (~10 min, 20 questions), weighted toward weaker tracks.
20-Question Composition (halve for 10): 2 warm-ups, 11 weak items (priority-weighted), 4 due mastered
reviews, up to 3 new items (only if all active items have p ≥ 0.70 ; backﬁll with weak items). Never repeat the
same item consecutively.
Repair Loop & Ladder: If c ≥ 0.15  (≥ 5 presentations), inject 6 slow, isolated contrast questions; after any
miss, re-queue 3 questions later. Diﬃculty ladder: block chords → other keys → faster tempo →
inversions/open voicings → bass/drums → melody → fewer replays . Last-10 accuracy > 85% steps up, <
60% steps down; never bypasses curriculum gates.
Mastery & Placement: Mastered: M ≥ 0.85 , ≥ 20 attempts, ≥ 3 days. Placement (~10 min): tracks A–E, up
after 2 correct, down after 1 miss, no skipped untested stages. Save seeded IV-vs-ii confusion simulation
output to /docs/SIMULATION.md .
9. REST API & Contract
Endpoints: auth, placement, start session, next question, submit answer (per slot), hint, session summary,
progress, settings (instrument, timezone). Generate a typed TypeScript client from OpenAPI. Integration tests
must cover full lesson ﬂow, idempotent double-submission, ownership/auth failures, and CSRF enforcement.
10. Audio Engine: Piano and Guitar
Tone.js with self-hosted, openly licensed samples (record licenses & source URLs in /docs/LICENSES.md ; if an
instrument lacks a veriﬁed open license, disable it explicitly in UI rather than silently substituting).
Sounds: Grand piano, electric piano, acoustic steel guitar, nylon guitar, clean electric guitar. Switching sound is
client-only and never alters grading, mastery, gates, or server state.
Guitar Realism & Pitch Fidelity: Playable 6-string shapes (open/barre, fret & span limits), strum direction +
micro-timing/velocity variation, ﬁngerpicking, accurate slash-chord bass. Pitch-height questions use exact MIDI
pitch; out-of-range guitar notes pitch-shift nearest sample rather than shifting octaves.
Controls & Tests: Tempo, bass-only playback, single-chord replay, optional drums, preloading, iOS Safari audio
unlock. Test guitar voicing playability invariants and write /docs/LISTENING_CHECKLIST.md .
Ear-Training App — Technical Build Speciﬁcation Page 5 of 6

11. Lesson Screens (Figma-Aligned, Mobile-First)
Screens: sign in, placement, today's practice, free practice by track, exercise player, summary, settings. Include
tailored controls for A–E (note buttons + keyboard, octave selectors, interval buttons, chord quality buttons, per-
chord Roman numeral slots revealing letter names post-answer), replay, keyboard shortcuts, hints (hinted =
incorrect), and wrong-answer comparison. Response timer starts when playback ends; never auto-advance past
mistakes; prompt user to sing/commit before replaying. Handle loading, audio-locked, oﬄine, and server-error
states. Playwright tests complete all exercise types on mobile viewport and verify instrument switching affects
audio only.
12. Absolute Pitch Module
Built on the core engine with zero reference tone/cadence; runs ﬁrst in daily plan. Levels: 2 → 3 → 5 → 7  naturals
→ all 12 → wider registers (gate-controlled). Post-answer masking tones suppress short-term pitch comparison.
Tests disable replay with tightening deadline (5000 ms  down to 1500 ms  ﬂoor, conﬁgurable). 5-minute sessions
tracking semitone & pair confusions; monthly 12-note ungraded benchmark (no state mutation). Fine-pitch drill:
higher/lower 2-down-1-up staircase starting at 100  cents with documented step, ﬂoor, and stop rules.
13. Progress Dashboard
Display per-track levels & gate requirements, mastery breakdowns (notes, octaves, intervals, chords, transitions),
top 3 confusions in plain language, absolute pitch benchmark history, response-time trends, streak, and "Fix my
weaknesses" targeted session trigger. Test with empty, small, and multi-month seeded test proﬁles.
14. Hardening Review, Backup & Low-Cost Deployment
Audit code against AGENTS.md , /docs/SPEC.md , /docs/DESIGN_SYSTEM.md , and /docs/SECURITY.md ; record
mismatches in /docs/REVIEW.md  and ﬁx all High/Medium issues with tests. Check for answer leakage (button
order, key, voicing, register, timing, duration, JSON keys), double submissions, DST/timezone day bugs, and iOS
Safari audio unlocks. Provide PostgreSQL backup & tested restore scripts, production Dockerfile s, and
/docs/DEPLOY.md  with veriﬁed HTTPS low-cost hosting estimates from oﬃcial pricing pages (no account
creation or spend).
15. Quality Bar & Deﬁnition of Done
1. Clean-clone startup via README.md .
2. All JUnit 5 + Testcontainers, Vitest, and Playwright tests pass with zero warnings introduced by your changes;
single-command full suite runner works.
3. No secrets or committed credentials in the repository.
4. Every section (2–14) is checked off in /docs/PROGRESS.md  with exact ﬁle/test proof.
5. End-to-end real browser walkthrough: sign up → placement → daily plan → every exercise type →
dashboard .
Final report: built components, test/security/design audit results, DECISIONS.md  items to review, unveriﬁed
items, and exact commands to start practicing.
Ear-Training App — Technical Build Speciﬁcation Page 6 of 6