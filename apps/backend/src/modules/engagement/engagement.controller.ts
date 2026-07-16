import { Controller, Get, Post, Body, Param, Query } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiQuery } from '@nestjs/swagger';
import { EngagementService } from './engagement.service';
import { TapDto } from './dto/tap.dto';

@ApiTags('engagement')
@Controller('engagement')
export class EngagementController {
  constructor(private readonly engagementService: EngagementService) {}

  @Post('tap')
  @ApiOperation({ summary: 'Handle NFC tap or QR scan — returns full experience response' })
  handleTap(@Body() dto: TapDto) {
    return this.engagementService.handleTap(dto);
  }

  @Get('events')
  @ApiOperation({ summary: 'Get recent engagement events' })
  @ApiQuery({ name: 'limit', required: false })
  findRecent(@Query('limit') limit?: string) {
    return this.engagementService.findRecentEvents(limit ? parseInt(limit) : 50);
  }

  @Get('events/asset/:assetId')
  @ApiOperation({ summary: 'Get engagement events for asset' })
  findByAsset(@Param('assetId') assetId: string) {
    return this.engagementService.findByAsset(assetId);
  }
}
