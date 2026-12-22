# Aural

Aural is a browser-based ear-training app for learning to recognize notes, intervals, chords, and musical patterns. It combines guided lessons and adaptive practice with account-based progress tracking. The frontend and API are deployed on Render; PostgreSQL is hosted separately on Neon.

## What you can do

- Explore seven ear-training tracks, each with 12 progressive levels.
- Try a three-question preview without creating an account.
- Follow daily practice, placement, regular lessons, and targeted review.
- Build skills in notes, octaves, intervals, chords, progressions, absolute pitch, and fine-pitch discrimination.
- Review accuracy, practice streaks, skill mastery, and answer history.
- Listen to answer comparisons and use optional hints.
- Choose from five locally bundled instrument sounds, with tempo, volume, and display preferences.
- Practice with keyboard shortcuts: **Space** to play, **1–9** to choose, **Backspace** to remove an answer, and **Enter** to submit or continue.

Audio plays in your browser. The app does not require an external audio service.

## Deployment

Share [Aural on the static CDN](https://aural-practice.onrender.com). The Render static site serves the public pages, fonts and audio samples directly from `dist`. It builds from `main` with Node 22, pnpm 10.34.3, `pnpm install --frozen-lockfile` and `pnpm run build`. Set `VITE_API_ORIGIN=https://aural-ear-training.onrender.com` at build time. Never put credentials in Vite variables.

The Spring Boot API runs on the Docker web service from `deploy/render-free` with Neon PostgreSQL. Its original URL also serves a same-origin fallback copy of the app. The [Blueprint](render.yaml) describes the Docker service. The static site is managed separately in Render. Verify the deployed commit on each service after publishing.

For a different deployment, set `AURAL_FRONTEND` on the Docker service to the exact HTTPS static origin without a trailing slash. This enables credentialed API requests and routes reset links to the frontend. The current production pair is configured in `render-start.sh`. Remove that trusted origin before releasing its domain. Local Vite and Docker use same-origin requests by default.

On page load the browser requests the session in the background. Public browsing and the pitch player work independently. Server actions wait for the session and can be retried if the connection fails. Run `pnpm exec playwright test tests/connection.spec.ts` against a local preview to simulate delayed and failed connections.

### Configure Render and Neon

1. Create or select a Neon project and database. Copy its connection details from the Neon dashboard.
2. In Render, create a Blueprint deployment from this repository, or configure a Docker web service with `Dockerfile.render` as its Dockerfile.
3. Add these environment variables to the Render service. Use Render's secret fields for credentials:

   | Variable | Value |
   | --- | --- |
   | `DATABASE_URL` | Neon JDBC URL, for example `jdbc:postgresql://<host>/<database>?sslmode=require` |
   | `DATABASE_USER` | Database user from Neon |
   | `DATABASE_PASSWORD` | Database password from Neon |

   Use the exact host, database name, user, and password shown by Neon. Keep the JDBC URL and credentials private; do not put real values in source control or this README.

4. Deploy the service. `render-start.sh` uses Render's `PORT` and `RENDER_EXTERNAL_URL`; the health check is `/api/v1/health`. Flyway applies schema migrations when the API starts.
5. After deployment, open the Render service URL and confirm that `/api/v1/health` returns a successful response and that the app can connect to Neon.

The checked-in Blueprint currently selects Render's `free` plan in the Singapore region. Review the selected plan, region, availability, resource limits, and Neon plan against your reliability and data-retention needs before relying on the service for production workloads.

### Accounts, email, and public launch

Account registration is **disabled by default**. Visitors can use the preview; existing users can sign in. When registration is enabled, people of all ages can create accounts without providing an age or birth date. Do not set `AURAL_SIGNUP_ENABLED=true` for a public launch until the operator has reviewed and finalized the applicable safeguards, Terms of Use, Privacy Notice, and intended regions.

When registration is approved, configure:

| Variable | Purpose |
| --- | --- |
| `AURAL_SIGNUP_ENABLED` | Set to `true` to enable registration |
| `AURAL_TERMS_VERSION` | Version identifier for the finalized Terms of Use |
| `AURAL_PRIVACY_VERSION` | Version identifier for the finalized Privacy Notice |

The application defaults the terms and privacy version identifiers to draft values. Set them to the versions of the finalized notices before enabling registration.

Password recovery requires an SMTP provider. Configure the Spring Mail variables (`SPRING_MAIL_HOST`, `SPRING_MAIL_PORT`, `SPRING_MAIL_USERNAME`, and `SPRING_MAIL_PASSWORD`) and `MAIL_FROM` with values from your provider. Verify delivery and reset links using a controlled mailbox. Without mail configuration, password recovery is unavailable.

### Operations and security

- Keep the Neon database private and restrict access to the application where your provider setup permits.
- Use Render's encrypted environment variables for database and SMTP credentials. Never commit secrets or paste them into issues or logs.
- Check Render application logs and `/api/v1/health` after deployments and configuration changes.
- Back up the Neon database using a method supported by your Neon plan, and periodically test a restore. See [deployment and recovery](docs/DEPLOY.md) for the repository's database backup and restore workflow.
- Review [security boundaries](docs/SECURITY.md) and [deployment and recovery](docs/DEPLOY.md) before changing public exposure or account settings.

The API uses CSRF protection, secure HttpOnly session cookies, authentication throttling, and account-scoped practice data. These controls do not replace operational backups, policy review, or provider-level security configuration.

## Run locally

### Docker Compose

The simplest clean-checkout setup uses Docker Compose v2. From the repository root, create a local database password and start the services:

```powershell
if (!(Test-Path .env)) {
  "DATABASE_PASSWORD=$([guid]::NewGuid().ToString('N'))" | Set-Content -Encoding ascii .env
}
docker compose up --build
```

Open [http://localhost:8443](http://localhost:8443). Keep `.env` private and do not commit it. The Compose setup runs PostgreSQL locally and does not use your Neon database.

If the files in `public/samples` are Git LFS pointers, install Git LFS and run `git lfs pull`. Alternatively, regenerate the original audio bank and manifest with `node scripts/samples.mjs`.

### Run the frontend and API separately

For local development without the Compose application stack, install Node.js 22, pnpm 10.34.3, JDK 25, Maven 3.9, and PostgreSQL 18. Create a local database named `aural`, owned by `aural`, and set `DATABASE_PASSWORD` in your shell. `DATABASE_URL` defaults to `jdbc:postgresql://localhost:5432/aural`.

In one terminal, start the API:

```powershell
$env:DATABASE_PASSWORD = "your-local-database-password"
mvn -f backend/pom.xml spring-boot:run
```

In another terminal, install frontend dependencies and start Vite:

```powershell
corepack pnpm@10.34.3 install --frozen-lockfile
corepack pnpm@10.34.3 dev
```

Vite proxies `/api` to the API on port 8080. Set `API_ORIGIN` if your API runs elsewhere. For local HTTP, set `COOKIE_SECURE=false`; do not use that setting for a public HTTPS deployment. Registration remains disabled unless deliberately enabled in the local environment.

On a prepared Windows checkout, `.\scripts\start-local.ps1` starts the local PostgreSQL instance and application services. It requires the existing local build and database files.

## Development and verification

Install dependencies with `corepack pnpm@10.34.3 install --frozen-lockfile`. Available scripts:

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the Vite development server |
| `pnpm build` | Build the frontend for production |
| `pnpm lint` | Lint source and browser tests |
| `pnpm typecheck` | Run the TypeScript compiler without emitting files |
| `pnpm test` | Run the Vitest unit tests |
| `pnpm e2e` | Run the Playwright browser tests |
| `pnpm api` | Regenerate TypeScript types from the OpenAPI contract |
| `pnpm verify` | Run the repository's combined verification workflow |

For browser tests, install Playwright Chromium with `pnpm exec playwright install chromium`, or set `BROWSER_CHANNEL=chrome` to use an installed Chrome browser. The default `pnpm verify` workflow uses Testcontainers and browser test services; Docker must be available.

Alternatively, run the API HTTP tests against a dedicated local PostgreSQL database by setting `TEST_DATABASE_URL` to a JDBC URL whose database name ends in `_test`, and setting `DATABASE_USER` and `DATABASE_PASSWORD` for that database. Tests create records; never point this variable at production or personal practice data.

## Project structure

```text
src/                         React application, API client, audio, and tests
backend/src/main/java/       Spring Boot API and practice engine
backend/src/main/resources/  Application configuration and Flyway migrations
backend/openapi.yaml         HTTP API contract
public/samples/              Original browser-playback audio
scripts/                     Local tooling, audio generation, and verification
docs/                        Architecture, curriculum, security, and operations
```

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [Curriculum](docs/CURRICULUM.md)
- [Algorithm](docs/ALGORITHM.md)
- [Security](docs/SECURITY.md)
- [Deployment and recovery](docs/DEPLOY.md)
- [Design system](docs/DESIGN_SYSTEM.md)
- [Audio and asset licenses](docs/LICENSES.md)
- [Project specification](docs/SPEC.md)

## License and assets

The repository includes original synthesized audio; see [audio provenance and licenses](docs/LICENSES.md) for details. That document also identifies bundled assets whose attribution and licensing should be confirmed before public release. Review all asset and dependency licensing terms before redistributing the application.
