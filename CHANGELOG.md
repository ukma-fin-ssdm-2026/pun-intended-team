# Changelog

All notable changes to Nearby, the API and the app, are recorded here.

## [Unreleased]

## [1.3.0] - 2026-12-08

### Added

- Organization accounts stay out of matching: a verified organization cannot ask for a match (`422 ORGANIZATION_CANNOT_APPLY`) and does not see «Знайти метч», and one verified after it applied is never proposed.
- Rate limits on every endpoint but `/health`: 100 requests a minute per guest or account and 1000 per IP address, answered with `429 RATE_LIMITED` and `Retry-After`; the app says «Забагато запитів» and to try again in a minute.
- Matching after the last round: a user who asks for a match close to the event, or comes back after a decline, gets a proposal at once if someone suitable is still waiting. A user still without a match at the cutoff is told so and can pick another event or post a listing.
- Match notifications: both users are told of a new proposal and of a mutual match, and a user who has not answered is reminded before the proposal ends. After a decline, the other user is told it is not a match this time.
- A reminder 3 hours before the event to everyone who asked for a match at it and has not withdrawn.
- Proposals that end unanswered: whoever accepted is matched again, and a user who did not answer is asked whether to keep searching, or leaves the search after a second unanswered proposal and can apply again.
- A push also shows while the app is open, and tapping one opens what it is about: the Метчі tab, the event or the request.
- Sign-up by phone again: the code comes by SMS. Google stays as a way to sign in.
- Photos: a profile photo and cover, a photo on a listing, an event cover and an organization's logo.
- Saved events are kept on the account and listed in the profile.
- An event's price, on its page, and a price filter in the catalog. The catalog also filters by several categories at once and by distance.
- Asking for a match also says whom the user wants to go with: gender and age range.
- Listings: likes, a place on the map, and a request to join that the author accepts or declines; once accepted, both see each other's contacts.
- Organizations sign up as accounts of their own through «Для організацій» on the web, add their venues on the map, see their events, and have a public page with their Instagram.
- When an event moves or is cancelled, the people who applied or were matched are told what it means for them, and a match whose day is gone is cancelled.
- The safety notice shows on every match, and contacts appear only after it is acknowledged.
- An unfinished profile is restored when the user comes back to it.
- An outdated app build or an unsupported browser shows a notice to update.
- Administrators get lists of accounts, events, venues and organizations, and sign-ins, password changes and moderation decisions are kept in an audit log for 90 days.
- The app checks for new notifications every 45 seconds while it is open.
- The event page shows its venue on a map. Maps stay light in dark mode.
- A post being written can be cancelled. If it already has text, a photo or a place, the app asks «Скасувати допис?» first.

### Changed

- The app has a new look, built on the team's Figma design: a coral gradient behind the headers, dark-glass badges on event covers, and new onboarding, sign-up, profile, matching and listings screens.
- On a desktop browser Nearby is now laid out as a website instead of a stretched phone screen. The onboarding is a landing page, and every page shares one layout with a header that stays at the top and an account menu. The catalog keeps its categories, search and filters in view while scrolling, event and profile pages have a side column, and dialogs open in the centre of the screen.

### Fixed

- A ban now also takes the user's listings out of the feed, cancels the events of their organization and ends their matches: the people matched with them no longer see their contacts, are told the match is off and are matched again.
- A notification in the inbox now says the same as its push.
- Saved imported events show their image.
- A long event name is no longer cut on the event page.
- Cropping a photo no longer crashes the app on iOS.
- The filters dialog on desktop is no longer cut off at the bottom.

## [1.2.0] - 2026-11-16

### Added

- Real events: the catalog shows Kyiv events of the next four weeks, imported from ArtWizard and Karabas.
- Reporting a listing: `POST /reports` takes either `username`, to report a user, or `listingId`, to report a listing, and the report sheet on someone else's listing reports it. Administrators see listing cases with the listing and its author, and `POST /admin/report-cases/{id}/remove-listing` removes the listing and resolves the case.
- Organization verification: an account requests organization status with a name, a description and an official link (`PUT /me/organization`) and sees its status on the organization settings screen. Administrators verify or reject requests on the new Organizations page of the admin panel (`/admin/organizations`).
- Time limits on the API's database calls: when the database does not answer in time, the request ends with 503 instead of never returning.
- A Backups page in the admin panel lists the nightly backups of the last 30 days with their status, and the admin overview warns when a backup needs attention.
- Asking for a match at an event: the user picks the kind of company, the plans after the event and, for an event on several days, the days that suit them. The Метчі tab lists the user's applications, which can be withdrawn until a match is mutual.
- Matching: users waiting at the same event are paired by shared interests, the kind of company and the plans after the event, in rounds before it. Each accepts or declines the proposal, and a mutual match shows the other's contacts.
- A real map on the map tab: a pin for each Kyiv venue with upcoming events, showing how many. A pin opens the venue's events, and the filters and the search narrow the pins.
- Notifications: the Сповіщення screen lists the user's notifications, and on Android they also arrive as pushes. The first one tells a user that their report was received.
- Events that ArtWizard or Karabas no longer lists are shown as cancelled.
- A show that runs on many days, such as a play every evening or a museum open daily, is one event, and users can ask for a match on any of its days.
- An event without a known end time shows only its start, «з 19:00», and an exhibition running now shows only its dates.
- When the latest events could not be imported, the catalog says when they were last updated: «Оновлено …».

