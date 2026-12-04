# Usability Session

A moderated usability session with five first-time users, checking whether the app explains itself on the first screen and whether a profile can be filled in quickly: [INTC-001 and INTC-002](../requirements/requirements.md#44-interaction-capability). It is run for issue [#499](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/499), from the final checklist in [#432](https://github.com/ukma-fin-ssdm-2026/pun-intended-team/issues/432). The session is in progress: 1 of 5 participants is done, and this page is filled in as the others are tested.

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

INTC-002 allows at most 10 required fields. The count below comes from the zod schemas in [`profiles.ts`](../../src/api/profiles/schemas/profiles.ts): `CreateProfileBody` for the first step, and the four fields that `isComplete` needs before matching accepts the profile.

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
| P2 | Pending | Pending | Pending | Pending | Pending | Pending | Pending | Pending | Pending |
| P3 | Pending | Pending | Pending | Pending | Pending | Pending | Pending | Pending | Pending |
| P4 | Pending | Pending | Pending | Pending | Pending | Pending | Pending | Pending | Pending |
| P5 | Pending | Pending | Pending | Pending | Pending | Pending | Pending | Pending | Pending |

## Results Against Fit Criteria

| Requirement | Fit criterion | Result so far | Status |
|---|---|---|---|
| INTC-001 | At least 4 of 5 first-time users state the purpose and locate event selection within 30 s, unaided | 0 of 5 so far (criterion: at least 4 of 5); P1 not measured, P2 to P5 pending | In progress |
| INTC-002 | At most 10 required fields; at least 4 of 5 first-time users complete the profile in ≤ 5 min, unaided | 1 of 5 so far (criterion: at least 4 of 5); field count 6, pass | In progress |

INTC-001 for P1 is neither a pass nor a fail: the purpose was stated correctly and unaided, but the 30 s mark was not measured. If no other participant is left unmeasured, the criterion can still be met with 4 of the remaining 4.

## Findings and What to Change

1. **Buttons need several taps before they react** (P1).
   - **Impact:** slowed both tasks and may have inflated the profile time and the match-request time.
   - **Component and platform:** TBD; which buttons, and whether on Expo web or a phone, is still to be confirmed.
   - **Follow-up:** a bug issue to be opened; issue: TBD.

## Lesson for the Remaining Sessions

Time the first tap on an event separately from the match submission. For P1 only the full flow, from opening the app to submitting the match request, was timed, so the INTC-001 time to locate event selection was not measured. For P2 to P5 the observer stops a first timer at the first tap on an event and keeps a second one running until the match request is sent.

## AI Usage Note

This document was drafted with Claude Code from the session notes and the profile schema, and reviewed by the team.
