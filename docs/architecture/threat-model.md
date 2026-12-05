# Threat Model (STRIDE)

STRIDE analysis of Nearby's deployment ([high-level design §6](high-level-design.md#6-deployment)). Trust zones and boundaries are marked on the [deployment diagram](uml/rendered/deployment-diagram.svg) (source: [`uml/deployment-diagram.puml`](uml/deployment-diagram.puml)); the data at stake and its sensitivity classes come from [data model §4](data-model.md#4-personal-and-sensitive-data).

## 1. Trust Zones and Boundaries

| Zone | Contains | Trust |
|---|---|---|
| Z0 Internet | user devices (iOS, Android, web), guests, anyone calling the API directly | untrusted |
| Z1 Edge | load balancer / reverse proxy | trusted, holds no data |
| Z2 Core | main server (CMP-02) and its key files: the JWT, column-encryption and HMAC keys | trusted |
| Z3 Import | event import service (CMP-03) and its env file with its own database credentials only | partly trusted — parses untrusted external input |
| Z4 Data | PostgreSQL (CMP-04), including the job queue and uploaded pictures | trusted, reached only through database roles |
| Z5 External | event providers, OpenStreetMap Nominatim, TurboSMS, Expo Push, Google | outside our control |

| ID | Boundary | What crosses it |
|---|---|---|
| TB1 | user device ↔ load balancer / API | every request; all input is untrusted |
| TB2 | load balancer ↔ main server | authenticated and guest requests, inside our private network |
| TB3 | main server ↔ PostgreSQL | all application data, role `nearby_main` |
| TB4 | import service ↔ PostgreSQL | imported events and venues, role `nearby_import` |
| TB5 | event providers, Nominatim → import service | raw event data, possibly scraped HTML; venue addresses sent for geocoding |
| TB6 | main server → TurboSMS, Expo Push, Google, Nominatim | phone numbers and codes, push content, Google ID tokens; the coordinates or text of a place search |

## 2. STRIDE Walkthrough

Each component and boundary was checked against the six questions. A cell names the risk from §3 or the control that already answers the question; "—" means the question does not apply.

| Element | S | T | R | I | D | E |
|---|---|---|---|---|---|---|
| User device (Z0) | TM-01, TM-12 | the client is never trusted; every rule is enforced server-side | — | tokens kept in the Keychain or Keystore on a phone, in `localStorage` on the web (TM-18) | — | TM-11 |
| TB1 device ↔ LB | TLS 1.2+ (SEC-001) | TLS 1.2+ | — | TLS 1.2+; plain HTTP redirected | TM-08, TM-10 | — |
| Load balancer (Z1) | — | — | — | — | the per-IP backstop is counted by the main server | — |
| TB2 LB ↔ main server | — | — | — | TM-13 | — | — |
| Main server (Z2) | TM-01, TM-02, TM-12, TM-17 | input validation | TM-05 | TM-06, TM-14 | TM-09; per-token and per-IP rate limits | TM-11 |
| TB3 main server ↔ DB | own database role | — | — | — | — | role without schema rights (the owner `nearby` only in migrations and the nightly backup) |
| PostgreSQL (Z4) | — | TM-03 | TM-05 | TM-07 | nightly backup with retries; an overdue one warns the deploy job and the admin panel (REL-004) | — |
| Import service (Z3), TB4 | — | TM-03, TM-04 | — | role cannot read personal tables | — | role limited to imported events, venues, import runs and skipped records |
| TB5 providers → import | — | TM-04 | — | — | provider outage: REL-003 | — |
| TB6 main server → external | Google tokens verified server-side | TLS | provider request IDs stored | codes and push text carry no contacts; a place search sends no account data | TM-08, TM-19 | — |
| Expo Push → user device | push is only a hint; the app reads the inbox through the API | TLS (Expo, APNs / FCM) | — | push text carries no contacts | missed push: the inbox still has the row (notifications.md) | — |
| CI runner | — | TM-16 | — | — | — | TM-16 |

## 3. Risks

**Severity.** *High* — likely, or directly harms users' safety, contacts or money; *Medium* — plausible with limited or recoverable harm; *Low* — unlikely or with minor impact.

