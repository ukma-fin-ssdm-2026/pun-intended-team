// Written with the help of Claude
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { ThrottlerException, type ThrottlerStorage } from '@nestjs/throttler';
import { MINUTE_MS } from '../../core/common/durations.ts';
import { callerOf } from './auth.ts';

/**
 * A limit of requests a minute per account rather than per IP, since many users can share one address; a caller
 * without an account is counted by IP. Each subclass names its own counter in the storage of ThrottlerModule, apart
 * from the auth endpoints' limit and from each other. ThrottlerGuard's named throttlers would answer with
 * `Retry-After-<name>`, so this guard sets the plain `Retry-After` itself.
 */
export abstract class AccountRateLimitGuard implements CanActivate {
  protected constructor(
    private readonly storage: ThrottlerStorage,
    private readonly name: string,
    private readonly limitPerMinute: number,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const caller = callerOf(context);
    const tracker = caller?.kind === 'account' ? `account:${caller.accountId}` : `ip:${requestIp(context)}`;
    const { isBlocked, timeToBlockExpire } = await this.storage.increment(
      `${this.name}:${tracker}`,
      MINUTE_MS,
      this.limitPerMinute,
      MINUTE_MS,
      this.name,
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
