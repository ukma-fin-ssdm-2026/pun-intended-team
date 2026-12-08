// Written with the help of Claude
// Errors the business logic can raise. Core knows nothing about HTTP:
// the API layer decides which status each code becomes.
export const domainErrorCodes = [
  'NOT_FOUND',
  'CONFLICT',
  // One code per business rule
  'REFERENCE_NOT_FOUND',
  'ORGANIZATION_NOT_VERIFIED',
  'EVENT_CANCELLED',
  'EVENT_ENDS_BEFORE_START',
  'VENUE_OUTSIDE_CITY',
  'PLACE_OUTSIDE_CITY',
  'PLACE_LOOKUP_UNAVAILABLE',
  'APPLICATIONS_CLOSED',
  'INVALID_SESSION_DAY',
  'LISTING_DATE_IN_PAST',
  'USERNAME_TAKEN',
  'PROFILE_EXISTS',
  'PROFILE_INCOMPLETE',
  'ALREADY_APPLIED',
  'ORGANIZATION_CANNOT_APPLY',
  'ALREADY_REQUESTED',
  'CANNOT_REQUEST_OWN_LISTING',
  'SAFETY_NOTICE_REQUIRED',
  'CONTACT_REQUIRED',
  'INVALID_SOCIAL_HANDLE',
  'INVALID_CREDENTIALS',
  'WRONG_PASSWORD',
  'PHONE_REQUIRED',
  'INVALID_GOOGLE_TOKEN',
  'GOOGLE_ACCOUNT_TAKEN',
  'GOOGLE_ALREADY_LINKED',
  'INVALID_CODE',
  'PHONE_CODES_UNAVAILABLE',
  'INVALID_REFRESH_TOKEN',
  'UNDERAGE',
  'CANNOT_REPORT_SELF',
  'CANNOT_RESOLVE_OWN_CASE',
  'CANNOT_BAN_ADMIN',
  'CANNOT_DECIDE_OWN_REQUEST',
  'INVALID_IMAGE',
] as const;

export type DomainErrorCode = (typeof domainErrorCodes)[number];

export class DomainError extends Error {
  /** `field`: the input the rule is about, as a path such as `linkedAccounts.1.username`, or several of them. */
  constructor(
    readonly code: DomainErrorCode,
    message: string,
    readonly field?: string | readonly string[],
  ) {
    super(message);
  }
}
