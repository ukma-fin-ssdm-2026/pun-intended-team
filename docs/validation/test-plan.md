# Test Plan

## Scope

- **Event catalog:** browsing and filtering events, and posting, validating, editing and cancelling them (FR-006, FR-007, FR-009 to FR-011).
- **Listings:** creating and browsing listings (FR-021, FR-022).
- **Organization verification:** requesting organization status, sending it again after a rejection, and the administrator's decision (FR-003).
- **Moderation and statistics:** reporting a user or a listing, grouping the reports into cases, banning and what a ban ends, removing the listing or dismissing, and the administrator's statistics (FR-025 to FR-028, FR-030).
- **Categories:** the public list and the admin endpoints (FR-029).
- **Profile:** creating and editing the user's own profile (FR-002).
- **Interest overlap:** the score of shared interests between two users (FR-017).
- **Matching:** applications, pairing by score in a round, the pairing rules, proposals and their expiry, and the contact reveal (FR-016 to FR-020, FUNC-001, FUNC-002, SEC-001).
- **Match notifications:** a new proposal, a mutual match, a declined proposal and the reminder to respond (FR-023).
- **Registration and sign-in** (critical path): the verification code, the age check, password sign-in and its lockout, and sign-out (FR-001, FR-005, SAFE-001, SEC-005, SEC-007, SEC-008).
- **Event import:** taking a provider's events into the catalog, skipping records that cannot be mapped, keeping the last events when a run fails, and adding a provider behind one adapter (FR-008, FR-014, FR-015, FLEX-003).

**Out of scope:**

- **Code delivery from the messaging provider to the phone:** SEC-008 puts it outside our control, since it depends on the carrier; tests stop at the hand-over to the provider.
- **The live external services** (TurboSMS, Google): tests replace them with stubs and local fake servers and never call the real services.
- **The Expo client UI, beyond `app/tests/`:** the client's Jest tests cover single components and hooks; screens and navigation are not tested.
- **The live ArtWizard API and Karabas site:** CI never calls them and has no ArtWizard key. The adapter tests read real responses saved on 3 November 2026 in `tests/unit/fixtures/providers/`, and the e2e run of the import serves the same responses, and a saved Nominatim answer, from a local fixture server; a live run is done by hand (`npm run import:events`).
- **Editing another user's profile:** there is no such request. The profile endpoints are `/me/profile` only, and the account comes from the access token; TC-34 covers a request without one.
- **Keeping unsaved form values on the device** (INTC-003): client behaviour, part of the Expo client UI above.
- **A limit on reports per user:** not built yet, so there is nothing to test; one user can raise a case's report count by reporting again.

## Test Levels

On 5 December 2026 the unit level had 1998 API tests and 466 app tests, and the integration level 537 tests in `tests/e2e/` and 45 in `tests/reliability/` (the counts of `node --test` and Jest). The API has 102 operations.

| Level | Where |
|---|---|
| Unit | `tests/unit/`; the client's components and hooks in `app/tests/` (Jest) |
| Integration | `tests/e2e/`; `tests/reliability/` |
| System | staging, planned |
| Acceptance | deployed system, planned |

## Risks

| Risk | Why it matters | Tests |
|---|---|---|
| Dates are counted in UTC, not Kyiv time | Listings vanish or stay a day too long around midnight; ages are off by a day | TC-01, TC-02, TC-08 |
| An inactive category is offered to users | New listings land in a category the admins have retired | TC-05, TC-06 |
| The interest score is wrong | Poor matches | TC-09 |
| The catalog and listings are slow under load | Browsing is what most sessions do | TC-10 |
| A dependency with a known vulnerability ships | An attack we could have prevented | TC-11 |
| A round ignores the interest score | Users are paired with someone they share little with, although a better candidate was in the pool | TC-09, TC-13 |
| A user is paired twice in one round, or a pairing is one-sided | Two people expect the same partner; one of them is left without a match | TC-14 |
| Contacts are revealed before both users accept | A phone number reaches someone its owner never agreed to meet | TC-15 |
| A verification code or a password can be guessed | An attacker takes over an account or registers a number that is not theirs | TC-16, TC-17, TC-18, TC-19, TC-20 |
| A signed-out session keeps working | A lost or shared phone stays signed in until the token expires | TC-21, TC-22 |
| One bad provider record stops the import, or a second run duplicates events | The catalog loses every imported event, or shows the same concert twice | TC-24, TC-25, TC-26 |
| A failed import run empties the catalog | Users see no events while the provider is down | TC-28 |
| Someone under 18 completes registration | A minor gets an active account and can be matched with adults (SAFE-001) | TC-08, TC-30, TC-31 |
| An incomplete event is published, or an organization changes another's event | The catalog shows events with missing details, or an organization's event is rewritten by someone else | TC-43, TC-44, TC-45, TC-46, TC-47, TC-48 |
| A banned user keeps using the app, or a report case is resolved twice | Someone reported for dangerous behaviour can still meet people; or a dismissed case bans the user after all | TC-53, TC-54, TC-55, TC-58 |
| Repeated reports on one user scatter into several cases | The administrator does not see how often a user was reported (FR-026) | TC-52, TC-57, TC-62 |
| A profile change is lost, or a username is taken twice | The user sees old data after saving, or two people share one name | TC-32, TC-33, TC-34, TC-35 |

## Exit Criteria

Testing under this plan is complete when all of the following hold:

