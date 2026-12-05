# SonarCloud Report

- **Project:** [`ukma-fin-ssdm-2026_pun-intended-team`](https://sonarcloud.io/project/overview?id=ukma-fin-ssdm-2026_pun-intended-team)
- **Analysis:** 2026-10-26, commit `eaaba80` (`main`)
- **Data retrieved:** 2026-10-27 through the SonarCloud Web API (`api/issues/search`, `api/hotspots/search`, `api/measures/component`)
- **Refreshed:** 2026-12-03, the latest analysis of `main` on that day; see [Current Analysis](#current-analysis-3-december-2026). The sections after it keep the Lab 8 record.

## Current Analysis (3 December 2026)

Retrieved on 2026-12-03 through the SonarCloud Web API (`api/measures/component`, `api/issues/search`), from the latest analysis of `main`. Next to it are the Lab 8 numbers before and after the refactoring (see [Chosen Metrics](#chosen-metrics) and [Security Rating](#security-rating)).

| Metric | Before (Lab 8, `91fdcb0`, 2026-11-01) | After (Lab 8, `7886fde`, 2026-11-01) | Now (2026-12-03) |
|---|---|---|---|
| Quality Gate | — | — | ✅ Passed |
| Bugs | 0 | 0 | 0, Reliability A |
| Vulnerabilities (Security issues) | 6, Security C | 0, Security A | 0, Security A |
| Security Hotspots | — | — | 0 |
| Reliability issues | 9 | 3 | 10: 7 `S8786`, 2 `S7773`, 1 `S7059` (see below) |
| Code smells, all qualities | — | — | 14 |
| Duplicated lines | 1.3 % | 0.5 % | 0.1 % |
| Technical Debt | 180 min | 60 min | 183 min |
| Lines of code (ncloc) | 24,174 | 21,050 | 99,319 |

The ratings follow the [SonarQube Cloud grid](https://docs.sonarsource.com/sonarqube-cloud/managing-your-projects/metric-definitions): A for Reliability with 0 bugs, and A for Security with 0 vulnerabilities. The code is almost five times larger than in Lab 8. Since then the team added matching, notifications, venues and organizations, the admin panel, the real event import from ArtWizard and Karabas, and their tests: `app/src`, `tests/` and `src/` now hold about 26,000, 23,000 and 16,000 non-blank lines. Technical Debt grew from 60 to 183 minutes over that much new code, and duplication fell to 0.1 %.

### The 14 open issues

| # | Rule | Severity, quality | File and line | What we did |
|---|---|---|---|---|
| 1–3 | `typescript:S2699` test without an assertion | Blocker, Maintainability | [`tests/unit/import-schedule.service.test.ts`](../../tests/unit/import-schedule.service.test.ts) 72, [`tests/e2e/job-queue.e2e.test.ts`](../../tests/e2e/job-queue.e2e.test.ts) 152, [`tests/e2e/database-invariants.e2e.test.ts`](../../tests/e2e/database-invariants.e2e.test.ts) 185 | **Fixed in #513.** Each test passed by not throwing, so SonarCloud saw no assertion. Each now says it with `assert.doesNotReject(...)`, and the three still pass |
| 4–5 | `javascript:S7773` `parseInt` instead of `Number.parseInt` | Minor | [`scripts/flaky-tests/compare.mjs`](../../scripts/flaky-tests/compare.mjs) 31, 32 | **Fixed in #513:** `Number.parseInt`, the same function |
| 6 | `typescript:S3516` function always returns the same value | Blocker, Maintainability | [`app/src/components/profile/profile-pictures.tsx`](../../app/src/components/profile/profile-pictures.tsx) 33 | **False positive.** `savePictures` returns `result` in two places, but `result` holds a different value each time: undefined when nothing changed, the failure that stopped the loop, or the last answer. To be marked False Positive on the dashboard |
| 7 | `typescript:S7059` asynchronous operation in a constructor | Critical, Reliability and Maintainability | [`src/infra/jobs/pg-boss-job-queue.ts`](../../src/infra/jobs/pg-boss-job-queue.ts) 50 | **Kept, explained.** The constructor starts nothing; it only attaches an empty `catch` to its own start promise, so a start that fails before anyone waits is not an unhandled rejection. The queue starts in `onApplicationBootstrap`. To be marked Accepted |
| 8–14 | `S8786` regular expression with possible super-linear backtracking | Major, Reliability | [`tab-bar-shape.ts`](../../app/src/components/ui/tab-bar-shape.ts) 61 and 117, [`events/[id]/index.tsx`](../../app/src/app/events/[id]/index.tsx) 92, [`argon2-password-hasher.ts`](../../src/infra/auth/argon2-password-hasher.ts) 58, [`venue-match.ts`](../../src/core/import/services/venue-match.ts) 42 and 212, [`compare.mjs`](../../scripts/flaky-tests/compare.mjs) 25 | **Kept, explained.** None of these reads input of unbounded length from a user. The SVG numbers of the tab bar are made by the code itself; the description is cut to its preview length first; the base64 string ends in at most two `=`; venue names and addresses come from the providers and are a few dozen characters long; and `compare.mjs` reads the test reports of CI. The first three were already listed in Lab 8 under [What is left to improve](#chosen-metrics) |

After #513 is merged, the next analysis of `main` should list 9 open issues: the 5 fixed ones close, and the 2 explained ones close too once they are marked on the dashboard. That leaves the 7 `S8786` findings.

## Overall Metrics

| Metric | Value |
|---|---|
| Quality Gate | ✅ Passed |
| Lines of code (ncloc) | 21,998 |
| Bugs | 0 — Reliability **A** |
| Vulnerabilities | 7 — Security **C** |
| Code Smells | 9 — Maintainability **A** |
| Security Hotspots | 0 — Security Review **A** |
| Technical Debt | 3 h (`sqale_index`); total effort of all issues is 7.5 h |
| Duplicated Lines | 1.0 % |
| Coverage | not imported into SonarCloud |

There are **16 open issues**, all with severity **MAJOR** (impact MEDIUM). None are critical or blocking.

## Issues by Rule

| Rule | Type | Count | Meaning |
|---|---|---|---|
| `typescript:S8786` | Code Smell (Reliability) | 9 | Regular expression with potentially super-linear backtracking |
| `githubactions:S6505` | Vulnerability | 4 | `npm ci` / `npx` without `--ignore-scripts`: package lifecycle scripts run in CI |
| `githubactions:S8543` | Vulnerability | 2 | `npx` without a pinned package version |
| `typescript:S2068` | Vulnerability | 1 | Potentially hard-coded password |

## Details

### 1. `S8786` — Regex Backtracking (9)

| File | Line | Expression |
|---|---|---|
| [src/mcp/src/index.ts](../../src/mcp/src/index.ts#L470) | 470, 472 ×2, 475, 476 ×2 | `/\/+$/`, `/\/*$/` |
| [src/infra/auth/argon2-password-hasher.ts](../../src/infra/auth/argon2-password-hasher.ts#L58) | 58 | `/=+$/` |
| [app/src/app/events/[id]/index.tsx](../../app/src/app/events/[id]/index.tsx#L42) | 42 | `/[,.:;—-]+$/` |
| [app/src/components/ui/tab-bar-shape.ts](../../app/src/components/ui/tab-bar-shape.ts#L61) | 61 | `/-?\d+\.\d+/g` |

**Assessment.** An expression like `/x+$/` without a start anchor is quadratic in theory: on a string such as `"/////…a"` the engine retries the match from every position. The real risk is low:

- in `index.ts` the input is the server URL from configuration, not user data;
- in `argon2-password-hasher.ts` it is fixed-length base64 with at most two `=`;
- in `events/[id]` the string is already cut to `DESCRIPTION_PREVIEW` characters;
- in `tab-bar-shape.ts` it is an SVG path generated by the code itself (effectively a false positive).

**Plan.** `src/mcp/` is generated by openapi-mcp-generator and must not be edited by hand, so its 6 issues cannot be fixed in place. They were excluded from analysis as generated code in #301 (see [Exclusion of Generated Code](#exclusion-of-generated-code)). The trailing `=` in base64 and the trailing punctuation in the preview can be trimmed with a linear loop instead of a regex. `tab-bar-shape.ts` should be marked in SonarCloud as *Safe / False positive* with a comment.

### 2. `S6505` / `S8543` — CI Supply Chain (6)

| Line in [ci.yml](../../.github/workflows/ci.yml) | Command | Rules |
|---|---|---|
| 66 | `npm ci` (root) | S6505 |
| 85 | `npm ci` (`app/`) | S6505 |
| 100 | `npx prettier --check .` | S6505, S8543 |
| 180 | `npx prisma migrate deploy` | S6505, S8543 |

**Assessment.** The risk is real but moderate. A compromised dependency could run arbitrary code on the CI runner during `postinstall`. `npx` without a version may download a different version from the registry than the one in the lock file.

**Plan.**
- `npx …` → `npx --no-install …` (or `npm exec --no -- …`), so only the locally installed package with the version from `package-lock.json` is used. This closes S8543 and the `npx` part of S6505.
- `npm ci` → `npm ci --ignore-scripts`, then run the required steps explicitly (`npx --no-install prisma generate`, native module builds if any). Check first that CI does not break if a dependency needs its install scripts.

### 3. `S2068` — Hard-Coded Password (1)

`src/scripts/seed-dev-accounts.ts:29` (deleted in #325): the `passwordHash` field with an argon2id hash.

**Assessment.** This is not a plain-text password but a hash for dev accounts in a seed script. Sonar reacts to the field name. It becomes a risk only if the seed is run against production.

**Plan.** Mark it in SonarCloud as *Safe* with an explanation, or, to remove the hash from the repository, generate it during seeding from `process.env.DEV_SEED_PASSWORD`. Optionally, make the script refuse to run when `NODE_ENV=production`.

## Conclusions

- The code base is in good shape: Quality Gate passed, 0 bugs, Maintainability A, 1 % duplication.
- Security rating **C** comes mostly from the CI configuration (6 of 7 vulnerabilities), not from application code. Fixing `ci.yml` should raise it to A or B.
- Most Reliability issues (6 of 9) and most duplicated lines (272 of 396 in the analysis of 2026-11-01) are in generated code (`src/mcp/`, `docs/testing/coverage/`). The other 124 duplicated lines are in `app/`.
- Coverage is not sent to SonarCloud. Importing the `lcov` report in the analysis step would show coverage on new code.

## Exclusion of Generated Code

#301 excludes `src/mcp/`, `docs/testing/coverage/` and `docs/api/openapi-generated.yaml` from analysis in [`.sonarcloud.properties`](../../.sonarcloud.properties). This changes what is measured, not the code: the excluded findings still exist in the generated files.

#364 excludes `tests/unit/fixtures/providers/` on the same grounds: it holds pages saved from ArtWizard, Karabas and Nominatim, kept unchanged as test input for the import adapters. They are other sites' HTML, not code the team writes, and on PR #373 they gave 42 of the 43 new issues and the 78.7 % duplication.

Expected values, calculated from the analysis of 2026-11-01 (commit `91fdcb0`, `main`), to be confirmed by the first analysis of `main` that includes the exclusion:

| Metric | Before | Expected |
|---|---|---|
| Reliability issues | 9 | 3 |
| Duplicated lines | 396 (1.3 %) | 124 (0.5 %) |
| Lines of code (ncloc) | 24,174 | 21,047 |

- **Reliability issues.** The 3 that remain are in `src/infra/auth/argon2-password-hasher.ts`, `app/src/app/events/[id]/index.tsx` and `app/src/components/ui/tab-bar-shape.ts`.
- **Duplicated lines.** The 124 that remain are in `app/src/app/profile-edit.tsx` and `app/src/app/profile-setup.tsx` (34 each), and `app/src/hooks/use-categories.ts` and `app/src/hooks/use-interests.ts` (28 each).
- **Lines of code.** The 3,127 lines removed are 2,066 from `docs/api/openapi-generated.yaml`, 965 from `src/mcp/` and 96 from `docs/testing/coverage/`. The spec has no issues or duplicated lines, so it changes only this metric.

## Chosen Metrics

The Overall Metrics and Issues by Rule tables above are a snapshot of 2026-10-26. The tables below compare two analyses of `main` from 2026-11-01 and use the dashboard's names: SonarCloud has moved from rule types (Bug, Vulnerability, Code Smell) to software qualities (Security, Reliability, Maintainability), so the 9 `S8786` findings, typed Code Smell above, appear on the dashboard as Reliability issues.

- **Before:** commit `91fdcb0`, the last analysis before #301 and #300.
- **After:** commit `7886fde`, the merge of #300. Only #301 and #300 were merged between the two commits, and later merges (#334, #342, #343, #345, #346) are not included.
- **Not included:** #306 (PR #320), merged later on 2026-11-01 (`1a646c4`). It replaces time arithmetic with shared constants; the analysis of the pull request reports 28 new lines, no new duplicated lines and no new issues, and the analysis of `2d5d5ed` (2026-11-02), which includes it, still shows 3 Reliability issues, 124 duplicated lines and 60 min of Technical Debt.

| Metric | Before | After | Changed by |
|---|---|---|---|
| Reliability issues | 9 | 3 | #301 (measurement) |
| Duplicated lines | 396 (1.3 %) | 124 (0.5 %) | #301 (measurement) |
| Technical Debt | 180 min | 60 min | #301 (measurement) |
| Lines of code, for context | 24,174 | 21,050 | #301 (−3,127), #300 (+3) |

SonarCloud's history keeps one analysis a day, so Technical Debt is not shown for `91fdcb0` and `7886fde` themselves: it is 180 min on 2026-11-01 (`2025c20`, before #301) and 60 min on 2026-11-02 (`2d5d5ed`). In both analyses it is the `S8786` findings alone, 20 min each, with 0 Maintainability issues, so it follows the Reliability issues: 9 × 20 = 180 min before, 3 × 20 = 60 min after.

**Why these three.** They come from the plan and conclusions above, which were written before the changes:

- **Reliability issues:** `S8786` is the rule with the most findings, and its Plan names a step for each of the 9: exclude 6, trim the regex in 2 files, mark 1 as a false positive.
- **Duplications:** the conclusions place most duplicated lines in generated code, so the number said little about the code the team writes.
- **Technical Debt:** the Overall Metrics give 3 h, and the issues behind it are the `S8786` findings, so it shows in time how much of the Plan for that rule is done.

**What changed the numbers.** The analysis of `67cd776`, the merge of #301 alone, separates the two pull requests. It already shows 3 Reliability issues, 124 duplicated lines and 21,047 lines of code, with Security issues still at 6. The analysis of `7886fde` adds the code fix from #300: Security issues drop to 0, and the new install steps in `ci.yml` add 3 lines of code.

The improvement in Reliability issues, Duplications and Technical Debt is therefore a change in measurement, not in code. The 6 `S8786` findings are still in `src/mcp/src/index.ts`, although SonarCloud lists them as Fixed because the file is no longer analyzed.

The 124 duplicated lines in `app/` were not in the 2026-10-26 analysis: duplicated lines rose from 272 to 396 with the merge of PR #339 (`91fdcb0`).

**What is left to improve.**

- **Reliability issues:** 3 `S8786` findings, in [src/infra/auth/argon2-password-hasher.ts](../../src/infra/auth/argon2-password-hasher.ts), [app/src/app/events/[id]/index.tsx](../../app/src/app/events/[id]/index.tsx) and [app/src/components/ui/tab-bar-shape.ts](../../app/src/components/ui/tab-bar-shape.ts).
- **Duplications:** 124 lines, in [app/src/app/profile-edit.tsx](../../app/src/app/profile-edit.tsx) and [app/src/app/profile-setup.tsx](../../app/src/app/profile-setup.tsx) (34 each), and [app/src/hooks/use-categories.ts](../../app/src/hooks/use-categories.ts) and [app/src/hooks/use-interests.ts](../../app/src/hooks/use-interests.ts) (28 each).
- **Technical Debt:** 60 min, the 3 `S8786` findings above.

## Security Rating

| Metric | Before (`91fdcb0`) | After (`7886fde`) |
|---|---|---|
| Security issues | 6 | 0 |
| Security rating | C | A |

**Why it was C.** The [SonarQube Cloud rating grid](https://docs.sonarsource.com/sonarqube-cloud/managing-your-projects/metric-definitions) gives A for 0 vulnerabilities and C for at least one major vulnerability. All 6 issues were major vulnerabilities in `ci.yml`, shown on the dashboard with Medium impact.

The count fell from 7 to 6 on 2026-10-31, without changing the rating. `S2068` was not marked Accepted or Safe as planned above: SonarCloud closed it as Fixed because #325 deleted `src/scripts/seed-dev-accounts.ts`.

**Why it is A now.** #300 closed all 6 by changing `ci.yml`: `npm ci --ignore-scripts`, and `npx --no-install` instead of `npx`. With 0 vulnerabilities the grid gives A. Unlike the exclusion in #301, this is a change in the code.

The Reliability rating stayed A with 9 Reliability issues because its grid counts only bugs, and there are none.

**Link to the [static analysis](../code-quality/static-analysis.md) (Lab 5).** The manual review covered hand-written server code, and its scope left out infrastructure, so it never looked at the CI configuration. The dependency audit does not cover this risk either. `npm audit` finds known vulnerable versions, while `--ignore-scripts` limits what a compromised package can do during install, even one with no advisory yet. The two complement each other.

**Link to the [threat model](../architecture/threat-model.md) (Lab 3).** It had no threat for the CI pipeline, because it analyzes the deployment. These findings add one: TM-16, a compromised package that runs install scripts on the self-hosted runner, with its remaining risk.

## Screenshots

**Before** (`91fdcb0`):

![Security snapshot: rating C, 6 Security issues](images/before-overview-security.png)

![Reliability and Maintainability snapshots: 9 Reliability issues](images/before-overview-reliability-maintainability.png)

![Open issues, part 1](images/before-issues-1.png)

![Open issues, part 2](images/before-issues-2.png)

![Lines of code and duplications by folder](images/before-code-root.png)

![src folder: src/mcp holds 965 lines of code and 6 Reliability issues](images/before-code-src.png)

![docs/testing/coverage: 84.9 % duplications](images/before-code-docs-testing.png)

**After** (the analysis of `7886fde`, 2026-11-01, 5:01 PM):

![Activity: 0 Security issues](images/after-activity-security.png)

![Activity: 124 duplicated lines, 21,050 lines of code, 3 Reliability issues](images/after-activity-loc-duplication-reliability.png)

**Later analysis** (`26f0127`, 23,157 lines of code). These two include the later merges, so their numbers are not the "after" values; they show that `src/mcp/` and `docs/testing/coverage/` are gone from the analysis:

![Lines of code and duplications by folder, later analysis](images/after-code-root.png)

![src folder without src/mcp, later analysis](images/after-code-src.png)

## Refactorings

Four refactorings, one per team member. Line numbers refer to the state before them, branch `feature/293-pre-refactor` (commit `eaaba80`).

### 1. Remove the duplicated event lookup in `EventsService`

[#294](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/294), Vladyslav Redchuk, pull request [#296](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/296).

- **Smell:** Duplicated Code. `getOwned` in `src/core/catalog/services/events.service.ts` (lines 75–81) repeated the lookup of `getById` (lines 35–41) and its `NOT_FOUND` error, word for word.
- **Technique:** Replace Inline Code with Function Call: `getOwned` calls `getById` and adds only the owner check.
- **What stayed the same:** a missing event and another organization's event both answer `NOT_FOUND` with "Event not found" (`404` on `PUT /events/{id}` and `POST /events/{id}/cancel`).
- **What changed in the structure:** the lookup and the missing-event error exist once; `getOwned` holds only the rule that is its own.
- **Tests:** `tests/unit/events.service.test.ts`: "answers NOT_FOUND to an unknown event" (`EventsService.getById`), "tells another organization the event does not exist, before checking anything else" (`EventsService.update`), "tells another organization the event does not exist" (`EventsService.cancel`); `tests/e2e/api.e2e.test.ts`, `PUT /api/v1/events/{id}`: "answers 404 to an organization that did not post the event", "answers 404 to a regular user, like for a missing event".
- **Review:** behaviour unchanged, named tests pass. No test edits or cancels an event id that does not exist; since the change that path goes through `getById`, so its `getById` test covers it.

### 2. Share one age helper for the under-18 check

[#304](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/304), Daryna Halytska, pull request [#295](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/295).

- **Smell:** Duplicated Code with two different algorithms for one rule (SAFE-001): `isAtLeast` in `src/core/identity/services/auth.service.ts` (lines 281–285) compared the 18th-birthday string with today's Kyiv date, and `ageOn` in `src/core/profiles/services/profiles.service.ts` (lines 106–112) counted whole years. A change to the age rule had to be made in both, and the two could drift apart.
- **Technique:** Move Function (`ageOn` to `src/core/common/age.ts`) and Substitute Algorithm (`completeRegistration` checks `ageOn(kyivDate(), dateOfBirth) < MINIMUM_AGE`; `isAtLeast` is removed).
- **What stayed the same:** the age changes at midnight in Kyiv, a 29 February birthday counts from 1 March, `UNDERAGE` keeps its code and message, and the profile shows the same age.
- **What changed in the structure:** one age function in `core/common`, used by the identity and profiles modules.
- **Tests:** `tests/unit/auth.service.test.ts`, `AuthService.completeRegistration`: the six SAFE-001 cases, among them "accepts an 18th birthday that has begun in Kyiv but not yet in UTC", "refuses an 18th birthday an hour before Kyiv midnight" and "refuses a 29 February birthday on 28 February"; `tests/unit/profiles.service.test.ts`, `ageOn` (only its import path changed); `tests/e2e/api.e2e.test.ts`, `POST /api/v1/auth/complete-registration`: "activates someone who turns 18 today and signs them in", "refuses someone who turns 18 tomorrow with 422 and removes the registration".
- **Review:** behaviour unchanged, named tests pass. We also compared the old and the new check for every birth date from 2004 to 2011 against every day from 2024 to 2028, 29 February included: they agree on all 5.3 million pairs.

### 3. Raise Google linking errors only in `AuthService`

[#302](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/302), Viktoriia Baran, pull request [#297](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/297).

- **Smell:** Duplicated Code across layers. `GOOGLE_ACCOUNT_TAKEN` and `GOOGLE_ALREADY_LINKED`, with their messages, were built in `AuthService.linkGoogle` (`auth.service.ts`, lines 183 and 186) and again in `PrismaAccountsRepository.linkGoogle` (`src/infra/prisma/prisma-accounts.repository.ts`, lines 93 and 96), so `infra` imported `DomainError` and decided business errors.
- **Technique:** Extract Function (`googleAccountTaken()` and `googleAlreadyLinked()` in `auth.service.ts`) and Change Function Declaration: the repository's `linkGoogle` no longer throws but returns a `GoogleLinkResult` (`linked`, `subject-taken` or `account-has-google`) saying which unique index refused the row, and `AuthService` turns it into the error.
- **What stayed the same:** both error codes, their messages and the `409`, also when two requests pass the checks at the same time and the unique index stops the second.
- **What changed in the structure:** each error is built once, in `core`; `infra` reports what the database did and no longer imports `DomainError`.
- **Tests:** `tests/unit/auth.service.test.ts`, `AuthService.linkGoogle`: "refuses a Google account another account linked", "refuses a second Google account", and two added with the change for the path the repository used to handle, "refuses a Google account another account linked at the same time" and "refuses a second Google account linked at the same time"; `tests/e2e/api.e2e.test.ts`, `PUT /api/v1/me/google`: "refuses a Google account another account linked with 409", "refuses a second Google account with 409".
- **Review:** behaviour unchanged, named tests passed on the pull request. `PUT /me/google` and its e2e tests were removed later, when Google sign-up replaced linking a Google account; the unit tests above still pass.

### 4. Replace hand-written time arithmetic with shared constants

[#306](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/306), Oleh Moshenskyi, pull request [#320](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/320).

- **Smell:** Magic Numbers and duplicated constants. `DAY_MS` was defined twice (`auth.service.ts` line 26, `src/infra/providers/concert-ua-sample-feed.ts` line 5), and minutes, hours and days were multiplied out by hand: `auth.service.ts` lines 20, 23 and 24, `sessions.service.ts` lines 12–13, `sign-in-lockout.ts` lines 5–6, `src/infra/messaging/telegram-gateway-sender.ts` line 9, `src/api/app.module.ts` line 19 and `src/core/common/kyiv-time.ts` line 23 (`60_000`).
- **Technique:** Replace Magic Number with Symbolic Constant: `src/core/common/durations.ts` (`SECOND_MS`, `MINUTE_MS`, `HOUR_MS`, `DAY_MS`, `MINUTE_SECONDS`, `HOUR_SECONDS`).
- **What stayed the same:** every duration: the 15-minute lockout window and lock, the 10-minute code lifetime, one code a minute and five a day, the 15-minute registration token, the 60-minute access token, the 30-day refresh token, the 10-minute Telegram TTL and the one-minute rate limit window.
- **What changed in the structure:** the local constants keep their names and are written in terms of the shared ones, e.g. `LOCK_MS = 15 * MINUTE_MS`; `DAY_MS` exists once. The network timeouts (`3000` and `10_000` ms) stay as they are: they are single values, not arithmetic.
- **Tests:** the tests were not changed, and they write their expected durations by hand, so they check the values independently of the new constants: `tests/unit/sign-in-lockout.test.ts`, "afterSignIn, state transitions" (T4, T5 and T7–T10 at the 15-minute edges); `tests/unit/sessions.service.test.ts`, "stores the hash of a new secret for 30 days and returns it with an access token of the session"; `tests/unit/auth.service.test.ts`, "stores the code hashed with a 10-minute lifetime before sending it, then saves the channel" (also checks the one-minute and 24-hour limits), "rejects a code at the very moment it expires", "creates a pending account and returns a 15-minute registration token"; `tests/unit/telegram-gateway-sender.test.ts`, "sends our code with the code lifetime as TTL and returns the request id". All 448 unit and 173 e2e tests passed on the branch.

## Regression Testing

The unit and e2e tests were run before and after the refactorings: on `feature/293-pre-refactor` (commit `eaaba80`) and on `main` after PRs #295, #296 and #297 (commit `bf84a4a`).

| Suite | Before (`feature/293-pre-refactor`) | After (`main`) |
|---|---|---|
| Unit (`npm run test:unit`) | 343 run, 343 passed, 0 failed | 345 run, 345 passed, 0 failed |
| E2E (`npm run test:e2e`) | 173 run, 173 passed, 0 failed | 173 run, 173 passed, 0 failed |
| CI | [run 40282299762](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/actions/runs/40282299762) ✅ | [run 40667353219](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/actions/runs/40667353219) ✅ |

**Result.** No regressions: every test that passed before passes after. The two extra unit tests were added in #297 together with the change to Google linking, in [tests/unit/auth.service.test.ts](../../tests/unit/auth.service.test.ts): *refuses a Google account another account linked at the same time* and *refuses a second Google account linked at the same time*. The only other test change is an import of `ageOn` from its new module in `profiles.service.test.ts`.

## AI Use

All four refactorings were done with Claude Code, and each author reviewed the result before the pull request. The details below come from the authors.

### Remove the duplicated event lookup in `EventsService` ([#294](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/294), Vladyslav Redchuk)

- **What the agent was given:** the smell (`getOwned` repeats the lookup and the `NOT_FOUND` error of `getById`), the technique (Replace Inline Code with Function Call), and what must not change: a missing event and another organization's event both answer `NOT_FOUND` with "Event not found"; another organization is refused before anything else is checked (verification, references); the repository is queried once, as before; test assertions do not change.
- **What it proposed:** in `getOwned`, a call to `getById` in place of `eventsRepository.findById(id)` and the `!event ||` check, keeping only the owner check. One file, two lines, no test changes.
- **What was rejected or changed:** nothing. `getById` throws the same `DomainError('NOT_FOUND', 'Event not found')` that `getOwned` threw, so a missing event gets the same answer as before.
- **How it was checked:** review of the diff; the three unit tests and the e2e test named in the Refactorings section, locally and in CI on PR #296; SonarCloud on PR #296: Quality Gate passed, 0 new issues, 0 Security Hotspots, 0.0 % duplication on new code.

### Raise Google linking errors only in `AuthService` ([#302](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/302), Viktoriia Baran)

- **What the agent was given:** SonarCloud showed no maintainability issues, so the agent was first asked to find maintainability problems in the code itself. It listed 12 candidates, and the duplicated Google linking errors were chosen. It was then asked to explain where the duplication was and why it happened, find a clean solution, check which tests would show that nothing broke, and fix it. The invariants were set by the agent, not given to it: error codes, HTTP statuses and messages stay the same.
- **What it proposed:** first, Extract Function: `googleAccountTaken()` and `googleAlreadyLinked()`, shared by the service and the repository. Its first version put them in `core/identity/services/`, which ESLint refused, because `infra` may not import `core` services; it then moved them into the `accounts.repository.ts` port.
- **What was rejected or changed:** that version, because the repository, the data layer, still decided which business error to raise; the factories removed only the copied text. The agent then offered two options: the repository returns a result (`linked`, `subject-taken` or `account-has-google`) and only `AuthService` builds the errors, or the repository throws a message-free error class defined in `core`. The first was chosen: the repository now reports only a storage fact, which unique index was hit, and the decision and the message live only in the service.
- **How it was checked:** the agent showed the full diff before the commit; `typecheck`, `lint` (0 errors) and `format:check` pass; unit tests 345/345, including the two new tests for two linking requests at the same time; e2e 172/173 locally, with all Google tests passing, including the two concurrent ones that go through the changed repository code ("link one Google account to only one of two accounts asking at once", "link only one of two Google accounts one account sends at once"). SonarCloud did not flag this smell, so its metrics do not change from this refactoring.

### Share one age helper for the under-18 check ([#304](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/304), Daryna Halytska)

- **What the agent was given:** the smell (the SAFE-001 age computed twice, by two different algorithms, `isAtLeast` in `auth.service.ts` and `ageOn` in `profiles.service.ts`), the techniques (Move Function into `src/core/common/age.ts`, Substitute Algorithm for `isAtLeast`), and what must not change: who is refused with `UNDERAGE`, its code and message; the age in the profile; the age changing at midnight in Kyiv; a 29 February birthday counting from 1 March; test assertions (only the import path may change).
- **What it proposed:** `src/core/common/age.ts` with `ageOn` moved unchanged; in `auth.service.ts`, `ageOn(kyivDate(), dateOfBirth) < MINIMUM_AGE` in place of `!isAtLeast(MINIMUM_AGE, dateOfBirth, new Date())`, and `isAtLeast` removed; in `profiles.service.ts` and the test file, an import in place of the local copy. Four files.
- **What was rejected or changed:** nothing. The author checked that the two implementations could differ only for a date not in `YYYY-MM-DD` form, and the API accepts a date of birth only through the `CalendarDate` schema, so such a date never reaches the function.
- **How it was checked:** review of the diff (four files, only the import changed in the tests, `MINIMUM_AGE` kept); unit tests 343/343 before and after, among them the SAFE-001 boundary tests (18 today, tomorrow, the Kyiv midnight) and the `ageOn` tests including 29 February; `typecheck` and `format:check` pass, `lint` shows 0 errors and no warnings in the changed files; e2e tests passed in CI on PR #295; SonarCloud on PR #295: Quality Gate passed, 0 new issues, 0 Security Hotspots, 0.0 % duplication on new code.

### Replace hand-written time arithmetic with shared constants ([#306](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/306), Oleh Moshenskyi)

- **What the agent was given:** the issue: the smell (`DAY_MS` defined twice, `* 60 * 1000` repeated in `auth.service.ts`, `sessions.service.ts` and `sign-in-lockout.ts`), the technique (Replace Magic Number with Constant), and what must not change (every duration; the `sign-in-lockout`, `sessions.service` and `auth.service` unit tests pass).
- **What it proposed:** `src/core/common/durations.ts`, used in the three named files and in the four other places with the same arithmetic (`concert-ua-sample-feed.ts`, `telegram-gateway-sender.ts`, `app.module.ts`, `kyiv-time.ts`). It left the tests unchanged on purpose, so that they keep checking the values on their own, and left the single-value network timeouts as they are.
- **What was rejected or changed:** nothing; the merged diff of PR #320 is the agent's proposal.
- **How it was checked:** review of the diff line by line; `typecheck` and `lint` (0 errors); all unit tests (448) and e2e tests (173) pass; SonarCloud on PR #320: 28 new lines, no new duplicated lines and no new issues.

## Bonuses

### Quality Gate as a Required Check

`SonarCloud Code Analysis` is a required status check in the `main` ruleset, next to `CI passed`, so a pull request whose Quality Gate fails cannot be merged (#347). Before, only `CI passed` was required: a red Quality Gate showed in the pull request but did not block the merge.

Demo in [#349](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/349):

| Commit | Change | Quality Gate |
|---|---|---|
| `1d35705` | Compares a date with itself (`typescript:S1764`, a bug) | ❌ [Failed](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/runs/124932158826): Reliability C and Maintainability B on new code; merging blocked |
| `6d2b541` | Removes the bug | ✅ [Passed](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/runs/124934031520) |

### Characterize the API exception filter before refactoring it (#348)

[`ApiExceptionFilter`](../../src/api/common/api-exception.filter.ts) had no tests of its own: its branches were covered at 63 % and the mapping of Nest's `403` was not covered at all ([testing strategy](../testing/testing-strategy.md)). The change was made in two commits, and the tests do not change between them:

1. [`c23e612`](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/commit/c23e612): 46 characterization tests in [tests/unit/api-exception.filter.test.ts](../../tests/unit/api-exception.filter.test.ts), written against the existing code. They fix the status, the full body and what is logged for an `ApiException`, a `DomainError` with and without a field, every status of the table, `403`, statuses outside the table, errors and values that are not errors.
2. [`e1fc140`](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/commit/e1fc140) `[REFACTOR]`: the `403` → `404` mapping moves from a separate `if` into the `errorByStatus` table, with the reason for the rule (SEC-001, `api-design.md`, *No 403*) as a comment on the entry.

| Suite | Before (`c23e612`) | After (`e1fc140`) |
|---|---|---|
| Unit (`npm run test:unit`) | 602 run, 602 passed, 0 failed | 602 run, 602 passed, 0 failed |
| E2E (`npm run test:e2e`) | 175 run, 175 passed, 0 failed | 175 run, 175 passed, 0 failed |

The 602 unit tests include the 46 new ones.

**Technique.** Fowler's [catalog](https://refactoring.com/catalog/) has no entry for moving a special case into a lookup table. The nearest is *Substitute Algorithm*: the body of `toApiException` goes from a conditional chain to a single table lookup, with the same results. *Inline Variable* removes `status`, which only served the `if` and the lookup.

**Behaviour fixed as it is, not corrected.** The tests record these as they are today:

- an `HttpException` with a status outside the table (405, 418, 422, 500, 503) is answered as `500 INTERNAL_ERROR` and logged;
- a `DomainError` with an empty field name has no `details`, because the empty string is falsy;
- the body passed to the adapter has a `details` key with no value when there are no details; it is dropped only when the body becomes JSON;
- an `ApiException` for `INTERNAL_ERROR` keeps its own message and is not logged;
- an object that only looks like an `Error` is logged as a value, not with a message and a stack.

## AI Usage Note

The Current Analysis section was drafted with Claude Code from the Web API answers of 2026-12-03, which Oleh Moshenskyi retrieved, and from the code of each finding; the fixes were checked by running the tests they touch.

The metrics were retrieved and this report was drafted with Claude Code; the team reviewed the findings against the SonarCloud dashboard and the code. The Regression Testing section was drafted with Claude Code from test runs that were performed and checked by hand (Daryna Halytska).

The Chosen Metrics and Security Rating sections were drafted with Claude Code from the SonarCloud Web API and the team's dashboard screenshots. Reviewed by Vlad-Re

The Refactorings and AI Use sections were drafted with Claude Code from the pull requests, their diffs and the authors' answers.
