// Written with the help of Claude
import { Module } from '@nestjs/common';
import { ListingRequestsModule } from '../../core/listing-requests/listing-requests.module.ts';
import { ListingRequestsController } from './controllers/listing-requests.controller.ts';

@Module({
  imports: [ListingRequestsModule],
  controllers: [ListingRequestsController],
})
export class ListingRequestsApiModule {}
