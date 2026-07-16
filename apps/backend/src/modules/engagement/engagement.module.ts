import { Module } from '@nestjs/common';
import { EngagementService } from './engagement.service';
import { EngagementController } from './engagement.controller';
import { IdentifiersModule } from '../identifiers/identifiers.module';
import { CampaignsModule } from '../campaigns/campaigns.module';
import { RewardsModule } from '../rewards/rewards.module';

@Module({
  imports: [IdentifiersModule, CampaignsModule, RewardsModule],
  providers: [EngagementService],
  controllers: [EngagementController],
  exports: [EngagementService],
})
export class EngagementModule {}
