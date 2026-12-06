# High-Level Design

## 1. Architectural Style

**Client–server with a thick server**, built as a **modular monolith** plus a **separate event import service**, over a single PostgreSQL database — see [ADR-001](decisions/ADR-001.md) and [ADR-002](decisions/ADR-002.md).

Four requirements rule out a thin server and place the trust boundary at the API rather than the UI.

- **SEC-001** — the mutual-acceptance rule is enforced server-side and "cannot be bypassed by calling the API directly"
- **SAFE-001** — age is computed server-side, "never trusted from the client"
- **SAFE-002** — contacts are withheld until an acknowledgment is recorded, including on direct API calls
- **FUNC-002** — pairing must stay exclusive and mutual under concurrent requests

Both server processes are built from **one codebase and one image**, started in different roles. Modules are split by domain; processes are split only where isolation pays off — import parses untrusted external input and may require scraping (R-001).

## 2. Components
This section and the next describe the target design. The **Status** column says how much of it is built: **built**, **partial** (what is missing is named) or **not built**.

| ID | Component | Responsibility | Status |
|---|---|---|---|
| CMP-01 | Client (Expo — iOS / Android / web) | UI, local draft state (FR-004), map (FR-012), inbox polling, unsupported-version notice (FR-033). Holds no business rules. | partial — map, profile draft and unsupported-version notice built; the inbox is read when the catalog or the inbox opens, not polled every 30–60 seconds |
| CMP-02 | Main server (NestJS) | All user requests and all core background work: auth, profiles, catalog, matching, notifications, moderation, admin. Stateless: 1 instance at launch, scales horizontally (FLEX-002, checked with 2 instances behind a proxy). | partial — some modules and jobs are not complete, see 2.1 and I3; runs as 1 instance; checked with 2 instances on 4 December 2026 |
| CMP-03 | Event import service (NestJS) | Periodic import from external providers (FR-008), normalization, skip-and-log (FR-015), staleness marking (FR-014, REL-003). One adapter per provider (FLEX-003). | built |
| CMP-04 | PostgreSQL | Single source of truth, including the job queue (ADR-002). | built |
| EXT-01 | External event providers | ArtWizard, Karabas (Nominatim for geocoding) — source for CMP-03 ([ADR-006](decisions/ADR-006.md)). | built |
| EXT-02 | Expo Push | Push delivery for the notifications module. | partial — Android only; iOS push is deferred, it needs a paid Apple Developer account |
| EXT-03 | TurboSMS | Verification codes by SMS (FR-005, SEC-008); see [authentication](mechanisms/authentication.md), rule 6. | built |
| EXT-04 | Google | Sign-in with Google — ID token verification only (FR-001). | built |

### 2.1 Main Server Modules

| Module | Responsibility | Requirements | Status |
|---|---|---|---|
| identity | Registration by code, password and Google sign-in ([ADR-007](decisions/ADR-007.md)), tokens, age check | FR-001, FR-005, SEC-002, SEC-005, SEC-007, SEC-008, SAFE-001 | built |
| profiles | Profiles, interests, safety notice acknowledgment | FR-002, FR-004, FR-032, SAFE-002 | built |
| catalog | Events, sessions, venues, categories, organization verification and publishing | FR-003, FR-006–FR-013, FR-029 | built |
| matching | Applications, instant match, rounds, open mode, accept / decline, contact reveal | FR-016–FR-020, FR-031, FUNC-001, FUNC-002, SEC-001 | built |
| notifications | Inbox, push delivery, verification-code dispatch | FR-011, FR-023, FR-024 | built — inbox and push; sent for a match proposed, mutual, declined, expired or cancelled by a ban, "respond soon", "continue matching?" and removal from matching, a report received, an event change, no match found, a listing request and its acceptance, and an event reminder 3 hours before the event |
| images | Uploaded pictures: profile photos, covers, listing photos, event covers and organization logos; checks, crops and stores them, serves them by id | FR-002, FR-003, FR-009, FR-021 | built |
| moderation | Reports, cases, bans, listing removal, organization review, audit log | FR-025–FR-028, SAFE-003, SEC-004 | built |
| listings | "Looking for company" posts | FR-021, FR-022 | built |
| listing-requests | "Хочу піти" on a post: requests, the author's answer, contact reveal | FR-020, FR-021, SEC-001, SAFE-002 | built |
| admin | Platform statistics, account lists, backup status | FR-030 | built |

Mechanism details: [matching](mechanisms/matching.md) · [notifications](mechanisms/notifications.md) · [authentication](mechanisms/authentication.md) · [catalog access](mechanisms/catalog-access.md) · [database access](mechanisms/database-access.md) · [job queue](mechanisms/job-queue.md) · [code structure](mechanisms/code-structure.md) · [testing](mechanisms/testing.md).

