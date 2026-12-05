# Account Creation and Sign-In

## Decision

**The code verifies the identity; password and Google are ways to sign in to it.** A verified phone number is required for every account except the ones registered with Google under [ADR-004](../decisions/ADR-004.md): it is the account's identity and, unless the user turns it off, what a mutual match reveals.

## Flows

| Flow | Mechanism |
|---|---|
| Registration | Phone number + one-time code (FR-005, SEC-008), then date of birth (SAFE-001) and password together. The account stays `pending` until the age check passes, and becomes active with its password in one write, so no active account is left without a way to sign in; its registration token only finishes registration. Under 18, the pending account is removed. |
| Add sign-in method | Link a Google account; change the password |
| Sign-in | Password or Google — no message sent. A locked account gets the same answer as a wrong password. |
| Password reset | One-time code by SMS to the account's phone number |

How registration, sign-in and the token check work in the code: [auth sequence diagram](../uml/rendered/sequence-diagram-auth.svg) (source: [`uml/sequence-diagram-auth.puml`](../uml/sequence-diagram-auth.puml)).

## Rules

1. **Google does not create accounts** ([ADR-007](../decisions/ADR-007.md)): every new account starts with the code step. The accounts registered with Google under [ADR-004](../decisions/ADR-004.md) are the exception: no phone number, Google sign-in only.
2. **Google is linked only from a signed-in session**, never automatically by matching email.
3. Passwords are stored as argon2id (SEC-002); a lockout covers password sign-in and password changes (SEC-007), and codes are limited per code and per number (SEC-008).
4. Tokens are the same whichever method was used (SEC-005). A sign-in starts a **session**, one `RefreshToken` row: the access token (60 minutes) carries its id as `sid`, and the refresh token `<session id>.<secret>` (30 days, only the secret's SHA-256 is stored) renews it. Every renewal replaces the secret and extends the session; a wrong secret, such as a replaced one used again, ends the session. The secret the last renewal replaced still works for 60 seconds, as the retry of an answer that was lost (REL-08): it renews again, and the secret whose answer was lost stops working. Only the immediately previous secret qualifies, as at Okta and Auth0, and 60 seconds is the most Okta allows; the risk is TM-17 in the [threat model](../threat-model.md). Of two renewals with the same secret at once, such as the app's retry while the request it gave up on still runs, the second answers `409 CONFLICT` and leaves the session as it is. Every request checks the session, so sign-out, a password change (every other session), a password reset (every session) and a ban take effect at once.
5. Phone numbers and dates of birth are stored encrypted with AES-256-GCM (SEC-003); accounts and codes are found by `contact_hash`, an HMAC-SHA256 of the number. Both keys are files outside the repository, separate from the token and code keys.
6. Codes go out through one messaging adapter (FLEX-003), by SMS through **TurboSMS** from the sender name `Nearby` ([external services](../../operations/external-services.md)). TurboSMS refuses a code SMS to a Ukrainian number unless it matches a template approved in the account, so the text in [`turbosms-messaging-provider.ts`](../../../src/infra/messaging/turbosms-messaging-provider.ts) changes only together with that template. We generate and check the code ourselves, so the SEC-008 limits stay in our hands. Production sends codes only with `MESSAGING_PROVIDER=turbosms`; by default it switches them off, and registration and password reset answer `503 PHONE_CODES_UNAVAILABLE`. Registration answers the same `503` when TurboSMS refuses the SMS, and the code is removed. A send that gets no answer within 10 seconds counts as sent, since TurboSMS finishes it anyway.
7. **Organizations** are regular user accounts: they register the same way, then request organization status, and publish events only after the team has verified them (FR-003). Administrator accounts are created by the team, not through registration.

## Consequences

- New external systems: **Google** (ID token verification only) and **TurboSMS** (paid per SMS).
- Data model: Account + AuthMethod (`account_id`, type `password | google`, hash or Google subject ID) and VerificationCode, which records the delivery channel and provider request ([data model](../data-model.md)).
- If the app ships to the App Store, Apple guideline 4.8 requires an equivalent privacy-focused login (in practice Sign in with Apple) — one more AuthMethod type.
- OQ-001 is resolved.

## AI Usage Note

Drafted with Claude from an architecture discussion led by Viktoriia Baran.