| ID | Component / boundary | STRIDE | Scenario | Severity | Mitigation or decision |
|---|---|---|---|---|---|
| TM-01 | identity, TB6 | Spoofing | An attacker takes over the victim's phone number (SIM swap), requests a password-reset code and signs in as the victim, seeing their matches' contacts. | Medium | **Accepted** at this scale. A reset revokes all sessions (SEC-005) and writes an audit record (SEC-004); contacts of past matches were revealed only after mutual acceptance. |
| TM-02 | catalog, organization accounts | Spoofing | Someone poses as a real venue and publishes a fake event to lure matched users to a chosen place. | Medium | **Mitigated.** An organization is a regular user account that publishes only after the team verifies it (`Organization.verification_status`); a ban revokes the organization's verification and cancels its events, which tells their applicants; the first-match safety notice advises meeting in public (FR-032). |
| TM-03 | import service, TB4 | Tampering | A compromised import service modifies organization-created events or venues, since there is no row-level security on `source`. | Low | **Accepted** ([database access](mechanisms/database-access.md)): import can already affect catalog content through imported events. Its role cannot touch any other table or any key; each change raises `event.changed`, which leaves a trace. |
| TM-04 | TB5, import service | Tampering | A provider page contains HTML or script in a title or description; stored as-is, it runs in other users' web clients (stored XSS). | Medium | **Mitigated.** The client renders every field as text, never as HTML: no screen uses raw HTML or a web view, so markup in a title shows as characters and cannot run. Links a user can open are only `http(s)`: imported event and image links are checked with `z.httpUrl()` (an event with another link is skipped, an image is dropped), an organization's site with an `http(s)` URL rule, and social network links are built on the server from a checked username. Uploaded pictures are re-encoded to WebP, so an SVG with script is never served. Residual: the web build's Content-Security-Policy sets only `frame-ancestors`; one that restricts scripts is planned (TM-18). |
| TM-05 | moderation, PostgreSQL | Repudiation | A user denies accepting a match that revealed contacts, a reporter denies filing a report, or an administrator denies a ban. | Low | **Mitigated** by the audit log (SEC-004): actor, action, target, time and result, append-only, written once the action succeeded (directly by moderation or through the `audit.record` job), so a database failure between the two can lose a record. Editing the log with direct database access is an accepted residual risk. |
| TM-06 | main server, `/matches` | Information disclosure | A user calls the API directly to read a match's contacts before both have accepted, or reads someone else's match by changing its ID. | High | **Mitigated.** The phone number and linked accounts are released only for `mutual` matches after the safety acknowledgment, checked server-side (SEC-001, SAFE-002); only the two participants can read a match; a ban cancels the banned user's matches, so their contacts are no longer shown; notifications never carry contacts. Authorization tests cover every match state and non-participants. |
| TM-07 | PostgreSQL, backups | Information disclosure | A database dump or backup leaks. | Medium | **Mitigated** for the most sensitive data: phone numbers, dates of birth and linked-account usernames are column-encrypted with keys outside the database, lookups use an HMAC, passwords, codes and tokens are hashed (SEC-002, SEC-003). **Accepted:** photos, descriptions, genders and per-event answers, with whom the user wants to go with, are protected only by volume and backup encryption: matching filters the pool on gender and age. |
| TM-08 | identity, TB6 | Denial of service | Automated sign-ups request thousands of codes to numbers the attacker profits from (SMS pumping), running up the SMS bill. | High | **Mitigated.** Codes only to Ukrainian numbers (+380, matching the Kyiv scope, C-002); per-number limits of one code a minute and five a day (SEC-008); per-IP limits on the sign-up endpoint; a prepaid TurboSMS balance caps what an attack can spend. |
| TM-09 | identity | Denial of service | An attacker who knows a victim's phone number fires wrong passwords to keep the account locked (SEC-007). | Medium | **Accepted.** A lockout lasts 15 minutes; Google sign-in still works; per-IP limits make keeping many accounts locked costly. |
| TM-10 | TB1, catalog | Information disclosure | A scraper copies the whole catalog or floods the public endpoints. | Low | **Partly mitigated, residual accepted** ([catalog access](mechanisms/catalog-access.md)): guest token, pages of 20, no bulk endpoint, per-token limits with a per-IP backstop. Planned: app attestation if scraping is observed. |
| TM-11 | main server | Elevation of privilege | A user calls `/admin/*`, publishes an event without a verified organization, edits another organization's event, or a pending or under-18 account uses the API before activation. | High | **Mitigated.** Deny-by-default guards check role, organization verification, ownership and `Account.status = active` on every endpoint (SAFE-001, SEC-005); tests cover the guards, under the coverage gate of MAIN-001. |
| TM-12 | identity, TB6 | Spoofing | An attacker creates a Google account with the victim's email and gets it linked to the victim's Nearby account. | Low | **Mitigated** ([authentication](mechanisms/authentication.md)): Google is linked only from a signed-in session, never by matching email; ID tokens are verified server-side. |
| TM-13 | TB2 | Information disclosure | Traffic between the load balancer and the main server, after TLS termination, is read by someone inside the hosting network. | Low | **Accepted.** Both sit in one private network of the managed host; re-encrypting internal traffic is not worth the operational cost at this scale. Revisit if the load balancer and the app host move to different providers. |
| TM-14 | main server, photo endpoint | Information disclosure | A registered account downloads other users' photos in bulk to build a scraped dataset. | Medium | **Mitigated, residual accepted.** Photos are served only through an authenticated endpoint, never as public links, and a guest token gets only event covers and organization logos, never a picture of a person; per-token rate limits apply; mass access shows up in logs and the account can be banned. A signed-in user can still save the photos they are shown. |
| TM-15 | identity | Spoofing | One person registers several accounts: fake profiles, or a new account after a ban. | Medium | **Mitigated** ([ADR-007](decisions/ADR-007.md)): a new account needs a phone number verified by code, one account per number; per-IP limits on registration; a banned account's sessions end at once (SEC-005). The accounts registered with Google under [ADR-004](decisions/ADR-004.md) have no number. |
| TM-16 | CI runner | Elevation of privilege, Tampering | A compromised npm package runs its install script during `npm ci` and executes code on the CI runner. The runners also build and push the staging images and deploy them over SSH, so the code could also alter an image before it is pushed or misuse the deploy job's secrets. The jobs run on GitHub-hosted runners, a fresh machine per job; the course's self-hosted runners are no longer used, so no CI code runs on our servers. | Medium | **Mitigated:** CI installs with `npm ci --ignore-scripts` and runs `npx --no-install`, so only locked versions run and no install scripts by default. `npm audit` separately reports known vulnerable versions. Residual risk: `npm rebuild @prisma/engines` still runs that package's install script, and a compromised package's code still runs when the build or the tests load it. |
| TM-17 | identity | Spoofing | An attacker who stole a refresh token uses it within 60 seconds after the app renewed it. The server takes it for the app's retry of a lost answer (REL-08), renews the session for the attacker, and the app's token stops working. | Medium | **Accepted.** Without the window a lost answer signs the user out. Only the immediately previous token qualifies, for at most 60 seconds, as at Okta (default 30 seconds, at most 60 seconds) and in the OAuth working group's proposal; a reuse after that, or of an older token, still ends the session (SEC-005). The app makes one refresh at a time and retries once. Further step: tokens bound to the device (DPoP, RFC 9449), which need no rotation. |
| TM-18 | web client | Information disclosure, Spoofing | Script injected into the web app reads the access and refresh tokens from `localStorage` and uses the account elsewhere; an administrator's tokens open the admin panel. | Medium | **Partly mitigated.** No way to inject script is known: see TM-04; the API answers only JSON, with `nosniff` and `default-src 'none'`. A stolen refresh token is still bound by rotation (SEC-005, TM-17), and a password change or reset ends the other sessions. **Planned:** a Content-Security-Policy on the web build that allows only our own scripts. Moving the refresh token to an `HttpOnly` cookie is not planned: it needs CSRF protection and a second token flow, since the mobile apps do not use cookies. |
| TM-19 | TB5, TB6, Nominatim | Denial of service | The public Nominatim server blocks our server's IP for breaking its usage policy (at most one request a second, an identifying User-Agent, results cached), so venue geocoding and place search stop. | Low | **Partly mitigated.** Each Nominatim client sends at most one request a second and the app's User-Agent; place search is limited per account, and `/places/*` answers `503 PLACE_LOOKUP_UNAVAILABLE` when too many lookups wait. Residual: the import service and the main server send from the same host but count separately, and repeated searches are not cached. If Nominatim blocks us, imported venues stay without coordinates and place search is unavailable until we move to a paid or self-hosted geocoder. |

