<!-- Written with the help of Claude -->
# Prototype Progress

Owner: Oleh Moshenskyi (Prototype Lead).

## 1. Where the Prototype Stands

State on 5 December 2026. Everything the API serves is kept in PostgreSQL; no part runs on in-memory stubs. The API and the web app run on [staging](https://nearbystaging.app).

| Part | State |
|---|---|
| Sign-up with a phone code by SMS, sign-in with a password or Google, password reset, guest tokens, JWT access tokens, refresh sessions, the sign-in lockout | Working |
| Rate limits: per guest or account and per IP on every endpoint but `/health`, stricter per IP on the auth endpoints, per account on the place search and lookup | Working |
| Profiles: onboarding, edit, interests, linked accounts, photo and cover | Working |
| Event catalog: browse, get, save, publish, replace, cancel; an organization's venues | Working |
| Event import from ArtWizard and Karabas | Working: Kyiv events of the next four weeks; events the source no longer lists show as cancelled |
| Categories and administration of categories | Working |
| Listings: browse, get, post, remove, photo, likes, a place on the map, requests to join with accept, decline and contacts | Working |
| Organization verification | Working: an account requests the status, administrators approve or reject it |
| Matching: applications, rounds, proposals, accept and decline, contacts of a mutual match, matching after the last round, expiry of unanswered proposals with strikes and resume, changes to an event after people applied | Working |
| Safety notice before a mutual match's contacts | Working |
| Reports on users and listings, report cases, bans, platform statistics | Working: a ban also cancels the user's applications and matches, takes their listings out of the feed and cancels their organization's events |
| Notifications: inbox and Android pushes | Working for every type but `event_reminder`, which has no sender yet |
| Audit log | Working: sign-ins, password and category changes, the first contact reveal and moderation decisions, kept for 90 days |
| Nightly backups with an admin page | Working |
| Supported app versions and browsers | Working: an app older than the API's minimum version gets the update screen |
| Expo client | Working: every screen uses the API. О4's notification switches are left out until the API stores them ([app README](../../app/README.md)) |
| Staging | API, web app and PostgreSQL on one Hetzner server, deployed by CI |

The API has 102 operations, implemented and documented in [`openapi-generated.yaml`](../api/openapi-generated.yaml), by tag: Admin 4, Auth 12, Categories 6, Events 13, Images 1, Interests 1, Listings 16, Matching 11, Moderation 6, Notifications 4, Organizations 11, Profiles 10, System 2, Venues 5. Twenty are marked `x-mcp: false` (the auth operations, uploads, images and push tokens); the generated [`src/mcp/`](../../src/mcp/) server has the other 82 as tools.

Sections 2 to 5 describe the first working component, the profile, as it was delivered in Lab 5.

## 2. Code Structure

Three layers, as in [code-structure](../architecture/mechanisms/code-structure.md). A dependency points only downwards, and `core/` knows nothing about HTTP or storage.

```
src/
├── api/                    HTTP: routes, zod schemas, access check, error format
│   ├── common/             @Endpoint, auth guard, routes, error filter
│   ├── catalog/            events, categories, admin categories
│   ├── listings/
│   └── profiles/           NEW  controllers/profiles.controller.ts, schemas/profiles.ts
├── core/                   business rules; depends on abstract repositories only
│   ├── catalog/  listings/  identity/
│   └── profiles/           services/profiles.service.ts, repositories/*.ts (abstract), types/profile.ts
└── infra/stubs/            in-memory implementations; later replaced by Prisma repositories
```

The profiles module follows the listings pattern: `ProfilesApiModule` (controller and schemas) imports `ProfilesModule` (service), which depends on the abstract `ProfilesRepository` and `InterestsRepository`. The date of birth comes from `AccountsService` in the `identity` module, because lint forbids one module from importing another module's repository. `InfraModule` binds the new `ProfilesRepository` and `InterestsRepository` to stubs; the existing `AccountsRepository` got one new method, `findDateOfBirth`. Swapping in a database means writing these classes in `infra/` and changing their lines in `InfraModule`; the services, the controller and the tests stay.

## 3. First Working Component: the Profile

New Gallery (`+380501110004`), a development account of that time, has no profile yet, so it can start onboarding. With the keys generated (`npm run keys:generate`) and the API running (`npm run dev`):

```bash
H='Content-Type: application/json'; U=http://localhost:4100
T=$(curl -s -X POST $U/api/v1/auth/sign-in -H "$H" \
     -d '{"phone":"+380501110004","password":"nearby-dev-password"}' \
     | node -pe 'JSON.parse(require("fs").readFileSync(0)).accessToken')
A="Authorization: Bearer $T"

curl -s $U/api/v1/interests -H "$A"                                    # ids to pick from
curl -si -X POST  $U/api/v1/me/profile -H "$A" -H "$H" \
     -d '{"username":"my_name","displayName":"Me"}'                    # 201, Location: /api/v1/me/profile, isComplete=false
curl -s  -X PATCH $U/api/v1/me/profile -H "$A" -H "$H" \
     -d '{"communicationFormat":"friends","description":"Films and walks"}'
curl -s  -X PUT   $U/api/v1/me/profile/interests -H "$A" -H "$H" \
     -d '{"interestIds":["b1d2c3e4-5f60-4a71-8b82-1a2b3c4d5e01"]}'     # isComplete=true now
curl -s  $U/api/v1/me/profile -H "$A"                                  # with the age computed from the account's date of birth
```

Rules implemented and covered by e2e tests: `409 USERNAME_TAKEN` (case-insensitive, also on edit), `409 PROFILE_EXISTS`, `404` on `GET`/`PATCH`/interests before the profile exists, `422 REFERENCE_NOT_FOUND` for an unknown interest (nothing changes), a repeated interest id counts once, `isComplete` needs a communication format **and** one interest, the date of birth and the account id are never returned.

The event rules delivered with it ride on the same layers: `PUT /events/{id}` replaces the editable fields with the body of `POST`, answers `404` to anyone but the posting organization, `422 EVENT_CANCELLED` for a cancelled event, and `400` with one `details` entry per invalid field.

## 4. Quality Standards Applied

| Standard | How it is applied here |
|---|---|
| Naming | Handlers are verbs (`createMyProfile`, `replaceMyInterests`); the `operationId` is the same name, so it is also the MCP tool name. Booleans read as questions: `isComplete`, `sharePhone` |
| Formatting | Prettier (`singleQuote`, `printWidth: 120`): `npm run format:check` passes |
| Lint and types | `npm run lint` and `npm run typecheck` (TypeScript `strict`) pass |
| Input validation | Every body is a `z.strictObject`: unknown fields are a `400`; the username has a pattern that must start with a letter or digit, lengths are bounded |
| Layering | Controllers only translate HTTP; rules live in `core/profiles/services/profiles.service.ts`, which raises `DomainError` codes the API layer maps to statuses |
| Documentation | The spec is generated from the same zod schemas; [`api-design.md`](../api/api-design.md) describes the new resources, endpoints and error codes |
| Disclosure | Each new file starts with the AI note required by the charter (§9) |

## 5. Verification Run

Run on the code of the Lab 5 pull request:

| Check | Result |
|---|---|
| `npm run test:e2e` | 98 of 98 pass, 23 of them for profiles and interests; the 2 old `PATCH /events` tests were replaced by the `PUT` tests |
| `npm run lint`, `npm run format:check`, `npm run typecheck` | pass |
| `npm audit --package-lock-only --audit-level=high` | 0 vulnerabilities |
| `eslint-plugin-security` (recommended rules, part of `npm run lint`) | 0 errors, 14 warnings on `src/` and `tests/`: `detect-object-injection`, `detect-non-literal-fs-filename` and `detect-non-literal-regexp`. See the [static analysis](static-analysis.md) report for how they were judged |

The SA-01 finding concerned the stub `sessions[accessToken]` lookup, which answered `200` to the "tokens" `constructor`, `__proto__` and `toString`. Sign-in with signed JWT tokens removed that lookup, and the e2e test "rejects a token named like an object property with 401" covers it. Every profile endpoint needs an account token and answers `401` to such values.

## 6. Known Gaps and Next Steps

- **Notifications:** the sender of `event_reminder`.
- **Expo client:** О4's notification switches, once the API stores them.
- **Load on staging:** the k6 scenario of PERF-001 fails at 500 concurrent sessions, since the API serves about 152 requests a second; it passes at 100.

## AI Usage Note

The profiles module, the `PUT /events/{id}` changes, the end-to-end tests and this document were developed with Claude, reviewed by Oleh Moshenskyi and independently verified.
