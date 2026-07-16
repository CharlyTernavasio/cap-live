import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { DB_TOKEN } from '../../database/database.module';
import { IdentifiersService } from '../identifiers/identifiers.service';
import { CampaignsService } from '../campaigns/campaigns.service';
import { RewardsService } from '../rewards/rewards.service';
import { TapDto, EngagementChannel } from './dto/tap.dto';

@Injectable()
export class EngagementService {
  constructor(
    @Inject(DB_TOKEN) private readonly db: any,
    private readonly identifiers: IdentifiersService,
    private readonly campaigns: CampaignsService,
    private readonly rewards: RewardsService,
  ) {}

  // ----------------------------------------------------------------
  // Core experience flow: tap/scan → resolve → campaign → rewards
  // ----------------------------------------------------------------
  async handleTap(dto: TapDto) {
    const channel = dto.channel ?? EngagementChannel.NFC;
    const eventType = channel === EngagementChannel.QR ? 'QR_SCAN' : 'NFC_TAP';

    // 1. Resolve identifier → asset
    const resolved = await this.identifiers.resolveIdentifier(dto.identifierValue);
    if (!resolved) throw new NotFoundException(`No asset found for: ${dto.identifierValue}`);

    const assetId = resolved.assetId;

    // 2. Load asset with product info
    const [asset] = await this.db`
      SELECT a.*, p.name as product_name, p.sku, p.vertical, p.attributes_json as product_attributes
      FROM assets a JOIN products p ON p.id = a.product_id
      WHERE a.id = ${assetId}
    `;

    // 3. Find active campaign for this asset
    const campaign = await this.campaigns.findActiveCampaignForAsset(assetId);

    // 4. Find party (owner or passed in)
    let party = null;
    if (dto.partyId) {
      const [p] = await this.db`SELECT * FROM parties WHERE id = ${dto.partyId}`;
      party = p ?? null;
    } else {
      const [ownership] = await this.db`
        SELECT ao.*, p.name as party_name, p.email, p.party_type
        FROM asset_ownerships ao
        JOIN parties p ON p.id = ao.party_id
        WHERE ao.asset_id = ${assetId} AND ao.active = true
        LIMIT 1
      `;
      if (ownership) {
        party = { id: ownership.party_id, name: ownership.party_name, email: ownership.email, partyType: ownership.party_type };
      }
    }

    // 5. Register engagement event
    const [engagementEvent] = await this.db`
      INSERT INTO engagement_events (asset_id, party_id, campaign_id, event_type, channel, metadata_json)
      VALUES (
        ${assetId},
        ${party?.id ?? null},
        ${campaign?.id ?? null},
        ${eventType},
        ${channel},
        ${JSON.stringify({ identifierValue: dto.identifierValue, locationId: dto.locationId })}
      )
      RETURNING *
    `;

    // 6. Get eligible rewards and auto-claim if party exists
    let unlockedRewards: any[] = [];
    if (campaign && party) {
      const eligible = await this.rewards.getEligibleRewards(campaign.id, assetId, eventType);
      for (const reward of eligible) {
        const { alreadyClaimed } = await this.rewards.claimReward(reward.id, party.id, assetId);
        if (!alreadyClaimed) unlockedRewards.push(reward);
      }
    }

    // 7. Build experience response
    const message = this.buildMessage(party, asset, campaign, unlockedRewards);

    return {
      asset,
      party,
      campaign,
      engagementEvent,
      unlockedRewards,
      message,
    };
  }

  async findRecentEvents(limit = 50) {
    return this.db`
      SELECT ee.*,
        a.serial_number as asset_serial,
        p.name as product_name,
        pa.name as party_name,
        c.name as campaign_name
      FROM engagement_events ee
      LEFT JOIN assets a ON a.id = ee.asset_id
      LEFT JOIN products p ON p.id = a.product_id
      LEFT JOIN parties pa ON pa.id = ee.party_id
      LEFT JOIN campaigns c ON c.id = ee.campaign_id
      ORDER BY ee.created_at DESC
      LIMIT ${limit}
    `;
  }

  async findByAsset(assetId: string) {
    return this.db`
      SELECT ee.*, pa.name as party_name, c.name as campaign_name
      FROM engagement_events ee
      LEFT JOIN parties pa ON pa.id = ee.party_id
      LEFT JOIN campaigns c ON c.id = ee.campaign_id
      WHERE ee.asset_id = ${assetId}
      ORDER BY ee.created_at DESC
    `;
  }

  private buildMessage(party: any, asset: any, campaign: any, rewards: any[]): string {
    if (party && campaign && rewards.length > 0) {
      return `¡Bienvenido ${party.name}! Desbloqueaste ${rewards.length} recompensa${rewards.length > 1 ? 's' : ''} de ${campaign.name}.`;
    }
    if (party && campaign) {
      return `¡Bienvenido ${party.name}! Este es tu ${asset.product_name} de ${campaign.name}.`;
    }
    if (campaign) {
      return `¡${asset.product_name} — ${campaign.name}! Registrate para desbloquear recompensas.`;
    }
    return `${asset.product_name} — Activo verificado ✓`;
  }
}
