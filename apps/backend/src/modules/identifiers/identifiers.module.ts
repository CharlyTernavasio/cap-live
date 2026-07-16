import { Module } from '@nestjs/common';
import { IdentifiersService } from './identifiers.service';
import { IdentifiersController } from './identifiers.controller';

@Module({
  providers: [IdentifiersService],
  controllers: [IdentifiersController],
  exports: [IdentifiersService],
})
export class IdentifiersModule {}
