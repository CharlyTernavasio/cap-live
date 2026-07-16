import { Controller, Get, Post, Patch, Delete, Body, Param, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { CampaignsService } from './campaigns.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';

@ApiTags('campaigns')
@Controller('campaigns')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CampaignsController {
  constructor(private readonly campaignsService: CampaignsService) {}

  @Get()
  findAll() { return this.campaignsService.findAll(); }

  @Get(':id')
  findOne(@Param('id') id: string) { return this.campaignsService.findOne(id); }

  @Post()
  create(@Body() dto: any) { return this.campaignsService.create(dto); }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: any) {
    return this.campaignsService.update(id, dto);
  }

  @Post(':id/assets')
  @ApiOperation({ summary: 'Add asset to campaign' })
  addAsset(@Param('id') id: string, @Body() dto: any) {
    return this.campaignsService.addAsset(id, dto);
  }

  @Post(':id/assets/by-product')
  @ApiOperation({ summary: 'Add all assets of a product to campaign' })
  addAssetsByProduct(@Param('id') id: string, @Body() dto: any) {
    return this.campaignsService.addAssetsByProduct(id, dto);
  }

  @Delete(':id/assets/:assetId')
  @ApiOperation({ summary: 'Remove asset from campaign' })
  removeAsset(@Param('id') id: string, @Param('assetId') assetId: string) {
    return this.campaignsService.removeAsset(id, assetId);
  }

  @Post(':id/rewards')
  @ApiOperation({ summary: 'Create reward for campaign' })
  createReward(@Param('id') id: string, @Body() dto: any) {
    return this.campaignsService.createReward(id, dto);
  }

  @Patch('rewards/:rewardId')
  @ApiOperation({ summary: 'Update reward' })
  updateReward(@Param('rewardId') rewardId: string, @Body() dto: any) {
    return this.campaignsService.updateReward(rewardId, dto);
  }

  @Delete('rewards/:rewardId')
  @ApiOperation({ summary: 'Delete reward' })
  deleteReward(@Param('rewardId') rewardId: string) {
    return this.campaignsService.deleteReward(rewardId);
  }
}