- Every row for a feature that is built is **done** and passes in CI: the `CI passed`, `E2E tests` and `Reliability tests` jobs are green on `main`.
- TC-10 passes on staging; on 7 December 2026 it failed at 500 sessions ([run](#executable-non-functional-test-tc-10-on-staging)).
- The coverage gate passes: at least 90% of lines and 80% of branches over all tests (`npm run test:coverage`, set in `mcr.config.mjs`).
- No critical defect is open.

## Test Cases

| № | Component/function | Level | Type | Expected result / acceptance criterion | Owner | Requirement | Status |
|---|---|---|---|---|---|---|---|
| TC-01 | `ListingsService.create` | Unit | Negative | A listing dated yesterday is rejected and nothing is stored | Viktoriia Baran | FR-021 | done |
| TC-02 | `POST /listings` | Integration | Negative | A listing with a past date is refused with `422` | Viktoriia Baran | FR-021 | done |
| TC-03 | `POST /listings`, then `GET /listings` | Integration | Positive | US-010 AC1: a listing posted by one user is on a page of `GET /listings` for another user, with its title and author | Vladyslav Redchuk | FR-021, FR-022 | done |
| TC-04 | `DELETE /listings/{id}`, then `GET /listings/{id}` | Integration | Negative | A listing its author removed is no longer returned: `GET /listings/{id}` answers `404` | Vladyslav Redchuk | FR-022 | done |
| TC-05 | `CategoriesService.listActive` | Unit | Negative | Inactive categories are left out of the list | Daryna Halytska | FR-029 | done |
| TC-06 | `GET /categories` | Integration | Negative | Inactive categories are left out of the public list | Viktoriia Baran | FR-029 | done |
| TC-07 | `POST /admin/categories` | Integration | Positive | An admin adds a category; it is saved as active and answered with `201` | Viktoriia Baran | FR-029 | done |
| TC-08 | `ageOn` | Unit | Positive | The birthday counts as a full year, and a 29 February birthday counts from 1 March | Viktoriia Baran | FR-002, SAFE-001 | done |
| TC-09 | `interestOverlap` | Unit | Positive | The score is shared interests over all distinct interests; identical lists score 1, disjoint lists 0 | Daryna Halytska | FR-017 | done |
| TC-10 | Catalog and listings under load (k6) | System | Positive | 500 concurrent sessions for 10 minutes on `GET /events` and `GET /listings`: p95 ≤ 1000 ms, p99 ≤ 2000 ms, max ≤ 5000 ms | Daryna Halytska | FR-006, FR-022, PERF-001 | failed |
| TC-11 | Dependency audit in CI | System | Negative | `npm audit --audit-level=high` finds zero High and zero Critical advisories in the API, `src/mcp/` and `tools/mcp-generator/` | Daryna Halytska | SEC-006 | done |
| TC-12 | `POST /me/profile` | Integration | Positive | A new profile is answered with `201` and `Location: /api/v1/me/profile`, with no interests and `isComplete: false` | Oleh Moshenskyi | FR-002 | done |
| TC-13 | Matching round over one event session | Integration | Positive | A new session gets its rounds at T-7d, T-3d, T-24h and T-6h; two applicants who score 0.7, too little for an instant match, wait in the pool, and the first round, run early, proposes them to each other | Viktoriia Baran | FR-017 | done |
| TC-14 | `match(pool, exclusions, seed)` | Unit | Negative | Property test over generated pools: zero pairings where A → B without B → A, and zero users in two pairings of one round | Vladyslav Redchuk | FR-017, FUNC-002 | done |
| TC-15 | Contact reveal | Integration | Negative | A contact request for a match with only one acceptance is answered with `404`, as if the match did not exist | Viktoriia Baran | FR-019, SEC-001 | done |
| TC-16 | `AuthService.verify` | Unit | Negative | After 3 failed attempts even the right code is refused with `INVALID_CODE` and is not marked used | Viktoriia Baran | FR-005, SEC-008 | done |
| TC-17 | `POST /auth/verify` | Integration | Negative | After 3 wrong codes the right code is refused with `422 INVALID_CODE` | Viktoriia Baran | FR-005, SEC-008 | done |
| TC-18 | `POST /auth/register` | Integration | Negative | A second request for the same number within a minute is answered with `202` like the first, and no second code is sent | Viktoriia Baran | FR-005, SEC-008 | done |
| TC-19 | `afterSignIn` | Unit | Negative | The 5th failed sign-in within 15 minutes locks the account for 15 minutes and clears the count | Viktoriia Baran | FR-001, SEC-007 | done |
| TC-20 | `POST /auth/sign-in` | Integration | Negative | After 5 wrong passwords the right password is refused with `401` and the same body as a wrong password | Viktoriia Baran | FR-001, SEC-007 | done |
| TC-21 | `SessionsService.end` | Unit | Positive | Sign-out revokes the session with the current time as its revocation time | Viktoriia Baran | FR-001, SEC-005 | done |
| TC-22 | `POST /auth/sign-out` | Integration | Negative | Sign-out answers `204`; then its access token gets `401` and its refresh token `401 INVALID_REFRESH_TOKEN`, while another session of the account still gets `200` | Viktoriia Baran | FR-001, SEC-005 | done |
| TC-23 | `POST /auth/complete-registration` | Integration | Positive | Someone who turns 18 today is activated with `200`, and the returned access token reads listings with `200` | Viktoriia Baran | FR-001, FR-005, SAFE-001 | done |
| TC-24 | `EventImportService.importFrom` | Unit | Negative | Of two records, one the adapter cannot map is reported in `skipped` with its id and reason, and the other is still created | Oleh Moshenskyi | FR-015 | done |
| TC-25 | `EventImportService.importFrom` | Unit | Positive | A record whose event was saved before with the same fields is counted as `unchanged`; nothing is created or updated | Oleh Moshenskyi | FR-008 | done |
| TC-26 | Import into the catalog (in-memory repositories) | Unit | Positive | After one run of the Karabas adapter on the saved concerts page, `EventsService.list` returns its events with `source: import`, no organization and the Karabas page as `sourceUrl`; a second run reports 0 created, 0 updated, 20 unchanged | Oleh Moshenskyi | FR-008, FR-015 | done |
| TC-27 | Second provider (FLEX-003) | Unit | Positive | A second adapter with its own id and record shape is imported and served by `EventsService.list`, with no change outside the adapter | Oleh Moshenskyi | FR-008, FLEX-003 | done |
| TC-28 | `EventImportService.importFrom` | Unit | Negative | When the provider's fetch fails, the run rejects and saves nothing, so the events of the last run stay in the catalog | Oleh Moshenskyi | FR-014, REL-003 | done |
| TC-29 | `npm run import:events`, then `GET /events` | Integration | Positive | Events imported by the import's own process are returned by `GET /events` next to organization events of the same day, with `source` `import` and `organization` | Oleh Moshenskyi | FR-008 | done |
| TC-30 | `AuthService.completeRegistration` | Unit | Negative | Someone who turns 18 tomorrow, someone an hour before Kyiv midnight on their 18th birthday, and someone born on 29 February on 28 February are refused with `UNDERAGE`; the pending account is deleted and no session is started | Viktoriia Baran | FR-001, SAFE-001 | done |
| TC-31 | `POST /auth/complete-registration` | Integration | Negative | Someone who turns 18 tomorrow is refused with `422 UNDERAGE` and gets no tokens; the registration is removed, so the same registration token then gets `404` | Viktoriia Baran | FR-001, SAFE-001 | done |
| TC-32 | `ProfilesService.update` | Unit | Negative | A username another account has is refused with `USERNAME_TAKEN` and nothing is saved; the owner's own username in another case is accepted; before the profile exists the answer is `NOT_FOUND` | Oleh Moshenskyi | FR-002 | done |
| TC-33 | `PATCH /me/profile` | Integration | Positive | Only the fields sent change, and a later `GET /me/profile` returns the new values while the fields not sent keep theirs | Oleh Moshenskyi | FR-002 | done |
| TC-34 | `PATCH /me/profile` | Integration | Negative | No token gets `401`; an unknown `communicationFormat` or an empty body gets `400`; another user's username gets `409 USERNAME_TAKEN`; an account without a profile gets `404` | Oleh Moshenskyi | FR-002 | done |
| TC-35 | `PUT /me/profile/interests` | Integration | Negative | A list with an unknown interest id is refused with `422 REFERENCE_NOT_FOUND`, and `GET /me/profile` still returns the interests from before | Oleh Moshenskyi | FR-002 | done |
| TC-36 | `match(pool, exclusions, seed)` | Unit | Positive | 10 runs with the same pool and seed return the same pairings; two seeds order tied candidates differently | Vladyslav Redchuk | FR-017, FUNC-001 | done |
| TC-37 | `match(pool, exclusions, seed)`, `MatchingService.matchOnApply` | Unit | Negative | `match` never pairs a user with themselves or an excluded pair, and a user with no candidate left stays in the pool unmatched; `matchOnApply` never proposes a banned account, a user the applicant reported or one they declined at this event. An expired pair is covered by TC-110 | Vladyslav Redchuk, Viktoriia Baran | FR-018, FR-020 | done |
| TC-38 | Contact reveal | Integration | Positive | After both users accept the match, each gets the other's contact details with `200` | Viktoriia Baran | FR-019 | done |
| TC-39 | Contact reveal | Integration | Negative | On a user's first match, a contact request before the safety notice is acknowledged returns no contact details, also when the API is called directly; after the acknowledgment the same request gets them | Viktoriia Baran | FR-032, SAFE-002 | done |
| TC-40 | Matching under concurrent requests | Integration | Negative | Overlapping match requests that all rank the same candidate first: exactly one of them gets that candidate | Viktoriia Baran | FR-017, FUNC-002 | done |
| TC-41 | `EventsService.list` | Unit | Positive | Without dates the catalog covers the Kyiv date of today to the end of the window; a start in the past and an end beyond the window are moved inside it; the category and venue filters are passed on unchanged | Viktoriia Baran | FR-006, FR-007 | done |
| TC-42 | `GET /events` | Integration | Positive | A guest token, issued without signing in, gets `200` with a page of events | Vladyslav Redchuk | FR-006 | done |
| TC-43 | `EventsService.create` | Unit | Negative | An organization that is not verified, an account that is not an organization, an inactive category, and an unknown venue or one of another organization are refused, and nothing is saved | Viktoriia Baran | FR-009 | done |
| TC-44 | `POST /events` | Integration | Positive | A verified organization publishes an event with `201` and `Location: /api/v1/events/{id}`; an organization that is not verified and a regular user get `422 ORGANIZATION_NOT_VERIFIED`, a guest `401` | Oleh Moshenskyi | FR-009 | done |
| TC-45 | `CreateEventBody` | Unit | Negative | A body without any one of title, description, category, venue, start or end is rejected with one issue pointing at that field | Viktoriia Baran | FR-010 | done |
| TC-46 | `POST /events` | Integration | Negative | A body without a title and a venue and with an invalid start gets `400` with one details entry per field; an event that ends before it starts gets `422 EVENT_ENDS_BEFORE_START` | Oleh Moshenskyi | FR-010 | done |
| TC-47 | `EventsService.update`, `EventsService.cancel` | Unit | Negative | Another organization is told the event does not exist; a cancelled event cannot be edited; cancelling a cancelled event returns it unchanged without saving | Viktoriia Baran | FR-011 | done |
| TC-48 | `PUT /events/{id}`, `POST /events/{id}/cancel` | Integration | Positive | The organization's own event is replaced with `200` and cancelled with status `cancelled`; another organization and a regular user get `404`; editing a cancelled event gets `422 EVENT_CANCELLED` | Oleh Moshenskyi | FR-011 | done |
| TC-49 | `ModerationService.report` | Unit | Negative | A username no profile has is refused with `REFERENCE_NOT_FOUND` and the caller's own with `CANNOT_REPORT_SELF`; nothing is stored | Viktoriia Baran | FR-025 | done |
| TC-50 | `POST /reports` | Integration | Positive | A report on another user's username, in other letter case, answers `204` and opens a case on that user | Viktoriia Baran | FR-025 | done |
| TC-51 | `POST /reports` | Integration | Negative | An unknown username gets `422 REFERENCE_NOT_FOUND`, the caller's own `422 CANNOT_REPORT_SELF`, a reason outside the list `400`, a guest token `401` | Viktoriia Baran | FR-025 | done |
| TC-52 | `GET /admin/report-cases`, `GET /admin/report-cases/{id}` | Integration | Positive | US-008 AC2: three reports on one user, two of them by one reporter, the second with a comment, make one open case with `reportCount: 3`, and the case lists all three with their reporters, oldest first | Viktoriia Baran | FR-026 | done |
| TC-53 | `POST /admin/report-cases/{id}/ban` | Integration | Positive | US-005 AC1: the case is resolved as `banned`; the reported user's access token gets `401`, their refresh token `401 INVALID_REFRESH_TOKEN` and a new Google sign-in `401 INVALID_CREDENTIALS`; the audit log has the ban with the administrator as actor | Viktoriia Baran | FR-027, SEC-004, SEC-005 | done |
| TC-54 | `ModerationService.ban` | Unit | Negative | A case dismissed in the meantime is refused with `CONFLICT`, no one is banned, and the refusal is logged; a reported administrator is refused with `CANNOT_BAN_ADMIN`, and a case about the calling administrator with `CANNOT_RESOLVE_OWN_CASE`, before the case is resolved | Viktoriia Baran | FR-027 | done |
| TC-55 | `POST /admin/report-cases/{id}/dismiss`, then `…/ban` | Integration | Negative | A dismissed case cannot be banned (`409`), the user stays signed in, and the next report on them opens a new case; the dismissal is logged (unit) | Viktoriia Baran | FR-026, FR-027 | done |
| TC-56 | `GET /admin/stats` | Integration | Positive | Active users, matches and open report cases equal the counts in the database, and upcoming events are counted; a user who is not an administrator gets `404` | Viktoriia Baran | FR-030, SEC-001 | done |
| TC-57 | `POST /reports`, two at once | Integration | Negative | Two first reports on one user sent at the same time make one case with `reportCount: 2`, not two cases | Viktoriia Baran | FR-026 | done |
| TC-58 | `POST /admin/report-cases/{id}/ban`, twice | Integration | Positive | A second ban on a case already resolved as banned answers `200` and applies the ban again, so a ban that failed halfway can be retried | Viktoriia Baran | FR-027 | done |
| TC-59 | `POST /reports` on a banned user | Integration | Negative | The report answers `204` like any other, but no case is opened | Viktoriia Baran | FR-025 | done |
| TC-60 | `ModerationService.report` | Unit | Positive | A filed report is logged with the reporter as actor and the reported account as target, without the comment | Viktoriia Baran | FR-025, SEC-004 | done |
| TC-61 | `GET /admin/report-cases?status=resolved` | Integration | Positive | Resolved cases are listed on request, a page at a time: with `limit=1` and two resolved cases, one item and `hasMore: true` | Viktoriia Baran | FR-026 | done |
| TC-62 | `POST /reports` while its case is resolved | Integration | Negative | A report sent while another connection holds an uncommitted resolution of the case waits for it, then goes into a new open case, not the resolved one | Viktoriia Baran | FR-026 | done |
| TC-63 | `backup-db.sh nightly` | Unit | Negative | With `pg_dump` failing, the night is tried 3 times, leaves no partial file, records only a reason code and turns the health check unhealthy; a copy `pg_restore` cannot read is not kept; the `.partial` of a killed run is removed, but not one in `manual/`; a good night afterwards makes the check pass | Viktoriia Baran | REL-004 | done |
| TC-64 | `BackupsService` | Unit | Positive | The backups are overdue when the last night failed or succeeded more than 26 hours ago, and `null` where none has run | Viktoriia Baran | REL-004 | done |
| TC-65 | `GET /admin/backups`, `GET /admin/stats` | Integration | Positive | After a good night and a failed one, both answer `overdue: true` with the good night's time; the nights are listed newest first with only time, result, attempts, duration, size and reason; a user who is not an administrator gets `404` | Viktoriia Baran | REL-004, SEC-001 | done |
| TC-66 | `useInterests` (client) | Unit | Negative | When the list of interests cannot be loaded, because the server is unreachable or answers `503`, the hook reports the failure, and a retry loads the list | Viktoriia Baran | FR-002 | done |
| TC-67 | `InterestPicker` (client) | Unit | Negative | After a failed load, "+ ще" turns into a retry, coral with the error mark, and pressing it loads the list again; while the list loads, "+ ще" is disabled | Viktoriia Baran | FR-002 | done |
| TC-68 | `FormScreen` (client) | Unit | Negative | The back button goes back through the history, and with no history, e.g. after a reload on the web, opens the screen's fallback instead of an action no navigator handles | Viktoriia Baran | FR-002 | done |
| TC-69 | `SessionsService.refresh` | Unit | Negative | The token a renewal replaced is accepted 0 s and 60 s after it and renews again; 60 s + 1 ms after it, a token two renewals old, or a banned account ends the session; a renewal that loses the race to a concurrent one gets `CONFLICT` and the session stays | Viktoriia Baran | SEC-005 | done |
| TC-70 | `POST /auth/refresh`, the answer lost | Integration | Positive | Sending the replaced refresh token again within 60 s gets new tokens that work; the token whose answer was lost then ends the session, as does the replaced token 61 s later | Viktoriia Baran | SEC-005 | done |
| TC-71 | Session renewal (client) | Unit | Negative | A refresh that got no answer is sent once more after 2 s, and one that got `409` once more at once, and its tokens are used; if neither try gets an answer, or a second `409` comes, the refresh token is kept and the next request tries again; another answered refresh, such as `503`, is not sent again | Viktoriia Baran | SEC-005 | done |
| TC-72 | `POST /auth/refresh`, 5 at once | Integration | Negative | One refresh token sent 5 times at the same time gets only `200` or `409`; the session is not ended, and exactly one of the returned refresh tokens is the one it stores | Viktoriia Baran | SEC-005 | done |
| TC-73 | `deploy-staging.sh`: migrations a version does not know | Unit | Negative | With a database migrated past a commit, the check lists exactly the migrations that commit lacks, and nothing for a commit that knows them all; a database that cannot be read fails the check | Viktoriia Baran | REL-001 | done |
| TC-74 | `HealthService.check` | Unit | Negative | The check is healthy while the database answers; a database that fails, or does not answer within 2 s, makes it unhealthy with `database: down`, and the cause is logged | Viktoriia Baran | REL-001 | done |
| TC-75 | `GET /health`, database unreachable | Integration | Negative | Fault injection (`tests/reliability/`): with a database that refuses the connection, or accepts it and never answers, the built API answers `503` `{ "status": "unhealthy", "checks": { "database": "down" } }` within 2 s, with the cause only in the log, and the Dockerfile's `HEALTHCHECK` command exits 1 | Viktoriia Baran | REL-001 | done |
| TC-76 | `PoliteHttpClient` retries | Unit | Negative | A server that keeps answering `503` gets exactly the allowed attempts, then the last answer is returned and logged as a failure; an unreachable one makes the call throw after its attempts and log it; each wait is a random part of the doubled backoff, never above `maxBackoffMs` | Viktoriia Baran | REL-003 | done |
| TC-77 | `GET /categories`, a database error that is not a timeout | Integration | Negative | Error handling (`tests/reliability/`): with a database that refuses the connection, the built API answers `500` `{ "error": { "code": "INTERNAL_ERROR", "message": "Something went wrong" } }` with the cause only in the log, and keeps answering the next requests | Oleh Moshenskyi | REL-001 | done |
| TC-78 | `fetchWithTimeout` (client) | Integration | Negative | Fault injection (`tests/reliability/`): against a fake API, a request that gets no answer is aborted after 15 s and not before, a body that stops in the middle is aborted after 15 s, and a dropped connection fails at once | Oleh Moshenskyi | REL-002 | done |
| TC-79 | `DATABASE_STATEMENT_TIMEOUT_MS` at startup | Integration | Negative | Boundary (`tests/reliability/`): the built API starts with an empty value and with `86400000` (one day), and stops with exit code 1 and a message naming the variable on `0`, `-1`, `abc`, `86400001` and `99999999999999999999` | Oleh Moshenskyi | REL-001 | done |
| TC-80 | `ModerationService.reportListing`, `.removeListing` | Unit | Negative | A report on someone else's active listing joins its case; an unknown, removed or own listing is refused and nothing is stored. Removal resolves the case as `removed` and removes the listing, again on a case already removed; a dismissed case, an account case and a case about the administrator's own listing are refused, and the refusals are audited | Oleh Moshenskyi | FR-028, SEC-004 | done |
| TC-81 | `POST /reports` with `listingId`, `POST /admin/report-cases/{id}/remove-listing` | Integration | Positive | US-006 AC1: three reports on one listing make one case that shows the listing and its author; removal answers `200` with `resolution: removed`, the listing leaves `GET /listings`, `GET /listings/{id}` answers `404`, and the report and the removal are in the audit log; a dismissed listing case leaves the listing | Oleh Moshenskyi | FR-026, FR-028, SEC-004 | done |
| TC-82 | `POST /reports` with `listingId`, `POST /admin/report-cases/{id}/ban`, `…/remove-listing` | Integration | Negative | The own listing gets `422 CANNOT_REPORT_SELF`, an unknown or removed one `422 REFERENCE_NOT_FOUND`, a body with both a username and a listing or with neither `400`; ban on a listing case and removal on a user case get `409` and are audited; a user who is not an administrator gets `404` | Oleh Moshenskyi | FR-028, SEC-001 | done |
| TC-83 | Report sheet (client) | Unit | Positive | From a post the sheet sends `{ listingId, reason }`, from a match `{ username, reason }` | Oleh Moshenskyi | FR-028 | done |
| TC-84 | `OrganizationsService.request`, `OrganizationReviewService.decide` | Unit | Negative | The first request is saved as pending and a rejected one sent again; a verified organization gets `CONFLICT`. A decision is recorded with the administrator and audited; the administrator's own request (`CANNOT_DECIDE_OWN_REQUEST`) and a request that is not pending (`CONFLICT`) are refused, decide nothing and are audited | Oleh Moshenskyi | FR-003, SEC-004 | done |
| TC-85 | `PUT`, `GET /me/organization`, `POST /admin/organizations/{accountId}/approve`, `…/reject` | Integration | Positive | A request is pending and cannot publish events (`422 ORGANIZATION_NOT_VERIFIED`); the admin list shows pending requests first; approval sets `verified` with `verified_by` and `verified_at`, and the organization publishes an event (`201`); a rejected request can be sent again and is pending; each decision is in the audit log | Oleh Moshenskyi | FR-003, FR-009, SEC-004 | done |
| TC-86 | `PUT /me/organization`, `POST /admin/organizations/{accountId}/approve`, `…/reject` | Integration | Negative | Deciding a request that is not pending, and a new request of a verified organization, get `409 CONFLICT`; the administrator's own request gets `409 CANNOT_DECIDE_OWN_REQUEST`; an unknown account `404`; an official link that is not `http` or `https` `400`; a user who is not an administrator `404`, a guest `401` | Oleh Moshenskyi | FR-003, SEC-001 | done |
| TC-87 | Organization settings, admin Організації page (client) | Unit | Positive | The settings screen shows the status and sends the request, again after a rejection, adding `https://` to a bare site; a verified organization gets no button. The admin page approves a pending request after the confirmation and offers no decision on a verified one | Oleh Moshenskyi | FR-003 | done |
| TC-88 | `sessionStart`, `sessionCutoff`, `EventSessionsService.open` | Unit | Negative | A single-day event has one session at its start, a multi-day event one per Kyiv day at its time of day, also across the clock change on 25 October; picked days open their sessions, soonest first and once each, and one day the event does not run on, or no day for a multi-day event, is `INVALID_SESSION_DAY` and opens none. The cutoff is an hour before a session starts, or 2 hours before a session of 3 hours or more ends; a cancelled event or session and a passed cutoff are refused and open no session | Viktoriia Baran | FR-016 | done |
| TC-89 | `ApplicationsService` | Unit | Negative | An incomplete profile is refused before a session is opened; a second application to the event while one is `in_pool`, `paused` or `paired` is `ALREADY_APPLIED`, a withdrawn one allows a new one; the application lists its days, its `cutoffAt` is the last day's and its `nextRoundAt` the soonest of T-7d, T-3d, T-24h and T-6h on any of them. Withdraw takes `in_pool`, `paused` and `paired`, changes nothing for `withdrawn`, and refuses other statuses and someone else's application | Viktoriia Baran | FR-016, FR-031 | done |
| TC-90 | `POST /events/{id}/applications`, `GET /me/applications`, `GET /applications/{id}`, `POST /applications/{id}/withdraw` | Integration | Positive | Applying to a single-day event answers `201` with `Location`, the answers, `nextRoundAt` and `cutoffAt`, and to picked days of a multi-day event at their time, soonest first; a long event that has started takes an application. The list shows the active applications, soonest session first; a withdrawn application leaves it, withdrawing again changes nothing, and the user can apply again | Viktoriia Baran | FR-016, FR-031 | done |
| TC-91 | `POST /events/{id}/applications`, `GET /applications/{id}`, `POST /applications/{id}/withdraw` | Integration | Negative | An incomplete profile or none gets `422 PROFILE_INCOMPLETE`; a cancelled event `422 EVENT_CANCELLED`; a short event within an hour of its start or started, and a long one ending within 2 hours, `422 APPLICATIONS_CLOSED`; a missing or wrong day, also next to a right one, `422 INVALID_SESSION_DAY` with nothing stored; an unknown event `404`; a second application to the event, also for another day, `409 ALREADY_APPLIED`, and of two sent at once only one is accepted; a day or plan given twice, or an unknown plan, `400`; someone else's application `404`; a guest `401` | Viktoriia Baran | FR-016, FR-031, SEC-001 | done |
| TC-92 | Applications store, `changeAnswers`, session days (client) | Unit | Positive | The store keeps the active applications soonest first and drops a withdrawn one; new answers withdraw the application and apply again for the same day, and send the old answers again when the new ones are refused; the client's session days and cutoff match the API's; `matchingPhase` tells a coming round, open mode and a passed cutoff; an event without an end shows only its start | Viktoriia Baran | FR-016, FR-031 | done |
| TC-93 | Map tab (client) | Unit | Positive | One pin per venue with its number of events; a pin opens the venue card and an event in it the event page; the search narrows the pins by event title or venue name; the next page is loaded while there is one; a failed load offers a retry; the map stays within Kyiv | Oleh Moshenskyi | FR-012, FR-013 | done |
| TC-94 | Map tab on Android, iOS and the web, by hand | System | Positive | US-007 AC1–AC3: with location allowed the map is centred on the user, without it the whole city with all pins; a pin opens the venue's events and an event opens its page; the filters narrow the pins; the map cannot be moved out of Kyiv | Oleh Moshenskyi | FR-012, FR-013 | planned |
| TC-95 | `pairScore`, `instantCandidate`, `roundTimes`, `proposalValidUntil`, `MatchingService` | Unit | Positive | The pair score weighs interests 0.7, with half credit for a shared heading, the kind of company 0.2 and the plans 0.1; dating pairs only with dating, and only users with a day in common. An instant match needs at least 0.8 and no better option for the candidate. A new session plans the rounds still to come; a proposal is valid for 24 h or until the next round on a shared day or the last shared day's cutoff, and its expiry is queued with it. Reading the pool, proposing and withdrawing take the event lock first | Viktoriia Baran | FR-017, FR-020, FUNC-002 | done |
| TC-96 | `GET /me/matches`, `GET /matches/{id}`, `POST /matches/{id}/accept`, `…/decline`, `POST /applications/{id}/withdraw` | Integration | Positive | A proposal shows the other user's public profile and answers without contacts; the first acceptance stays hidden from the other, and the second makes the match mutual. A decline returns both applications to the pool and keeps the pair apart at the event; withdrawing an application with a pending proposal cancels it and returns the other user to the pool | Viktoriia Baran | FR-019, FR-020, FR-031 | done |
| TC-97 | `POST /matches/{id}/accept`, `…/decline`, `GET /matches/{id}`, `POST /applications/{id}/withdraw`, `POST /events/{id}/applications` | Integration | Negative | Accepting a declined match and declining a mutual one get `409 CONFLICT`, as does withdrawing an application with a mutual match; a match the caller is not part of is `404`; two users one of whom reported the other, and a banned user, are never proposed | Viktoriia Baran | FR-019, FR-020, SEC-001 | done |
| TC-98 | Matches store, accept and decline (client) | Unit | Positive | The store keeps the matches soonest shared day first and drops a declined one; an answer puts in the match the API returned and has the applications loaded again, and a withdrawal has the matches loaded again | Viktoriia Baran | FR-019 | done |
| TC-99 | Profile drafts (client) | Unit | Positive | A value typed in profile setup, its contacts step or the editor is saved as a draft shortly after the change and at once when the form closes, read back when the form opens again, removed when the values match the saved ones, after a successful save and on sign-out; "Скинути" deletes it | Viktoriia Baran | FR-004 | done |
| TC-100 | Supported browsers and app versions (client) | Unit | Negative | A browser without `Array.prototype.at` gets the unsupported notice, and one with it loads; a build older than the API's minimum version gets the update screen, and one the API still serves, or one that cannot reach the API, loads as usual | Viktoriia Baran | FR-033 | done |
| TC-101 | `GET /api/v1/app-version` | Integration | Positive | Without a token, the API answers the oldest app version it still serves, from `MIN_APP_VERSION` | Viktoriia Baran | FR-033 | done |
| TC-102 | `AuthService`, `CategoriesService`, `MatchesService`, `AuditLogService` | Unit | Positive | Every sign-in, failed sign-in, password change and reset, category change and first contact reveal enqueues `audit.record` with actor, action, target, result and, for sign-ins and passwords, the IP address; `once` records a reveal only the first time; the retention deletes what is older than 90 days | Viktoriia Baran | FR-001, FR-019, FR-029 | done |
| TC-103 | `POST /auth/google`, `/admin/categories`, `GET /matches/{id}/contacts`, `moderation.retention` | Integration | Positive | Each action has a matching `audit_logs` record, with the address a trusted proxy forwarded; a second contact reveal adds none; the retention job deletes a 91-day-old record and keeps an 89-day-old one; no record holds a password, a token or contact details | Viktoriia Baran | FR-001, FR-019, FR-029 | done |
| TC-104 | Per-token limit on all endpoints | Integration | Negative | With the limit at 3, the fourth request of one guest within a minute, to any endpoint, gets `429 RATE_LIMITED` with `Retry-After`; an account keeps its count with a renewed access token, and another guest on the same address is served | Oleh Moshenskyi | SEC-007 | done |
| TC-105 | Per-IP backstop on all endpoints | Integration | Negative | With the backstop at 3, the fourth request from one address within a minute gets `429` whatever its token, and `/health` is still served past it | Oleh Moshenskyi | SEC-007, REL-001 | done |
| TC-106 | `failureMessage`, `failureSnackbar` (client) | Unit | Negative | A `429` says «Забагато запитів» and to try again in a minute; no connection and other failures keep their lines | Oleh Moshenskyi | SEC-007, INTC-004 | done |
| TC-111 | `IdentityRetentionService` | Unit | Positive | The retention job is scheduled daily; it deletes the sessions that ended before now and the codes sent more than 24 hours ago, so the codes the daily limit counts stay | Vlad Redchuk | SEC-005, SEC-008 | done |
| TC-112 | `identity.retention` | Integration | Positive | On the real database the job deletes an expired and a revoked session and a code sent 25 hours ago, and keeps an active session and a code sent 23 hours ago | Vlad Redchuk | SEC-005, SEC-008 | done |
| TC-107 | `MatchingService`, `MatchesService`, `respondSoonAt`, `NotificationsService` | Unit | Positive | A proposal tells both users in its transaction, and so does the second acceptance; a decline tells only the other user. The reminder to respond is planned 4 hours before `validUntil`, halfway for a proposal under 8 hours, and reaches only whoever has not answered; a mutual, declined, cancelled or expired proposal gets none | Viktoriia Baran | FR-023 | done |
| TC-108 | `POST /matches/{id}/accept`, `…/decline`, `matching.respond_soon`, `GET /me/notifications` | Integration | Positive | Both users of a proposal find `match_proposed` in their inbox and `match_mutual` once both accept; after a decline only the other finds `not_a_match`; the reminder job reaches only the user who has not accepted | Viktoriia Baran | FR-023 | done |
| TC-109 | `MatchingService.expire`, `expireOverdue`, `ApplicationsService.resume` | Unit | Negative | An unanswered proposal expires under the event lock: a user who accepted returns to the pool and gets `not_a_match`, each user who did not answer is paused with `continue_matching`, or removed with `removed_from_matching` at the second strike, or ends with no match when no day is open; an answered proposal is left alone; the hourly sweep plans the expiry of proposals an hour overdue; resuming an application in the pool or paired changes nothing, and a removed, withdrawn, ended or cancelled one is refused | Viktoriia Baran | FR-020, FR-023 | done |
| TC-110 | `matching.expire`, `POST /applications/{id}/resume`, `matching.cutoff` | Integration | Negative | After expiry the user who accepted is `in_pool` and the other `paused`, with the inbox items of each; the two are never proposed again; a resumed user's second unanswered proposal removes them and they may apply again with no strikes; a paused application ends `no_match` at the cutoff | Viktoriia Baran | FR-020, FR-023 | done |
| TC-111 | `POST /admin/report-cases/{id}/ban`, then the `user.banned` job | Integration | Positive | UC-001 E3: the banned user's application is cancelled; a pending proposal and a mutual match are cancelled with `participant_banned`; the other user gets a `not_a_match` or `match_cancelled` notification, their contacts call gets `404` and their application is back in the pool | Viktoriia Baran | FR-027, FR-019, SEC-001 | done |
| TC-112 | `BansService.handle` | Unit | Positive | Every active status of the banned user's application is cancelled, and every pending status of a proposal, whose other user is told `not_a_match`; a mutual match with a day ahead tells the other user `match_cancelled` and returns them to the pool, one whose days are past leaves their application as it is and tells no one; a mutual match of several days counts as ahead while one shared day is; the user is found on either side; each event is locked in a transaction of its own and its other users return to the pool as it finishes, so a later event that fails leaves no one behind; a repeated job changes nothing | Viktoriia Baran | FR-027 | done |
| TC-113 | `POST /admin/report-cases/{id}/ban` | Integration | Positive | The banned user's listing leaves the feed and `GET /listings/{id}` answers `404`; their organization is `revoked`, its page answers `404`, and its event is `cancelled` and leaves the catalog | Viktoriia Baran | FR-027, FR-011 | done |
| TC-114 | `POST /auth/complete-registration` | Integration | Positive | The password sent with the date of birth signs the new account in; a password shorter than 8 characters gets `400` and leaves the registration pending, so it can be finished | Vladyslav Redchuk | FR-001, FR-005 | done |
| TC-115 | `NewPasswordScreen`, `VerifyCodeScreen` (client) | Unit | Positive | В6 only verifies the code and keeps the registration token; В4.2 finishes the registration with the date of birth and the password, then opens the profile steps; an underage refusal shows under the fields and does not sign in | Vladyslav Redchuk | FR-005, SAFE-001 | done |
| TC-116 | `MatchingService.remindSession`, `scheduleRounds` | Unit | Positive | A new day gets a `matching.remind` job 3 hours before its start, or none when that time has passed; the job reminds every active application on the day in one transaction under the event lock, and nobody for a cancelled day, one under way or one more than 3 hours away | Vladyslav Redchuk | FR-024 | done |
| TC-117 | `matching.remind` job | Integration | Negative | Of two applicants, the one still active gets `event_reminder` in the inbox when the job runs, and the one who withdrew gets nothing | Vladyslav Redchuk | FR-024 | done |
| TC-118 | `ApplicationsService.apply`, `MatchingService` pool, `OrganizationsService.verifiedAmong` | Unit | Negative | A verified organization is refused with `ORGANIZATION_CANNOT_APPLY` before any session opens, also with an incomplete profile; a pending, rejected or revoked request applies as anyone else; an account verified after it applied is left out of the pool and never proposed | Oleh Moshenskyi | FR-003 | done |
| TC-119 | `POST /events/{id}/applications` | Integration | Negative | A person with a complete profile asks for organization status and still applies while it is pending; once an administrator approves it, applying is `422 ORGANIZATION_CANNOT_APPLY`, as for the stub verified organization | Oleh Moshenskyi | FR-003 | done |
| TC-120 | Event page (client) | Unit | Positive | «Знайти метч» is shown to a person and to a pending, rejected or revoked organization request, and left out for a verified organization | Oleh Moshenskyi | FR-003 | done |

## Bonuses

### Executable Non-Functional Test: TC-10 on Staging

TC-10 is an executable k6 script, [`tests/perf/catalog.k6.js`](../../tests/perf/catalog.k6.js). 500 virtual users (`constant-vus`) run for 10 minutes; each iteration calls `GET /api/v1/events`, waits 1 s, calls `GET /api/v1/listings` and waits 1 s, and checks both for `200`. The requests accept gzip, as the app does. `setup()` checks the access token from `PERF_TOKEN`, the token of a Google sign-in, and shares it, since k6 cannot sign in with Google. The PERF-001 thresholds apply to each endpoint, and k6 exits non-zero when one fails. It is not part of CI.

```bash
BASE_URL=https://api.nearbystaging.app PERF_TOKEN=<access token> npm run test:perf
```

Staging ran release 1.2.0 (`4f20a8c`), which has no per-token or per-IP limit on these endpoints; on a later release, raise both limits above 30000 for the run (see the README). k6 ran on a laptop outside the server, on a 37 MB/s connection; the run downloaded 1.5 MB/s.

Result of the run on 7 December 2026, 08:40–08:50 UTC: **failed**, k6 exited with code 99.

| Metric | PERF-001 threshold | `GET /events` | `GET /listings` | Result |
|---|---|---|---|---|
| p95 | ≤ 1000 ms | 2.76 s | 2.69 s | fail |
| p99 | ≤ 2000 ms | 3.05 s | 2.95 s | fail |
| max | ≤ 5000 ms | 6.66 s | 4.01 s | fail |
| Error rate | 0 | 0 of 46,092 | 0 of 46,092 | pass |

The run made 92,186 requests, 152 a second, while the 500 sessions asked for about 250 a second. The same script at 100 sessions for 12 minutes, run the same day for PERF-002, passed: p95 181 ms on events and 119 ms on listings, max 1.58 s, no errors in 66,072 requests, 91 a second.

**Finding:** at 500 sessions the API on staging serves about 152 requests a second and the rest queue, so the median request takes 2.2 s. The queue is not in the database queries: `GET /listings` read an empty table and was as slow as `GET /events`. The likely cause is the CPU: one Node.js process on a CX23 with 2 vCPUs, shared with PostgreSQL, Caddy and the import. The server's CPU was not recorded during the run, so this is not confirmed. It is the scale-out trigger of [ADR-001](../architecture/decisions/ADR-001.md): a second API instance (FLEX-002) or a larger server.

**What this result does not show:**

- Staging had no listings, so `GET /listings` measured the request path, token check and session lookup, not listing rows.
- It ran release 1.2.0, not the current `main`.

### Executable Non-Functional Test: TC-10, Local Run

TC-10 was then the k6 script `tests/perf/listings.k6.js`. 500 virtual users (`constant-vus`) run for 10 minutes; each iteration calls `GET /api/v1/listings`, checks for `200` and waits 1 s. `setup()` checks the access token from `PERF_TOKEN`, the token of a Google sign-in, and shares it, since k6 cannot sign in with Google. The PERF-001 thresholds apply to the listings requests only, and k6 exits non-zero when one fails. It is not part of CI.

```bash
npx prisma migrate deploy                 # local database
npm run build && npm start                # production build of the API on port 4100
PERF_TOKEN=<access token> npm run test:perf   # k6 2.3.0 in Docker (grafana/k6) against http://host.docker.internal:4100
```

Result of the run on 24 October 2026: **failed**, k6 exited with code 99.

| Metric | PERF-001 threshold | Measured | Result |
|---|---|---|---|
| p95 | ≤ 1000 ms | 699.97 ms | pass |
| p99 | ≤ 2000 ms | 953.13 ms | pass |
| max | ≤ 5000 ms | 30.01 s | fail |
| Error rate | 0 | 2 of 215,260 requests (0.0009%) | fail |

The run made 215,260 requests, 357 a second. The slowest request, 30.01 s, was one of the two failures; the slowest successful one took 7.93 s, so the maximum fails without them too. The cause is not investigated yet.

**Machine:** one laptop ran the API, PostgreSQL and k6 together: Intel Core i5-1135G7 (4 cores, 8 threads), 7.6 GiB RAM for WSL 2, Ubuntu 24.04 on WSL 2 under Windows, Docker Desktop 29.2.0, Node.js 26.10.0, `NODE_ENV=development`.

**What this result does not show:**

- It is a local run, not the staging run PERF-001 asks for. k6 shared the CPU with the API, which adds to the measured times.
- At the time of the run, listings were served from the in-memory stub repository; only the session check of each request reached PostgreSQL. The result covers the HTTP layer, token validation and the session lookup, not database queries for listings.

### State Transition Table: Sign-In Lockout

SEC-007: 5 failed sign-ins for one account within 15 minutes lock it for 15 minutes. `afterSignIn` in [`sign-in-lockout.ts`](../../src/core/identity/services/sign-in-lockout.ts) returns the lockout state to save after each password sign-in.

States: **Clean**, no failures counted and no active lock; **Counting(n)**, n failures since the window start, 1 ≤ n ≤ 4; **Locked**, the lock end is in the future.

| ID | From | Event | Guard | To |
|---|---|---|---|---|
| T1 | Clean | wrong password | | Counting(1), window starts now |
| T2 | Clean | right password | | Clean |
| T3 | Counting(n < 4) | wrong password | inside the window | Counting(n + 1) |
| T4 | Counting(4) | wrong password | inside the window | Locked for 15 minutes, count cleared |
| T5 | Counting(n) | wrong password | window passed | Counting(1), window starts now |
| T6 | Counting(n) | right password | | Clean |
| T7 | Locked | wrong password | before the lock ends | Locked, unchanged |
| T8 | Locked | right password | before the lock ends | Locked, unchanged; sign-in rejected |
| T9 | Locked | wrong password | lock ended | Counting(1), window starts now |
| T10 | Locked | right password | lock ended | Clean |

[`sign-in-lockout.test.ts`](../../tests/unit/sign-in-lockout.test.ts), "afterSignIn, state transitions", has one case per row, named by its ID, e.g. `T4: Counting(4) --wrong password inside the window--> Locked`. Guards are tested at their boundaries: T4 at the last millisecond of the window, T5 the moment it passes, T7 and T8 at the last millisecond of the lock, T9 and T10 the moment it ends. A password reset also sets Clean; it is outside this table, since it does not go through `afterSignIn`.

### Tests as a Specification for an Agent: `match`

The tests for `match(pool, exclusions, seed)`, the pairing of one matching round, were written in [`match.test.ts`](../../tests/unit/match.test.ts) and committed failing before the function existed. Claude Code then wrote [`match.ts`](../../src/core/matching/services/match.ts) until they passed. The code was reviewed with the AI code review checklist; the review is in the [review log](review-log.md).

| Commit | What it contains |
|---|---|
| `cbcbf7f` | Failing tests: the module does not exist yet |
| `9f3ec67` | Tie test fix: compare which users are paired, not the JSON of the result |
| `af94ad1` | Score check fix: `pairings[0]?.score`, for `noUncheckedIndexedAccess` |
| `c551e99` | Implementation; all tests pass |
| `6a764d1` | Failing test from the review: a user listed twice in the pool is paired with themselves |
| `0eb195a` | Fix from the review: a user is never paired with themselves |

**AI usage:** Claude Code generated the tests and the function. It took 3 runs to get the tests green; none failed on the logic, only the types needed fixing (`noUncheckedIndexedAccess`). Changed by a person: after reading the tests, the reviewer asked for the tie test to compare which users are paired rather than the JSON, and fixed the score check on line 58 (`pairings[0]?.score`) themselves. The review found that a user could be paired with themselves; it was fixed with a failing test first, then the fix.

```bash
npx nest build && node --test tests/unit/match.test.ts
```

### Lighthouse Measurement: PERF-002 on Staging

PERF-002 asks for the first 20 catalog events to be visible within 1000 ms (p95) for 100 concurrent users on 10 Mbit/s, measured as Largest Contentful Paint (LCP). [`tests/perf/lighthouse/catalog-lcp.mjs`](../../tests/perf/lighthouse/catalog-lcp.mjs) opens the catalog of the staging web app 10 times through Lighthouse in Chrome: desktop settings, 10 Mbit/s each way, 40 ms latency, no CPU slowdown, and the HTTP cache cleared before each run. A new browser opens on the onboarding, so the script first puts the refresh token of a signed-in account in its localStorage. Close the web app in the browser the token came from: if it refreshes with its old token, the API ends the session for both.

```bash
cd tests/perf/lighthouse && npm ci
REFRESH_TOKEN=<nearby.refreshToken from the web app's localStorage> npm start
```

Result of the run on 7 December 2026, 08:56–09:00 UTC, while the k6 scenario of TC-10 ran at 100 sessions against the API: **failed**. Staging ran release 1.2.0; the run used Lighthouse 12.8.2.

| Metric | PERF-002 threshold | Measured | Result |
|---|---|---|---|
| LCP, slowest of 10 runs (about p95) | ≤ 1000 ms | 3.72 s | fail |
| LCP, median | | 3.57 s | |
| First Contentful Paint | | 1.77–1.88 s | |

The LCP element was an event cover in every run. Two runs without load later that day, with Lighthouse 13.7.0, gave 3.57 s and 3.65 s. Where the time goes in a typical run:

| Time | What happens |
|---|---|
| 0–0.9 s | The app's JavaScript, 1.04 MB |
| 0.9–1.8 s | Five fonts, about 900 KB; the root layout paints nothing until they load |
| 1.8–1.95 s | `GET /events`, 75–250 ms under the load |
| 1.95–3.35 s | The catalog skeleton: `simulateLoading` is on by default and holds it for `LOADING_MS`, 1500 ms |
| 3.35–3.6 s | The covers load |

**Finding:** the API is not what makes the catalog slow. The fixed 1.5 s skeleton is the largest part; without it LCP would be about 2.1 s. The rest is the first bundle and the fonts that hold back the first paint: reaching 1 s needs smaller fonts (woff2) that do not block it, and a smaller first bundle.

## AI Usage Note

Drafted with Claude Code from the lab requirements, the repository's tests and the requirements documents; reviewed by the team.
