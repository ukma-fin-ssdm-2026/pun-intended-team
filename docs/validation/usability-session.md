# Usability Session

A moderated usability session with five first-time users, checking whether the app explains itself on the first screen and whether a profile can be filled in quickly: [INTC-001 and INTC-002](../requirements/requirements.md#44-interaction-capability). The session is in progress: 3 of 5 participants are done, and this page is filled in as the others are tested.

## Method

- **Format:** a moderated session, one person at a time, with a team member observing and timing.
- **Participants:** five people outside the team, each opening the app for the first time. They are named P1 to P5 only; no personal data is recorded.
- **No help:** the team does not explain the app or answer questions about it during the tasks. A task where the participant needed help is recorded as not unaided.
- **Platform and build:** TBD.

Two timed tasks, and one secondary metric:

| Task | What the participant does | Timer | Requirement |
|---|---|---|---|
| (a) First impression | Says in their own words what the app is for and finds how to pick an event | From opening the app to the first tap on an event | INTC-001: both within 30 s, unaided |
| (b) Profile | Completes their profile | From opening the profile form to a successful save | INTC-002: within 5 min, unaided |
| Secondary | Finds an event they want, fills in the details and submits a match request | From opening the app to the request being sent | None; recorded for context |

## Profile Field Count (INTC-002)

INTC-002 allows at most 10 required fields. The count below comes from `CreateProfileBody` in [`profiles.ts`](../../src/api/profiles/schemas/profiles.ts), the first step, and the four fields that `isComplete` in [`profiles.service.ts`](../../src/core/profiles/services/profiles.service.ts) needs before matching accepts the profile.

| № | Field | Where it is required |
|---|---|---|
| 1 | `username` | `CreateProfileBody`, required |
| 2 | `displayName` | `CreateProfileBody`, required |
| 3 | `communicationFormat` | `isComplete` |
| 4 | `gender` | `isComplete` |
| 5 | `interests`, at least one | `isComplete` |
| 6 | `linkedAccounts`, at least one | `isComplete` |
| (7) | `genderDescription` | Only when `gender` is `other` (`UpdateProfileBody` refinement) |

**Result:** 6 required fields, 7 when the gender is `other`. **Pass** against "at most 10". `description`, `occupation`, `sharePhone`, `photo` and `cover` are optional.

## Results per Participant

| Participant | Purpose in their words | Purpose correct | Time to locate event selection | Unaided | INTC-001 | Profile time | INTC-002 | Time to submit match request | Notes |
|---|---|---|---|---|---|---|---|---|---|
| P1 | "To find company for an event so you don't have to cry alone." | Yes | Not measured | Yes | Not measured | 3 min 30 s | Pass | 45 s | Buttons had to be pressed many times before they reacted, which may have inflated both timings (finding 1). The first tap on an event was not timed separately from the full flow. |
| P2 | "To look for company to go somewhere with (many people)." | Yes | 25.5 s (purpose 20 s, then 5.5 s to the event) | Yes | Pass | 1 min 40 s | Pass | 10 s | Laptop, web. Asked why the interests step would not continue (finding 3); odd animation in "How it works" on black theme (finding 2). |
| P3 | "Listings: I want to go to the cinema and post, to find someone to go with." | Partly: finding company is right, but they expected to post their own listing instead of choosing an event | 38 s (purpose 23 s, then 15 s to the event) | No | Fail | 1 min 26 s | Pass | 35 s | Phone, web. Opened the partner's ticket site instead of the match request and needed help to come back; was anxious during the test. Findings 3 to 5. |
| P4 | Pending | Pending | Pending | Pending | Pending | Pending | Pending | Pending | Pending |
| P5 | Pending | Pending | Pending | Pending | Pending | Pending | Pending | Pending | Pending |

## Results Against Fit Criteria

| Requirement | Fit criterion | Result so far | Status |
|---|---|---|---|
| INTC-001 | At least 4 of 5 first-time users state the purpose and locate event selection within 30 s, unaided | 1 of 5 so far (criterion: at least 4 of 5): P2 pass, P3 fail, P1 not measured, P4 and P5 pending | Cannot be met: at most 3 of 5 |
| INTC-002 | At most 10 required fields; at least 4 of 5 first-time users complete the profile in ≤ 5 min, unaided | 3 of 5 so far (criterion: at least 4 of 5): P1, P2, P3 pass, P4 and P5 pending; field count 6, pass | In progress |

INTC-001 for P1 is neither a pass nor a fail: the purpose was stated correctly and unaided, but the 30 s mark was not measured. With P3 failing, the criterion can no longer be met: even if P4 and P5 pass, the result is 3 of 5.

## Findings and What to Change

1. **Buttons need several taps before they react** (P1).
   - **Impact:** slowed both tasks and may have inflated the profile time and the match-request time.
   - **Component and platform:** `Button` on the web: the hover layer was removed on press, so the browser sent no click.
   - **Follow-up:** #604, fixed in pull request #606.
2. **Odd animation in "How it works" in the dark theme** (P2, laptop, web).
   - **Impact:** at step 3 the "Безпечний простір" cards darken; the participant expected no darkening.
   - **Follow-up:** to be checked.
3. **The interests step does not say why it will not continue** (P2, P3).
   - **Impact:** both chose one interest and asked "why won't it let me through?"; the form needs three (`MIN_INTERESTS`). Check whether the note with the minimum was missed.
   - **Follow-up:** make the minimum visible next to the disabled button.
4. **The purpose is read as listings** (P3).
   - **Impact:** the participant expected to post their own listing ("I want to go to the cinema") instead of choosing an existing event.
   - **Follow-up:** not decided.
5. **Smaller issues in sign-up and the profile** (P3, phone, web).
   - **Impact:** the birth date calendar was paged month by month instead of choosing the year; there is no button to show the password; the occupation field raised "what am I supposed to write here?".
   - **Follow-up:** to be discussed.

## Lesson for the Remaining Sessions

Time the first tap on an event separately from the match submission. For P1 only the full flow, from opening the app to submitting the match request, was timed, so the INTC-001 time to locate event selection was not measured. For P2 to P5 the observer stops a first timer at the first tap on an event and keeps a second one running until the match request is sent.

## AI Usage Note

This document was drafted with Claude Code from the session notes and the profile schema, and reviewed by the team.
