import { Module } from '@nestjs/common';

import {
  ResponseProcessingService,
} from './response-processing.service';

@Module({
  providers: [ResponseProcessingService],
  exports: [ResponseProcessingService],
})
export class ResponseProcessingModule {}