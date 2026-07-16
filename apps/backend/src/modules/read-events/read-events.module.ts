import { Module } from '@nestjs/common';
import { ReadEventsService } from './read-events.service';
import { ReadEventsController } from './read-events.controller';
import { LiveScanGateway } from './live-scan.gateway';
import { IdentifiersModule } from '../identifiers/identifiers.module';

@Module({
  imports: [IdentifiersModule],
  providers: [ReadEventsService, LiveScanGateway],
  controllers: [ReadEventsController],
  exports: [ReadEventsService],
})
export class ReadEventsModule {}
