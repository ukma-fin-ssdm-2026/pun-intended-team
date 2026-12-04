# Testing Strategy

How Nearby is tested today and how testing will grow. Requirement IDs refer to [`requirements.md`](../requirements/requirements.md); the test layers and coverage scope are defined in the [testing mechanism](../architecture/mechanisms/testing.md).

## Current Status

| Layer | Where | Tests |
|---|---|---|
| Unit | [`tests/unit/`](../../tests/unit/): services, schemas, date functions, providers and adapters; repositories mocked | 1723 |
| Integration | [`tests/e2e/`](../../tests/e2e/): the API over HTTP with PostgreSQL, the import process and the job queue | 442 |
| Reliability | [`tests/reliability/`](../../tests/reliability/): the built API against fake dependencies: database and request time limits, the health check, settings, Google keys, error handling | 35 |
| App | [`app/tests/`](../../app/tests/): components, hooks and stores of the Expo client, Jest | 319 |
| End-to-end | through the Expo client | planned |

Counted on 3 December 2026, on `main`: the `tests` total that `node --test` prints for each folder, and Jest's total for `app/tests/` (44 suites). All of them pass. The API has 102 operations, all in [`openapi-generated.yaml`](../api/openapi-generated.yaml).

`tests/e2e/` holds what are really integration tests; we keep the folder name.

