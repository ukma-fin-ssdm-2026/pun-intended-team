// Written with the help of Claude
import { Module } from '@nestjs/common';
import { ListingsModule } from '../listings/listings.module.ts';
import { ModerationModule } from '../moderation/moderation.module.ts';
import { NotificationsModule } from '../notifications/notifications.module.ts';
import { ProfilesModule } from '../profiles/profiles.module.ts';
import { ListingRequestsService } from './services/listing-requests.service.ts';

/** Join requests on listings. Above listings and moderation, since it asks moderation who must not meet (HLD §2.2). */
@Module({
  imports: [ListingsModule, ModerationModule, ProfilesModule, NotificationsModule],
  providers: [ListingRequestsService],
  exports: [ListingRequestsService],
})
export class ListingRequestsModule {}
