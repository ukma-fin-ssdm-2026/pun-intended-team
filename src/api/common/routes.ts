// Written with the help of Claude
// Every endpoint path in one place, with its full prefix and version.
// Path parameters use the OpenAPI {name} form; @Endpoint converts it for Nest.
export const Routes = {
  system: {
    health: '/health',
    appVersion: '/api/v1/app-version',
  },
  auth: {
    register: '/api/v1/auth/register',
    verify: '/api/v1/auth/verify',
    completeRegistration: '/api/v1/auth/complete-registration',
    signIn: '/api/v1/auth/sign-in',
    google: '/api/v1/auth/google',
    guest: '/api/v1/auth/guest',
    refresh: '/api/v1/auth/refresh',
    signOut: '/api/v1/auth/sign-out',
    passwordReset: '/api/v1/auth/password-reset',
    passwordResetConfirm: '/api/v1/auth/password-reset/confirm',
  },
  account: {
    password: '/api/v1/me/password',
    google: '/api/v1/me/google',
  },
  events: {
    list: '/api/v1/events',
    byId: '/api/v1/events/{id}',
    cancel: '/api/v1/events/{id}/cancel',
    photo: '/api/v1/events/{id}/photo',
    applications: '/api/v1/events/{id}/applications',
    mine: '/api/v1/me/events',
    saved: '/api/v1/me/saved-events',
    save: '/api/v1/events/{id}/save',
  },
  venues: {
    mine: '/api/v1/me/venues',
    byId: '/api/v1/me/venues/{id}',
  },
  applications: {
    mine: '/api/v1/me/applications',
    byId: '/api/v1/applications/{id}',
    withdraw: '/api/v1/applications/{id}/withdraw',
    dismiss: '/api/v1/applications/{id}/dismiss',
  },
  matches: {
    mine: '/api/v1/me/matches',
    byId: '/api/v1/matches/{id}',
    accept: '/api/v1/matches/{id}/accept',
    decline: '/api/v1/matches/{id}/decline',
    contacts: '/api/v1/matches/{id}/contacts',
  },
  notifications: {
    mine: '/api/v1/me/notifications',
    read: '/api/v1/notifications/{id}/read',
    pushToken: '/api/v1/me/push-token',
  },
  listings: {
    list: '/api/v1/listings',
    byId: '/api/v1/listings/{id}',
    photo: '/api/v1/listings/{id}/photo',
  },
  images: {
    byId: '/api/v1/images/{id}',
  },
  organizations: {
    me: '/api/v1/me/organization',
    logo: '/api/v1/me/organization/logo',
  },
  profiles: {
    me: '/api/v1/me/profile',
    interests: '/api/v1/me/profile/interests',
    linkedAccounts: '/api/v1/me/profile/linked-accounts',
    photo: '/api/v1/me/profile/photo',
    cover: '/api/v1/me/profile/cover',
    safetyNotice: '/api/v1/me/profile/safety-notice',
  },
  interests: {
    list: '/api/v1/interests',
  },
  categories: {
    list: '/api/v1/categories',
  },
  reports: {
    create: '/api/v1/reports',
  },
  admin: {
    accounts: '/api/v1/admin/accounts',
    accountById: '/api/v1/admin/accounts/{id}',
    events: '/api/v1/admin/events',
    eventById: '/api/v1/admin/events/{id}',
    venues: '/api/v1/admin/venues',
    venueById: '/api/v1/admin/venues/{id}',
    categories: '/api/v1/admin/categories',
    categoryById: '/api/v1/admin/categories/{id}',
    reportCases: '/api/v1/admin/report-cases',
    reportCaseById: '/api/v1/admin/report-cases/{id}',
    banReportCase: '/api/v1/admin/report-cases/{id}/ban',
    dismissReportCase: '/api/v1/admin/report-cases/{id}/dismiss',
    removeReportedListing: '/api/v1/admin/report-cases/{id}/remove-listing',
    organizations: '/api/v1/admin/organizations',
    organizationById: '/api/v1/admin/organizations/{accountId}',
    approveOrganization: '/api/v1/admin/organizations/{accountId}/approve',
    rejectOrganization: '/api/v1/admin/organizations/{accountId}/reject',
    stats: '/api/v1/admin/stats',
    backups: '/api/v1/admin/backups',
  },
} as const;
