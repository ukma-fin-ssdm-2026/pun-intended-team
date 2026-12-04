// Written with the help of Claude
import { Inject, Injectable } from '@nestjs/common';
import { getStorageToken, type ThrottlerStorage } from '@nestjs/throttler';
import { AccountRateLimitGuard } from './account-rate-limit.guard.ts';
import { placeSearchRateLimitPerMinute } from './config.ts';

/** The limit of GET /places/search, per account; counted apart from reverse's, so typing leaves the map pin its own. */
@Injectable()
export class PlaceSearchRateLimitGuard extends AccountRateLimitGuard {
  constructor(@Inject(getStorageToken()) storage: ThrottlerStorage) {
    super(storage, 'place-search', placeSearchRateLimitPerMinute);
  }
}