## 4. Accepted Risks

| Risk | Why accepted | Revisit when |
|---|---|---|
| TM-01 SIM swap | stronger identity proof is out of proportion for a student-scale app | the app handles payments or grows beyond one city |
| TM-03 import tampering with organization events and venues | same exposure as imported events; row-level security fails silently | import moves to scraping of unknown sites |
| TM-07 photos and descriptions in a leaked backup | column encryption of these fields adds cost for little extra benefit | photos move to an object store |
| TM-09 lockout abuse | short lockout, other sign-in paths remain | abuse shows up in the audit log |
| TM-13 unencrypted internal hop | single private network of one provider | the edge and the app host are split across providers |
| TM-17 refresh token replayed within 60 seconds | a lost answer would otherwise sign the user out; the window is the industry's usual cap | the app supports device-bound tokens (DPoP) |

TM-10 is partly mitigated and TM-14 mitigated, but their residual part — copying what a legitimate user can already see — is accepted as well.

## AI Usage Note

Drafted with Claude from the project's requirements and architecture documents, the team's review notes, the CI workflow and the SonarCloud findings. Reviewed and edited by Daryna Halytska; the later updates to the trust boundaries and TM-16 were reviewed by Vladyslav Redchuk. Nominatim, TM-04, TM-16, TM-18 and TM-19 were later checked against the code with Claude and reviewed by Vladyslav Redchuk.
