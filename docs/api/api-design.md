<!-- Written with the help of Claude -->
# API Design

## 1. Architecture Overview

| | |
|---|---|
| Base URL (local) | `http://localhost:4100` |
| Style | REST, resources as plural nouns |
| Transport | Clients reach the API only over HTTPS (TLS 1.2+); plain HTTP is redirected. TLS ends at the load balancer, which forwards plain HTTP to the server inside the private network ([high-level design](../architecture/high-level-design.md), threat model TB1/TB2). The server itself never handles TLS, so locally it is plain HTTP |
| Format | JSON in and out; times are ISO 8601 with an offset (`2026-10-17T19:00:00+03:00`), ids are UUIDs |
| Authentication | JWT bearer access token ([authentication](../architecture/mechanisms/authentication.md)). Access tokens are valid for 60 minutes; a signed-in account also gets a refresh token, valid for 30 days, that renews them. Catalog reads accept a guest token from `/auth/guest`, so even guests send a token ([catalog access](../architecture/mechanisms/catalog-access.md)) |
| Versioning | In the URL path: every business endpoint starts with `/api/v1`. Service endpoints such as `/health` have no version |
| Specification | Generated from the code into [`openapi-generated.yaml`](openapi-generated.yaml); Swagger UI at `/api-docs` outside production, or in production when `SWAGGER_UI=true` (e.g. on staging) |

**Versioning rule.** Adding an endpoint, an optional request field or a response field does not change the version. Removing or renaming a field, changing its type, or making an optional field required does, and goes to `/api/v2` while `/api/v1` keeps working for the clients that still use it.

## 2. Resource Model

