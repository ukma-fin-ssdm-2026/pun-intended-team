# Nearby — Final Report

Team **Pun Intended**, Software Systems Design and Modeling, NaUKMA, autumn 2026. State of `main` on 3 December 2026, release [1.2.0](../CHANGELOG.md) and the changes after it.

## 1. Overview

Nearby is a mobile and web app for going to events and meeting people there. It collects the upcoming events of Kyiv for the next four weeks: concerts, exhibitions, plays, lectures and workshops. They are imported every night from ArtWizard and Karabas, and verified organizations publish their own. A user picks an event and asks for company. Nearby pairs people who picked the same event, by shared interests, the kind of company they want and their plans after the event. Contacts are revealed only when both accept. The event comes first, and the people second ([project description](../Project-Description.md)).

| Member | Role | GitHub |
|---|---|---|
| Viktoriya Baran | Repo Maintainer, Architecture, Backend and API Design Lead, Quality Lead, Testing Lead (Lab 6), Release Manager | [@viktoriyabaran](https://github.com/viktoriyabaran) |
| Daryna Halytska | Documentation Lead, Project Brief Lead, Data & Threat Modeler, Security Analyst, Testing Strategist, Test Planner, Test Engineer | [@DarynaHalytska](https://github.com/DarynaHalytska) |
| Oleh Moshenskyi | Issue Tracker Lead, Requirements and FR Lead, Requirements-Architecture Mapper, Quality Lead (API), Prototype Lead, Debugging Lead, Refactoring Lead | [@OLEGkn-coder](https://github.com/OLEGkn-coder) |
| Vladyslav Redchuk | CI Maintainer, Traceability and UML Lead, Integration Lead, Quality Lead (code), Review Manager, Code Analyst and Security | [@Vlad-Re](https://github.com/Vlad-Re) |

The full list of roles per lab is in the [team charter](../TeamCharter.md#2-roles-and-responsibilities).

## 2. Tech Stack

| Part | Technology |
|---|---|
| API | Node.js 26, TypeScript 6, NestJS 12, zod 4 (validation and the generated OpenAPI spec) |
| Database | PostgreSQL 18, Prisma 7; pg-boss for the job queue on the same database |
| Event import | A separate Node process with an adapter per provider: the ArtWizard API and the Karabas site |
| Client | Expo SDK 57, React Native 0.86, Expo Router, NativeWind; one codebase for iOS, Android and the web |
| Auth | Phone number and SMS code (TurboSMS), passwords hashed with argon2id, Google sign-in for linked accounts, JWT access tokens and refresh sessions |
| Notifications | An in-app inbox; pushes on Android through Expo Push |
| Tests | `node:test`, fast-check, MCR coverage, Jest with React Native Testing Library, k6 |
| CI/CD | GitHub Actions; Docker images in GHCR; staging on one Hetzner server behind Caddy |
| Quality | ESLint with eslint-plugin-security, Prettier, gitleaks, `npm audit`, SonarCloud |
| AI tools | Claude Code; an MCP server generated from the OpenAPI spec ([`src/mcp/`](../src/mcp/)) |

## 3. Documentation Hub

**Requirements**
- [Requirements](../docs/requirements/requirements.md): FRs, NFRs, assumptions and open questions
- [User stories](../docs/requirements/user-stories.md) and [use cases](../docs/requirements/use-cases.md)
- [Requirements traceability matrix](../docs/requirements/rtm.md), with the status of every FR
- [NFR verification table](../docs/requirements/nfr-verification.md): whether each NFR is met, with evidence and the measured value

**Architecture and design**
- [High-level design](../docs/architecture/high-level-design.md) and [traceability matrix](../docs/architecture/traceability-matrix.md) (requirements to components)
- ADRs: [001](../docs/architecture/decisions/ADR-001.md) architecture style, [002](../docs/architecture/decisions/ADR-002.md), [003](../docs/architecture/decisions/ADR-003.md), [004](../docs/architecture/decisions/ADR-004.md) (superseded), [005](../docs/architecture/decisions/ADR-005.md) staging, [006](../docs/architecture/decisions/ADR-006.md) event import, [007](../docs/architecture/decisions/ADR-007.md) SMS registration
- [Data model](../docs/architecture/data-model.md) and [threat model](../docs/architecture/threat-model.md)
- Mechanisms: [authentication](../docs/architecture/mechanisms/authentication.md), [catalog access](../docs/architecture/mechanisms/catalog-access.md), [code structure](../docs/architecture/mechanisms/code-structure.md), [database access](../docs/architecture/mechanisms/database-access.md), [job queue](../docs/architecture/mechanisms/job-queue.md), [matching](../docs/architecture/mechanisms/matching.md), [notifications](../docs/architecture/mechanisms/notifications.md), [testing](../docs/architecture/mechanisms/testing.md)
- UML: [sources](../docs/architecture/uml/) and [rendered diagrams](../docs/architecture/uml/rendered/), such as the [component](../docs/architecture/uml/rendered/component-diagram.svg) and [deployment](../docs/architecture/uml/rendered/deployment-diagram.svg) diagrams
- Research: [event import sources](../docs/architecture/research/event-import-sources.md)

**API**
- [API design](../docs/api/api-design.md): resources, status codes and errors
- [OpenAPI spec](../docs/api/openapi-generated.yaml), generated from the controllers, and its [HTML page](../docs/api/index.html)
- [Quality attributes](../docs/api/quality-attributes.md) of the API

**Code quality**
- [Static analysis](../docs/code-quality/static-analysis.md), with the vulnerability the manual review found (SA-01: inherited object properties accepted as access tokens)
- [Review report](../docs/code-quality/review-report.md) and [our response](../docs/code-quality/review-response.md)
- [SonarCloud report](../docs/refactoring/sonarcloud-report.md), before and after the refactoring
- [Progress of the prototype](../docs/code-quality/progress.md)

**Testing**
- [Testing strategy](../docs/testing/testing-strategy.md): layers, counts, coverage and the CI gate
- [Test plan](../docs/validation/test-plan.md), with the k6 run, and the [review log](../docs/validation/review-log.md)
- [Debugging log](../docs/testing/debugging-log.md)

**Reliability**
- [Scavenger hunt](../docs/reliability/scavenger-hunt.md) and [reliability report](../docs/reliability/reliability-report.md)

**CI/CD and DORA**
- [`ci.yml`](../.github/workflows/ci.yml), the [DORA summary](../docs/ci-cd/dora-summary.md), the [raw metrics](../docs/ci-cd/metrics-raw.md) and the [evidence](../docs/ci-cd/evidence/)

**Operations**
- [Staging](../docs/operations/staging.md): services, deploy, backups and restore
- [External services](../docs/operations/external-services.md)

## 4. Key Features

Built end to end (API, app and tests); the FR status comes from the [RTM](../docs/requirements/rtm.md):

- **Accounts:** registration by phone number with an SMS code and an age check, sign-in by password or with a linked Google account, password reset and sign-out (FR-001, FR-005, SAFE-001).
- **Profiles:** setup in steps, editing, photo and cover, interests and contacts, and a draft kept while the profile is in progress (FR-002, FR-004).
- **Catalog:** events for guests and users, filters by category and date, the event page, and a map with a pin per venue (FR-006, FR-012, FR-013).
- **Event import:** ArtWizard and Karabas every night; records that cannot be mapped are skipped, and a failed run leaves the catalog as it was with «Оновлено …» (FR-008, FR-014, FR-015).
- **Organizations:** a request with verification by an administrator, then events and venues of their own, with editing and cancelling; applicants are told of a change (FR-009 to FR-011).
- **Matching:** asking for company at an event, an instant match or scheduled rounds, proposals that both answer, contacts after two acceptances with a safety notice, withdrawing, and matching after the last round (FR-016 to FR-019, FR-031, FR-032).
- **Listings:** posting and browsing "looking for company" listings (FR-021, FR-022).
- **Moderation and administration:** reports on users and listings grouped into cases, bans and removed listings, categories, statistics, organization requests, a backups page and an audit log (FR-025 to FR-030, SEC-004).
- **Notifications:** an inbox and Android pushes for a received report, an event change and no match found.
- **Compatibility:** a notice in browsers too old for the app and on outdated builds (FR-033).

Partial or deferred:

| FR | Status | What is missing | Issue |
|---|---|---|---|
| FR-003 | Partial | A verified organization whose account also has a personal profile can still ask for a match | [#565](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/565) |
| FR-007 | Partial | Filter by location (districts are mock data) | [#494](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/494) |
| FR-020 | Partial | Expiring a proposal, and the exclusion an expired one causes | [#559](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/559) |
| FR-023 | Deferred | Notifications about a new match | [#560](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/560) |
| FR-024 | Deferred | A reminder 3 hours before an event | [#506](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/506) |

## 5. Deployment and Access

- **Staging:** the web app at [nearbystaging.app](https://nearbystaging.app) and the API at [api.nearbystaging.app](https://api.nearbystaging.app/health), built from the `staging` branch by CI. Services, deploys, nightly backups and the restore steps are in [staging](../docs/operations/staging.md).
- **Locally:** the API with Docker PostgreSQL, as in the [README](../README.md) ("Running the API" and [Local database](../README.md#local-database)); the client as in the [app README](../app/README.md#getting-started), on the web, in Expo Go or as a development build on a phone.
- **Releases:** versions 1.0.0, 1.1.0, 1.1.1 and 1.2.0 are tagged `v1.0.0` to `v1.2.0`, and the [Releases page](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/releases) carries their notes from [`CHANGELOG.md`](../CHANGELOG.md), with v1.2.0 as the latest. The changes since 1.2.0 are under Unreleased in the changelog.

## 6. Project Statistics

| Measure | Value | Source |
|---|---|---|
| Functional requirements | 33: 28 done, 3 partial, 2 deferred | [RTM](../docs/requirements/rtm.md) |
| NFRs met in full | See the table; the not measured ones say so | [NFR verification](../docs/requirements/nfr-verification.md) |
| Tests | 1723 unit, 442 integration, 35 reliability, 319 app; all pass (3 Dec 2026) | [Testing strategy](../docs/testing/testing-strategy.md) |
| Coverage, all tests | 98.81% of statements, 93.48% of branches; CI gate at 90% of lines and 80% of branches | [Coverage](../docs/testing/testing-strategy.md#coverage) |
| API | 85 operations | [OpenAPI spec](../docs/api/openapi-generated.yaml) |
| SonarCloud, Lab 8 | Security rating C → A (6 → 0 security issues); Reliability issues 9 → 3; duplicated lines 1.3% → 0.5%; technical debt 180 → 60 min | [SonarCloud report](../docs/refactoring/sonarcloud-report.md) |
| SonarCloud, 3 Dec 2026 | Quality Gate passed; 0 bugs, 0 vulnerabilities and 0 hotspots (Reliability A, Security A); 14 code smells, 183 min of debt; 0.1% duplicated lines over 99,319 lines of code | [SonarCloud report](../docs/refactoring/sonarcloud-report.md) |
| DORA, 20.10–09.11.2026 | 27 deployments a week; lead time median 5 h 23 min (mean 30 h 10 min); change fail rate 6.9%; recovery median 1 h 11 min | [DORA summary](../docs/ci-cd/dora-summary.md) |
| Merged pull requests | 191 on `main`: 181 by the four members, 9 from Dependabot, 1 more ([#243](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/243), self-hosted runners) | `git log` of `main` |

## 7. Contributions

Each member reviewed the others' pull requests; the lists below name the main areas and a few pull requests for each.

**Viktoriya Baran** — the backend core and its security. Built authentication with JWT tokens and the sign-in lockout ([#171](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/171), [#225](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/225), [#256](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/256)), then SMS registration ([#551](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/551)) and the audit log ([#552](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/552)). Also built matching, from applications to rounds and latecomers ([#412](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/412), [#470](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/470), [#535](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/535)), and staging with its image publishing ([#330](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/330), [#459](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/459)). Ran the releases ([#334](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/334), [#481](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/481)) and wrote the unit test suite of Lab 6 ([#214](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/214)).

**Daryna Halytska** — the Expo client and the event import. Started the client and its UI kit from the Figma design ([#159](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/159), [#247](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/247)) and imported real events from ArtWizard and Karabas ([#373](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/373), [#419](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/419), [#436](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/436)). Handled event changes in matching ([#517](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/517)). Wrote the testing strategy, the test plan table and the k6 test ([#216](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/216), [#265](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/265), [#268](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/268)), and the reliability report ([#413](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/413)). Kept the README and its links up to date ([#530](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/530)).

**Oleh Moshenskyi** — requirements, the API's first modules and quality checks. Owned the FRs and the requirements-to-components mapping, the profiles API ([#162](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/162)) and the first event import with its separate process ([#258](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/258), [#356](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/356)). Built listing reports, organization verification and the real map ([#402](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/402), [#403](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/403), [#404](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/404)), and the reliability tests and their CI jobs ([#405](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/405), [#406](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/406), [#466](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/466)). Led the debugging challenge, the review log and the Lab 8 refactorings ([#232](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/232), [#284](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/284), [#355](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/355)). In the final week: the rate limits, the RTM status and the NFR verification table.

**Vladyslav Redchuk** — the database and the pipeline. Set up PostgreSQL and the Prisma schema, the database constraints, roles and grants ([#180](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/180), [#219](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/219), [#275](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/275)). Moved the stubs to PostgreSQL and built the catalog API ([#361](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/361), [#362](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/362)), the job queue ([#391](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/391)) and push delivery ([#478](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/478)). In CI: the tests, the coverage gate and gitleaks ([#229](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/229), [#237](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/237), [#172](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/172)). Ran SonarCloud and fixed its findings ([#340](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/340), [#350](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/350)), and reviewed an AI-generated pull request for Lab 7 ([#288](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/pull/288)).

## 8. How the Team Used AI

The team used Claude Code for most of the code and documentation, under the rules in [`TeamCharter.md` §9](../TeamCharter.md#9-use-of-ai) and the conduct rules of [§8](../TeamCharter.md#8-ethical-and-professional-conduct):

- **Disclosure:** every file with AI-generated content has an AI Usage note saying what was generated and how it was checked, and commits carry a co-author line.
- **Verification:** generated code goes through tests and review before merging. CI blocks a merge on lint, types, formatting, unit tests, the app's tests and `npm audit`, and SonarCloud's quality gate is a required check.
- **Where AI helped most:** writing tests first and turning requirements into tests ([test plan, `match` as a specification](../docs/validation/test-plan.md#tests-as-a-specification-for-an-agent-match)), large refactorings with the tests as a safety net ([SonarCloud report, AI Use](../docs/refactoring/sonarcloud-report.md#ai-use)), and keeping the docs in step with the code.
- **Where it needed checking:** the security analyzer's warnings were sorted by hand into real findings and false positives ([static analysis](../docs/code-quality/static-analysis.md#security-analyzer-eslint-plugin-security)). The [review log](../docs/validation/review-log.md#review-of-ai-generated-code) reviews an AI-generated pull request with the course checklist. Numbers in the docs, such as test counts and coverage, were checked against real runs, not taken from the model.
- **Tools for agents:** the MCP server generated from the OpenAPI spec lets an agent use the API with the same validation as the app ([`src/mcp/`](../src/mcp/)).

## 9. Next Steps

- Finish the partial and deferred FRs: match notifications ([#560](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/560)), reminders ([#506](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/506)), proposal expiry ([#559](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/559)), the location filter ([#494](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/494)) and organizations in matching ([#565](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/565)).
- Replace the remaining mock data in the app ([#486](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/486)) and keep saved events on the account.
- Measure what is not measured yet: the load test on staging ([#484](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/484)), the catalog's first render ([#512](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/512)), a restore drill, an uptime monitor and a run on two instances ([#564](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/564)).
- Security: an ASVS Level 1 checklist, `npm audit` for the app in CI, and pushes on iOS ([#563](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/563)).

## AI Usage Note

Claude drafted this report from the repository: the docs linked above, the RTM and the NFR table, the `git log` of `main` and a local test and coverage run of 3 December 2026. Every member read it through before the deadline.
