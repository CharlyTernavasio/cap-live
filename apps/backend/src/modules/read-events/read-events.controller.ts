import { Controller, Get, Post, Body, Query, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { ReadEventsService } from './read-events.service';
import { ProcessReadDto } from './dto/process-read.dto';

@ApiTags('read-events')
@Controller('read-events')
export class ReadEventsController {
  constructor(private readonly readEventsService: ReadEventsService) {}

  @Get()
  @ApiOperation({ summary: 'Get recent read events' })
  @ApiQuery({ name: 'limit', required: false })
  findRecent(@Query('limit') limit?: string) {
    return this.readEventsService.findRecent(limit ? parseInt(limit) : 50);
  }

  @Get('asset/:assetId')
  @ApiOperation({ summary: 'Get read events for an asset' })
  findByAsset(@Param('assetId') assetId: string) {
    return this.readEventsService.findByAsset(assetId);
  }

  @Post('process')
  @ApiOperation({ summary: 'Process a read event (manual/simulated input)' })
  processRead(@Body() dto: ProcessReadDto) {
    return this.readEventsService.processRead({
      ...dto,
      readAt: dto.readAt ?? new Date().toISOString(),
      rawPayload: dto.rawPayload ?? { manual: true, source: dto.sourceId },
    });
  }
}
