// Written with the help of Claude
import { z } from 'zod';
import { CalendarDate } from '../../common/schemas/common.ts';

const PhoneNumber = z
  .string()
  .regex(/^\+380\d{9}$/, 'A Ukrainian number in the +380XXXXXXXXX format')
  .meta({ id: 'PhoneNumber', description: 'Ukrainian number, E.164', example: '+380501110001' });

// ASVS v5 minimum; the maximum keeps hashing cheap to refuse.
const NewPassword = z.string().min(8).max(128).describe('8 to 128 characters');

const RegisterFields = z.strictObject({ phone: PhoneNumber });

export const RegisterBody = RegisterFields.meta({ id: 'RegisterBody', example: { phone: '+380501119999' } });

const Code = z
  .string()
  .regex(/^\d{6}$/, 'Six digits')
  .describe('The code sent to the phone');

const VerifyFields = z.strictObject({
  phone: PhoneNumber,
  code: Code,
});

export const VerifyBody = VerifyFields.meta({
  id: 'VerifyBody',
  example: { phone: '+380501119999', code: '123456' },
});

const CompleteRegistrationFields = z.strictObject({
  dateOfBirth: CalendarDate.describe('Checked on the server: at least 18 years old'),
  password: NewPassword.describe('The password to sign in with the phone number, 8 to 128 characters'),
});

export const CompleteRegistrationBody = CompleteRegistrationFields.meta({
  id: 'CompleteRegistrationBody',
  example: { dateOfBirth: '2000-05-17', password: 'a long passphrase' },
});

// Not the rules for a new password, so a later rule change does not lock anyone out.
const CurrentPassword = z.string().min(1).max(128);

const SignInFields = z.strictObject({
  phone: PhoneNumber,
  password: CurrentPassword,
});

export const SignInBody = SignInFields.meta({
  id: 'SignInBody',
  example: { phone: '+380501110001', password: 'nearby-dev-password' },
});

const PasswordResetFields = z.strictObject({ phone: PhoneNumber });

export const PasswordResetBody = PasswordResetFields.meta({
  id: 'PasswordResetBody',
  example: { phone: '+380501110001' },
});

const ConfirmPasswordResetFields = z.strictObject({
  phone: PhoneNumber,
  code: Code,
  password: NewPassword,
});

export const ConfirmPasswordResetBody = ConfirmPasswordResetFields.meta({
  id: 'ConfirmPasswordResetBody',
  example: { phone: '+380501110001', code: '123456', password: 'a new long passphrase' },
});

const GoogleIdTokenFields = z.strictObject({
  idToken: z.string().min(1).max(4096).describe('The ID token Google Sign-In returned on the device'),
});

export const GoogleIdTokenBody = GoogleIdTokenFields.meta({
  id: 'GoogleIdTokenBody',
  example: { idToken: 'eyJhbGciOiJSUzI1NiIs…' },
});

const SetPasswordFields = z.strictObject({
  password: NewPassword,
  currentPassword: CurrentPassword.optional().describe('Required once the account has a password'),
});

export const SetPasswordBody = SetPasswordFields.meta({
  id: 'SetPasswordBody',
  example: { password: 'a new long passphrase', currentPassword: 'a long passphrase' },
});

const AccessTokenFields = z.object({
  accessToken: z.string().describe('Send as `Authorization: Bearer <accessToken>`'),
  tokenType: z.literal('Bearer'),
  expiresIn: z.number().int().describe('Seconds until the token expires'),
});

export const AccessTokenResponse = AccessTokenFields.meta({
  id: 'AccessTokenResponse',
  example: { accessToken: 'eyJhbGciOiJIUzI1NiIs…', tokenType: 'Bearer', expiresIn: 3600 },
});

export type AccessTokenResponse = z.infer<typeof AccessTokenFields>;

const SessionTokensFields = AccessTokenFields.extend({
  refreshToken: z
    .string()
    .describe('Renews the access token with `refreshSession`; valid for 30 days, and replaced by every renewal'),
});

export const SessionTokensResponse = SessionTokensFields.meta({
  id: 'SessionTokensResponse',
  example: {
    accessToken: 'eyJhbGciOiJIUzI1NiIs…',
    tokenType: 'Bearer',
    expiresIn: 3600,
    refreshToken: '<session id>.<secret>',
  },
});

export type SessionTokensResponse = z.infer<typeof SessionTokensFields>;

const RefreshSessionFields = z.strictObject({
  refreshToken: z.string().min(1).max(256).describe('The refresh token from the last sign-in or renewal'),
});

export const RefreshSessionBody = RefreshSessionFields.meta({
  id: 'RefreshSessionBody',
  example: { refreshToken: '<session id>.<secret>' },
});
