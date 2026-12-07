<!-- Written with the help of Claude -->
# NFR Verification

This page shows where each non-functional requirement of [`requirements.md` §4](requirements.md#4-non-functional-requirements-nfr) stands on 5 December 2026. Each row says whether the NFR is built, what shows it, and the latest measured value with its date. The [RTM](rtm.md) gives the status of the functional requirements.

- **Built:** **Yes**, the whole requirement is in the code or the deployment. **Partial**, part of it is, and the row names what is missing. **No**, nothing is built yet.
- **Measured:** the value the fit criterion asks for. "Tests pass" means the test cases named pass in the local run of all tests (`npm run test:coverage`) on 5 December 2026 and in CI on `main`, whose last run, on 4 December 2026, passed. TC numbers refer to the [test plan](../validation/test-plan.md#test-cases). "Not measured" means nobody has run the measurement the requirement names yet.

## Performance

| NFR | Fit criterion | Built | Evidence | Measured | Date |
|---|---|---|---|---|---|
| PERF-001 | Reads at 500 sessions on staging: p95 ≤ 1000 ms, p99 ≤ 2000 ms, max ≤ 5000 ms | Yes: lists return at most 20 items, and the API keeps no state in memory | TC-10, the k6 script [`tests/perf/catalog.k6.js`](../../tests/perf/catalog.k6.js); [staging run](../validation/test-plan.md#executable-non-functional-test-tc-10-on-staging) | Fails at 500 sessions on staging: p95 2.76 s, p99 3.05 s, max 6.66 s on `GET /events` (2.69 s, 2.95 s, 4.01 s on `GET /listings`), no errors; the API serves about 152 requests a second. At 100 sessions it passes: p95 181 ms | 7 Dec 2026 |
| PERF-002 | First 20 catalog events visible in ≤ 1000 ms (p95), 100 users, 10 Mbit/s | Partial: the catalog loads one page of 20 events, but holds a skeleton for a fixed 1.5 s and paints nothing until 900 KB of fonts load | [Lighthouse run](../validation/test-plan.md#lighthouse-measurement-perf-002-on-staging), the script [`tests/perf/lighthouse/catalog-lcp.mjs`](../../tests/perf/lighthouse/catalog-lcp.mjs) | Fails on staging with 100 sessions of load: LCP 3.72 s at the slowest of 10 runs, median 3.57 s; `GET /events` takes 0.1 s of it | 7 Dec 2026 |
| PERF-003 | Answer to a match request in ≤ 60 s (p90), 50 users on one event | Yes: an instant match on apply; otherwise the answer to the application gives `nextRoundAt` at once ([matching](../architecture/mechanisms/matching.md)) | TC-90 checks `nextRoundAt` in the answer | Not measured under load: there is no 50-user scenario yet | — |
| PERF-004 | Cold start ≤ 3 s on a 4 GB Android phone; no JS task over 200 ms | Not checked | — | Not measured: no run on a mid-range device yet | — |

## Reliability

| NFR | Fit criterion | Built | Evidence | Measured | Date |
|---|---|---|---|---|---|
| REL-001 | Monthly uptime ≥ 99% on `/health` | Partial: `/health` checks the database and answers `503` when it is down, and a deploy that fails the check is rolled back; an external monitor polls `/health` on staging every 5 minutes and emails the team ([uptime monitor](../operations/staging.md#uptime-monitor)); a full month has not been measured yet | TC-73, TC-74, TC-75, TC-77, TC-79; [REL-04](../reliability/reliability-report.md) | Tests pass. The monitor runs since 5 Dec 2026, at 100% so far | 6 Dec 2026 |
| REL-002 | Loading, empty, error and success state on every network screen; a working Retry within 10 s | Partial: app requests time out and the screens show an error with «Повторити»; the timeout is 15 s, not 10 s, and nobody has made the screen-by-screen pass offline and on 3G | TC-78; the app tests in [`app/tests/`](../../app/tests/) | Tests pass. A request with no answer fails after 15 s, above the 10 s of the fit criterion | 3 Dec 2026 |
| REL-003 | No `5xx`, and the last imported events served while a provider fails | Yes: a failed run saves nothing, and the catalog shows «Оновлено …» with the time of the last good run (FR-014) | TC-28, TC-76; [`last-updated-notice.test.ts`](../../app/tests/last-updated-notice.test.ts) | Tests pass: a failed run leaves the catalog as it was | 3 Dec 2026 |
| REL-004 | Daily backup, 7 daily and 4 weekly copies; a restore loses ≤ 24 h and takes ≤ 4 h | Partial: a nightly `pg_dump` on staging keeps 7 daily and 4 weekly copies, checks each one with `pg_restore --list`, and the admin Backups page lists them; there has been no restore drill yet | TC-63, TC-64, TC-65; [`deploy/backup-db.sh`](../../deploy/backup-db.sh); [backups and restore](../operations/staging.md#backups-and-restore) | Tests pass. Restore time not measured: there has been no restore drill into a scratch database yet | 3 Dec 2026 |

## Security

| NFR | Fit criterion | Built | Evidence | Measured | Date |
|---|---|---|---|---|---|
| SEC-001 | Contacts only after two acceptances, otherwise `404`; no token gets `401`; TLS 1.2+, HTTP redirected | Yes: the server checks the rule; Caddy serves HTTPS with Let's Encrypt and redirects HTTP | TC-15, TC-56, TC-82, TC-86, TC-91, TC-97; [staging](../operations/staging.md) | Tests pass. No SSL scanner run yet | 3 Dec 2026 |
| SEC-002 | `argon2id`, ≥ 19 MiB, ≥ 2 passes; no password in responses or logs | Yes: the hasher uses argon2id with 19 MiB, 2 passes and 1 lane ([`argon2-password-hasher.ts`](../../src/infra/auth/argon2-password-hasher.ts)), with a random salt per password | [`argon2-password-hasher.test.ts`](../../tests/unit/argon2-password-hasher.test.ts); QA-SEC-03 in [quality attributes](../api/quality-attributes.md) | Tests pass; parameters as required | 3 Dec 2026 |
| SEC-003 | Personal data encrypted at rest, contacts at column level; no secrets in git | Partial: phone numbers, dates of birth, linked-account usernames and the phone numbers of verification codes are encrypted with AES-256-GCM, with keys kept outside the repository ([`personal-data-cipher.ts`](../../src/infra/prisma/personal-data-cipher.ts)). gitleaks blocks secrets before a commit, and GitHub secret scanning with push protection checks every push and the history (one alert, a false positive); CI runs no secret scan of its own, and nobody has checked whether the server's disk is encrypted | [static analysis](../code-quality/static-analysis.md) | Column encryption in place; nobody has read a dump back to check it | 3 Dec 2026 |
| SEC-004 | Every security action logged with time, actor, action, target and result; 90-day retention | Yes: the audit log records sign-ins and failed sign-ins, password changes and resets, the first contact reveal of a match, reports, bans, dismissals, removed listings, organization decisions and category changes, each dated when the action happened; there is no unban. `moderation.retention` deletes records after 90 days | TC-53, TC-60, TC-80, TC-81, TC-84, TC-85, TC-102, TC-103 | Tests pass; no scan of sample log output for forbidden fields yet | 3 Dec 2026 |
| SEC-005 | Access token ≤ 60 min, refresh ≤ 30 days, revoked on sign-out and ban; bad tokens get `401` | Yes: access tokens live 60 minutes and refresh sessions 30 days; sign-out and a ban end the session; `identity.retention` deletes ended sessions daily | TC-21, TC-22, TC-53, TC-69, TC-70, TC-71, TC-72, TC-111, TC-112 | Tests pass | 3 Dec 2026 |
| SEC-006 | ASVS L1 checklist signed off; zero High and Critical `npm audit` advisories | Partial: almost all applicable ASVS Level 1 requirements pass; the few open ones, about password rules and dependency update time frames, are listed with proposals in the [ASVS checklist](../code-quality/asvs-l1-checklist.md) for the team to agree on. `npm audit --audit-level=high` gates CI for the API, `src/mcp` and `tools/mcp-generator`, but not for `app/` | TC-11; [ASVS checklist](../code-quality/asvs-l1-checklist.md) | ASVS L1: 56 pass and 9 not applicable of 70, 5 open. API, `src/mcp` and `tools/mcp-generator`: 0 advisories. App: 0 Critical and 4 High, of which 3 in runtime dependencies, all one advisory under `expo-router` | 5 Dec 2026 |
| SEC-007 | Lockout after 5 failed sign-ins; 100 requests/min per token and 1000 per IP, with `429` | Yes: password sign-in and password changes lock after 5 failures; every endpoint allows 100 requests a minute per token and 1000 per IP, answering `429` with `Retry-After`, and `/health` is exempt; the auth endpoints allow 20 a minute per IP, and the place search and lookup 30 a minute per account. Each API instance counts on its own | TC-19, TC-20, TC-104, TC-105, TC-106; QA-SEC-05 in [quality attributes](../api/quality-attributes.md) | Tests pass | 4 Dec 2026 |
| SEC-008 | 6-digit code, valid 10 min, single use, 3 attempts, resend limits; dispatch p95 ≤ 2 s | Yes: codes go by SMS through TurboSMS ([ADR-007](../architecture/decisions/ADR-007.md)) with these limits; `identity.retention` deletes codes 24 hours after they were sent | TC-16, TC-17, TC-18, TC-111, TC-112 | Tests pass for the code rules; dispatch time not measured | 3 Dec 2026 |

## Interaction Capability

| NFR | Fit criterion | Built | Evidence | Measured | Date |
|---|---|---|---|---|---|
| INTC-001 | 4 of 5 first-time users state the purpose and find how to pick an event in ≤ 30 s | Not checked | [usability session](../validation/usability-session.md) | 1 of 5 participants so far: P1 stated the purpose unaided, but the 30 s mark was not timed | 4 Dec 2026 |
| INTC-002 | At most 10 required fields; 4 of 5 first-time users complete the profile in ≤ 5 min | Yes for the fields: a complete profile needs 6, namely username, name, gender, communication format, at least one interest and one contact (`isComplete` in [`profiles.service.ts`](../../src/core/profiles/services/profiles.service.ts)) | the profile schema; [usability session](../validation/usability-session.md) | 6 required fields. 1 of 5 participants so far: P1 completed the profile in 3 min 30 s | 4 Dec 2026 |
| INTC-003 | Every irreversible action confirmed with its consequence; a rejected form keeps what was entered | Partial: cancelling an event, deleting a listing, banning a user and accepting a match each ask first, and drafts keep a profile in progress (FR-004); there are no UI tests for a form with one invalid field and no manual checklist | TC-99 | Not measured: no checklist over the build yet | — |
| INTC-004 | Every error says what happened and what to do next; no raw codes or stack traces on screen | Partial: API errors are turned into Ukrainian messages in the app (`app/src/auth/messages.ts`); nobody has reviewed the full message catalogue | the app tests in [`app/tests/`](../../app/tests/) | Not measured: no review of the catalogue yet | — |

## Maintainability, Flexibility and Compatibility

| NFR | Fit criterion | Built | Evidence | Measured | Date |
|---|---|---|---|---|---|
| MAIN-001 | Statement coverage ≥ 70% overall, ≥ 85% on matching, the guards and the report and ban flow | Yes: a gate in [`mcr.config.mjs`](../../mcr.config.mjs) fails the E2E tests job below 90% of lines or 80% of branches | [coverage gate](../testing/testing-strategy.md#coverage-gate) | All 2,580 tests pass. Statements: 98.81% over all tests; 99.25% in `core/matching/services`, 94.33% in the guard (`api/common/auth.ts`), 98.44% in `moderation.service.ts` and 94.54% in `prisma-report-cases.repository.ts` | 5 Dec 2026 |
| FLEX-001 | ≥ 90% of source lines outside platform files; layout from 320 to 1920 px | Yes: three files are web-only (the Google button and two maps) | line count over `app/src` | 314 of 33,140 lines are in platform files, so 99.1% are shared. The 320–1920 px check has not been run | 5 Dec 2026 |
| FLEX-002 | No in-memory session or request state; the full suite passes against 2 instances | Yes: sessions, lockouts and the job queue are kept in PostgreSQL; the rate-limit counters and the place cache stay in each API process, as the fit criterion allows, and the limits are set to 1/N for N instances | [high-level design](../architecture/high-level-design.md), [traceability matrix](../architecture/traceability-matrix.md) | With 2 instances behind a round-robin proxy, 456 of 458 integration tests pass; the 2 failures are the place cache tests the fit criterion excepts | 4 Dec 2026 |
| FLEX-003 | A provider is added or replaced in its adapter only | Yes: ArtWizard and Karabas each sit behind the same adapter interface | TC-27 | Tests pass: a second adapter is served with no change outside it | 3 Dec 2026 |
| COMP-001 | Core flows pass on iOS 15+, Android 10+ and the last two versions of Chrome, Safari, Firefox and Edge | Partial: a browser too old for the app and an outdated build get a notice (FR-033); there has been no smoke pass on every target yet | TC-100, TC-101 | Not measured: no smoke pass on the targets yet | — |

## Functional Suitability and Safety

| NFR | Fit criterion | Built | Evidence | Measured | Date |
|---|---|---|---|---|---|
| FUNC-001 | The same ordering in 10 runs for one seed; two seeds give different orderings | Yes | TC-36 | Tests pass | 3 Dec 2026 |
| FUNC-002 | Pairings exclusive and mutual, also under concurrent requests | Yes | TC-14, TC-40, TC-95 | Tests pass | 3 Dec 2026 |
| SAFE-001 | Applicants under 18 refused in 100% of cases, age computed on the server | Yes | TC-08, TC-23, TC-30, TC-31 | Tests pass | 3 Dec 2026 |
| SAFE-002 | Contacts withheld on a first match until the safety notice is acknowledged | Yes: the notice comes on every match until turned off (FR-032) | TC-39 | Tests pass | 3 Dec 2026 |
| SAFE-003 | Report in ≤ 2 taps from a profile, listing or match; in the queue within 60 s; repeats grouped | Partial: a report is stored at once and repeated reports form one case; nobody has counted the taps on each screen | TC-52, TC-55, TC-57, TC-61, TC-62 | Tests pass for storing and grouping; tap count not checked | 3 Dec 2026 |

## AI Usage Note

Claude drafted this table from the code, the test plan, the operations and reliability docs, and runs of the dependency audit, the line count and the coverage. Oleh Moshenskyi reviewed it.
