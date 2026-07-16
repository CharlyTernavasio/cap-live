import { Controller, Get, Post, Body, Param } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';
import { RewardsService } from './rewards.service';

@ApiTags('rewards')
@Controller('rewards')
export class RewardsController {
  constructor(private readonly rewardsService: RewardsService) {}

  @Get('campaign/:campaignId')
  @ApiOperation({ summary: 'Get rewards for campaign' })
  findByCampaign(@Param('campaignId') campaignId: string) {
    return this.rewardsService.findByCampaign(campaignId);
  }

  @Get('party/:partyId/claims')
  @ApiOperation({ summary: 'Get reward claims for party' })
  findClaimsByParty(@Param('partyId') partyId: string) {
    return this.rewardsService.findClaimsByParty(partyId);
  }

  @Post('claim')
  @ApiOperation({ summary: 'Claim a reward' })
  claimReward(@Body() body: { rewardId: string; partyId: string; assetId: string }) {
    return this.rewardsService.claimReward(body.rewardId, body.partyId, body.assetId);
  }
}
