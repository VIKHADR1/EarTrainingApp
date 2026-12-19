# Architecture

```text
Browser
  React screens -- TanStack Query -- generated OpenAPI types / openapi-fetch
       |                                     |
       +-- Tone.js <-- local WAV bank        | same-origin HTTPS
                                             v
                           Caddy (Vite in development)
                              | /api/v1
                              v
                   Spring Security + CSRF + request ID
                      | Identity    | Practice
                      v             v
                Accounts JPA     Training transactions
                     |           |         |         |
                     |           |       Lesson    Plan -> Adaptive
                     |           |         |
                     |           |       Music
                     +----- PostgreSQL via HikariCP
                              schema via Flyway
```

The original Figma Make project remains at the repository root. src/main.tsx installs the query cache. src/api/client.ts centralizes cookies, CSRF and contract calls. src/audio owns loading and scheduling. The API has no knowledge of the playback instrument. The lesson, theory, plan and adaptive classes depend on plain Java values and explicit randomness, dates and clocks. Identity holds the only public account write methods. Training scopes every stored lookup to the authenticated account.

## Answer lifecycle

```text
UI                  API                            PostgreSQL
bootstrap --------> obtain CSRF and catalog
signup -----------> rotate session, issue cookie -> store BCrypt and settings
bootstrap --------> refresh CSRF
start ------------> select plan ------------------> CREATED
next -------------> lock owner session -----------> IN_PROGRESS, save problem
     <------------- playback, prompt, choice IDs
play -------------> debit allowance, record first presentation
hint -------------> persist hint flag
submit + key -----> lock user, check duplicate ---> previous response if already saved
                    lock active session
                    grade each slot --------------> attempts and adaptive states
                    advance and save response ----> COMPLETED or next position
     <------------- grade, cue, comparison audio
summary ----------> owner check ------------------> ordered submissions
```

Exit marks a free session ABANDONED. Daily sessions remain resumable across sign-in. Preview state lives in the visitor's HTTP session and never enters the practice tables. One client key per question supports safe retries. The next response never contains stored answer fields. Option IDs reference a public vocabulary shared across exercises.

Timestamps use timestamptz. The server records a calendar date at submission in the configured IANA zone. Day and month lookups compare dates, avoiding elapsed-hour DST arithmetic. Changing timezone applies prospectively. Analytics currently return historical submissions in one response, suitable for a small single-instance installation. For large profiles use paged history and materialized daily summaries. HTTP sessions and rate buckets are process-local. A restart requires a new sign-in. Saved practice remains in PostgreSQL.
