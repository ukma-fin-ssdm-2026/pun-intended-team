// Written with the help of Claude
/** The job moderation enqueues when it bans an account; matching consumes it (HLD I3). */
export const USER_BANNED_JOB = 'user.banned';

export interface UserBannedPayload {
  userId: string;
}