Unit tests cover the event catalog and its window (FR-006, FR-007, FR-009 to FR-011), registration with a phone code, sign-in with a password or Google and its lockout (FR-001, FR-005, SAFE-001, SEC-007, SEC-008), listings (FR-021), profiles (FR-002), reports and bans (FR-025, FR-027), notifications and their texts (FR-023), Kyiv dates and ages, the match score, the pairing of a matching round, and the auth adapters: key files, code hashes and access tokens (SEC-005). They take what HTTP cannot set up reliably: time limits, races and data errors. Integration tests send valid and invalid requests to the endpoints, including the token cases of SEC-005; most of the API is validation and permissions, visible only over HTTP. The `match` algorithm, which pairs one round of matching (FR-017, FR-020, FUNC-001, FUNC-002), is built and was written test-first ([test plan](../validation/test-plan.md#tests-as-a-specification-for-an-agent-match)); the matching rounds, proposals, answers, expiry and the contact reveal around it are built and tested too (TC-88 to TC-92, TC-95 to TC-98, TC-107 to TC-112).

Tools: `node:test`, MCR (monocart-coverage-reports), fast-check, Docker PostgreSQL, Jest with jest-expo and React Native Testing Library for the app, k6 (TC-10, run locally so far, see the [test plan](../validation/test-plan.md#executable-non-functional-test-tc-10-local-run)). Planned: Stryker, Maestro or Detox for the Expo client.

## Coverage

MCR, 3 December 2026, a local run on `main`. Reports are not committed: `npm run test:coverage` writes one to `coverage/index.html`.

| Run | Statements | Branches | Functions | Lines |
|---|---|---|---|---|
| All tests | 98.81% | 93.48% | 98.13% | 98.03% |
| Unit tests only | 73.80% | 77.27% | 69.36% | 61.36% |

Unit tests reach `core/` and `infra/auth/`; controllers, `api/common/` and the database code are covered by the integration tests alone. MAIN-001 asks for 70% overall, which is met, and 85% of statements for the critical modules: the authorization guards (`api/common/auth.ts`) are at 94%; matching (`core/matching/services/`) at 99.4%; the report and ban flow (FR-025 to FR-027) at 98% in `moderation.service.ts` and 95% in `prisma-report-cases.repository.ts`.

Not covered, and why:
- **`api-express-adapter.ts` (33% of statements)** maps Express errors (invalid JSON, body too large, malformed URL); no test sends such a request yet. Next integration test to add.
- **`auth.ts` (94%)**: the errors `@CurrentAccount()` and `@CurrentRegistrant()` throw when an endpoint declares the wrong access, a programming error no request can cause.
- **`import-settings.ts` (61% of lines)** and **`disabled-messaging-provider.ts` (63%)**: settings and a provider used only in production, where codes and imports run for real.
- **`prisma-device-tokens.repository.ts` (80% of lines)**: removing the push tokens Expo reports as gone has no test with a real device yet.
- **Production and start-up only**: HSTS in production, a missing `DATABASE_URL`, a malformed stored password hash; these need another environment or a broken dependency.

## Integration, System and Acceptance Tests

- **Integration:** every stub repository replaced by Prisma gets tests against PostgreSQL; new endpoints join `tests/e2e/`.
- **System:** core flows through the Expo client against a running API.
- **Acceptance:** each acceptance criterion in [`user-stories.md`](../requirements/user-stories.md) becomes a scenario traced in [`rtm.md`](../requirements/rtm.md); all ten user stories, US-001 to US-010, are traced.

## Performance, Security and Property-Based Testing

- **Performance:** k6 for PERF-001 (500 sessions, p95 ≤ 1 s), run locally so far; the staging run and a matching scenario for PERF-003 are planned.
- **Security:** `npm audit` runs in CI (SEC-006); gitleaks runs on every commit and GitHub secret scanning on every push (SEC-003); the integration tests check access in every match state (SEC-001).
- **Property-based:** fast-check checks the sign-in lockout (see Bonuses), the crop of an uploaded picture, and `match(pool, exclusions, seed)`: no user is paired twice in a round, with themselves or with an excluded user (FUNC-002).

## CI/CD

[`ci.yml`](../../.github/workflows/ci.yml) runs lint, formatting and type checks, the spec check, `npm audit`, the unit tests and the app's Jest tests in one job, `CI passed`, on every pull request and every push to `main` or `staging`. All tests with coverage (`npm run test:coverage`) run in a second job, `E2E tests`, after a merge to `main` and before every staging publish. The coverage step fails that job below 90% of lines or 80% of branches (see Bonuses); the gate rises as coverage grows.

Tests run locally before pushing, review checks them with the diff, and a flaky test is fixed, not skipped.

### Unit and E2E Tests in CI

| Tests | Job | Contains | Runs on |
|---|---|---|---|
| Unit tests | `CI passed` (required check) | `npm run test:unit`: [`tests/unit/`](../../tests/unit/), no database | every pull request and every push to `main` or `staging` |
| App tests | `CI passed` (required check) | `npm test -- --ci` in `app/`: [`app/tests/`](../../app/tests/), Jest with jest-expo and React Native Testing Library, no API | every pull request and every push to `main` or `staging` |
| E2E tests | `E2E tests` (not a required check) | a PostgreSQL 18 service, the Prisma migrations, the role passwords, then `npm run test:coverage`: all tests, including [`tests/e2e/`](../../tests/e2e/), with the coverage gate | a push or a manual run on `main` or `staging`, side by side with `CI passed`: after every merge to `main`, where the API image publish waits for it, and before every staging publish, which waits for it too; never on a pull request |

The reliability tests keep their own job, `Reliability tests`, on every pull request and push; it needs no database.

**Why the e2e tests and the coverage gate moved.** The e2e tests are slow because they need the database and the migrations, and the coverage run was the longest step of the job a pull request waits for. The unit tests alone cannot carry the gate: they cover about 60% of the lines, since controllers and database code are reached only over HTTP. So the gate stays on the run of all tests and moves with it.

**What it costs.** A broken migration, an e2e regression or a coverage drop is not stopped before the merge: it turns `E2E tests` red on `main`. The author therefore runs `npm run test:e2e` locally before opening a pull request that touches the API, the database or a migration (see [Checks](../../AGENTS.md#checks)), and a red `E2E tests` is fixed or reverted before other work is merged. The measurements are in the [DORA summary](../ci-cd/dora-summary.md#bonuses).

## Bonuses

### Property-Based Test

[`sign-in-lockout.test.ts`](../../tests/unit/sign-in-lockout.test.ts), "for any sequence of failed sign-ins": fast-check generates up to 50 failed sign-ins with 0 to 60 minutes between them, 100 timelines per run, and after every failure checks that the state `afterFailedSignIn` returns is one the database accepts: the count is 0 exactly when there is no window start (`accounts_failed_signins_window_check`), and it stays below 5 (SEC-007).

**Why it holds for any input.** `afterFailedSignIn` returns only two kinds of state: the 5th failure gives "locked, nothing counted"; any other failure gives "counting, with a window start", since the first failure sets the start and later ones keep it. Neither kind has a count without a start or a count of 5.

**Evidence.** With the code from before the window start was set, an earlier step of its test-first cycle, the property fails on the first timeline, and fast-check shrinks it to a single failure at minute 0: `Counterexample: [[0]]`, the row the constraint rejects. The current code passes.

### Coverage Gate

**Threshold: 90% of lines and 80% of branches over all tests**, set in [`mcr.config.mjs`](../../mcr.config.mjs). The "Run all tests with coverage" step of [`ci.yml`](../../.github/workflows/ci.yml) runs `npm run test:coverage` in the `E2E tests` job (see [Unit and E2E Tests in CI](#unit-and-e2e-tests-in-ci)) and fails the job when either value is below the threshold.

**Why this threshold.** When the gate was set, coverage of all tests was 95.07% of lines and 86.06% of branches, and the gate sat about 5 points below both; it is 98.03% and 93.48% now (see Coverage). The margin is there so one new file with a gap does not fail the build, while a real drop does: a feature merged without tests, or tests removed. It is well above the 70% overall that MAIN-001 asks for, so passing the gate also means MAIN-001 is met. Branches get a lower threshold because their coverage is lower to begin with: most of the missing branches are error and production paths listed under Coverage. Only the run of all tests is gated: unit tests alone cover 61% of lines, since controllers and database code are reached only over HTTP. The threshold rises as coverage grows.

**Evidence.** The step passes on `main` after the gate was added: [run 39924791190](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/actions/runs/39924791190). When a threshold is raised above the current coverage, the run fails with `Coverage of "All tests" is too low` and exit code 1.

## AI Usage Note

Drafted with Claude Code from the repository's tests, CI workflow and requirements; edited and reviewed by Daryna Halytska. Coverage numbers come from a local run.