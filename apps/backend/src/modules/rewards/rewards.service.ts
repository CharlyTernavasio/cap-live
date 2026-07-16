import { Injectable, Inject } from '@nestjs/common';
import { DB_TOKEN } from '../../database/database.module';

@Injectable()
export class RewardsService {
  constructor(@Inject(DB_TOKEN) private readonly db: any) {}

  async findByCampaign(campaignId: string) {
    return this.db`SELECT * FROM rewards WHERE campaign_id = ${campaignId} AND active = true`;
  }

  async claimReward(rewardId: string, partyId: string, assetId: string) {
    const [already] = await this.db`
      SELECT id FROM reward_claims
      WHERE reward_id = ${rewardId} AND asset_id = ${assetId}
      LIMIT 1
    `;
    if (already) return { alreadyClaimed: true, claim: already };
    const [claim] = await this.db`
      INSERT INTO reward_claims (reward_id, party_id, asset_id)
      VALUES (${rewardId}, ${partyId}, ${assetId})
      RETURNING *
    `;
    return { alreadyClaimed: false, claim };
  }

  async findClaimsByParty(partyId: string) {
    return this.db`
      SELECT rc.*, r.name as reward_name, r.reward_type, r.description
      FROM reward_claims rc
      JOIN rewards r ON r.id = rc.reward_id
      WHERE rc.party_id = ${partyId}
      ORDER BY rc.claimed_at DESC
    `;
  }

  async getEligibleRewards(campaignId: string, assetId: string, eventType: string) {
    return this.db`
      SELECT r.* FROM rewards r
      WHERE r.campaign_id = ${campaignId}
        AND r.active = true
        AND (r.rules_json->>'trigger' = ${eventType} OR r.rules_json->>'trigger' IS NULL)
        AND NOT EXISTS (
          SELECT 1 FROM reward_claims rc
          WHERE rc.reward_id = r.id AND rc.asset_id = ${assetId}
          AND (r.rules_json->>'limit_per_asset')::int = 1
        )
    `;
  }
}
