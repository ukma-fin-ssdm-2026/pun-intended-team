// Written with the help of Claude
import { Inject, Injectable } from '@nestjs/common';
import { getStorageToken, type ThrottlerStorage } from '@nestjs/throttler';
import { AccountRateLimitGuard } from './account-rate-limit.guard.ts';
import { placeLookupRateLimitPerMinute } from './config.ts';

/** The limit of GET /places/reverse, per account; counted apart from the place search's. */
@Injectable()
export class PlaceLookupRateLimitGuard extends AccountRateLimitGuard {
  constructor(@Inject(getStorageToken()) storage: ThrottlerStorage) {
    super(storage, 'place-lookup', placeLookupRateLimitPerMinute);
  }
}
