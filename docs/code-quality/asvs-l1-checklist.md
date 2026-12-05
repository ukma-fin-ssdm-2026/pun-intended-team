# OWASP ASVS 5.0 Level 1 Checklist

SEC-006 asks for every applicable [OWASP ASVS](https://owasp.org/www-project-application-security-verification-standard/) 5.0 Level 1 requirement to pass, each exception written down and justified. Level 1 has 70 requirements; the list comes from the official [`5.0.0_en.flat.json`](https://github.com/OWASP/ASVS/tree/master/5.0/docs_en). Each was checked against the code of `main` on 5 December 2026.

| Result | Count |
|---|---|
| Pass | 56 |
| Partial | 1 |
| Fail | 4 |
| N/A | 9 |

## Open Requirements

The proposals below are for the team to agree on; until then the requirements stay open.

| Requirement | Proposal |
|---|---|
| 6.2.2 Change the password in the app | A password screen in the profile settings, on the existing `PUT /me/password`. Until then a signed-in user can reset the password by code. |
| 6.2.4 Check against common passwords | Refuse the most common passwords of at least 8 characters, from a published list such as SecLists, at registration, reset and change, with a clear message in the app. |
| 6.2.5 No character class rules | Drop the app's letter-and-digit rule and keep the API's 8-character minimum, with the hint changed to match. |
| 15.1.1 Remediation time frames | Write them down in [static-analysis.md](static-analysis.md), e.g. Critical within 7 days, High within 30 days, Moderate with the next routine update, or accepted with a reason. |
| 15.2.1 Components within the time frames | Accept the `decode-uri-component` advisory under `expo-router` until the move to Expo SDK 58: a crafted URL can only stall the app in the user's own browser, and the fix needs the new SDK. |

## Requirements

The requirement column is a short form; the full text is in the standard under the same number.

| # | Requirement | Result | Evidence |
|---|---|---|---|
| 1.2.1 | Output encoded for its context (HTML, headers) | Pass | The API answers only JSON, serialized by Nest; headers are set from constants or UUIDs (`Location`, `Cache-Control`, `Retry-After`). The web app renders with React, which escapes text; no `dangerouslySetInnerHTML`. |
| 1.2.2 | URLs built from untrusted data are encoded; only safe protocols | Pass | Imported event and image links must be `http(s)` (`z.httpUrl()` in the Karabas and ArtWizard providers, #598); an organization's site has an `http(s)` URL rule. Social links are built on the server from a username checked by regex ([`social-networks.ts`](../../src/core/common/social-networks.ts)); map links from numbers; Nominatim queries with `URLSearchParams`. |
| 1.2.3 | Escaping when building JavaScript or JSON | Pass | JSON is built only with `JSON.stringify` or by Nest; no JavaScript is generated. |
| 1.2.4 | Parameterized database queries | Pass | Prisma; raw SQL only as tagged templates (`$queryRaw`, `$executeRaw`, `Prisma.sql`), which bind values. No `$queryRawUnsafe` or `$executeRawUnsafe`. |
| 1.2.5 | No OS command injection | Pass | The application runs no OS commands (no `child_process`). The shell scripts in `deploy/` read only the server's environment. |
| 1.3.1 | HTML from WYSIWYG editors is sanitized | N/A | No HTML is accepted. The only rich text, ArtWizard's Quill descriptions, is turned into plain text on import. |
| 1.3.2 | No `eval()` or dynamic code execution | Pass | No `eval`, `new Function` or `vm` in `src/`, `app/src` or `tools/`. |
| 1.5.1 | XML parsers are restrictive (no XXE) | N/A | No XML is parsed. Provider pages are HTML read with cheerio, which resolves no external entities; JSON-LD is read with `JSON.parse`. |
| 2.1.1 | Documentation defines input validation rules | Pass | Every field has a zod schema with `.describe()`, generated into [`openapi-generated.yaml`](../api/openapi-generated.yaml) (e.g. phone `^\+380\d{9}$`, password 8 to 128 characters); conventions in [api-design.md](../api/api-design.md). |
| 2.2.1 | Input validated against business rules (allow lists, patterns, ranges) | Pass | `z.strictObject` rejects unknown fields; enums for statuses and categories, regexes for social handles, ranges for paging; the services check rules such as 18+ (SAFE-001) and end after start. |
| 2.2.2 | Validation enforced at a trusted service layer | Pass | The API validates every request itself; the app's checks are for usability only (e.g. the app's password hint is stricter than the API). |
| 2.3.1 | Business flows only in the expected order | Pass | A registration token is accepted only by `complete-registration`, and a pending account by nothing else; a reset code is checked with the new password; contacts only for `mutual` matches after the safety acknowledgment; the services check every status change. |
| 3.2.1 | Responses cannot be rendered in a wrong context | Pass | Every API response, errors included, has `Content-Security-Policy: default-src 'none'` and `X-Content-Type-Options: nosniff` ([`security-headers.ts`](../../src/api/common/security-headers.ts)); uploads are re-encoded and served as `image/webp`. |
| 3.2.2 | Text is rendered as text | Pass | React and React Native Web render text as text nodes; no raw HTML anywhere. |
| 3.3.1 | Cookies have `Secure` and a `__Host-` or `__Secure-` prefix | N/A | No cookies: tokens go in the `Authorization` header. |
| 3.4.1 | HSTS on all responses, at least 1 year | Pass | The API in production: `max-age=31536000; includeSubDomains`; the web app's Caddy the same ([`app/Caddyfile`](../../app/Caddyfile)). The edge proxy's own error pages (e.g. `502` while the API is down) carry none; browsers keep the policy from earlier responses. |
| 3.4.2 | CORS `Access-Control-Allow-Origin` from an allow list | Pass | `enableCors({ origin: corsOrigins })` from `CORS_ORIGINS`; staging allows `https://nearbystaging.app` only; never `*`. |
| 3.5.1 | Cross-site requests without preflight are rejected (CSRF) | Pass | Requests authenticate with a bearer token in a header, which a browser never adds by itself, so another site cannot send an authenticated request; there are no cookies. |
| 3.5.2 | Sensitive functionality cannot be called without a preflight | Pass | The `Authorization` header is not CORS-safelisted, so every authenticated cross-origin request needs a preflight, which only the allowed origin passes. |
| 3.5.3 | Sensitive actions do not use safe methods (GET) | Pass | All 42 GET endpoints only read; changes use POST, PUT, PATCH or DELETE. `getMatchContacts` also writes an audit record, but changes no data. |
| 4.1.1 | `Content-Type` matches the body, with a charset for text | Pass | JSON answers are `application/json; charset=utf-8` (Express); pictures `image/webp`. |
| 4.4.1 | WebSockets only over TLS | N/A | No WebSockets. |
| 5.2.1 | Only files of a size the application can process | Pass | Uploads at most 10 MB and 60 megapixels ([`images.ts`](../../src/api/images/schemas/images.ts), [`sharp-image-processor.ts`](../../src/infra/images/sharp-image-processor.ts)), JSON bodies at most 100 KB. Many uploads at once are not limited separately (memory not measured). |
| 5.2.2 | File type checked by content, not only by name | Pass | Only `image/jpeg`, `image/png` and `image/webp` bodies are accepted (`415` otherwise); sharp checks the format from the content, and every picture is re-encoded to WebP. |
| 5.3.1 | Uploaded files are never executed | Pass | Pictures are stored in PostgreSQL and served by the API as WebP data; nothing is written to a served folder. |
| 5.3.2 | File paths are not built from user input | Pass | No file path comes from a request: the only files read are the key files named in the server's environment. |
| 6.1.1 | Documentation defines rate limiting and anti-automation, including lockout abuse | Pass | [authentication.md](../architecture/mechanisms/authentication.md), SEC-007 and SEC-008 in the [requirements](../requirements/requirements.md); lockout abuse is TM-09 in the [threat model](../architecture/threat-model.md). |
| 6.2.1 | Passwords of at least 8 characters | Pass | `NewPassword`: 8 to 128 characters. |
| 6.2.2 | Users can change their password | Partial | The API has `PUT /me/password`, and a signed-out user can reset a password by code; the app has no screen to change it while signed in. |
| 6.2.3 | Password change asks for the current and the new password | Pass | `PUT /me/password` requires `currentPassword` once the account has a password, and a wrong one counts towards the lockout. |
| 6.2.4 | Passwords checked against at least the top 3000 passwords | Fail | No such check, at registration, reset or change. |
| 6.2.5 | Passwords of any composition, no character class rules | Fail | The API has none, but the app refuses a password without both a letter and a digit (`isStrongEnough` in [`new-password.tsx`](../../app/src/app/new-password.tsx)). |
| 6.2.6 | Password fields are masked | Pass | `secureTextEntry` on every password field (an `<input type="password">` on the web). |
| 6.2.7 | Paste and password managers are allowed | Pass | No field blocks pasting; the fields set `autoComplete` to `current-password` or `new-password` for password managers. |
| 6.2.8 | The password is verified exactly as entered | Pass | No trimming or case change in the app or the API; a password over 128 characters is refused, not truncated; argon2id hashes the whole input. |
| 6.3.1 | Anti-automation implemented as documented | Pass | Lockout after 5 wrong passwords in 15 minutes, per-IP limits on the auth endpoints, per-account and per-IP limits with a backstop on every endpoint, code limits per number (e2e tests of SEC-007 and SEC-008). |
| 6.3.2 | No default accounts | Pass | No account is seeded by a migration or a script; an administrator is a registered account promoted by hand ([staging.md](../operations/staging.md)). The database roles take their passwords from the environment. |
| 6.4.1 | Activation codes are random, short-lived and single-use | Pass | Six digits from `crypto.randomInt`, valid 10 minutes, used once, invalid after 3 wrong attempts (SEC-008); a code is never a password. |
| 6.4.2 | No password hints or secret questions | Pass | None. |
| 7.2.1 | Session tokens verified by the backend | Pass | Every request goes through the API's guard, which verifies the token and reads the session from the database. |
| 7.2.2 | Dynamically generated session tokens, not static keys | Pass | A JWT per session and a random refresh secret per session. |
| 7.2.3 | Reference tokens from a CSPRNG with at least 128 bits | Pass | The refresh secret is 32 bytes (256 bits) from `crypto.randomBytes`; only its SHA-256 is stored. |
| 7.2.4 | A new session token on authentication | Pass | Every sign-in, Google sign-in, registration and reset starts a new session with new tokens; a password change ends every other session. |
| 7.4.1 | An ended session cannot be used again | Pass | Every request checks the session row, so sign-out, a password change or reset and a ban take effect on the next request; an expired or replaced refresh token is refused. |
| 7.4.2 | All sessions end when the account is disabled or deleted | Pass | A ban revokes every session of the account at once. Accounts are not deleted. |
| 8.1.1 | Documentation defines authorization rules | Pass | The access column of every endpoint in [api-design.md](../api/api-design.md) and the generated spec; [catalog access](../architecture/mechanisms/catalog-access.md); TM-06 and TM-11 in the threat model. |
| 8.2.1 | Function-level access only with explicit permission | Pass | Each endpoint declares its access (`public`, `guest`, `registrant`, `user`, `admin`) in `@Endpoint`, and the guard denies by default; an organization's actions also check that it is verified and owns the item. |
| 8.2.2 | Data-level access (no IDOR or BOLA) | Pass | The services check ownership or participation: matches, applications, listing requests, an organization's events and venues; e2e tests cover non-participants. |
| 8.3.1 | Authorization enforced on the server | Pass | All checks are in the API; the app only hides what the API would refuse. |
| 9.1.1 | Self-contained tokens verified by signature | Pass | `jwtVerify` (jose) checks the HS256 signature of access tokens and the RS256 signature of Google ID tokens before any claim is read. |
| 9.1.2 | Only allowed algorithms, never `none` | Pass | `algorithms: ['HS256']` for our tokens, `['RS256']` for Google's. |
| 9.1.3 | Keys only from trusted, pre-configured sources | Pass | Our keys come from the key file, chosen by `kid`; Google's from Google's fixed JWKS address. Headers such as `jku`, `x5u` and `jwk` are never used. |
| 9.2.1 | Validity period (`exp`, `nbf`) checked | Pass | jose checks `exp` and `nbf`; `exp`, `iat` and `sub` are required claims. |
| 10.4.1 | Authorization server: redirect URIs from an exact allow list | N/A | Nearby is not an OAuth authorization server; it only verifies Google ID tokens. |
| 10.4.2 | Authorization server: authorization codes used once | N/A | Not an authorization server. |
| 10.4.3 | Authorization server: short-lived authorization codes | N/A | Not an authorization server. |
| 10.4.4 | Authorization server: only the grants a client needs | N/A | Not an authorization server. |
| 10.4.5 | Authorization server: refresh token replay mitigated | N/A | Not an authorization server. Our own refresh tokens rotate, and a reuse ends the session (SEC-005, TM-17). |
| 11.3.1 | No insecure block modes or padding | Pass | Personal data is encrypted with AES-256-GCM; no ECB, no RSA padding. |
| 11.3.2 | Only approved ciphers and modes | Pass | AES-256-GCM with a random IV per value ([`personal-data-cipher.ts`](../../src/infra/prisma/personal-data-cipher.ts)). |
| 11.4.1 | Only approved hash functions | Pass | SHA-256 and HMAC-SHA-256 for tokens, codes and lookups, argon2id for passwords; no MD5 or SHA-1. |
| 12.1.1 | Only TLS 1.2 and 1.3 | Pass | Caddy's defaults: TLS 1.2 and 1.3, 1.3 preferred. |
| 12.2.1 | TLS for every external HTTP service, no fallback | Pass | Caddy redirects HTTP to HTTPS; the app is built with the `https://` API address; the server calls TurboSMS, Expo, Nominatim, Google and the providers over `https://`. |
| 12.2.2 | Publicly trusted certificates | Pass | Caddy gets Let's Encrypt certificates for both domains. |
| 13.4.1 | No source control metadata deployed | Pass | The API image copies only `package.json`, `prisma`, `src` and the build; the web image only the exported `dist`. The checkout on the server is not served. |
| 14.2.1 | Sensitive data never in URLs | Pass | Tokens go in the `Authorization` header; phone numbers, codes and passwords in the body. No query parameter carries a secret. |
| 14.3.1 | Client data cleared when the session ends | Pass | Sign-out clears the stored refresh token, the in-memory tokens, the profile, applications, matches, saved events, notifications, the organization and the profile drafts, even when the API cannot be reached ([`session.ts`](../../app/src/api/session.ts)). |
| 15.1.1 | Documentation defines remediation time frames for vulnerable components | Fail | Dependabot and `npm audit` are described in [static-analysis.md](static-analysis.md), but no time frames are written down. |
| 15.2.1 | No component past its remediation time frame | Fail | Follows from 15.1.1. The app has 3 High advisories in its runtime dependencies, all one denial-of-service bug in `decode-uri-component` under `expo-router`; the fix needs Expo SDK 58. |
| 15.3.1 | Only the required fields are returned | Pass | Every success response is parsed with its zod schema before it is sent, which drops any field the schema does not name ([`endpoint.ts`](../../src/api/common/endpoint.ts)). |

## AI Usage Note

Checked against the code with Claude Code, requirement by requirement. Reviewed by Vladyslav Redchuk.
