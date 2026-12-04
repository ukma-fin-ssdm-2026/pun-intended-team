// Written with the help of Claude
import assert from 'node:assert/strict';
import { afterEach, beforeEach, describe, test } from 'node:test';
import type { ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ThrottlerException, ThrottlerStorageService } from '@nestjs/throttler';
import { AuthGuard } from '../../dist/api/common/auth.js';
import { placeLookupRateLimitPerMinute, placeSearchRateLimitPerMinute } from '../../dist/api/common/config.js';
import { PlaceLookupRateLimitGuard } from '../../dist/api/common/place-lookup-rate-limit.guard.js';
import { PlaceSearchRateLimitGuard } from '../../dist/api/common/place-search-rate-limit.guard.js';
import type { AuthService } from '../../src/core/identity/services/auth.service.ts';
import type { Caller } from '../../src/core/identity/types/caller.ts';

const ADA: Caller = { kind: 'account', accountId: 'ada', role: 'user', sessionId: 'session-ada' };
const BOB: Caller = { kind: 'account', accountId: 'bob', role: 'user', sessionId: 'session-bob' };
const GUEST: Caller = { kind: 'guest', guestId: 'guest-1' };

interface Request {
  caller: Caller;
  ip: string;
}

let storage: ThrottlerStorageService;
let search: PlaceSearchRateLimitGuard;
let lookup: PlaceLookupRateLimitGuard;

beforeEach(() => {
  storage = new ThrottlerStorageService();
  search = new PlaceSearchRateLimitGuard(storage);
  lookup = new PlaceLookupRateLimitGuard(storage);
});

afterEach(() => {
  storage.onApplicationShutdown();
});

/**
 * Lets AuthGuard find the caller, as it does before the limit on a real request, then asks the limit. Answers
 * whether the request passed and the Retry-After it set, if any.
 */
async function ask(guard: { canActivate(context: ExecutionContext): Promise<boolean> }, { caller, ip }: Request) {
  const headers = new Map<string, string>();
  const req = { headers: { authorization: 'Bearer token' }, ip, socket: {} };
  const res = { setHeader: (name: string, value: string) => headers.set(name, value) };
  const context = {
    getHandler: () => ask,
    switchToHttp: () => ({ getRequest: () => req, getResponse: () => res }),
  } as unknown as ExecutionContext;
  const authService = { authenticate: () => Promise.resolve(caller) } as unknown as AuthService;
  // The search is for signed-in users only, but the guard's fallback to the IP is checked on a guest endpoint.
  const reflector = { get: () => (caller.kind === 'guest' ? 'guest' : 'user') } as unknown as Reflector;
  await new AuthGuard(reflector, authService).canActivate(context);
  try {
    return { passed: await guard.canActivate(context), retryAfter: headers.get('Retry-After') };
  } catch (error) {
    assert.ok(error instanceof ThrottlerException, String(error));
    return { passed: false, retryAfter: headers.get('Retry-After') };
  }
}

/** Uses up the limit with requests that must all pass. */
async function useUp(guard: Parameters<typeof ask>[0], limit: number, request: Request): Promise<void> {
  for (let i = 0; i < limit; i++) {
    assert.deepEqual(await ask(guard, request), { passed: true, retryAfter: undefined }, `request ${i + 1}`);
  }
}

describe('PlaceSearchRateLimitGuard', () => {
  test('lets an account search up to the limit, then refuses with a plain Retry-After in seconds', async () => {
    await useUp(search, placeSearchRateLimitPerMinute, { caller: ADA, ip: '10.0.0.1' });

    const refused = await ask(search, { caller: ADA, ip: '10.0.0.1' });

    assert.equal(refused.passed, false);
    assert.ok(Number(refused.retryAfter) > 0 && Number(refused.retryAfter) <= 60, refused.retryAfter);
  });

  test('counts each account apart, even behind one IP', async () => {
    await useUp(search, placeSearchRateLimitPerMinute, { caller: ADA, ip: '10.0.0.1' });

    assert.equal((await ask(search, { caller: BOB, ip: '10.0.0.1' })).passed, true);
  });

  test('counts a caller without an account by IP', async () => {
    await useUp(search, placeSearchRateLimitPerMinute, { caller: GUEST, ip: '10.0.0.1' });

    assert.equal((await ask(search, { caller: GUEST, ip: '10.0.0.1' })).passed, false);
    assert.equal((await ask(search, { caller: GUEST, ip: '10.0.0.2' })).passed, true);
  });
});

describe('PlaceLookupRateLimitGuard', () => {
  test('lets an account look up to the limit, then refuses with a plain Retry-After', async () => {
    await useUp(lookup, placeLookupRateLimitPerMinute, { caller: ADA, ip: '10.0.0.1' });

    const refused = await ask(lookup, { caller: ADA, ip: '10.0.0.1' });

    assert.equal(refused.passed, false);
    assert.ok(Number(refused.retryAfter) > 0, refused.retryAfter);
  });
});

describe('the place search and lookup limits', () => {
  test('count apart: using up the search leaves the lookup, and the other way round', async () => {
    await useUp(search, placeSearchRateLimitPerMinute, { caller: ADA, ip: '10.0.0.1' });
    assert.equal((await ask(search, { caller: ADA, ip: '10.0.0.1' })).passed, false);
    assert.equal((await ask(lookup, { caller: ADA, ip: '10.0.0.1' })).passed, true);

    await useUp(lookup, placeLookupRateLimitPerMinute, { caller: BOB, ip: '10.0.0.1' });
    assert.equal((await ask(lookup, { caller: BOB, ip: '10.0.0.1' })).passed, false);
    assert.equal((await ask(search, { caller: BOB, ip: '10.0.0.1' })).passed, true);
  });
});
