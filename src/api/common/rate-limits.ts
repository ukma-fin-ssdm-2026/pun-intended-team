// Written with the help of Claude
import { type ExecutionContext, Injectable, SetMetadata } from '@nestjs/common';
import { ThrottlerGuard, type ThrottlerLimitDetail, type ThrottlerOptions } from '@nestjs/throttler';
import { MINUTE_MS } from '../../core/common/durations.ts';
import { callerOf } from './auth.ts';
import { authRateLimitPerMinute, ipRateLimitPerMinute, tokenRateLimitPerMinute } from './config.ts';

const AUTH_RATE_LIMIT = 'nearby:auth-rate-limit';

/** Marks a sign-in, registration, code or password endpoint for the stricter per-IP limit of each one. */
export const AuthRateLimit = (): MethodDecorator => SetMetadata(AUTH_RATE_LIMIT, true);

// One key per limit and tracker, the same on every endpoint, so the requests to all of them add up.
const sharedKey = (_context: ExecutionContext, tracker: string, name: string): string => `${name}:${tracker}`;

/**
 * SEC-007. Counted in this process's memory (data-model.md, "Not stored"); every endpoint but /health counts.
 * - `default`: per endpoint and IP, only on the endpoints marked with @AuthRateLimit() (TM-08).
 * - `token`: per guest or account, over all endpoints; requests without a token count per IP only.
 * - `ip`: per IP, over all endpoints, a generous backstop, since many real users can share one address.
 * The `default` name keeps its `Retry-After` header as is; the other two set it only on a 429 (RateLimitGuard).
 */
export const RATE_LIMITS: ThrottlerOptions[] = [
  {
    ttl: MINUTE_MS,
    limit: authRateLimitPerMinute,
    skipIf: (context) => Reflect.getMetadata(AUTH_RATE_LIMIT, context.getHandler()) !== true,
  },
  {
    name: 'token',
    ttl: MINUTE_MS,
    limit: tokenRateLimitPerMinute,
    skipIf: (context) => callerOf(context.switchToHttp().getRequest<object>()) === undefined,
    getTracker: (request) => {
      const caller = callerOf(request);
      return caller?.kind === 'guest' ? `guest:${caller.guestId}` : `account:${caller?.accountId ?? ''}`;
    },
    generateKey: sharedKey,
    setHeaders: false,
  },
  { name: 'ip', ttl: MINUTE_MS, limit: ipRateLimitPerMinute, generateKey: sharedKey, setHeaders: false },
];

/** Runs after AuthGuard, which finds the caller the `token` limit counts. */
@Injectable()
export class RateLimitGuard extends ThrottlerGuard {
  // A 429 always says when to try again, whichever limit was hit (api-design.md, Errors).
  protected override async throwThrottlingException(
    context: ExecutionContext,
    detail: ThrottlerLimitDetail,
  ): Promise<void> {
    context
      .switchToHttp()
      .getResponse<{ header(name: string, value: number): void }>()
      .header('Retry-After', detail.timeToBlockExpire);
    return super.throwThrottlingException(context, detail);
  }
}
