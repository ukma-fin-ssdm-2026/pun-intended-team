// Written with the help of Claude
import { Module } from '@nestjs/common';
import { ListingRequestsModule } from '../../core/listing-requests/listing-requests.module.ts';
import { ListingsModule } from '../../core/listings/listings.module.ts';
import { ListingsController } from './controllers/listings.controller.ts';
import { PlacesController } from './controllers/places.controller.ts';

// ListingRequestsModule adds the caller's own request to the listings this API returns; core listings knows nothing of
// requests.
@Module({
  imports: [ListingsModule, ListingRequestsModule],
  controllers: [ListingsController, PlacesController],
})
export class ListingsApiModule {}
