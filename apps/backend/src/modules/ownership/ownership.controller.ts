import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { OwnershipService } from './ownership.service';

@ApiTags('ownership')
@Controller('ownership')
export class OwnershipController {
  constructor(private readonly ownershipService: OwnershipService) {}

  @Get('asset/:assetId')
  @ApiOperation({ summary: 'Get ownership history for asset' })
  findByAsset(@Param('assetId') assetId: string) {
    return this.ownershipService.findByAsset(assetId);
  }

  @Get('asset/:assetId/active')
  @ApiOperation({ summary: 'Get active owner for asset' })
  findActiveOwner(@Param('assetId') assetId: string) {
    return this.ownershipService.findActiveOwner(assetId);
  }

  @Post('assign')
  @ApiOperation({ summary: 'Assign asset to party' })
  assign(@Body() body: { assetId: string; partyId: string; ownershipType: string }) {
    return this.ownershipService.assign(body.assetId, body.partyId, body.ownershipType);
  }
}
