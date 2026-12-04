# Nearby

[![CI](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/actions/workflows/ci.yml/badge.svg)](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/actions/workflows/ci.yml)

Team project for the SSDM course at the National University of Kyiv-Mohyla Academy, 2026

## ꩜ Project description

Nearby is a particularly whimsical mobile app for going to events and meeting new people along the way.

The app collects the upcoming events of Kyiv for the next four weeks: concerts, exhibitions, plays, lectures or workshops — anything one may need company for. They are imported every night from ArtWizard and Karabas, and verified organizations publish their own. A user fills in a profile (interests, age, contacts), picks an event, says what kind of company they want and their plans after it, and in a matching round before the event gets paired with someone going to the same event who shares the most interests. If both accept, they see each other's contacts. Someone still looking can post a listing, and anything unpleasant can be reported to the administrators.

Instead of matching first and looking for something to do second, the event is what brings people together.

Look [here](Project-Description.md) for a more detailed project description

The working staging version is at [nearbystaging.app](https://nearbystaging.app), built from the `staging` branch ([Staging](#staging)).

## ✦ Project artifacts

- [Requirements](#requirements-artifacts) — [`docs/requirements/`](docs/requirements/)
- [Architecture](#architecture-artifacts) — [`docs/architecture/`](docs/architecture/)
- [API](#api-documentation) — [`docs/api/`](docs/api/)
- [Code quality](#code-quality) — [`docs/code-quality/`](docs/code-quality/)
- [Refactoring](#refactoring) — [`docs/refactoring/`](docs/refactoring/)
- [Testing and validation](#test-documentation) — [`docs/testing/`](docs/testing/), [`docs/validation/`](docs/validation/)
- [Reliability](#reliability) — [`docs/reliability/`](docs/reliability/)
- [CI/CD](#ci-cd) — [`docs/ci-cd/`](docs/ci-cd/)
- [Operations](#operations) — [`docs/operations/`](docs/operations/)
- [`CHANGELOG.md`](CHANGELOG.md) — what changed in each release, 1.0.0 to the current 1.2.0

## ໑ Team

| Member | Role | GitHub |
|---|---|---|
| Viktoriya Baran | Repo Maintainer, Quality Lead, Architecture Lead, Backend Lead, API Design Lead, Documentation Lead, Testing Lead, Quality Analyst, Release Manager | [@viktoriyabaran](https://github.com/viktoriyabaran) |
| Daryna Halytska | Documentation Lead, Project Brief Lead, Data & Threat Modeler, Documentation Lead (API), Security Analyst, Testing Strategist, Test Planner, Test Engineer | [@DarynaHalytska](https://github.com/DarynaHalytska) |
| Oleh Moshenskyi | Issue Tracker Lead, Requirements Lead, FR Lead, Requirements-Architecture Mapper, Quality Lead (API), Code Reviewer, Prototype Lead, Debugging Lead, Documentation Owner, Refactoring Lead | [@OLEGkn-coder](https://github.com/OLEGkn-coder) |
| Vladyslav Redchuk | CI Maintainer, Traceability Lead, UML Lead, Integration Lead, Quality Lead (code), Review Manager, AI Code Reviewer, Code Analyst and Security | [@Vlad-Re](https://github.com/Vlad-Re) |

More on the team and our principles can be found [here](TeamCharter.md).

The links to each member's lab videos are in [`labs/`](labs/), one folder per lab.

<a id="requirements-artifacts"></a>

## ୭ Requirements Artifacts

Documentation related to requirements engineering for this project is located [here](docs/requirements/):

- [`requirements.md`](docs/requirements/requirements.md) — functional and non-functional requirements
- [`user-stories.md`](docs/requirements/user-stories.md) — user stories with acceptance criteria
- [`rtm.md`](docs/requirements/rtm.md) — Requirements Traceability Matrix
- [`use-cases.md`](docs/requirements/use-cases.md) — use case descriptions

<a id="architecture-artifacts"></a>

## ໒ Architecture Artifacts

Documentation related to system architecture for this project is located [here](docs/architecture/):

- [`high-level-design.md`](docs/architecture/high-level-design.md) — architecture style, components and their interactions
- [`traceability-matrix.md`](docs/architecture/traceability-matrix.md) — requirements-to-components mapping
- [`data-model.md`](docs/architecture/data-model.md) — ER / domain model
- [`threat-model.md`](docs/architecture/threat-model.md) — STRIDE threat model
- [`decisions/`](docs/architecture/decisions/) — Architecture Decision Records (ADRs)
- [`research/event-import-sources.md`](docs/architecture/research/event-import-sources.md) — research behind ADR-006: which event sites to import from, their robots.txt and terms, field mapping, start and end times
- [`mechanisms/`](docs/architecture/mechanisms/) — architectural and code mechanisms
- [`uml/`](docs/architecture/uml/) — UML diagrams (component, main server components, sequence, deployment, data model) with rendered SVGs in `rendered/`. Render them with `npm run docs:diagrams` (needs Docker).

<a id="api-documentation"></a>

## ൭ API Documentation

The REST API (NestJS) is Code-First: the OpenAPI spec is generated from the zod schemas in [`src/api/`](src/api/).

- [Swagger UI on GitHub Pages](https://ukma-fin-ssdm-2026.github.io/pun-intended-team/) — read-only docs, published from `main` on every push; the page itself is [`docs/api/index.html`](docs/api/index.html), with Swagger UI vendored in [`docs/api/vendor/swagger-ui/`](docs/api/vendor/swagger-ui/)
- [`openapi-generated.yaml`](docs/api/openapi-generated.yaml) — the generated spec the page shows; regenerate and commit it with `npm run docs:generate` after changing the API
- The `CI` workflow regenerates the spec and fails a pull request whose committed spec is out of date
- Local Swagger UI with "Try it out": run `npm run dev` and open http://localhost:4100/api-docs. Get a token from an Auth endpoint, click **Authorize** and paste it; see [Trying It Out](docs/api/api-design.md#trying-it-out)
- [`api-design.md`](docs/api/api-design.md) — resource model, endpoints, status codes, error format and versioning
- [`quality-attributes.md`](docs/api/quality-attributes.md) — quality goals for the Nearby REST API

<a id="code-quality"></a>

## ⟡ Code Quality

Documentation related to code quality for this project is located [here](docs/code-quality/):

- [`static-analysis.md`](docs/code-quality/static-analysis.md) — manual security review of the API code, security analyzer results and dependency audit
- [`review-report.md`](docs/code-quality/review-report.md) — code review of the Whadio team's project
- [`review-response.md`](docs/code-quality/review-response.md) — how we handled the review of our code
- [`progress.md`](docs/code-quality/progress.md) — implementation progress of the prototype

<a id="refactoring"></a>

## ⟲ Refactoring

Documentation related to refactoring for this project is located [here](docs/refactoring/):

- [`sonarcloud-report.md`](docs/refactoring/sonarcloud-report.md) — SonarCloud analysis of the code and how its findings are handled, the refactorings it led to and their regression tests, with screenshots in `images/`

## ര Running the API

Requires Node.js 26 or later and [Docker](https://docs.docker.com/get-docker/) for the database. Accounts, sessions, categories and profiles are stored in PostgreSQL, so start the database before the API; the [Local database](#local-database) section explains these steps.

```bash
npm install
cp .env.example .env          # first time only: it overwrites an existing .env
npm run keys:generate         # key files for tokens, verification codes and contact encryption in keys/, never committed; keeps existing ones
docker compose up -d --wait   # PostgreSQL 18 on 127.0.0.1:5432
npx prisma migrate deploy     # creates the tables and the starting data
npm run db:set-passwords      # passwords of the database roles from .env; safe to repeat
npm run dev                   # http://localhost:4100, Swagger UI at /api-docs; restarts on changes
```

For a production build: `npm run build`, then `npm start`.

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `4100` | Port the server listens on |
| `NODE_ENV` | — | `production` stops writing the spec on startup and hides Swagger UI |
| `SWAGGER_UI` | — | `true` serves Swagger UI in production too, e.g. on staging |
| `CORS_ORIGINS` | — | Comma-separated origins allowed to call the API from a browser, e.g. `http://localhost:8081` for the Expo web client; unset keeps CORS off |
| `MIN_APP_VERSION` | the latest release | The oldest phone app version the API still serves (FR-033); an older build shows "Час оновитися". While the app is in development, its default in `src/api/common/config.ts` is raised with every release |
| `DATABASE_URL` | — | PostgreSQL connection string of the schema owner, used by migrations and `npm run db:set-passwords`, set in `.env.example`, see [Local database](#local-database) |
| `MAIN_DATABASE_URL` | — | Connection string of the `nearby_main` role the API runs with, set in `.env.example`; the server does not start without it |
| `DATABASE_CONNECT_TIMEOUT_MS` | `5000` | How long the API waits for a free pool connection or a new connection before it answers `503` (REL-01) |
| `DATABASE_STATEMENT_TIMEOUT_MS` | `10000` | Postgres cancels an API statement that runs longer, and the API answers `503`; the client itself gives up 1 s later if the server does not answer at all |
| `DATABASE_LOCK_TIMEOUT_MS` | `3000` | How long an API statement waits for a lock before Postgres gives up; must not exceed the statement timeout |
| `DATABASE_IDLE_IN_TRANSACTION_TIMEOUT_MS` | `15000` | Postgres ends an API session that stays idle inside an open transaction, so it cannot hold its locks |
| `IMPORT_DATABASE_URL` | — | **Import service only.** Connection string of the `nearby_import` role, set in `.env.example`. The import process, scheduled or `npm run import:events`, reads this variable and no other: no key file and no `MAIN_DATABASE_URL`. `npm run db:set-passwords` reads it to set the role's password |
| `JWT_KEYS_FILE` | — | Keys that sign access tokens, created by `npm run keys:generate`; the server does not start without it |
| `CODE_HMAC_KEY_FILE` | — | Key that hashes verification codes, created by `npm run keys:generate`; the server does not start without it |
| `CONTACT_HMAC_KEY_FILE` | — | Key that hashes phone numbers to look accounts up by, created by `npm run keys:generate`; the server does not start without it. Losing or changing it fails without an error: existing accounts are no longer found, and their numbers can register a second account |
| `DATA_ENCRYPTION_KEY_FILE` | — | Key that encrypts phone numbers and dates of birth in the database (SEC-003), created by `npm run keys:generate`; the server does not start without it. Losing or changing it makes the stored values unreadable |
| `AUTH_RATE_LIMIT_PER_MINUTE` | `20` | Requests a minute per IP to each sign-in, registration, code and password endpoint and to `refresh` (SEC-007). Counted per instance: with N API instances, set it to 1/N of the limit |
| `TOKEN_RATE_LIMIT_PER_MINUTE` | `100` | Requests a minute per guest or account to all endpoints together but `/health` (SEC-007). Counted per instance: with N API instances, set it to 1/N of the limit |
| `IP_RATE_LIMIT_PER_MINUTE` | `1000` | Requests a minute per IP to all endpoints together but `/health`: a backstop for the many users behind one address (SEC-007). Counted per instance: with N API instances, set it to 1/N of the limit |
| `PLACE_LOOKUP_RATE_LIMIT_PER_MINUTE` | `30` | Requests a minute per account to `GET /places/reverse`, the place picker's lookup. Counted per instance: with N API instances, set it to 1/N of the limit |
| `NOMINATIM_REQUEST_INTERVAL_MS` | `2000` | Least time between two Nominatim requests, in the API and in the import each, so that together they keep to Nominatim's 1 a second ([external services](docs/operations/external-services.md)). With N API instances, set it to 2000 × N in the API |
| `TRUST_PROXY` | — | The reverse proxy whose `X-Forwarded-For` the per-IP limits trust: a hop count, `loopback`, `uniquelocal` or CIDRs; `true` is refused. Unset without a proxy; staging sets `uniquelocal` |
| `GOOGLE_CLIENT_IDS` | — | Comma-separated client ids of every Google OAuth client the app signs in with (web, iOS, Android); unset turns Google sign-in off, which production refuses |
| `MESSAGING_PROVIDER` | `disabled` in production, `console` otherwise | How verification codes go out: `disabled` (registration and password reset answer `503`), `console` (logged, refused in production) or `turbosms` |
| `TURBOSMS_TOKEN`, `TURBOSMS_SENDER` | — | The TurboSMS API token and the sender name activated there, required with `MESSAGING_PROVIDER=turbosms` ([external services](docs/operations/external-services.md)) |
| `ALLOW_TEST_ADAPTERS` | `false` | `true` lets production use test stand-ins; only the e2e tests set it |

The two database keys, `CONTACT_HMAC_KEY_FILE` and `DATA_ENCRYPTION_KEY_FILE`, cannot be created again: every database needs its own pair, backed up outside the repository and the server, for example in the team vault. Locally, new keys mean a new database: `docker compose down -v`, then the [Local database](#local-database) commands.

Other scripts: `npm run typecheck` checks types without building, `npm run lint` and `npm run format` run ESLint and Prettier, and `npm run docs:generate` regenerates [`openapi-generated.yaml`](docs/api/openapi-generated.yaml).

Before the first commit, enable the commit message hook: `git config core.hooksPath .githooks`. The coding standard and review rules are in [§5 of the charter](TeamCharter.md#5-code-quality-and-review-policy).

### Event import

The import service (CMP-03, FR-008) takes the events of the external providers into the catalog: ArtWizard and Karabas ([ADR-006](docs/architecture/decisions/ADR-006.md)). It runs on its own, apart from the API: [`src/import/`](src/import/) loads only the import module [`src/core/import/`](src/core/import/) and [`ImportInfraModule`](src/infra/import-infra.module.ts), which connects to the database as `nearby_import` ([database access](docs/architecture/mechanisms/database-access.md)) and binds the provider adapter. It needs only `IMPORT_DATABASE_URL` and `ARTWIZARD_API_KEY` (and optionally `IMPORT_USER_AGENT`), no key file and none of the API's settings, and its role may read `categories` and write only `events`, `venues`, `import_runs` and `skipped_records`.

Each provider sits behind the `EventProvider` adapter: [`ArtWizardEventProvider`](src/infra/providers/artwizard-event-provider.ts) reads ArtWizard's events API, which ArtWizard permits the study project to use, [`KarabasEventProvider`](src/infra/providers/karabas-event-provider.ts) the schema.org JSON-LD of the Kyiv section pages of Karabas. A further provider is a new class and a line in `ImportInfraModule` (FLEX-003). Requests go one at a time, at least 1 s apart, with retries, and never to paths the sites' robots.txt disallows; the ArtWizard key is shown as `REDACTED` in every log line and error. Only Kyiv events in the 28-day catalog window are taken. A venue is the saved one at the same address, written in any of the providers' ways, with a similar name ([ADR-006](docs/architecture/decisions/ADR-006.md), decision 7); a new venue without coordinates gets them from [Nominatim](src/infra/geocoding/nominatim-geocoder.ts) (data © OpenStreetMap contributors, ODbL). The API's place picker for listings names a point with Nominatim's `/reverse` ([`nominatim-place-lookup.ts`](src/infra/geocoding/nominatim-place-lookup.ts)), with the same User-Agent and at most one request a second. Each run is recorded per provider in `import_runs` as succeeded or failed (FR-014). A page or record that cannot be used is kept in `skipped_records` with its reason and logged (FR-015), and a second run changes only what the provider changed.

```bash
npm run import:events                # one run against the live sources: fetch, normalize, save, print a report; needs the local database, IMPORT_DATABASE_URL and ARTWIZARD_API_KEY
npm run import:events -- --force     # the same, even when a provider's last run started less than 20 hours ago; local only
npx nest build && node dist/import/main.js   # the long-running process: every provider daily at 02:00 UTC (import.run)
```

A provider's run never starts within 20 hours of its last one, whatever started it, since ArtWizard allows one update a day ([ADR-006](docs/architecture/decisions/ADR-006.md), decision 11); the run is logged as not started. `--force` skips the check for a local run, and is refused without `--once` and with `NODE_ENV=production`.

The API reads events from the same database, so it serves what a run imported, with the provider's image and event page as `imageUrl` and `sourceUrl`. The e2e tests run the import against the responses saved in `tests/unit/fixtures/providers/`, served by a local server, and check the rows it writes and what the API returns for them; `tests/unit/event-import.catalog.test.ts` checks that the catalog serves imported events.

### Staging

Staging runs the `staging` branch in Docker Compose on one server: the API at `https://api.nearbystaging.app`, the web app at `https://nearbystaging.app` ([ADR-005](docs/architecture/decisions/ADR-005.md)). Pushing `main` to `staging` (`git push origin origin/main:staging`) publishes the API and web images to GHCR and deploys them over SSH. Setup, secrets, rollback, logs, backups and restore: [docs/operations/staging.md](docs/operations/staging.md).

<a id="tests"></a>

## ꕤ Tests

### Running tests

Unit tests in [`tests/unit/`](tests/unit/) check the services in `src/core/` with mocked repositories. The tests in [`tests/e2e/`](tests/e2e/) are integration tests, despite the folder name: they start the API and call it over HTTP, through every layer and the real database. They need `.env` and the [local database](#local-database). Every command builds first, since the tests import the compiled code from `dist/`.

```bash
npm run test:unit            # unit tests
npm run test:e2e             # integration tests
npm run test:reliability     # fault injection against a fake database (REL-01); needs no database
npm run test:coverage:unit   # unit tests with coverage
npm run test:coverage        # all tests with coverage
```

The coverage commands use [monocart-coverage-reports](https://github.com/cenfun/monocart-coverage-reports), print a summary and write a single-file HTML report to `coverage/index.html`, which is not committed. Coverage measures only code that makes decisions when it runs; what is left out and why is in the [testing mechanism](docs/architecture/mechanisms/testing.md). Blank and comment lines are not counted.

How testing will grow, the current coverage and what is not covered yet are in the [testing strategy](docs/testing/testing-strategy.md).

The fault-injection tests in [`tests/reliability/`](tests/reliability/) start the API against a fake Postgres that accepts the connection and stops answering, and check that requests end with `503` within their time limit ([reliability report](docs/reliability/reliability-report.md)).

The k6 load test [`tests/perf/listings.k6.js`](tests/perf/listings.k6.js) checks PERF-001 on `GET /api/v1/listings` at 500 concurrent sessions for 10 minutes: `npm run test:perf` runs it in Docker against the running API, with the access token of a signed-in account in `PERF_TOKEN`. All its requests come from one address with one token, so start the API under test with `TOKEN_RATE_LIMIT_PER_MINUTE` and `IP_RATE_LIMIT_PER_MINUTE` raised above 30000; the test measures response times, not the limits.

### Test documentation

Documentation related to testing is located [here](docs/testing/), the test plan [here](docs/validation/):

- [`testing-strategy.md`](docs/testing/testing-strategy.md) — current test layers and counts, coverage and how testing will grow
- [`debugging-log.md`](docs/testing/debugging-log.md) — the Lab 6 debugging challenge: a planted bug found by the tests, fixed and guarded by a regression test
- [`test-plan.md`](docs/validation/test-plan.md) — scope, test levels, risks, test cases and exit criteria, with the k6 load test run (TC-10)
- [`review-log.md`](docs/validation/review-log.md) — the Lab 7 peer review of the test plan by Whadio, what we changed after it, and the review of an AI-generated pull request
- [`usability-session.md`](docs/validation/usability-session.md) — the moderated session with five first-time users for INTC-001 and INTC-002: results per participant and what to change

<a id="reliability"></a>

## ⚘ Reliability

Documentation related to reliability is located [here](docs/reliability/):

- [`scavenger-hunt.md`](docs/reliability/scavenger-hunt.md) — the Lab 9 hunt for reliability risks in the API and the app, each with its fault → error → failure chain
- [`reliability-report.md`](docs/reliability/reliability-report.md) — how each finding was fixed or mitigated: the patterns applied, what the user sees, recovery and verification

<a id="ci-cd"></a>

## ⇶ CI/CD

Documentation related to CI/CD is located [here](docs/ci-cd/):

- [`ci.yml`](.github/workflows/ci.yml) — the `CI` workflow behind the badge: the `CI passed` checks on every pull request, the e2e and reliability tests, the API docs, the images and the staging deployment through [`deploy-staging.yml`](.github/workflows/deploy-staging.yml)
- [`dora-summary.md`](docs/ci-cd/dora-summary.md) — the four DORA metrics of `CI` on `main` for three weeks, root causes of the red runs and the improvement backlog
- [`metrics-raw.md`](docs/ci-cd/metrics-raw.md) — every `CI` run on `main` from 12.09 to 11.11.2026 with its queue and execution time and status
- [`evidence/`](docs/ci-cd/evidence/README.md) — the raw GitHub Actions data and computed metrics behind both tables

<a id="operations"></a>

## ⚙ Operations

Documentation related to running the system is located [here](docs/operations/):

- [`staging.md`](docs/operations/staging.md) — the staging server: settings and secrets, first setup, deploying and rolling back, logs, backups and restore, the event import
- [`external-services.md`](docs/operations/external-services.md) — services outside the repository the API and the app depend on, who owns them, what they cost and their status

<a id="commit-hooks"></a>

## 𓂀 Commit hooks

Every commit runs [pre-commit](https://pre-commit.com/) with the hooks from [`.pre-commit-config.yaml`](.pre-commit-config.yaml): [gitleaks](https://github.com/gitleaks/gitleaks) looks for secrets in the staged changes, Prettier formats `.ts` and `.mjs` files and ESLint checks them. In `app/`, the client's own Prettier formats every file it supports, `.md` too, and its ESLint checks the code; for a commit that touches `app/`, run `npm ci` there first. If a hook changes a file, the commit stops: review the change, `git add` it and commit again.

Install pre-commit once per machine, with [pipx](https://pipx.pypa.io/stable/installation/) (`sudo apt install pipx` on Ubuntu, `brew install pipx` on macOS):

```bash
pipx install pre-commit
```

The hooks run through `.githooks/pre-commit`, which is enabled by the same `git config core.hooksPath .githooks` as above. Without pre-commit the commit is refused and the hook prints this command. The first run downloads gitleaks and takes longer. To check the whole repository: `pre-commit run --all-files`.

If a commit from VS Code fails with "pre-commit is not installed", restart VS Code after `pipx ensurepath`, so it picks up the new `PATH`.

<a id="local-database"></a>

## 𓊚 Local database

Categories, accounts, verification codes, sessions, profiles, interests, report cases, the audit log, events, venues, organizations and listings are stored in PostgreSQL ([ADR-002](docs/architecture/decisions/ADR-002.md)). A new local database has no events until the [event import](#event-import) runs, and no listings until the development seed returns ([#354](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/354)). You need [Docker](https://docs.docker.com/get-docker/). The database settings are in `.env`, which `cp .env.example .env` creates.

```bash
docker compose up -d        # PostgreSQL 18 on 127.0.0.1:5432; wait until `docker compose ps` shows healthy
npx prisma migrate deploy   # creates the tables and the starting categories
```

Each process connects with its own database role ([database access](docs/architecture/mechanisms/database-access.md)): migrations run as the owner in `DATABASE_URL`, the API as `nearby_main`, the import service as `nearby_import` and the staging backup as the read-only `nearby_backup`. The migrations create the roles without a password; after `prisma migrate deploy`, run `npm run db:set-passwords` once to set the passwords from `MAIN_DATABASE_URL`, `IMPORT_DATABASE_URL` and `BACKUP_DATABASE_URL` (add the last to your `.env`, see `.env.example`) (repeating it is safe, and it prints no passwords). The owner needs the `CREATEROLE` privilege, which the Docker user already has.

`npm run test:e2e` never touches this database: it creates `<POSTGRES_DB>_e2e` next to it on every run, with keys of its own.

To reset the database, delete its data and migrate again: `docker compose down -v`, then the commands above and `npm run db:set-passwords`. After a change in [`prisma/schema.prisma`](prisma/schema.prisma), `npx prisma migrate dev --name <what-changed>` creates the migration; the client in `src/infra/prisma/generated/` is not committed and is rebuilt by `npm install` or `npx prisma generate`.

There are no development accounts: sign up with a phone number in the app; locally the code is printed in the API's console. To make an account an administrator, find it and set its role, then sign in again, since the role is part of the access token:

```sql
SELECT id, created_at FROM accounts ORDER BY created_at DESC LIMIT 5;
UPDATE accounts SET role = 'admin' WHERE id = '<id>';
```

## ൬ Running the client

The Expo client in [`app/`](app/) runs in a browser or on a phone. Its five tabs are the catalog with filters and search, a map of the venues with upcoming events, the Метчі tab with the user's applications for a match, the listings, and the profile. Notifications also arrive as pushes on Android, and an account can request organization status in the organization settings. Administrators get a panel at `/admin` with statistics, report cases, categories, organizations and backups. To run it next to the API, see [`app/README.md`](app/README.md).

## ൠ MCP Server

[`src/mcp/`](src/mcp/) is an [MCP](https://modelcontextprotocol.io/) server, generated from the OpenAPI spec, that exposes the API endpoints as tools for AI agents such as Claude Code. [`.mcp.json`](.mcp.json) connects it to Claude Code as `nearby-api`. How to regenerate, run and connect it is described in [`AGENTS.md`](AGENTS.md#mcp-server).

## ༄ AI Usage Note

This README was written with the participation of Claude, which drafted the initial structure and wording. The draft was reviewed and edited by Daryna Halytska and Viktoriya Baran before being committed.

Claude later checked every link against the repository files, fixed broken section links and added links to the documents in `docs/` that were missing. Every link target was verified to exist; the changes were reviewed by Daryna Halytska.

Claude later added the sections for the remaining artifacts and updated the overview to the current release; the links were checked by a script.
