# Implementation and evidence

- [x] 1. Read the supplied design and six-page plan. See src/index.css, src/design-system, DESIGN_SYSTEM.md and SPEC.md.
- [x] 2. Apply the Flyway schema to PostgreSQL. See backend/src/main/resources/db/migration and ApiTest.fullLesson.
- [x] 3. Check spelling, chord voices and seeded progression invariants. See DomainTest.spelling and DomainTest.thousandProgressions.
- [x] 4. Exercise every stage and slot. See Lesson.java, practice.properties, DomainTest.everyStageGeneratesAnswerableQuestions and ApiTest.perfectPlacementCoversEveryRelativeStageAndEverySlot.
- [x] 5. Check adaptive metrics, date boundaries and targeted contrasts. See Adaptive.java, Plan.java, DomainTest.masteryAndCalendar, DomainTest.confusionSimulation and SIMULATION.md. Scheduling tradeoffs are in DECISIONS.md.
- [x] 6. Check server grading, ownership, duplicate requests and contract generation. See ApiTest.fullLesson, backend/openapi.yaml, src/api and scripts/verify.mjs.
- [x] 7. Build and check five Tone.js banks. See src/audio/guitar.test.ts, samples.json and LICENSES.md. Physical listening remains open.
- [x] 8. Exercise the account, placement, daily start and every track at mobile and desktop sizes. See tests/lesson.spec.ts.
- [x] 9. Check absolute-pitch isolation, deadlines, resume and staircase logic. See ApiTest.benchmarkDoesNotTrain, ApiTest.dailyResumeAndExpiry and DomainTest.dailyOrderAndStaircase.
- [x] 10. Check dashboard profiles, adaptive mastery, month and streak calculations. See src/features/stats.test.ts.
- [x] 11. Audit the implementation and test password revocation. See SECURITY.md, REVIEW.md and ApiTest.passwordChangeRevokesOtherSessions.
- [x] 12. Supply container builds, check Compose configuration and restore a local snapshot. See DEPLOY.md, Caddyfile and scripts/database.mjs.
- [x] 13. Run local PostgreSQL, Java, TypeScript, Vite and browser verification. See the evidence below.

## Verification

The local PostgreSQL path of scripts/verify.mjs successfully ran contract generation, lint, strict TypeScript, Vitest, production build, Maven and Playwright together. After adding coverage for mastery and every placement stage, the expanded run passed 11 Java tests and 5 Vitest tests. Its browser process was interrupted by a local session restart. All 4 browser checks then passed on the final production build against the restarted API, using Chrome at 390 × 844 and 1440 × 900. The prepared Windows launcher and proxied health endpoint were checked.

The browser test answers one question per track, completes placement with hints and finishes a public preview. The HTTP integration tests additionally complete an entire graded lesson, an ungraded 12-note benchmark and a 10-question perfect placement.

## Open verification

- [x] Verified Docker Compose and Testcontainers with an isolated database. The profile update passed 13 Java tests, 5 frontend tests and 4 Chrome browser tests covering desktop and mobile layouts.
- [ ] Check delivery with a configured SMTP provider and verify HTTPS on a public host.
- [ ] Complete physical listening and iOS Safari checks from LISTENING_CHECKLIST.md.
