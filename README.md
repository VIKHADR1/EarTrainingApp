# Aural

A React ear trainer with server-graded lessons, personal progress and five self-hosted instrument sounds.

On the prepared Windows checkout you can restart the local services with `./scripts/start-local.ps1` and open [Aural locally](http://127.0.0.1:8443). This uses the existing local database under .cache/pgdev and the packaged API under backend/target. Keep .cache/pgdev and .cache/dbsecret private and back up the database before removing any local state. For a new checkout use the instructions below.

New account registration is disabled by default while child age and parent/guardian safeguards and the draft legal notices are unresolved. Existing accounts can still sign in, and visitors can try the public preview. Do not enable `AURAL_SIGNUP_ENABLED` until the operator details, intended regions, child safeguards, and policies have been reviewed. When enabling it, set `AURAL_TERMS_VERSION` and `AURAL_PRIVACY_VERSION` to the final document versions.

## Run on a clean checkout

Install Docker with Compose v2. Fetch the audio with `git lfs pull` if the WAV files are Git LFS pointers. Alternatively, use Node 22 and run `node scripts/samples.mjs` to regenerate the samples and their manifest before building. Run these commands from the repository root in PowerShell. Create the local environment file once and keep the password with the database volume.

```powershell
if (!(Test-Path .env)) { "DATABASE_PASSWORD=$([guid]::NewGuid().ToString('N'))" | Set-Content -Encoding ascii .env }
docker compose up --build
```

In a POSIX shell use `test -f .env || printf 'DATABASE_PASSWORD=%s\n' "$(openssl rand -hex 32)" > .env` before the same Compose command.

Open [Aural](http://localhost:8443). Use **Try an exercise** for the public preview, or sign in with an existing account. Once legal and child-safety review is complete, the operator can enable registration with `AURAL_SIGNUP_ENABLED=true`. New accounts must accept the Terms of Use and acknowledge the Privacy Notice. **Continue Training** starts or resumes today's plan. **Tracks** opens free practice. Press Play, choose an answer and submit after playback ends. Keys 1–9 select options, Backspace removes a slot, Space starts playback and Enter submits when a button does not have focus. The instrument switch affects only this browser. Save profile, display and audio preferences in Settings.

The practice API lives at `/api/v1`. Check `/api/v1/health` before signing in. Email recovery requires an SMTP provider. See [deployment and backups](docs/DEPLOY.md) before exposing the app publicly.

## Develop without containers

Use Node 22.18+, pnpm 10.34.3, JDK 25, Maven 3.9 and PostgreSQL 18. Provision a local database named aural owned by aural. Set DATABASE_PASSWORD in the shell. DATABASE_URL defaults to jdbc:postgresql://localhost:5432/aural. Set COOKIE_SECURE=false for local HTTP only. Run `mvn -f backend/pom.xml spring-boot:run`. Flyway migrates the schema at startup. In a second terminal run `corepack pnpm@10.34.3 install --frozen-lockfile` and `corepack pnpm@10.34.3 dev`. Vite proxies /api to port 8080. Use API_ORIGIN to select a different API. The static frontend needs the same-origin API. Registration remains closed unless the operator explicitly sets `AURAL_SIGNUP_ENABLED=true`.

## Verify

Install the JS dependencies and Playwright Chromium (`pnpm exec playwright install chromium`) or set BROWSER_CHANNEL=chrome to use Chrome. Run **pnpm verify**. This compares the OpenAPI client with its contract, lints, type-checks, runs Vitest, builds the UI, runs Maven verification and exercises both viewport sizes. By default the Java tests require Testcontainers and the browser tests use a dedicated Compose project on ports 18443 and 18444. The runner removes that temporary project's volumes.

For a local PostgreSQL run set TEST_DATABASE_URL to a dedicated JDBC database ending in _test, with DATABASE_USER and DATABASE_PASSWORD for that database. This path runs the same HTTP tests, a temporary API on 18080 and a Vite preview on 18443. It creates test records. Never point it at real practice data.

Use `pnpm api` after editing backend/openapi.yaml and `node scripts/samples.mjs` to rebuild original audio samples. See [architecture](docs/ARCHITECTURE.md), [decisions](docs/DECISIONS.md) and [verification](docs/PROGRESS.md).