### 2.2 Module Dependencies

Modules sit in three tiers, defined by dependency direction rather than importance — **Workflows** (matching, moderation, listings, listing-requests, admin) → **Foundation** (profiles, catalog, identity) → **Platform** (notifications, images). A module may depend only on modules in a lower tier or, without cycles, in its own tier. When a lower module must trigger an upper one, it publishes a job instead of calling it.

| Module | Depends on | Reacts to (job) |
|---|---|---|
| matching | profiles (interests, contacts with the phone number, safety acknowledgment), catalog (sessions), moderation (exclusions), notifications | `event.changed`, `user.banned` |
| moderation | listings (remove), identity (revoke on ban), catalog (organization review; on a ban, revoke the organization and cancel its events), profiles (find the reported user by username, names in cases), notifications | `audit.record` |
| admin | `stats()` of identity, catalog, matching and moderation; profiles and catalog for the account lists | — |
| listing-requests | listings (the listing asked about, the author's listings), moderation (exclusions), profiles (complete profile, public profiles, contacts, safety acknowledgment), notifications | — |
| listings | catalog (event and category references), profiles (author's name and photo), images (photos) | — |
| profiles | identity (date of birth, phone number), images (photo and cover) | — |
| catalog | images (event covers, logos) | — |
| identity | notifications (`sendCode`) | — |
| notifications | — | — |
| images | — | — |

### 2.3 Uploaded Pictures

Status: built.

Pictures are stored in **PostgreSQL** (CMP-04), in the `images` table owned by the images module, not on the app host's disk or in an object store. CMP-02 stays stateless, the daily backups already cover them, and there is no second store to secure.

- The client sends the original picture and the area picked in the crop preview; CMP-02 checks that it is a JPEG, PNG or WebP (up to 10 MiB and 60 megapixels), turns it by its EXIF orientation, drops its metadata and stores it as WebP.
- A profile photo and an organization's logo are stored cut to a square (up to 512 × 512), a listing photo cut to 2:1 (up to 1200 × 600). A profile cover and an event cover are kept whole (up to 2560 px) with the picked area beside it, since they are shown at several shapes: the profile cover 390 × 200 on the profile, wider on the proposal card and the desktop profile; the event cover 2:1 on the catalog card, almost square on the event page.
- Pictures are served only through `GET /images/{id}`, never as public links (TM-14): pictures of people to signed-in users, event covers and organization logos, which the catalog shows, to guests as well. A new upload gets a new id, so a picture never changes and clients cache it for good.

If the pictures make the database or its backups too large, their content moves to an S3-compatible object store behind the same repository, still served through the API.

## 3. Interfaces

### I1 — Client API (CMP-01 → CMP-02)

REST over HTTPS (TLS 1.2+), described by an **OpenAPI** spec generated from the NestJS controllers; the Expo client uses a typed client generated from it. Bearer access token (≤ 60 minutes) plus refresh token (≤ 30 days) (SEC-005).

| Resource group | Access | Covers | Status |
|---|---|---|---|
| `/auth` | public, rate-limited | register, verify code, sign in with a password or Google, refresh, reset, guest token | built |
| `/me`, `/profiles` | user | FR-002, FR-004, FR-032 | built under `/me`; there is no `/profiles`, the other participant's profile comes with the match |
| `/events`, `/venues`, `/categories` | guest or user read; verified organization write (events, venues) | FR-006–FR-013 | built; venues have no public read, they come with the events |
| `/events/{id}/applications`, `/me/applications`, `/applications` | user | FR-016, FR-031 | built |
| `/matches` | user, participant only | FR-017–FR-019 | built, as `/me/matches` and `/matches/{id}` |
| `/listings` | user | FR-021, FR-022 | built |
| `/images` | user; guest for event covers and logos | pictures by id (§2.3) | built |
| `/reports` | user | FR-025 | built |
| `/notifications` | user | inbox, polled on app open and every 30–60 seconds while open | built, as `/me/notifications`; the app does not poll (see CMP-01) |
| `/admin/*` | administrator | FR-003 (organization verification), FR-026–FR-030 | built |

Catalog reads require a guest or user token (`/auth/guest`); responses are paginated at ≤ 20 items and cover the coming weeks only — see [catalog access](mechanisms/catalog-access.md). Every endpoint but `/health` is rate-limited per guest or account and per IP; each auth endpoint has a stricter per-IP limit, and the place search and lookup a per-account limit of their own.

### I2 — Module Interfaces (inside CMP-02)

Modules call each other only through their exported NestJS services and never read another module's tables. Examples, all built:

- `notifications.notify(userId, type, payload, dedupeKey, tx)` — writes the inbox row in the caller's transaction and enqueues delivery; a repeated `dedupeKey` writes and enqueues nothing
- `notifications.sendCode(contact, code)` — synchronous, the only direct send (SEC-008)
- `moderation.exclusionsFor(userIds, tx)` — of a pool, the pairs where one reported the other, whatever came of the report, and the banned users, for FR-020: matching leaves them out of its pool, and listing-requests hides a request between them
- `catalog.getByIds(sessionIds)` — start, cutoff and status of sessions, for rounds and proposals
- `catalog.verifiedAmong(accountIds)` — the verified organizations among some accounts, for FR-003: matching refuses their applications and leaves them out of its pool

### I3 — Job Catalogue (pg-boss, in CMP-04)

A job is enqueued in the same transaction as the change that causes it. Every handler checks current state first, since delivery is at-least-once.

| Job | Producer | Consumer | Payload | When | Status |
|---|---|---|---|---|---|
| `matching.round` | matching | matching | `sessionId` | delayed, at each round offset | built |
| `matching.cutoff` | matching | matching | `sessionId` | delayed, at the open-mode cutoff — ends the applications left in the pool or paused with no match | built |
| `matching.remind` | matching | matching | `sessionId` | delayed, 3 hours before the session starts — every active application on the day gets an event reminder (FR-024) | built |
| `matching.expire` | matching | matching | `matchId` | delayed, at `valid_until` — expires the proposal, applies strikes | built |
| `matching.expire_overdue` | schedule | matching | — | hourly — enqueues `matching.expire` for pending proposals an hour past `valid_until`, whose own job is gone | built |
| `matching.respond_soon` | matching | matching | `matchId` | delayed, 4 hours before `valid_until`, halfway for a shorter proposal — notifies whoever has not answered yet | built |
| `notifications.deliver` | notifications | notifications | `notificationId` | immediate; the reminders are jobs of their own, `matching.respond_soon` and `matching.remind` | built |
| `event.changed` | CMP-03, catalog | matching | `eventId`, `change` (cancelled / republished / rescheduled) | immediate — cancels or moves the coming sessions with their applications, voids the pending matches they affect, notifies applicants ([matching](mechanisms/matching.md), rule 10) | built |
| `user.banned` | moderation | matching | `userId` | immediate — cancels the user's active applications, their pending proposals and their mutual matches with `participant_banned`, and tells the other users and returns them to the pool ([matching](mechanisms/matching.md), rule 11). Moderation removes the user's listings and cancels their organization's events itself | built |
| `audit.record` | identity (sign-ins, passwords), catalog (categories), matching (contact reveal) | moderation | actor, action, target, result, IP address (sign-ins and passwords), `once` | immediate, after the action — moderation writes the AuditLog row, dated when the job was enqueued; with `once`, only if the log has none for this actor, action and target (SEC-004) | built |
| `import.run` | schedule | CMP-03 | `providerId` | daily at 02:00 UTC, one schedule per provider; never retried, and no run within 20 hours of the provider's last ([ADR-006](decisions/ADR-006.md), decision 11) | built |
| `moderation.retention` | schedule | moderation | — | daily at 03:30 UTC — deletes audit records older than 90 days (SEC-004, OQ-002) | built |
| `identity.retention` | schedule | identity | — | daily at 03:45 UTC — deletes expired or revoked sessions with their device tokens, and codes sent over 24 hours ago, once no limit counts them (SEC-005, SEC-008) | built |

`event.changed` is the only job crossing from CMP-03 to CMP-02: import publishes a fact, the main server decides what it means.

### I4 — Shared Tables (CMP-02, CMP-03 → CMP-04)

| Tables | Written by | Read by |
|---|---|---|
| imported `events`, `venues`, `import_runs`, skipped records | CMP-03 | CMP-02 |
| organization-created `events` and `venues` | CMP-02 | CMP-02 |
| everything else | CMP-02 | CMP-02 |

Each process connects with its own database role; the import role can write only the tables above — see [database access](mechanisms/database-access.md). Status: built.

### I5 — Adapters (FLEX-003)

| Adapter | Used by | Implementations | Status |
|---|---|---|---|
| `EventProvider.fetch()` → raw records; `normalize(raw)` → event or skip | CMP-03 | one per provider | built — ArtWizard and Karabas |
| `PushProvider.send(batch)` — up to 100 messages | notifications | Expo Push | built |
| `MessagingProvider.sendCode(contact, code)` | notifications | SMS through TurboSMS | built |
| `GoogleIdTokens.verify(idToken)` → the Google subject id, or none for an invalid token | identity | Google | built |
| `ImageProcessor.measure(content)`, `encode(content, options)` — reads, crops and re-encodes a picture | images | sharp (libvips), in process | built |
| `Geocoder.locate(venue)` → coordinates, or none | CMP-03 | Nominatim (OpenStreetMap, ODbL), at most 1 request every 2 seconds | built |
| `PlaceLookup.describe(point)` → `{ name, address }`, or none; `search(text)` → places in Kyiv — for a listing's place picker | listings | Nominatim `/reverse` and `/search` (OpenStreetMap, ODbL), at most 1 request every 2 seconds, so that with the import's geocoder (also every 2 seconds) the app stays within 1 request/s; recent points cached, the same point asked at once looked up once, at most 5 points waiting | built |

## 4. How Components Communicate

1. **Clients talk only to CMP-02**, through I1.
2. **Background work goes through the job queue**, enqueued in the same transaction as the change. If a handler fails, the job is retried; nothing is lost.
3. **CMP-02 and CMP-03 never call each other.** They share only the tables in I4 and the `event.changed` job.
4. **Scheduled work needs no hand-written locks** — pg-boss runs each job once across instances.
5. **All outbound calls go through an adapter** (I5).

## 5. Architectural Invariants

- CMP-02 holds no in-memory session or request state (FLEX-002); the rate-limit counts and the place cache are per instance
- The instant-match path and the round job take the same per-event advisory lock before reading the pool, so a candidate is never claimed twice (FUNC-002); an application can wait on several days of one event
- The round algorithm is to run in a worker thread so that it never blocks request handling (PERF-001); it runs on the main event loop for now
- Authorization, age checks and contact reveals are enforced in CMP-02 only (SEC-001, SAFE-001, SAFE-002)
- A module never reads another module's tables, and module dependencies never form a cycle (§2.2)
- Every external integration sits behind a single adapter interface (FLEX-003)

## 6. Deployment

| Node | Runs | Instances |
|---|---|---|
| Mobile device / browser | Expo app (CMP-01) | — |
| Load balancer / reverse proxy | TLS termination | 1 |
| App host | Main server (CMP-02) | 1 at launch, scales horizontally |
| App host | Event import service (CMP-03) | 1 |
| Managed PostgreSQL | CMP-04 — encrypted volume, daily backups (REL-004) | 1 |
| External | EXT-01 – EXT-04 | — |

**Staging** runs a smaller version of this on one Hetzner Cloud server with Docker Compose ([ADR-005](decisions/ADR-005.md)): Caddy as the reverse proxy with TLS, the main server, the web build of the app, the event import and PostgreSQL in a container, with `pg_dump` backups on the same server. The API is at `https://api.nearbystaging.app`, the web app at [nearbystaging.app](https://nearbystaging.app). ADR-005 lists what staging leaves out of the table above; setup and operations are in [staging](../operations/staging.md).

Trust boundaries sit between the internet and the load balancer, and between our network and every external system. Diagram: [deployment diagram](uml/rendered/deployment-diagram.svg) (source: [`uml/deployment-diagram.puml`](uml/deployment-diagram.puml)).

## 7. Diagrams

- [Component diagram](uml/rendered/component-diagram.svg) (source: [`uml/component-diagram.puml`](uml/component-diagram.puml)) — system-level components and their interfaces
- [Main server components](uml/rendered/main-server-components.svg) (source: [`uml/main-server-components.puml`](uml/main-server-components.puml)) — internal structure of CMP-02: layers and module tiers
- [Deployment diagram](uml/rendered/deployment-diagram.svg) (source: [`uml/deployment-diagram.puml`](uml/deployment-diagram.puml)) — nodes, trust boundaries
- [Matching sequence diagram](uml/rendered/sequence-diagram-matching.svg) (source: [`uml/sequence-diagram-matching.puml`](uml/sequence-diagram-matching.puml)) — key interaction flow
- [Auth sequence diagram](uml/rendered/sequence-diagram-auth.svg) (source: [`uml/sequence-diagram-auth.puml`](uml/sequence-diagram-auth.puml)) — registration, sign-in, guest tokens and the token check
- [Data model (ER)](uml/rendered/data-model.svg) (source: [`uml/data-model.puml`](uml/data-model.puml)) — entities, keys, relationships

## AI Usage Note

Drafted with Claude from meeting notes, diagrams and an architecture discussion led by Viktoriia Baran.