### Changed

- Events, venues, organizations and listings are kept in the database, so they are no longer lost when the API restarts, and the app shows them instead of sample data: the catalog with its filters, the event page, the listings, and publishing, editing and cancelling an organization's events.
- The `reportUser` operation, and the MCP tool of the same name, is now `createReport`, since it reports listings too.
- `/health` checks the database. A deploy whose API cannot reach the database is now rolled back.
- Categories are named in Ukrainian. Administrators can no longer add a category whose name differs from an existing one only in capital letters, spaces or the apostrophe, such as «Стендап» and «стендап».

### Fixed

- A failed nightly backup is tried again the same night, and a copy is kept only if it can be read back. A failed backup used to skip the day without notice.
- Profile edit shows «Повторити» when the interests fail to load, instead of hiding «+ ще».
- A short connection drop while the app renews the session no longer signs the user out.
- A rollback after a failed deploy names the migrations the previous version does not know, instead of only reporting "rolled back".

### Refactoring

- The error filter answers a NestJS 403 as 404 from its status table instead of a separate check, after characterization tests recorded its behaviour. Technique: Substitute Algorithm, the closest entry in Fowler's catalog.

## [1.1.1] - 2026-11-01

### Refactoring

- Durations use shared time constants instead of hand-written arithmetic. Technique: Replace Magic Number with Symbolic Constant.

## [1.1.0] - 2026-11-01

### Added

- Reporting a user by username, with a reason and an optional comment; repeated reports on one user are grouped into one case.
- Admin endpoints to review report cases and ban the reported user, which ends all their sessions, or dismiss the case; each action is recorded in the audit log.
- Platform statistics for administrators: active users, upcoming events, matches and open report cases.
- Admin pages in the web app at `/admin`: statistics, report cases with Ban and Dismiss, and category management. They open on a computer; administrators find a link on the profile tab.
- The report sheet in the app sends reports to the API.
- The app's own Two Tickets icon replaces the default Expo icon, on phones, on the splash screen and as the favicon of the web app.

## [1.0.0] - 2026-11-01

The first release, deployed to staging: the API at <https://api.nearbystaging.app> and the web app at <https://nearbystaging.app>.

### Added

- API, described in the [OpenAPI spec](docs/api/openapi-generated.yaml):
  - Sign-up and sign-in with Google, finishing registration with an age check, guest tokens for browsing, token renewal and sign-out.
  - Profiles: create, read and edit your profile, and set your interests.
  - Event catalog: browse, view, publish, edit and cancel events; categories and interests to pick from.
  - Listings: browse, view, post and remove listings, optionally about a catalog event.
  - Admin category management: add, rename, deactivate, reactivate and delete categories.
  - Health check at `/health`.
- Web app built from [`app/`](app/): sign-up, sign-in and sign-out with Google through the API. The catalog, map, matches, listings and profile screens show sample data for now.
- MCP server in [`src/mcp/`](src/mcp/) that exposes the API endpoints, except sign-in, as tools for AI agents.
- Staging deployment: every green merge to `main` publishes the API and web images and deploys them ([docs/operations/staging.md](docs/operations/staging.md)).

### Refactoring

- Event lookup for editing and cancelling reuses the plain lookup instead of repeating it. Technique: Replace Inline Code with Function Call.
- Only the auth service raises Google linking errors; the data layer reports what happened instead of repeating them. Technique: Extract Function and Change Function Declaration.
- Registration and profiles share one age calculation. Technique: Move Function.

[Unreleased]: https://github.com/ukma-fin-ssdm-2026/pun-intended-team/compare/v1.3.0...HEAD
[1.3.0]: https://github.com/ukma-fin-ssdm-2026/pun-intended-team/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/ukma-fin-ssdm-2026/pun-intended-team/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/ukma-fin-ssdm-2026/pun-intended-team/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/ukma-fin-ssdm-2026/pun-intended-team/compare/v1.0.0...v1.1.0
[1.0.0]: https://github.com/ukma-fin-ssdm-2026/pun-intended-team/releases/tag/v1.0.0

## AI Usage Note

Drafted with Claude Code from the OpenAPI spec and the merged pull requests, and reviewed by Viktoriia Baran.