The API exposes six main resources: **Events** (the catalog), **Listings** (users' "looking for company" posts and the requests to join them), the signed-in user's own **Profile**, **Organizations** (requests for organization status), **Report Cases** (moderation) and the signed-in user's **Notifications** (the inbox), plus two lookups: **Categories**, which events and listings refer to, and **Interests**, which profiles refer to. All of them come from the [data model](../architecture/data-model.md).

### Event

**Base path:** `/api/v1/events`

An event in the city that users can go to together. It is posted by a verified organization or brought in by the importer.

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `title` | string | |
| `description` | string | |
| `category` | `{ id, name }` | |
| `venue` | `{ id, name, address, location: { lat, lng } }` | |
| `startsAt`, `endsAt` | date-time | |
| `startTimeKnown` | boolean | False for an imported event whose provider gives no time of day, such as an ArtWizard exhibition run without opening hours: `startsAt` is then a default opening time, 12:00 in Europe/Kyiv, that only orders the event and its sessions, and a client shows the dates without a time. Always true for an organization's event; not part of the `POST` and `PUT` bodies |
| `endTimeKnown` | boolean | False for an imported event whose provider gives no end: `endsAt` is then the end of its start day in Europe/Kyiv, and a client shows only the start. Always true for an organization's event; not part of the `POST` and `PUT` bodies |
| `photo` | `{ id, width, height, crop }` or `null` | The cover an organization uploaded: the whole picture and the 2:1 area it picked for the catalog card; a box of another shape shows more around it. `null` for imported events, which link `imageUrl` |
| `imageUrl` | string or `null` | An imported event's picture at its provider, shown as is; `null` for an organization's event |
| `sourceUrl` | string or `null` | An imported event's page at its provider, to credit it and to buy tickets; `null` for an organization's event |
| `priceMin`, `priceMax` | integer \| null | The ticket price in whole hryvnias. Both `null`: the price is unknown, and the event page shows no price. `priceMin` alone: one price. `priceMin` 0 and `priceMax` `null` or 0: free. Both set: a range from `priceMin` to `priceMax`, which is never below it. An imported event takes them from its provider, rounded with `Math.round`; an ArtWizard event written as 0 to 0 gets an unknown price, since ArtWizard writes that for paid events too ([ADR-006](../architecture/decisions/ADR-006.md), decision 12). In the `POST` and `PUT` bodies they are optional, from 0 to 1 000 000; `priceMax` needs `priceMin` and must not be below it (`400` otherwise) |
| `source` | `organization` \| `import` | |
| `status` | `published` \| `cancelled` | A cancelled event stays readable, so users who picked it see why it is gone |
| `organizer` | `{ id, name, logo }` or `null` | The organization that published the event, while it is verified; `id` is its account id, for `GET /organizations/{id}`. `null` for imported events and while the organization is not verified |

The app shows the price as a tag on the cover of the event page, not on the event card (`priceLabel` in `app/src/price.ts`): "450 ₴" for one price, or for `priceMax` equal to `priceMin`; "300–700 ₴" for a range, with an en dash and no spaces around it, also from free ("0–500 ₴"); "Безкоштовно" for a free event; no tag for an unknown price. Thousands are separated with a non-breaking space ("1 200–2 500 ₴"), and the space before "₴" is non-breaking too.

Related to: Category, Venue, Organization (none for imported events), Listing.

Not exposed: organizer contacts (beyond the public site and Instagram on its page) and the number of applicants or attendees (catalog access, rule 1).

### Listing

**Base path:** `/api/v1/listings`

A user's post such as "looking for company for an exhibition on Saturday".

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `author` | `{ username, displayName, photo }` | `photo` is the author's profile photo, or `null`. Never the author's contacts. A listing whose author has no profile is left out of the list and is a `404` by id |
| `category` | `{ id, name }` | |
| `eventId` | UUID or `null` | Set when the listing is about a catalog event |
| `title` | string | |
| `description` | string | |
| `date` | date | |
| `status` | `active` \| `removed` | Only `active` listings are returned to users |
| `photo` | `{ id, width, height }` or `null` | Cut to 2:1; the picture comes from `GET /images/{id}` |
| `place` | `{ name, address, location: { lat, lng } }` or `null` | Where the author suggests meeting, picked on the map (Д2.1). Kept on the listing, not a catalog venue. In `POST`: optional; all three fields or none (`400` otherwise), `name` 1–100 characters, `address` up to 200 and may be empty, and the point must be in Kyiv (`422 PLACE_OUTSIDE_CITY`) |
| `myRequest` | `{ id, status }` or `null` | The caller's own [request to join](#listing-request) the listing, so "Хочу піти" keeps reading "Запит надіслано" after a reload; `null` without one, and always on the caller's own listing. Read for the whole page at once |
| `likeCount` | integer | How many users like the listing, its author included. Read for the whole page at once, with `liked` |
| `liked` | boolean | Whether the caller likes it |

Related to: Account (author, likes), Category, Event, Image, Listing Request.

### Listing Request

**Base paths:** `/api/v1/listings/{id}/requests` (asking), `/api/v1/me/listing-requests` (requests on the caller's listings), `/api/v1/listing-requests/{id}` (one of them)

"Хочу піти" on someone else's listing: a user asks its author to go together, and the author accepts or declines. Once accepted, both see each other's contacts after the safety notice, as a mutual match does.

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `status` | `pending` \| `accepted` \| `declined` | A decision is final |
| `role` | `author` \| `requester` | The caller's side |
| `createdAt` | date-time | |
| `decidedAt` | date-time or `null` | When the author answered |
| `listing` | `{ id, title, date, place, eventId }` | The listing it is about |
| `requester`, `author` | object | Each one's `username`, `displayName`, `description`, `occupation`, `age`, `interests`, `photo` and `cover`, as a match partner is shown; never their contacts (FR-019) |

Related to: Listing, Account (requester).

### Application

**Base path:** `/api/v1/applications`, created at `/api/v1/events/{id}/applications`

A user's request to be matched at one event. For an event that runs on several days it lists the days the user can go, any one of which suits them; a match lists the days both users share, and they pick one ([matching](../architecture/mechanisms/matching.md), rule 9).

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `eventId` | UUID | |
| `sessions` | `[{ startsAt, cutoffAt }]` | The days the user can go, soonest first: the event start, or each picked day at the event's time of day, Kyiv time. A day's `cutoffAt` is when matching for it stops: an hour before it starts, or for a session of 3 hours or more 2 hours before it ends |
| `desiredCompany` | `friends` \| `dating` \| `company` | The kind of company the user is looking for at this event; the app pre-fills it from the profile's `communicationFormat` |
| `afterEventPlans` | array of `walk` \| `coffee` \| `dinner` | What the user would do together after the event; empty means only the event |
| `preferredGender` | `any` \| `female` \| `male` | Whom the user wants to go with; `any` also accepts the gender `other`. Default `any` |
| `ageMin`, `ageMax` | integer, integer or `null` | The age range of whom the user wants to go with: `ageMin` 18 or more, default 18; `ageMax` at least `ageMin`, `null` (the default) for no upper bound. Matching pairs two users only if each fits the other's preferences ([matching](../architecture/mechanisms/matching.md), policy) |
| `status` | `in_pool` \| `paired` \| `paused` \| `removed` \| `withdrawn` \| `no_match` \| `cancelled` | `in_pool` until matching proposes a pair |
| `cutoffAt` | date-time | The last day's cutoff: until then the application can be matched |
| `nextRoundAt` | date-time or `null` | The earliest matching round still to come on any of the days; `null` when the application is not waiting in the pool or no round is left. Waiting in the pool with no round left and before `cutoffAt` means open mode ([matching](../architecture/mechanisms/matching.md), rule 3) |
| `createdAt` | date-time | |

Related to: Account (applicant), EventSession, Event.

### Match

**Base path:** `/api/v1/matches`

A proposal between two applications of one event, as one of the two users sees it ([matching](../architecture/mechanisms/matching.md)).

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `eventId` | UUID | |
| `applicationId` | UUID | The caller's own application |
| `status` | `proposed` \| `accepted` \| `mutual` \| `declined` \| `expired` \| `cancelled` | As the caller sees it: `proposed` waits for their answer, and whether the other has accepted stays hidden; `accepted` waits for the other's. A proposal past `validUntil` is `expired` |
| `days` | `[{ startsAt, cutoffAt }]` | The days both users can go, soonest first; the two pick one of them (rule 9) |
| `validUntil` | date-time | Until then the proposal waits for both answers: 24 hours, or until the next round on a shared day or the last shared day's cutoff, whichever comes first (rule 4) |
| `partner` | object | The other user's `username`, `displayName`, `description`, `occupation`, `age`, `interests`, `photo` and `cover`, and their `desiredCompany` and `afterEventPlans` for this event; never their contacts (FR-019) |
| `createdAt` | date-time | |

Related to: Application (both users), Exclusion.

### Profile

**Base paths:** `/api/v1/me/profile`, `/api/v1/me/profile/interests`, `/api/v1/me/profile/linked-accounts`, `/api/v1/me/profile/photo`, `/api/v1/me/profile/cover`, `/api/v1/me/profile/safety-notice`

The signed-in user's own profile, built step by step during onboarding (FR-002, US-003) and edited afterwards. The resource is singular and lives under `/me`: a user only ever sees their own profile here, so there is no id to guess. Other users' profiles are shown only through listings (`author`).

| Field | Type | Notes |
|---|---|---|
| `username` | string | Required at creation. Unique regardless of case, 3 to 30 letters, digits, dots or underscores, starting with a letter or a digit |
| `displayName` | string | Required at creation, 1 to 50 characters |
| `description` | string | Free text up to 500 characters; empty until set |
| `occupation` | string | Studies or work, free text up to 100 characters; empty until set |
| `communicationFormat` | `friends` \| `dating` \| `company` \| `null` | `null` until the user picks one |
| `gender` | `female` \| `male` \| `other` \| `null` | `null` until the user picks one; profiles made before it was asked have none. Returned only to the owner |
| `genderDescription` | string or `null` | The user's own words for `other`, 1 to 50 characters; `PATCH` requires it with `other` and refuses it otherwise, and a new gender other than `other` clears it |
| `phone` | string or `null` | The account's own number, `+380XXXXXXXXX`; `null` for an account registered with Google |
| `googleLinked` | boolean | Whether the account signs in with Google: linked with `PUT /me/google`, or registered with Google |
| `sharePhone` | boolean | Default `true`: whether the phone number is revealed on a mutual match; accounts registered with Google have none |
| `age` | integer | Whole years, computed on the server from the account's date of birth. The date itself is never returned (data model §4) |
| `interests` | `[{ id, name }]` | Empty until the user picks some |
| `linkedAccounts` | `[{ network, username, url }]` | Social networks a mutual match sees: `network` is `telegram`, `instagram`, `whatsapp`, `tiktok` or `facebook`, at most one each; `username` is the bare handle (for WhatsApp, the phone number digits), stored encrypted; `url` is the profile link. Empty until set during onboarding |
| `isComplete` | boolean | `true` once `communicationFormat` and `gender` are set, at least one interest is picked **and** at least one network is linked; matching needs all four (use case E1) |
| `photo` | `{ id, width, height }` or `null` | The avatar, a square shown as a circle; `null` shows the initial |
| `cover` | `{ id, width, height, crop }` or `null` | The whole picture behind the avatar, and `crop`: the area the user picked (390:200) in its pixels. A screen of another shape shows more of the picture around `crop`, or less; `null` shows the default gradient |
| `safetyNotice` | `not_acknowledged` \| `acknowledged` \| `hidden` | The safety notice (FR-032). `not_acknowledged` until the user first acknowledges it, and the contacts of their mutual matches wait for that (SAFE-002); `acknowledged`: the app shows it once on each mutual match, and which matches it was shown on is kept on the device; `hidden`: the user ticked "don't show again" |

Related to: Account (`age` comes from its date of birth), Interest, Image. A match's `partner` has the same `photo` and `cover`.

A mutual match needs a contact to reveal, and the phone number can be hidden or missing, so the contact is a linked network: `PUT /me/profile/linked-accounts` refuses an empty list, and `sharePhone` plays no part in the check.

### Interest

**Base path:** `/api/v1/interests`

A lookup, like Category: a fixed list seeded at launch that users pick from. It has no admin endpoints. `GET /interests` lists them group by group, in the order the seed sets for the groups, and within a group by name in Ukrainian alphabetical order; a profile's `interests` come in the same order.

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `name` | string | Unique, in Ukrainian |
| `group` | string | The heading it is shown under, e.g. `Музика` |

Related to: Profile (many to many).

### Category

**Base paths:** `/api/v1/categories` (read), `/api/v1/admin/categories` (management)

A lookup, not a resource users work with: it exists to filter the catalog and to classify events and listings. Only administrators manage it (FR-029), and changes show up in the catalog filters immediately.

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `name` | string | Unique, case-insensitive, 1–60 characters |
| `slug` | string | Admin responses only. Made from the name when the category is added and never changed, also on a rename; the event import maps providers' genres to it |
| `isActive` | boolean | Admin responses only. An inactive category disappears from the filters and cannot be picked for new events or listings, but existing ones keep it |

Related to: Event, Listing.

### Organization

**Base paths:** `/api/v1/organizations/{id}` (a verified organization's public page), `/api/v1/me/organization` (the caller's own request), `/api/v1/admin/organizations` (administrators decide)

A regular account asks to become an organization; only a verified organization publishes events (FR-003, FR-009). The request waits as `pending` until an administrator verifies or rejects it. A verified organization takes no part in matching (FR-003): asking for a match is `422 ORGANIZATION_CANNOT_APPLY`, and an application it made before the verification is left out of the pool, so it is never proposed ([matching](../architecture/mechanisms/matching.md), rule 12).

| Field | Type | Notes |
|---|---|---|
| `name` | string | 1–100 characters |
| `description` | string or `null` | 1–1000 characters in a request; `null` only for organizations added in the database |
| `officialLink` | string or `null` | An `http` or `https` address, up to 500 characters, where the administrator can check the organization |
| `instagram` | string or `null` | The Instagram username without "@". `PUT /me/organization/instagram` takes it as a username with or without "@" or an `instagram.com` profile link and keeps the bare username, up to 30 letters, digits, underscores or single dots (`422 INVALID_SOCIAL_HANDLE` otherwise); empty or `null` for none |
| `verificationStatus` | `pending` \| `verified` \| `rejected` \| `revoked` | A ban revokes a verified organization and rejects a pending request; no endpoint revokes one otherwise |
| `verifiedAt` | date-time or `null` | Set when verified |
| `logo` | `{ id, width, height }` or `null` | A square shown as a circle |
| `accountId`, `account` | UUID, `{ id, username, displayName }` | Admin responses only: the account that sent the request |

The public page (`PublicOrganization`) has only `id` (the account id), `name`, `description`, `officialLink`, `instagram` and `logo`. Not exposed there: the account, its phone and username, the verification status and dates, and who verified it.

Related to: Account (the organization's account, the administrator who verified it), Event, Venue.

### Report Case

**Base paths:** `/api/v1/reports` (a user reports), `/api/v1/admin/report-cases` (administrators resolve)

Every report on one user or on one listing, grouped until an administrator resolves it (FR-025–FR-028). A user reports another user by username, or someone else's listing by its id, and learns nothing about the case; only administrators see cases.

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `targetType` | `account` \| `listing` | What was reported: a user or a listing |
| `account` | `{ id, username, displayName }` | The reported user, or the author of the reported listing; `username` and `displayName` are `null` without a profile |
| `listing` | `{ id, title, description, date, status }` or `null` | The reported listing, also after it was removed (`status` is then `removed`); `null` in an account case |
| `status` | `open` \| `resolved` | |
| `resolution` | `banned` \| `removed` \| `dismissed` or `null` | `null` while open; `banned` only in an account case, `removed` only in a listing case |
| `reportCount` | integer | Repeated reports by one user count each time (FR-026) |
| `firstReportedAt`, `lastReportedAt`, `resolvedAt` | date-time | `resolvedAt` is `null` while open |
| `reports` | `{ id, reporter, reason, comment, reportedAt }[]` | Only by id, oldest first; `reporter` has the same shape as `account` |

`reason` is one of `offensive_messages`, `no_show`, `fake_profile`, `unsafe_behaviour` and `other`, the options of the report sheet in the app; `comment` is optional, up to 1000 characters.

Related to: Account (reported user or listing author, reporters, the administrator who resolved it), Listing (reported listing).

### Notification

**Base paths:** `/api/v1/me/notifications` (the caller's inbox), `/api/v1/notifications/{id}` (one of them)

One row of the signed-in user's inbox ([notifications](../architecture/mechanisms/notifications.md)). Modules write it with `notify()` in the transaction of the change that causes it; the API only reads it and marks it read.

| Field | Type | Notes |
|---|---|---|
| `id` | UUID | |
| `type` | `match_proposed` \| `match_mutual` \| `respond_soon` \| `not_a_match` \| `match_cancelled` \| `continue_matching` \| `removed_from_matching` \| `no_match_found` \| `event_reminder` \| `event_changed` \| `report_received` \| `listing_request` \| `listing_request_accepted` | The [catalogue](../architecture/mechanisms/notifications.md#catalogue); the app picks the icon and where a tap leads by it |
| `payload` | object | Details by type; never contact details, which a mutual match reads from `/matches`. `report_received` has none, so `{}`. `match_proposed`, `match_mutual`, `respond_soon`, `not_a_match` and `match_cancelled` have `matchId` and `eventId`. `event_changed` has `eventId`, `applicationId`, `change` (`cancelled` or `rescheduled`) and `sessions`, the application's days that changed as `{ from, to }`, with `to` null for a day the event no longer has, `applicationCancelled`, true when the change cancelled the application, and `match` `{ id, cancelled }` when the application has a mutual match ([matching](../architecture/mechanisms/matching.md), rule 10). `continue_matching`, `removed_from_matching` and `no_match_found` have `applicationId` and `eventId`. `listing_request` (to the author) and `listing_request_accepted` (to the requester) have `listingRequestId`, `listingId` and `displayName`, the other side's. `event_reminder` has `eventId`, `applicationId` and `startsAt`, the start of the day it reminds of |
| `title` | string | The title of the row, the same as its push, in Ukrainian; built when the inbox is read, from `type` and `payload` ([texts](../architecture/mechanisms/notifications.md#texts)) |
| `text` | string | The line under the title, the same as the body of its push |
| `readAt` | date-time or `null` | When the caller first marked it read |
| `createdAt` | date-time | |

The push status, the dedupe key and the device push tokens stay inside the server.

Related to: Account (the recipient).

## 3. Endpoints

Each endpoint lists every status it can return. `429` (rate limit) and `500` can come from any endpoint, so they are left out of the tables.

### Auth

| Method | Path | Who | Success | Errors |
|---|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Anyone, no token | `202`, a code is sent to the phone | `400`, `503` |
| `POST` | `/api/v1/auth/verify` | Anyone, no token | `200` a registration token | `400`, `409`, `422` |
| `POST` | `/api/v1/auth/complete-registration` | The registration token | `200` the tokens of the new account's first session | `400`, `401`, `404`, `409`, `422` |
| `POST` | `/api/v1/auth/sign-in` | Anyone, no token | `200` the tokens of a new session | `400`, `401` |
| `POST` | `/api/v1/auth/google` | Anyone, no token | `200` the tokens of a new session | `400`, `401` |
| `POST` | `/api/v1/auth/password-reset` | Anyone, no token | `202`, a code is sent if the number has an account | `400`, `503` |
| `POST` | `/api/v1/auth/password-reset/confirm` | Anyone, no token | `200` the tokens of a new session | `400`, `422` |
| `POST` | `/api/v1/auth/refresh` | Anyone, no token | `200` a new access token and refresh token | `400`, `401`, `409` |
| `POST` | `/api/v1/auth/sign-out` | Signed-in user | `204` | `401` |
| `POST` | `/api/v1/auth/guest` | Anyone, no token | `200` a guest token | — |
| `PUT` | `/api/v1/me/password` | Signed-in user with a phone number | `204` | `400`, `401`, `422` |
| `PUT` | `/api/v1/me/google` | Signed-in user | `204` | `400`, `401`, `409`, `422` |

Registration takes three calls: `register` sends a one-time code by SMS to a `+380` number; `verify` checks the code and returns a registration token, valid for 15 minutes, that only `complete-registration` accepts; `complete-registration` takes the date of birth and the password (8 to 128 characters) and activates the account with that password, so an active account always has a way to sign in. Under 18, the registration is removed and the number can start again. A code has 6 digits, is valid for 10 minutes, works once and dies after 3 wrong attempts; a number gets one code a minute and at most five in 24 hours, for registration and reset together, and a request over either limit is answered the same but sends nothing (SEC-008).

`PUT /me/password` changes the password (8 to 128 characters; it needs `currentPassword` once the account has one), and `PUT /me/google` links Google as a second sign-in method, which takes the ID token from Google Sign-In. Google does not create accounts: `POST /auth/google` signs in only a Google account linked this way, or one of the accounts registered with Google before phone registration, which have no phone number. Accounts are never matched by email. A forgotten password is replaced with a code: `password-reset` sends one, `password-reset/confirm` takes it with the new password.

`register` and `password-reset` answer the same whether or not the number has an account or reached a code limit, and `sign-in` answers a wrong password, an unknown number and a locked account alike (SEC-007). Five wrong passwords in 15 minutes lock password sign-in and password changes for 15 minutes; a wrong `currentPassword` in `PUT /me/password` counts too. Google sign-in and password reset still work. `register`, `verify`, `sign-in`, `google`, both reset calls, `PUT /me/password` and `refresh` take 20 requests a minute per IP each. Every token response is `{ accessToken, tokenType: "Bearer", expiresIn }`; the ones that sign in add `refreshToken`.

A sign-in starts a session (SEC-005). `refresh` renews it with the refresh token and replaces that token, so the app keeps the new one. The replaced token still works for 60 seconds, so an app whose answer was lost can send it again; it gets new tokens, and the ones whose answer was lost stop working. A wrong refresh token for the session, such as a replaced one used again later, ends the session. Of two refreshes with the same token at once, the second gets `409 CONFLICT` and changes nothing; the app keeps its token and tries again. `sign-out` ends the current session, a new password ends every other session, and a password reset ends them all. An ended session's access token gets `401` on the next request, before it expires.

### Events

| Method | Path | Who | Success | Errors |
|---|---|---|---|---|
| `GET` | `/api/v1/events` | Anyone with a guest or user token | `200` a page of events and `lastUpdatedAt` | `400`, `401` |
| `GET` | `/api/v1/events/{id}` | Anyone with a guest or user token | `200` the event | `400`, `401`, `404` |
| `POST` | `/api/v1/events` | Verified organization | `201` the event + `Location` header | `400`, `401`, `422` |
| `PUT` | `/api/v1/events/{id}` | The organization that posted it | `200` the updated event | `400`, `401`, `404`, `422` |
| `POST` | `/api/v1/events/{id}/cancel` | The organization that posted it | `200` the event, now `cancelled` | `400`, `401`, `404` |
| `PUT` | `/api/v1/events/{id}/photo` | The organization that posted it | `200` the event | `400`, `401`, `404`, `413`, `415`, `422` |
| `DELETE` | `/api/v1/events/{id}/photo` | The organization that posted it | `200` the event | `400`, `401`, `404`, `422` |
| `GET` | `/api/v1/me/events` | Signed-in user | `200` a page of the organization's events | `400`, `401` |
| `GET` | `/api/v1/me/saved-events` | Signed-in user | `200` a page of saved events | `400`, `401` |
| `PUT` | `/api/v1/events/{id}/save` | Signed-in user | `204` | `400`, `401`, `404` |
| `DELETE` | `/api/v1/events/{id}/save` | Signed-in user | `204` | `400`, `401` |

`PUT /api/v1/events/{id}` **replaces** the editable fields (FR-010): its body is the same as `POST`'s (`title`, `description`, `categoryId`, `venueId`, `startsAt`, `endsAt`, and the optional `priceMin` and `priceMax`), and every other field is required. A price left out is `null`, so an edit that leaves it out makes the price unknown: the app sends back the price the event has. An event is not a draft that grows step by step, so the client sends the whole edited form and does not have to guess which fields it forgot to send; `status` and `source` cannot be sent, so an edit cannot cancel an event (that is `POST /events/{id}/cancel`). Only the organization that posted the event may edit it: anyone else, including another verified organization, gets the same `404` as for a missing event. A cancelled event cannot be edited (`422 EVENT_CANCELLED`). Missing or invalid fields give a `400` with one `details` entry per field.

`GET /api/v1/me/events` lists the caller's own events that have not ended, published and cancelled, soonest first, with no catalog window (О1, FR-009). An account that is not an organization gets an empty page.

`GET /api/v1/me/saved-events` lists the events the caller saved, the last saved first. Cancelled and past events stay in the list, so the user sees what became of them. `PUT …/save` and `DELETE …/save` are idempotent: saving twice, or removing an event that is not saved, changes nothing and answers `204`, so a request can be sent again after a lost answer.

The page of `GET /api/v1/events` carries `lastUpdatedAt` for the "last updated" notice (FR-014). It is `null` while the imported events are current. While the latest ended import run of a provider failed, a run still going not counting, the catalog keeps serving that provider's events of its last succeeded run, and `lastUpdatedAt` is when that run finished, from `import_runs` (HLD I4); the oldest such time if several providers failed. The same holds for a provider whose last succeeded run finished more than 30 hours ago (one daily run and some slack), since then the import has stopped running, e.g. its container is down, and no failed run is written. A failed provider that never succeeded has no events and gives no time. The app shows it as "Оновлено <date, time>" above the list. The value is the same on every page and with every filter. It is a field of the catalog page and not an endpoint of its own, so the catalog gets the one timestamp it shows with the request it already makes (catalog access, rule 1), and provider names stay inside the server.

`GET /api/v1/events` query parameters (FR-007):

| Parameter | Type | Default | Out of range |
|---|---|---|---|
| `categoryIds` | UUIDs, repeated (`categoryIds=a&categoryIds=b`) or comma-separated (`categoryIds=a,b`) | any category | More than 20, or one that is not a UUID: `400`. An unknown id matches no event |
| `from` | date | today | Before today: clamped to today, the catalog shows only upcoming events (FR-006) |
| `to` | date | end of the catalog window (today + 28 days) | Past the window: clamped to its end. Before `from`: `400` |
| `venueId` | UUID | any venue; used when a map pin is tapped (FR-013) | — |
| `lat`, `lng`, `radiusKm` | numbers: a point and a radius in kilometres | anywhere | Only together, else `400`. `lat` outside −90…90, `lng` outside −180…180, `radiusKm` not above 0 or above 50: `400` |
| `maxPrice` | integer: hryvnias, `0` for free events | any price | Negative, not a whole number or above 1 000 000: `400`. Events with an unknown price are left out |
| `limit`, `offset` | integer | see [pagination](#pagination) | `limit` above 20: `400` |

The filters combine: an event shows when its category is any of `categoryIds`, it is at `venueId`, its venue is within `radiusKm` of `lat`, `lng`, its lowest price is at most `maxPrice`, and it overlaps the days from `from` to `to`. The distance is the great-circle distance to the venue's coordinates; the order stays soonest first, also with a point. For example, `GET /api/v1/events?categoryIds=<concerts>,<exhibitions>&lat=50.450&lng=30.524&radiusKm=3&from=2026-12-05&to=2026-12-06` lists the concerts and exhibitions of that weekend within 3 km of Maidan. The app rounds the user's coordinates to 3 decimals (about 100 m) before it sends them. Districts are not a filter yet: venues carry no district.

Dates are clamped because a user scrolling the date picker too far should just see the events that exist. `limit` is rejected because only a script asks for more than a page, and it should learn the cap rather than be silently short-changed.

### Organizations

| Method | Path | Who | Success | Errors |
|---|---|---|---|---|
| `GET` | `/api/v1/organizations/{id}` | Anyone with a guest or user token | `200` the verified organization | `400`, `401`, `404` |
| `GET` | `/api/v1/organizations/{id}/events` | Anyone with a guest or user token | `200` a page of its events | `400`, `401`, `404` |
| `GET` | `/api/v1/me/organization` | Signed-in user | `200` the request and its status | `401`, `404` |
| `PUT` | `/api/v1/me/organization` | Signed-in user | `200` the request, now `pending` | `400`, `401`, `409` |
| `PUT` | `/api/v1/me/organization/instagram` | Signed-in user with a request | `200` the organization | `400`, `401`, `404`, `422` |
| `GET` | `/api/v1/admin/organizations` | Administrator | `200` a page of requests | `400`, `401`, `404` |
| `GET` | `/api/v1/admin/organizations/{accountId}` | Administrator | `200` the request with its account | `400`, `401`, `404` |
| `POST` | `/api/v1/admin/organizations/{accountId}/approve` | Administrator | `200` the organization, now `verified` | `400`, `401`, `404`, `409` |
| `POST` | `/api/v1/admin/organizations/{accountId}/reject` | Administrator | `200` the organization, now `rejected` | `400`, `401`, `404`, `409` |
| `PUT` | `/api/v1/me/organization/logo` | Signed-in user with a request | `200` the organization | `400`, `401`, `404`, `413`, `415`, `422` |
| `DELETE` | `/api/v1/me/organization/logo` | Signed-in user with a request | `200` the organization | `401`, `404` |

`GET /organizations/{id}` and `GET /organizations/{id}/events` are the organizer page: an organization that is not verified (pending, rejected, revoked) or an account without one is `404`, so a pending request stays private. The events are its published ones that have not ended, soonest first, a page in the format of `GET /events` without `lastUpdatedAt`.

`PUT /me/organization` takes `{ name, description, officialLink }`, all required, and nothing else (`400` for any other field). It saves the first request, replaces a pending one, or sends a rejected one again; each time the request becomes `pending`. A verified or revoked organization gets `409 CONFLICT`. `GET /me/organization` answers `404` before the first request. The admin list shows pending requests first, oldest first, then the verified, rejected and revoked ones; `search` (part of the name) and `status` filter it. Approve sets `verified` and records the administrator (`verified_by`) and the time (`verifiedAt`); reject sets `rejected`, and the account may send the request again. Both work only on a pending request (`409 CONFLICT` otherwise), and an administrator cannot decide their own request (`409 CANNOT_DECIDE_OWN_REQUEST`). Every decision and every refused attempt writes a row to the audit log (SEC-004). A verification is revoked only by a ban, and the account is not notified of a decision.

`PUT /me/organization/instagram` takes `{ instagram }`, a username, a profile link or `null` (or empty) to clear it, and sets it in any verification status, as the logo is set: Instagram is a public link, not data an administrator verifies, so it never changes `verificationStatus`, and a verified organization stays verified. A request sent again keeps it. An account without a request gets `404`.

### Venues

| Method | Path | Who | Success | Errors |
|---|---|---|---|---|
| `GET` | `/api/v1/me/venues` | Signed-in user | `200` a page of the organization's venues | `400`, `401` |
| `GET` | `/api/v1/me/venues/{id}` | The organization that added it | `200` the venue | `400`, `401`, `404` |
| `POST` | `/api/v1/me/venues` | Verified organization | `201` the venue + `Location` header | `400`, `401`, `422` |

An organization publishes events only at its own venues (FR-009), so it adds them here. `POST` takes `{ name, address, location: { lat, lng } }`, all required: the name up to 100 characters, the address up to 200, and the point the organization placed on the map, which must be in Kyiv (`422 VENUE_OUTSIDE_CITY`). The list is ordered by name; an account that is not an organization gets an empty page. Another organization's venue and an imported one get `404`. Venues cannot be edited or deleted yet.

### Listings

| Method | Path | Who | Success | Errors |
|---|---|---|---|---|
| `GET` | `/api/v1/listings` | Signed-in user | `200` a page of listings | `400`, `401` |
| `GET` | `/api/v1/listings/{id}` | Signed-in user | `200` the listing | `400`, `401`, `404` |
| `POST` | `/api/v1/listings` | Signed-in user | `201` the listing + `Location` header | `400`, `401`, `422` |
| `DELETE` | `/api/v1/listings/{id}` | The author | `204` | `400`, `401`, `404` |
| `PUT` | `/api/v1/listings/{id}/photo` | The author | `200` the listing | `400`, `401`, `404`, `413`, `415`, `422` |
| `DELETE` | `/api/v1/listings/{id}/photo` | The author | `200` the listing | `400`, `401`, `404` |
| `PUT` | `/api/v1/listings/{id}/like` | Signed-in user | `200` `{ likeCount, liked }` | `400`, `401`, `404` |
| `DELETE` | `/api/v1/listings/{id}/like` | Signed-in user | `200` `{ likeCount, liked }` | `400`, `401`, `404` |
| `GET` | `/api/v1/places/reverse?lat&lng` | Signed-in user | `200` `{ name, address }` | `400`, `401`, `404`, `422`, `503` |
| `GET` | `/api/v1/places/search?q` | Signed-in user | `200` `{ items: [{ name, address, location, venueId }] }` | `400`, `401`, `503` |
| `POST` | `/api/v1/listings/{id}/requests` | Signed-in user with a complete profile | `201` the request + `Location` header | `400`, `401`, `404`, `409`, `422` |
| `GET` | `/api/v1/me/listing-requests` | Signed-in user | `200` a page of requests on the caller's listings | `400`, `401` |
| `GET` | `/api/v1/listing-requests/{id}` | The requester or the listing's author | `200` the request | `400`, `401`, `404` |
| `POST` | `/api/v1/listing-requests/{id}/accept` | The listing's author | `200` the request | `400`, `401`, `404`, `409` |
| `POST` | `/api/v1/listing-requests/{id}/decline` | The listing's author | `200` the request | `400`, `401`, `404`, `409` |
| `GET` | `/api/v1/listing-requests/{id}/contacts` | Both sides of an accepted request | `200` `{ phone, linkedAccounts }` | `400`, `401`, `404`, `422` |

`GET /places/reverse` names the point the Д2.1 place picker settles on: `name` is the place or the building there, else the street and the house; `address` is the street, the house and the district. It asks OpenStreetMap's Nominatim (`/reverse`, Ukrainian names, building zoom; data © OpenStreetMap contributors, ODbL) behind the `PlaceLookup` port, and answers points it was asked about in the last day from memory (rounded to 5 decimals, about a metre). Nominatim's policy allows one request a second for the whole app, and the import geocodes venues from the same address, so the API sends at most one every 2 seconds and the import the same (`NOMINATIM_REQUEST_INTERVAL_MS`); callers asking for the same point at once share one request. Each account may look up 30 points a minute (`PLACE_LOOKUP_RATE_LIMIT_PER_MINUTE`), then `429 RATE_LIMITED` with `Retry-After`. `lat` and `lng` are decimal numbers; a missing, empty or non-numeric one, or one out of range, is `400 VALIDATION_ERROR`. Nothing there is `404 NOT_FOUND`; a point outside Kyiv `422 PLACE_OUTSIDE_CITY`; Nominatim unreachable or failing, or 5 other points already waiting for it (about 10 seconds), `503 PLACE_LOOKUP_UNAVAILABLE` at once, and the app lets the user type the name. Guests cannot call it, since only a signed-in user posts listings.

`GET /places/search` is the place picker's search: for `q` of 2 to 100 characters it returns at most 10 suggestions, first up to 5 catalog venues whose name or address contains the text (`venueId` set), then places and addresses from Nominatim's `/search` inside Kyiv's box (`venueId` null), leaving out a place named as one of the venues. It shares `/reverse`'s client, so the one request every 2 seconds covers both, and answers the same text (case and spaces aside) from memory for an hour. Each account may search 30 times a minute (`PLACE_SEARCH_RATE_LIMIT_PER_MINUTE`), then `429 RATE_LIMITED` with `Retry-After`; the counter is apart from `/reverse`'s, so typing in the search box does not use up the map pin's lookups. The app waits for a 400 ms pause in typing, so a person typing a name sends a few requests; the Nominatim queue serves 30 a minute for the whole server anyway. Nothing found is an empty list; Nominatim unreachable or failing is `503 PLACE_LOOKUP_UNAVAILABLE`. Signed-in users only, as `/places/reverse`.

**Likes.** The heart on a post card. `PUT …/like` likes an active listing and `DELETE …/like` takes the like back; both are idempotent, so a second like or an unlike without a like changes nothing and answers `200` as the first did. The author may like their own listing. A listing that is not active, removed or unknown, is a `404` to both. Each answers the listing's `likeCount` and the caller's `liked` after the change, which the app shows in place of its optimistic guess. Guests cannot like, as they cannot read listings.

**Listing requests.** A signed-in user asks to join someone else's active listing once: their own is `422 CANNOT_REQUEST_OWN_LISTING`, a second request `409 ALREADY_REQUESTED` (not the existing one with `200`, so the app can tell a request from another device apart and reload), a listing that is not active or whose date has passed (before today in Kyiv, as the feed hides it) `404`. The requester needs a complete profile, as for matching (`422 PROFILE_INCOMPLETE`), so the author sees who asks and has a way to reach them; an organization account may ask too, since an organization is a regular account: only matching leaves organizations out (FR-003). The author gets a `listing_request` notification in the same transaction. `GET /me/listing-requests` lists the requests on the caller's listings, pending first, newest first, in pages as the feeds are. Only the listing's author accepts or declines, and only while the request is `pending`; anyone else, the requester included, gets `404`, and a request already answered `409 CONFLICT`. Accepting sends the requester a `listing_request_accepted` notification in the same transaction. **Declining sends nothing**, a product choice: the requester is not told they were turned down, and the app keeps showing their request as sent. A listing that is removed, by its author or an administrator, takes its pending requests with it: they leave the author's list, and reading or answering one is a `404` for both sides; accepted and declined ones stay readable. The contacts are those of the other side, the requester for the author and the author for the requester, in the shape of a match's: `404` until the request is accepted, also after a decline, and for anyone else (SEC-001); `422 SAFETY_NOTICE_REQUIRED` until the caller has acknowledged the safety notice, the same check and the same acknowledgment as for matches (SAFE-002). **A reported pair never meets here either** (FR-020), as in matching: when the requester or the author is banned, or one of them has reported the other, whatever came of the report, asking to join is `404` as for a listing the caller cannot see, and the author is not told; a request made before is left out of `GET /me/listing-requests`, and reading, accepting, declining it or asking for its contacts is `404` for both sides, also once accepted, so no contacts are revealed after a report. Accepting checks the pair again in its transaction. The `404` never says that a report or a ban exists.

### Matching

| Method | Path | Who | Success | Errors |
|---|---|---|---|---|
| `POST` | `/api/v1/events/{id}/applications` | Signed-in user with a complete profile | `201` the application + `Location` header | `400`, `401`, `404`, `409`, `422` |
| `GET` | `/api/v1/me/applications` | Signed-in user | `200` the caller's active applications and those with no match | `401` |
| `GET` | `/api/v1/applications/{id}` | The applicant | `200` the application | `400`, `401`, `404` |
| `POST` | `/api/v1/applications/{id}/withdraw` | The applicant | `200` the withdrawn application | `400`, `401`, `404`, `409` |
| `POST` | `/api/v1/applications/{id}/dismiss` | The applicant | `200` the dismissed application | `400`, `401`, `404`, `409` |
| `POST` | `/api/v1/applications/{id}/resume` | The applicant | `200` the application, as it is after matching | `400`, `401`, `404`, `409` |
| `GET` | `/api/v1/me/matches` | Signed-in user | `200` the caller's pending and mutual matches | `401` |
| `GET` | `/api/v1/matches/{id}` | One of the two users | `200` the match | `400`, `401`, `404` |
| `POST` | `/api/v1/matches/{id}/accept` | One of the two users | `200` the match | `400`, `401`, `404`, `409` |
| `POST` | `/api/v1/matches/{id}/decline` | One of the two users | `200` the match | `400`, `401`, `404`, `409` |
| `GET` | `/api/v1/matches/{id}/contacts` | One of the two users of a mutual match | `200` `{ phone, linkedAccounts }` | `400`, `401`, `404`, `422` |

`POST` takes `{ dates?, desiredCompany, afterEventPlans, preferredGender?, ageMin?, ageMax? }` and puts the caller in the event's pool. A single-day event has one session and needs no `dates`; an event that runs on several days has one session per day, and `dates` lists the days the caller can go, at most 366. A day must lie within the catalog window, today and the next 28 days, as the catalog does: a run of shows until May takes applications for the coming four weeks, and a later day gives `422 INVALID_SESSION_DAY`. A single-day event has no such limit. The first application to a day creates its session. Every day must be valid and open, or nothing is created. The caller needs a complete profile (`isComplete`), checked before anything else, so the app can send the user to finish it (use case E1). A day takes applications until its cutoff: an hour before it starts, or for a session of 3 hours or more, such as a museum day, 2 hours before it ends ([matching](../architecture/mechanisms/matching.md), rules 3 and 9). A caller who already has an active application for the event (`in_pool`, `paired` or `paused`) gets `409 ALREADY_APPLIED`. `nextRoundAt` gives the time of the next round, so the user is never left without an answer (PERF-003).

`GET /me/applications` lists the active applications, and those that found no match by their cutoff (`no_match`) until the caller dismisses them, soonest first day first; it is not paginated. An application cancelled because its event was cancelled, or its days are gone, leaves the list; `GET /applications/{id}` still shows it, `cancelled`, with the days it had, and the user may apply again once the event takes applications ([matching](../architecture/mechanisms/matching.md), rule 10). Dismiss takes a `no_match` application out of that list; dismissing it again changes nothing, and any other status answers `409 CONFLICT` (FR-018). Withdraw takes an application waiting in the pool (`in_pool` or `paused`) out of it on all its days (FR-031); withdrawing it again changes nothing, and the caller may apply to the event again. A `paired` application with a proposal still waiting for an answer is withdrawn too: the proposal is `cancelled` and the other user returns to the pool (use case A5). An application with a mutual match, or with another status, answers `409 CONFLICT`. Someone else's application is a `404`. Resume puts a `paused` application back in the pool: the user's "yes" to continuing after a proposal they left unanswered ([matching](../architecture/mechanisms/matching.md), rule 6). It is matched at once in open mode, or ends `no_match` when none of its days takes applications any more, so the answer gives its status after matching. Resuming an application already in the pool or paired changes nothing, so a repeated resume does not fail; any other status answers `409 CONFLICT`.

A proposal moves both applications to `paired`. `GET /me/matches` lists the caller's matches still waiting for answers and the mutual ones, soonest shared day first; it is not paginated. Accept and decline take the same per-event lock as the rounds, so no answer crosses a round (rule 7). Accepting when the other has accepted makes the match `mutual`; accepting again changes nothing. Declining, even after accepting, sends both users back to the pool and keeps them apart at this event (rule 5); declining again changes nothing. A match that is no longer waiting for answers, including a mutual one for decline, answers `409 CONFLICT`. The contacts are `{ phone, linkedAccounts }` of the other user: `phone` only if they share it and have one, otherwise `null`. Until the match is mutual they answer `404`, as does any match the caller is not part of (SEC-001). A mutual match answers `422 SAFETY_NOTICE_REQUIRED` until the caller has acknowledged the safety notice with `POST /me/profile/safety-notice` (SAFE-002). One acknowledgment per user unlocks all their matches. Its body `{ dontShowAgain }` sets `safetyNotice` to `hidden` when true and to `acknowledged` when false. A mutual match whose event, or every shared day, is cancelled becomes `cancelled`: it leaves `GET /me/matches`, and its contacts answer `404` ([matching](../architecture/mechanisms/matching.md), rule 10). A proposal not answered by `validUntil` becomes `expired`: a user who accepted returns to the pool, and one who did not answer is `paused`, or `removed` at their second unanswered proposal ([matching](../architecture/mechanisms/matching.md), rule 6).

The users are told in their inbox and by push: both get `match_proposed` for a new proposal, and whoever has not answered gets `respond_soon` 4 hours before `validUntil` (halfway through a proposal shorter than 8 hours). A mutual match sends both `match_mutual`, and a decline sends the other `not_a_match`; accepting alone sends nothing, so the other's answer stays hidden. An expired proposal sends `not_a_match` to a user who accepted, and `continue_matching`, or `removed_from_matching` (inbox only), to one who did not answer (`no_match_found` when none of their days is open any more); an application that finds no match by its cutoff gets `no_match_found`.

### Profile and Interests

| Method | Path | Who | Success | Errors |
|---|---|---|---|---|
| `GET` | `/api/v1/interests` | Signed-in user | `200` all interests (not paginated) | `401` |
| `GET` | `/api/v1/me/profile` | Signed-in user | `200` the profile | `401`, `404` |
| `POST` | `/api/v1/me/profile` | Signed-in user | `201` the profile + `Location: /api/v1/me/profile` | `400`, `401`, `409` |
| `PATCH` | `/api/v1/me/profile` | Signed-in user | `200` the updated profile | `400`, `401`, `404`, `409` |
| `PUT` | `/api/v1/me/profile/interests` | Signed-in user | `200` the updated profile | `400`, `401`, `404`, `422` |
| `PUT` | `/api/v1/me/profile/linked-accounts` | Signed-in user | `200` the updated profile | `400`, `401`, `404`, `422` |
| `PUT` | `/api/v1/me/profile/photo`, `/api/v1/me/profile/cover` | Signed-in user | `200` the updated profile | `400`, `401`, `404`, `413`, `415`, `422` |
| `DELETE` | `/api/v1/me/profile/photo`, `/api/v1/me/profile/cover` | Signed-in user | `200` the updated profile | `401`, `404` |
| `POST` | `/api/v1/me/profile/safety-notice` | Signed-in user | `200` the profile with the new `safetyNotice` | `400`, `401`, `404` |
| `GET` | `/api/v1/images/{id}` | Signed-in user; a guest for event covers and logos | `200` the picture, `image/webp` | `400`, `401`, `404` |

**Pictures.** An upload sends the picture itself as the body with its `Content-Type` (`image/jpeg`, `image/png` or `image/webp`, up to 10 MiB), not JSON or a form, and the area the user picked in the crop preview as fractions of the picture in the query: `cropLeft`, `cropTop`, `cropWidth`, `cropHeight`, measured after the EXIF rotation. The server cuts the largest area of the exact shape inside it, around its centre: a square for the photo and an organization's logo, 390:200 for the cover, 2:1 for a listing and an event's cover. Another `Content-Type` is `415 UNSUPPORTED_MEDIA_TYPE`, a file that is not such a picture `422 INVALID_IMAGE`. A new upload replaces the old picture, which is deleted; `DELETE` without a picture changes nothing. Pictures are served only through `GET /images/{id}`, never as public links (TM-14). A guest token gets only event covers and organization logos, which the catalog shows, and `404` for a picture of a person; an id never changes its picture, so the response is cached for good (`Cache-Control: private, max-age=31536000, immutable`). How they are stored: [HLD §2.3](../architecture/high-level-design.md#23-uploaded-pictures).

Onboarding goes in steps (FR-002). The first step, `POST /me/profile`, takes only the required `username` and `displayName`. Every later step and the edit screen use `PATCH /me/profile`, which takes any of `displayName`, `username`, `description`, `occupation`, `communicationFormat`, `gender` with `genderDescription` for `other`, and `sharePhone`; only the fields sent change, and an empty body is a `400`. `PUT /me/profile/interests` takes `{ "interestIds": [...] }` and replaces the whole set, so the client sends what the user ticked rather than adding and removing one by one; a repeated id counts once, an empty list clears the set. Ids come from `GET /interests`; an unknown one is `422 REFERENCE_NOT_FOUND` and nothing changes. `PUT /me/profile/linked-accounts` takes `{ "linkedAccounts": [{ "network", "username" }] }` and replaces the whole set the same way; a `network` that appears twice is a `400`, an empty list is `422 CONTACT_REQUIRED`. `username` may be a nickname with or without `@` or a pasted profile link (`t.me/…`, `instagram.com/…`, `tiktok.com/@…`, `facebook.com/…` or `facebook.com/profile.php?id=…`, `wa.me/…`); the server keeps the bare handle. A username that does not fit its social network, or a link to a page that is not a profile (a post, a group, an invite), is `422 INVALID_SOCIAL_HANDLE` with `details` naming it. The rules live in [`social-networks.ts`](../../src/core/common/social-networks.ts), which the organization's Instagram uses too.

A profile that does not exist yet is a `404` on `GET` and `PATCH`, and on the interests and linked-accounts `PUT`: the client answers it by starting onboarding with `POST`. A second `POST` is `409 PROFILE_EXISTS`. A username another user already has, in any letter case, is `409 USERNAME_TAKEN`, on `POST` and on `PATCH`; a user may change the case of their own username.

### Categories

| Method | Path | Who | Success | Errors |
|---|---|---|---|---|
| `GET` | `/api/v1/categories` | Anyone with a guest or user token | `200` the active categories | `401` |
| `GET` | `/api/v1/admin/categories` | Administrator | `200` all categories, with `isActive` | `401`, `404` |
| `GET` | `/api/v1/admin/categories/{id}` | Administrator | `200` the category | `400`, `401`, `404` |
| `POST` | `/api/v1/admin/categories` | Administrator | `201` the category + `Location` header | `400`, `401`, `404`, `409` |
| `PATCH` | `/api/v1/admin/categories/{id}` | Administrator | `200` the updated category | `400`, `401`, `404`, `409` |
| `DELETE` | `/api/v1/admin/categories/{id}` | Administrator | `204` | `400`, `401`, `404`, `409` |

`POST` takes `{ name, isActive? }` (active by default); `PATCH` takes either field, so the same call renames, deactivates or reactivates. A duplicate name is a `409`. The category lists are not paginated.

### Moderation

| Method | Path | Who | Success | Errors |
|---|---|---|---|---|
| `POST` | `/api/v1/reports` | Signed-in user | `204` | `400`, `401`, `422` |
| `GET` | `/api/v1/admin/report-cases` | Administrator | `200` a page of cases | `400`, `401`, `404` |
| `GET` | `/api/v1/admin/report-cases/{id}` | Administrator | `200` the case with its reports | `400`, `401`, `404` |
| `POST` | `/api/v1/admin/report-cases/{id}/ban` | Administrator | `200` the resolved case | `400`, `401`, `404`, `409` |
| `POST` | `/api/v1/admin/report-cases/{id}/remove-listing` | Administrator | `200` the resolved case | `400`, `401`, `404`, `409` |
| `POST` | `/api/v1/admin/report-cases/{id}/dismiss` | Administrator | `200` the resolved case | `400`, `401`, `404`, `409` |

`POST /reports` takes `{ username, reason, comment? }` to report a user, matched in any letter case, or `{ listingId, reason, comment? }` to report someone else's active listing; a body with both or neither is a `400`. A report joins the open case of the reported user or listing, or opens one; after a case is resolved, the next report opens a new one. The case list is oldest first, open cases by default, `?status=resolved` for the others. Ban sets the account to `banned` and ends all its sessions, so its next request gets `401` and it cannot sign in again. It also marks the user's listings `removed`, revokes their organization (a pending request is rejected) and cancels its upcoming events, as if the organization had cancelled them, and cancels their applications, proposals and mutual matches: the other user no longer sees the contacts, gets `not_a_match` for a proposal or `match_cancelled` for a mutual match, and returns to the pool ([matching](../architecture/mechanisms/matching.md), rule 11); remove-listing marks the listing `removed`, so it leaves the feed and `GET /listings/{id}` answers `404`, as after the author deletes it; dismiss closes the case without action. Ban works only on account cases and remove-listing only on listing cases; the other kind of case gets `409 CONFLICT`. Ban on a case already resolved as banned applies the ban again, so a ban that failed halfway can be retried; this also bans again a user who was unbanned in the database since, so after an unban the old case is left alone. Remove-listing on a case already resolved as removed removes the listing again in the same way. Otherwise all three answer `409 CONFLICT` for a resolved case. All three answer `409 CANNOT_RESOLVE_OWN_CASE` for a case about the calling administrator or their listing, and ban answers `409 CANNOT_BAN_ADMIN` for a reported administrator, whose role is removed in the database first. A report on a banned user is answered `204` like any other but not stored, so the reporter does not learn about the ban. Filed reports, bans, listing removals, dismissals and refused attempts each write a row to the audit log (SEC-004); the IP address is not recorded yet. There is no limit on reports yet: since every report counts (FR-026), one user can raise a case's `reportCount` by reporting again; a per-reporter limit is a known gap.

### Notifications

| Method | Path | Who | Success | Errors |
|---|---|---|---|---|
| `GET` | `/api/v1/me/notifications` | Signed-in user | `200` a page of the caller's notifications | `400`, `401` |
| `POST` | `/api/v1/notifications/{id}/read` | The recipient | `200` the notification | `400`, `401`, `404` |
| `PUT` | `/api/v1/me/push-token` | Signed-in user | `204` | `400`, `401` |
| `DELETE` | `/api/v1/me/push-token` | Signed-in user | `204` | `401` |

`GET /me/notifications` lists the caller's notifications, read and unread, newest first, in pages of `limit` (at most 20) from `offset`, as the feeds are ([pagination](#pagination)): the inbox keeps growing, unlike the lists of applications and matches. The app reads it when the inbox opens and each time the catalog comes into view (HLD I1). Read sets `readAt`; reading again changes nothing and keeps the first time. Someone else's notification is a `404`, as one that does not exist (SEC-001).

`PUT /me/push-token` takes `{ pushToken, platform }`: the Expo push token of the app on this device (`ExponentPushToken[…]` or `ExpoPushToken[…]`; anything else is a `400`) and `ios` or `android`. The token belongs to the session of the access token, one per session: a new token replaces the session's last one, and a token another account or session registered moves to this one, as when someone else signs in on the same phone; neither is an error. The token is personal data and is never returned: both endpoints answer `204` with no body. `DELETE /me/push-token` removes the session's token, and answers `204` also when there is none. A session's token goes when the session ends: on sign-out, a password change or reset, a ban, and a refresh with a stolen or replayed token. An expired session keeps it, since nothing cleans up expired sessions, so its device still gets the account's pushes. Each notification is pushed to every registered device of the account ([notifications](../architecture/mechanisms/notifications.md#interface)); without one, its push is skipped and the inbox is the only channel, as it always is on the web.

### Admin

| Method | Path | Who | Success | Errors |
|---|---|---|---|---|
| `GET` | `/api/v1/admin/stats` | Administrator | `200` `{ users, events, matches, openReports, backup }` | `401`, `404` |
| `GET` | `/api/v1/admin/backups` | Administrator | `200` `{ status, items }` | `401`, `404` |
| `GET` | `/api/v1/admin/accounts` | Administrator | `200` a page of accounts | `400`, `401`, `404` |
| `GET` | `/api/v1/admin/accounts/{id}` | Administrator | `200` the account with its profile and organization | `400`, `401`, `404` |
| `GET` | `/api/v1/admin/events` | Administrator | `200` a page of events | `400`, `401`, `404` |
| `GET` | `/api/v1/admin/events/{id}` | Administrator | `200` the event | `400`, `401`, `404` |
| `GET` | `/api/v1/admin/venues` | Administrator | `200` a page of venues | `400`, `401`, `404` |
| `GET` | `/api/v1/admin/venues/{id}` | Administrator | `200` the venue | `400`, `401`, `404` |

`users` counts active accounts; `events` counts published events that have not ended; `matches` counts every match proposed; `openReports` counts open report cases (FR-030). `backup` is `{ lastSucceededAt, overdue }`: `overdue` when the last nightly backup failed or is more than 26 hours old; `null` where none has run. `/admin/backups` gives the same status and the last 30 nights, newest first. A failed night carries a reason code (`unreachable`, `auth_failed`, `timeout`, `locked`, `unreadable`, `failed`); hosts, users and error messages stay in the server log.

The admin panel lists everything in pages of 20 ([pagination](#pagination)). Accounts come newest first, filtered by `role`, `status` and `search`: an account id, or part of a username or display name. An account shows its role, status, sign-in methods, age, registration time, profile and organization request; never its phone number or date of birth. Events come in any status, imported or not: `period=upcoming` (the default) lists those not ended, soonest first, `past` the ended ones, latest first; `search` (part of the title), `source`, `status`, `organizationId`, `venueId` and `categoryId` filter them. Venues come by name, imported ones too, filtered by `search` (part of the name or address), `source` and `organizationId`. Events and venues carry `organization: { accountId, name }`, `null` for imported ones. Searches ignore letter case; an empty `search` is a `400`.

### System

| Method | Path | Who | Success | Errors |
|---|---|---|---|---|
| `GET` | `/health` | Anyone, no token | `200` `{ "status": "healthy", "checks": { "database": "up" } }` | `503` with the same body, `"status": "unhealthy"` and the dependency that is down (`"database": "down"`), not an `ErrorResponse`; the database must answer within 2 s, and the cause is only logged |
| `GET` | `/api/v1/app-version` | Anyone, no token | `200` `{ "minimumVersion": "1.2.0" }`: the oldest phone app version still served, from `MIN_APP_VERSION`; the app asks it at launch and shows the update screen when it is older (FR-033) | — |

`400` on an endpoint with an `{id}` covers an id that is not a UUID. The `422` codes of each endpoint are listed under [business-rule codes](#business-rule-codes-422).

The listing feed shows active listings dated today or later. A listing cannot be posted for a past date; once its date has passed, it is kept and can still be read by id. Deleting a listing marks it `removed` rather than erasing the row, since a report case may point at it; from then on it is a `404` like any missing listing. An administrator's removal of a reported listing does the same (FR-028).

## 4. Design Decisions

### Why Code-First?

The endpoints are written in NestJS, and each one is declared with `@Endpoint`, which carries its path, its zod request schemas and every response. The same declaration drives both request validation and the OpenAPI document, so the spec cannot drift from what the server actually does. The types come from the schemas too, so a handler that returns the wrong shape does not compile. Writing the YAML by hand would mean keeping two copies in sync.

### Pagination

The event and listing feeds use offset pagination: `limit` (default 20, maximum 20; a larger value is a `400` error) and `offset` (default 0). The maximum is low on purpose, so the catalog cannot be copied in a few requests ([catalog access](../architecture/mechanisms/catalog-access.md), rule 2). A page may hold fewer than `limit` items, or none, while `hasMore` is still `true` (the listing feed leaves out listings whose author has no profile), so a client keeps loading while `hasMore` is `true` and moves `offset` by `limit`, not by the number of items it got.

```json
{
  "items": [ ... ],
  "page": { "limit": 20, "offset": 40, "hasMore": true }
}
```

There is no `total`: the client only needs to know whether to load more, and a total would tell a scraper how big the catalog is.

### Actions as Sub-Resources

Cancelling an event is `POST /events/{id}/cancel`, not `DELETE`, because the event is not removed: it stays readable with `status: cancelled`, and the users who picked it are notified (FR-011). Cancelling an event that is already cancelled returns `200` again and notifies nobody, so a retried request is harmless.

### Administration Endpoints

Everything administrators manage lives under `/api/v1/admin/*` (HLD I1), apart from the read endpoints everyone uses. So `GET /categories` always means the same thing (the active categories), and the admin screen asks `GET /admin/categories` for all of them, instead of one endpoint whose answer depends on the caller's role or a `showInactive` flag. A caller who is not an administrator gets a `404` from any `/admin` endpoint, under the no-`403` rule below, so the admin API does not reveal that it exists.

### Deleting a Category

Events and listings refer to their category, so a category can only be deleted while nothing uses it; otherwise the answer is `409 CONFLICT` with the advice to deactivate it instead. The database enforces this (`ON DELETE RESTRICT`) and the repository turns the foreign-key error into `CONFLICT`. The catalog module could not check on its own: listings are another module's table, and asking the listings module would create a dependency cycle (HLD §2.2).

### Error Handling

#### Status Codes

Every endpoint declares exactly one success status. The server refuses to start if an endpoint declares none or several.

##### Success

| Status | When | Body |
|---|---|---|
| `200 OK` | The request succeeded: a read, or an update that returns the updated object | The object |
| `201 Created` | A new object was created | The created object, plus a `Location` header with its URL |
| `204 No Content` | A delete succeeded, or an action with nothing to return | None (the server refuses to start if a 204 declares a body schema) |

##### Errors

Every error has the `ErrorResponse` body: `{ "error": { "code", "message", "details"? } }`. Clients branch on `code`, never on `message`.

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "The request is invalid",
    "details": [{ "location": "params", "field": "id", "message": "Invalid UUID" }]
  }
}
```

| Status | `code` | When |
|---|---|---|
| `400 Bad Request` | `VALIDATION_ERROR` | Params, query or body do not match the schema, and `details` lists every invalid field. Also a body that is not valid JSON or a URL with broken encoding; those have no `details`, since no single field is at fault. A body with fields the endpoint does not accept gets one `details` entry with an empty `field`; the unknown names are not echoed back |
| `401 Unauthorized` | `UNAUTHENTICATED`, `INVALID_CREDENTIALS`, `INVALID_REFRESH_TOKEN` | `UNAUTHENTICATED`: no access token, an invalid or expired one, one of an ended session, or a registration token outside `complete-registration`. `INVALID_CREDENTIALS`: sign-in with a wrong phone number or password, or a Google account no account linked; it does not say which. `INVALID_REFRESH_TOKEN`: the session expired or was ended, or the refresh token was already replaced; the app signs in again |
| `404 Not Found` | `NOT_FOUND` | The resource does not exist, **or the caller may not access it**, or no route matches (including a wrong method on an existing path) |
| `409 Conflict` | `CONFLICT`, or one code per business rule (see below) | The request conflicts with the current state, e.g. a duplicate category name, or deleting a category that is in use |
| `413 Content Too Large` | `PAYLOAD_TOO_LARGE` | The body is larger than 100 KiB, or an uploaded picture larger than 10 MiB |
| `415 Unsupported Media Type` | `UNSUPPORTED_MEDIA_TYPE` | An upload's `Content-Type` is not one of the picture types it accepts |
| `422 Unprocessable Content` | one code per business rule | The body is valid, but a business rule forbids the action |
| `429 Too Many Requests` | `RATE_LIMITED` | A rate limit was hit (SEC-007), with `Retry-After` in seconds: the limits per token and per IP over all endpoints, the auth endpoints' own limit per IP, or the per-account limits of `GET /places/reverse` and `GET /places/search`, each with its own counter ([catalog access](../architecture/mechanisms/catalog-access.md), rule 4) |
| `500 Internal Server Error` | `INTERNAL_ERROR` | Anything unexpected; details are logged, never returned |
| `503 Service Unavailable` | `SERVICE_UNAVAILABLE`, `PHONE_CODES_UNAVAILABLE`, `PLACE_LOOKUP_UNAVAILABLE` | `SERVICE_UNAVAILABLE`: a database call ran out of time (no free connection, or a statement or lock wait over its limit); the cause is logged, never returned, and the client may retry later. `PHONE_CODES_UNAVAILABLE`: `POST /auth/register` while codes to phone numbers are switched off (`MESSAGING_PROVIDER=disabled`) or TurboSMS refused the SMS, and `POST /auth/password-reset` while codes are switched off; a reset SMS goes out after the answer, so its failure is only logged. `PLACE_LOOKUP_UNAVAILABLE`: `GET /places/reverse` or `GET /places/search` cannot reach OpenStreetMap, or too many lookups are waiting for it |

**No `403`.** A caller who may not access a resource gets the same `404` as if it did not exist, so the API never reveals that it exists (SEC-001, e.g. a match that is not mutual yet).

##### Business-Rule Codes (`422`)

| `code` | Endpoint | When |
|---|---|---|
| `ORGANIZATION_NOT_VERIFIED` | `POST /events`, `PUT /events/{id}`, `PUT` and `DELETE /events/{id}/photo`, `POST /me/venues` | The caller is not an organization, or its verification is not `verified` |
| `ORGANIZATION_CANNOT_APPLY` | `POST /events/{id}/applications` | The caller is a verified organization; organization accounts do not take part in matching (FR-003) |
| `REFERENCE_NOT_FOUND` | `POST /events`, `PUT /events/{id}`, `POST /listings`, `PUT /me/profile/interests`, `POST /reports` | A referenced category is missing or deactivated, a venue is not one of the organization's own, a referenced event does not exist, an interest id is not in the list, no user has the reported username, or no active listing has the reported id. The message names which |
| `EVENT_ENDS_BEFORE_START` | `POST /events`, `PUT /events/{id}` | `endsAt` is not after `startsAt` |
| `VENUE_OUTSIDE_CITY` | `POST /me/venues` | The venue's location is outside Kyiv |
| `PLACE_OUTSIDE_CITY` | `POST /listings`, `GET /places/reverse` | The listing's place, or the point to name, is outside Kyiv; `details` names `place.location`, or for `GET /places/reverse` each coordinate outside Kyiv's bounding box: `lat`, `lng` or both |
| `UNDERAGE` | `POST /auth/complete-registration` | The date of birth is less than 18 years ago, by the Kyiv date (SAFE-001); the registration is removed |
| `INVALID_CODE` | `POST /auth/verify`, `POST /auth/password-reset/confirm` | The code is wrong, expired, already used, or has failed 3 times |
| `WRONG_PASSWORD` | `PUT /me/password` | The account has a password and `currentPassword` is missing or wrong, or the account is locked after five wrong passwords |
| `PHONE_REQUIRED` | `PUT /me/password` | The account has no phone number to sign in with: one registered with Google before phone registration |
| `INVALID_GOOGLE_TOKEN` | `PUT /me/google` | The Google ID token is invalid, expired or issued to another app |
| `EVENT_CANCELLED` | `PUT /events/{id}`, `PUT` and `DELETE /events/{id}/photo`, `POST /listings`, `POST /events/{id}/applications` | The event is cancelled, so it can no longer be edited, have its cover changed, have listings posted for it or take applications |
| `CONTACT_REQUIRED` | `PUT /me/profile/linked-accounts` | The list is empty; a profile keeps at least one network for a mutual match to see |
| `INVALID_SOCIAL_HANDLE` | `PUT /me/profile/linked-accounts`, `PUT /me/organization/instagram` | A username does not fit its social network, or a link points at a page that is not a profile; `details` names the field, e.g. `linkedAccounts.1.username` or `instagram` |
| `LISTING_DATE_IN_PAST` | `POST /listings` | `date` is before today, Kyiv time |
| `CANNOT_REPORT_SELF` | `POST /reports` | The username or the listing is the caller's own |
| `PROFILE_INCOMPLETE` | `POST /events/{id}/applications`, `POST /listings/{id}/requests` | The profile lacks a communication format, a gender, an interest or a linked account, or there is no profile; the app sends the user to complete it |
| `CANNOT_REQUEST_OWN_LISTING` | `POST /listings/{id}/requests` | The listing is the caller's own |
| `APPLICATIONS_CLOSED` | `POST /events/{id}/applications` | The cutoff of a picked day has passed: an hour before it starts, or for a session of 3 hours or more, 2 hours before it ends |
| `INVALID_IMAGE` | `PUT /me/profile/photo`, `PUT /me/profile/cover`, `PUT /listings/{id}/photo`, `PUT /events/{id}/photo`, `PUT /me/organization/logo` | The file is not a JPEG, PNG or WebP picture, is broken, or has over 60 megapixels |
| `INVALID_SESSION_DAY` | `POST /events/{id}/applications` | The event does not run on one of `dates`, one of them is after the catalog window, or the event runs on several days and `dates` is missing |

A reference that cannot be used is a `422`, not a `404`: the URL exists, it is a value in the body that is wrong.

##### Business-Rule Codes (`409`)

| `code` | Endpoint | When |
|---|---|---|
| `USERNAME_TAKEN` | `POST /me/profile`, `PATCH /me/profile` | Another profile already has this username; the comparison ignores letter case (unique index on `lower(username)`) |
| `PROFILE_EXISTS` | `POST /me/profile` | The account already has a profile; continue with `PATCH` |
| `ALREADY_APPLIED` | `POST /events/{id}/applications` | The caller already has an active application for this event |
| `ALREADY_REQUESTED` | `POST /listings/{id}/requests` | The caller has already asked to join this listing, whatever the author answered |
| `GOOGLE_ACCOUNT_TAKEN` | `PUT /me/google` | Another account linked this Google account |
| `GOOGLE_ALREADY_LINKED` | `PUT /me/google` | The account has another Google account linked; linking the same one again changes nothing |
| `CANNOT_RESOLVE_OWN_CASE` | `POST /admin/report-cases/{id}/ban`, `…/remove-listing`, `…/dismiss` | The case is about the calling administrator or their listing; another administrator resolves it |
| `CANNOT_BAN_ADMIN` | `POST /admin/report-cases/{id}/ban` | The reported user is an administrator; their role is removed in the database first |
| `CANNOT_DECIDE_OWN_REQUEST` | `POST /admin/organizations/{accountId}/approve`, `…/reject` | The request is the calling administrator's own; another administrator decides it |

### Trying It Out

The server needs its key files: run `npm run keys:generate` and copy the key lines from `.env.example` into `.env`. Set `GOOGLE_CLIENT_IDS` to the client id of the Google OAuth web client the app uses; until then Google sign-in refuses every token.

Get a token from an Auth endpoint, then in Swagger UI (`/api-docs`) click **Authorize** and paste the `accessToken`; with curl, send `Authorization: Bearer <token>`. Access tokens last 60 minutes; `POST /api/v1/auth/refresh` with the `refreshToken` gets a new one.

- **Guest** (catalog reads only): `POST /api/v1/auth/guest`.
- **New account:** `POST /api/v1/auth/register`, read the code in the server's console, `POST /api/v1/auth/verify`, then `POST /api/v1/auth/complete-registration` with the registration token, the date of birth and a password. With `MESSAGING_PROVIDER=turbosms` and the TurboSMS variables in `.env`, the code arrives by SMS instead. There are no shared development accounts.
- **Administrator:** set your account's `role` to `admin` in the database ([local database](../../README.md#local-database)), then sign in again: the role is part of the access token.

Everything is in the database. A new local database has no events or venues until the [event import](../../README.md#event-import) runs, and no organizations or listings; there is no development seed, and the e2e tests insert their own data.

## AI Usage Note

Drafted with Claude from the project's requirements, data model and architecture documents, and extended with Claude as endpoints were added. The tables were compared with the generated [`openapi-generated.yaml`](openapi-generated.yaml), and the rules are covered by the e2e tests. Reviewed and edited by Viktoriia Baran.
