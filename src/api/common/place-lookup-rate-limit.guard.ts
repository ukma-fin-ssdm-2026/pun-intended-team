// Written with the help of Claude
import { type CanActivate, type ExecutionContext, Inject, Injectable } from '@nestjs/common';
import { getStorageToken, ThrottlerException, type ThrottlerStorage } from '@nestjs/throttler';
import { MINUTE_MS } from '../../core/common/durations.ts';
import { callerOf } from './auth.ts';
import { placeLookupRateLimitPerMinute } from './config.ts';

const NAME = 'place-lookup';

/**
 * The limit of GET /places/reverse, per account rather than per IP, since many users can share one address. It counts
 * in the storage of ThrottlerModule but apart from the auth endpoints' limit. ThrottlerGuard's named throttlers would
 * answer with `Retry-After-<name>`, so this guard sets the plain `Retry-After` itself.
 */
@Injectable()
export class PlaceLookupRateLimitGuard implements CanActivate {
  constructor(@Inject(getStorageToken()) private readonly storage: ThrottlerStorage) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const caller = callerOf(context);
    const tracker = caller?.kind === 'account' ? `account:${caller.accountId}` : `ip:${requestIp(context)}`;
    const { isBlocked, timeToBlockExpire } = await this.storage.increment(
      `${NAME}:${tracker}`,
      MINUTE_MS,
      placeLookupRateLimitPerMinute,
      MINUTE_MS,
      NAME,
    );
    if (isBlocked) {
      const res = context.switchToHttp().getResponse<{ setHeader(name: string, value: string): void }>();
      res.setHeader('Retry-After', String(timeToBlockExpire));
      throw new ThrottlerException();
    }
    return true;
  }
}

/** Express's `ip`, which honours TRUST_PROXY as the auth endpoints' per-IP limit does. */
function requestIp(context: ExecutionContext): string {
  const req = context.switchToHttp().getRequest<{ ip?: string; socket: { remoteAddress?: string } }>();
  return req.ip ?? req.socket.remoteAddress ?? 'unknown';
}
