import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { ResponseOption } from './entities/response-option.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([ResponseOption]),
  ],

  exports: [TypeOrmModule],
})
export class ResponseOptionsModule {}