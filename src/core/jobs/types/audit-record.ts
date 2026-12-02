// Written with the help of Claude
/** The job a module enqueues for an action the audit log keeps (SEC-004); moderation writes the record (HLD I3). */
export const AUDIT_RECORD_JOB = 'audit.record';

/** Every action the audit log records (SEC-004). Record names are kept as they are: old records use them. */
export const AuditAction = {
  SignIn: 'account.sign_in',
  GoogleSignIn: 'account.google_sign_in',
  PasswordChange: 'account.password_change',
  PasswordReset: 'account.password_reset',
  ReportCreate: 'report.create',
  Ban: 'account.ban',
  ListingRemove: 'listing.remove',
  CaseDismiss: 'report_case.dismiss',
  OrganizationApprove: 'organization.approve',
  OrganizationReject: 'organization.reject',
  CategoryCreate: 'category.create',
  CategoryUpdate: 'category.update',
  CategoryDelete: 'category.delete',
  ContactsReveal: 'match.contacts_reveal',
} as const;

export type AuditAction = (typeof AuditAction)[keyof typeof AuditAction];

const REFUSED_CASE = ['refused: own case', 'refused: already resolved'] as const;

/** The results each action can be recorded with. */
export const AUDIT_RESULTS = {
  [AuditAction.SignIn]: [
    'signed in',
    'failed: unknown account',
    'failed: account pending',
    'failed: account banned',
    'failed: wrong password',
    'failed: locked',
  ],
  [AuditAction.GoogleSignIn]: [
    'signed in',
    'failed: invalid Google token',
    'failed: unknown account',
    'failed: account pending',
    'failed: account banned',
  ],
  [AuditAction.PasswordChange]: ['changed', 'failed: wrong password', 'failed: locked'],
  [AuditAction.PasswordReset]: ['reset'],
  [AuditAction.ReportCreate]: ['created', 'ignored: account not active'],
  [AuditAction.Ban]: ['banned', 'refused: listing case', 'refused: administrator', ...REFUSED_CASE],
  [AuditAction.ListingRemove]: ['removed', 'refused: account case', ...REFUSED_CASE],
  [AuditAction.CaseDismiss]: ['dismissed', ...REFUSED_CASE],
  [AuditAction.OrganizationApprove]: ['verified', 'refused: own request', 'refused: not pending'],
  [AuditAction.OrganizationReject]: ['rejected', 'refused: own request', 'refused: not pending'],
  [AuditAction.CategoryCreate]: ['created'],
  [AuditAction.CategoryUpdate]: ['updated'],
  [AuditAction.CategoryDelete]: ['deleted'],
  [AuditAction.ContactsReveal]: ['revealed'],
} as const satisfies Record<AuditAction, readonly string[]>;

export type AuditResult<Action extends AuditAction = AuditAction> = (typeof AUDIT_RESULTS)[Action][number];

/** What a record is about. */
export type AuditTarget = 'account' | 'listing' | 'report_case' | 'organization' | 'category' | 'match';

/** One record of the audit log, with a result its action can have. Never a password, a token or contact details. */
export interface AuditEntry<Action extends AuditAction = AuditAction> {
  /** Left out when no one is signed in, as for a failed sign-in. */
  actorId?: string;
  action: Action;
  targetType?: AuditTarget;
  targetId?: string;
  result: AuditResult<Action>;
  ipAddress?: string;
}

export interface AuditRecordPayload<Action extends AuditAction = AuditAction> extends AuditEntry<Action> {
  /** Recorded only if the log has no record yet of this actor, action and target. */
  once?: boolean;
}
