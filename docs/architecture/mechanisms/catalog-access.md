# Catalog Access

## Decision

Browsing needs no account (FR-006), but the catalog is not an open API. A public endpoint cannot be restricted to the app, so the goal is to make **bulk copying expensive, not impossible**.

## Rules

1. **Minimal responses** — only what a screen shows; no organizer contacts, attendee or applicant counts.
2. **No bulk access** — page size capped at 20, no "list all" endpoint, catalog window limited to the next 28 days.
3. **Guest token** — issued anonymously by `/auth/guest` and required for catalog reads, so limits work per token, not only per IP.
4. **Rate limits protect real users first** — limits are per token; the per-IP limit is only a generous backstop, because a campus Wi-Fi or a carrier's shared IP puts hundreds of real users behind one address. The defaults are 100 requests a minute per token and 1000 per IP (SEC-007, `TOKEN_RATE_LIMIT_PER_MINUTE` and `IP_RATE_LIMIT_PER_MINUTE`); a `429` carries `Retry-After` and is shown as a normal "try again in a moment" state (REL-002, INTC-004): «Забагато запитів».
   - Both count the requests to all endpoints together, except `/health`, which the deploy and uptime checks poll. The token limit counts per account, so a renewed access token keeps its count, or per guest token; a request without a token, such as to `/auth`, counts per IP only.
   - The sign-in, registration, code and password endpoints also keep their own, lower limit per IP and endpoint (`AUTH_RATE_LIMIT_PER_MINUTE`, 20 a minute), against guessing.
   - `GET /places/reverse` and `GET /places/search` each have their own limit per account (`PLACE_LOOKUP_RATE_LIMIT_PER_MINUTE` and `PLACE_SEARCH_RATE_LIMIT_PER_MINUTE`, 30 a minute each, counted apart), since every request to Nominatim waits in one queue.
   - All of them are counted in the memory of the API process with `@nestjs/throttler` ([`rate-limits.ts`](../../../src/api/common/rate-limits.ts), [`account-rate-limit.guard.ts`](../../../src/api/common/account-rate-limit.guard.ts)), behind the staging proxy with `TRUST_PROXY`. Each instance counts on its own, so with N API instances each limit is set to 1/N (FLEX-002, README).

## Planned

5. **App attestation** — if scraping is observed, the guest token is issued only after Apple App Attest / Google Play Integrity succeeds. The web build has no equivalent and falls back to a challenge (e.g. Cloudflare Turnstile).

## AI Usage Note

Drafted with Claude from an architecture discussion led by Viktoriia Baran.
