// Written with the help of Claude
import { Module } from '@nestjs/common';
import { APP_FILTER, APP_GUARD, HttpAdapterHost } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { IdentityModule } from '../core/identity/identity.module.ts';
import { isGoogleKeyFetchFailure } from '../infra/auth/jose-google-id-tokens.ts';
import { InfraModule } from '../infra/infra.module.ts';
import { isDatabaseTimeout } from '../infra/prisma/database-timeouts.ts';
import { AdminApiModule } from './admin/admin-api.module.ts';
import { CatalogApiModule } from './catalog/catalog-api.module.ts';
import { ApiExceptionFilter } from './common/api-exception.filter.ts';
import { AuthGuard } from './common/auth.ts';
import { RATE_LIMITS, RateLimitGuard } from './common/rate-limits.ts';
import { IdentityApiModule } from './identity/identity-api.module.ts';
import { ImagesApiModule } from './images/images-api.module.ts';
import { ListingRequestsApiModule } from './listing-requests/listing-requests-api.module.ts';
import { ListingsApiModule } from './listings/listings-api.module.ts';
import { MatchingApiModule } from './matching/matching-api.module.ts';
import { ModerationApiModule } from './moderation/moderation-api.module.ts';
import { NotificationsApiModule } from './notifications/notifications-api.module.ts';
import { ProfilesApiModule } from './profiles/profiles-api.module.ts';
import { SystemApiModule } from './system/system-api.module.ts';

@Module({
  imports: [
    // Counted in this process's memory: a stand-in until the load balancer limits per IP (ADR-002).
    ThrottlerModule.forRoot(RATE_LIMITS),
    InfraModule,
    IdentityModule,
    SystemApiModule,
    IdentityApiModule,
    CatalogApiModule,
    ListingsApiModule,
    ListingRequestsApiModule,
    MatchingApiModule,
    ProfilesApiModule,
    ImagesApiModule,
    ModerationApiModule,
    NotificationsApiModule,
    AdminApiModule,
  ],
  providers: [
    {
      provide: APP_FILTER,
      useFactory: (adapterHost: HttpAdapterHost) =>
        new ApiExceptionFilter(
          adapterHost,
          (exception) => isDatabaseTimeout(exception) || isGoogleKeyFetchFailure(exception),
        ),
      inject: [HttpAdapterHost],
    },
    // In this order: the rate limits count the caller AuthGuard found.
    { provide: APP_GUARD, useClass: AuthGuard },
    { provide: APP_GUARD, useClass: RateLimitGuard },
  ],
})
export class AppModule {}
