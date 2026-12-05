# Notifications

## Decision

**Inbox first, push second.** Every notification is a row in the user's in-app inbox; push is a best-effort delivery of that row on mobile. The web build has no push, so the inbox is the only channel that reaches every platform (FLEX-001, COMP-001).

## Rules

1. A notification is written in the **same transaction** as the change that caused it — it cannot be lost.
2. Push delivery is retried; each inbox row is pushed **at most once**.
3. Every sender checks current state before sending (e.g. no reminder for a withdrawn user or a cancelled event).
4. Notifications is its own module: reached only through its interface, owns its own tables, reads no other module's tables.

## Interface

A module notifies through `NotificationsService` ([`notifications.service.ts`](../../../src/core/notifications/services/notifications.service.ts)), never through the table:

```ts
await this.transactions.run(async (tx) => {
  // ...the change that causes the notification...
  await this.notifications.notify(reporterId, 'report_received', {}, `report_received:${report.id}`, tx);
});
```

- **`tx` is required** (rule 1): the row and its `notifications.deliver` job commit or roll back with the change, as any job does ([job queue](job-queue.md), rule 1).
- **`dedupeKey`** is chosen by the sender, one per notification it means to send, such as `<type>:<id of what it is about>`. A sender that runs again, for example a retried job, passes the same key: nothing more is stored or enqueued, and `notify` returns `undefined`. The insert uses `ON CONFLICT DO NOTHING`, so a repeat does not abort the caller's transaction.
- **`payload`** is plain JSON with the details the app needs for the type; never contact details (data model). A type with no details has `{}`.
- **`notifyMany(notifications, tx)`** is `notify` for many at once, for a change that tells many users, as `event.changed` tells every applicant of an event: one insert and one `enqueueMany` of their deliveries, instead of two statements per user, so the transaction stays short ([database access](database-access.md#transactions)).
- **`notifications.deliver`** takes `{ notificationId }`. It reads the row first and does nothing when it is gone or no longer `pending`, so a repeated job changes nothing. Otherwise it pushes the row, see below.

The user reads the inbox with `GET /me/notifications`, which gives each row its `title` and `text` ([Texts](#texts)), and marks a row read with `POST /notifications/{id}/read` ([API design](../../api/api-design.md#notifications)).

## Push Delivery

- **Devices.** The app registers its Expo push token with `PUT /me/push-token` once per sign-in and when it starts with a stored session ([`push-token.ts`](../../../app/src/api/push-token.ts)), not on the web, and shows a push that arrives while it is open as it does in the background. The token is stored in `device_tokens` for the session of the request, one per session. A token registered again, by another account or session, moves to the new one. The token goes when its session ends: `SessionsService` removes it in the transaction that revokes the session (sign-out, `endAll` on a ban or a password change or reset, a refresh with a stolen or replayed token). Identity already depends on notifications (HLD §2.2), so this adds no dependency the other way.
- **Sending.** `notifications.deliver` sends the row to every device of the account through `PushProvider.send`, at most 100 messages per request (HLD I5); `ExpoPushProvider` posts them to Expo Push without an access token, and Expo hands them to FCM. The push has the title and text of the notification ([Texts](#texts)); `data` carries only `notificationId` and `type`.
- **Opening.** A tapped push, also one that started the app, marks its notification read through `POST /notifications/{id}/read`, which returns it, and opens what its inbox row opens; a notification with nowhere else to go opens the inbox ([`use-push-taps.ts`](../../../app/src/hooks/use-push-taps.ts)).
- **Outcome.** Expo answers with one ticket per message. One accepted ticket makes the row `sent`; all refused make it `failed`; an account without a device, or a type the catalogue puts only in the inbox, gets `skipped`. A refused message is not tried again. A token refused with `DeviceNotRegistered` is removed.
- **Retries and duplicates.** When the request fails as a whole (no answer, HTTP error, an answer of another shape), the handler throws and the job is retried with the row still `pending` ([job queue](job-queue.md), rule 2). **A retry can push the same row twice**: Expo may have taken the messages before the answer was lost, a second batch of 100 may fail after the first went out, or the process may stop between the send and the status update. Rule 2 (at most once) holds only once the status is written; the duplicate is accepted, since the alternative is losing pushes. After the last retry the row stays `pending`. Jobs are taken 20 at a time ([job queue](job-queue.md), rule 2): a failed job fails its batch, and the others run again but find their rows no longer `pending`.

## Not Done

- The event reminder: its type and text exist, but nothing sends it yet.
- Push receipts (Expo's delivery check about 15 minutes later): a token whose receipt says `DeviceNotRegistered` stays until a later send.
- In the app, reading the inbox again while its screen stays open; it is read when the screen opens.
- Push on iOS, deferred because Apple gives push keys only to a paid Apple Developer account.
- A cleanup of expired sessions: the device of a session that expired, rather than ended, still gets pushes.

## Catalogue

| Notification | Trigger | Channel |
|---|---|---|
| Match proposed | Instant match, round or open mode; to both | Inbox + push |
| Match is mutual, contacts revealed | Second acceptance; to both | Inbox + push |
| Respond soon | 4 hours before `valid_until` (halfway for a proposal shorter than 8 hours), to whoever has not answered | Inbox + push |
| Not a match this time | Decline, or expiry for the user who responded, or a ban that cancels the proposal, to the other user — "we'll find you someone better", never "you were declined" | Inbox + push |
| Match cancelled (`match_cancelled`) | A ban cancels a mutual match with a shared day ahead; to the other user, who is back in the pool. Never names the ban | Inbox + push |
| Continue matching? | First strike (no response), unless no day of the application is open any more — with a "yes" action | Inbox + push |
| Removed from matching | Second strike — says the user can apply again | Inbox |
| No match found | Open-mode cutoff passes, user still unpaired, or the user returns to the pool with no open day left (FR-018) | Inbox + push |
| Event reminder | 3 hours before the event (FR-024) — after the last round (T-6h), before the cutoff (T-1h); not sent yet | Inbox + push |
| Event changed / cancelled | Organization edit or import (FR-011) | Inbox + push |
| Report received | Report filed on a user or a listing (SAFE-003); also on a user already banned, so the reporter cannot tell the ban from it | Inbox + push |
| Someone wants to go with you (`listing_request`) | A user asks to join the recipient's listing; to the author, naming the requester | Inbox + push |
| Request accepted (`listing_request_accepted`) | The author accepts the request; to the requester, naming the author. A decline sends nothing, so the requester is never told they were turned down | Inbox + push |
| Verification code | Registration, password reset (FR-005) | SMS through TurboSMS ([authentication](authentication.md), rule 6); not an inbox row (stored as VerificationCode) |

## Texts

What each notification says, its title and text, is written only in [`notification-texts.ts`](../../../src/core/notifications/services/notification-texts.ts), in Ukrainian with «ти». The push and `GET /me/notifications` both take them from there, so the inbox row says what the push said. They are built when read, not stored, so a changed text changes the rows already in the inbox too. The app keeps only the icon of each type and where a tap leads.

## AI Usage Note

Drafted with Claude from an architecture discussion led by Viktoriia Baran.
