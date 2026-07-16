import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { DB_TOKEN } from '../../database/database.module';

const DEFAULT_ORG = '00000000-0000-0000-0000-000000000001';

@Injectable()
export class CampaignsService {
  constructor(@Inject(DB_TOKEN) private readonly db: any) {}

  async findAll() {
    return this.db`
      SELECT c.*,
        COUNT(DISTINCT ca.id)::int as asset_count,
        COUNT(DISTINCT r.id)::int  as reward_count,
        COUNT(DISTINCT ee.id)::int as engagement_count
      FROM campaigns c
      LEFT JOIN campaign_assets  ca ON ca.campaign_id = c.id
      LEFT JOIN rewards          r  ON r.campaign_id  = c.id
      LEFT JOIN engagement_events ee ON ee.campaign_id = c.id
      WHERE c.organization_id = ${DEFAULT_ORG}
      GROUP BY c.id
      ORDER BY c.start_date DESC
    `;
  }

  async findOne(id: string) {
    const [campaign] = await this.db`
      SELECT c.*,
        COUNT(DISTINCT ca.id)::int  as asset_count,
        COUNT(DISTINCT r.id)::int   as reward_count,
        COUNT(DISTINCT ee.id)::int  as engagement_count,
        COUNT(DISTINCT ee.party_id)::int as participant_count
      FROM campaigns c
      LEFT JOIN campaign_assets   ca ON ca.campaign_id = c.id
      LEFT JOIN rewards           r  ON r.campaign_id  = c.id
      LEFT JOIN engagement_events ee ON ee.campaign_id = c.id
      WHERE c.id = ${id} AND c.organization_id = ${DEFAULT_ORG}
      GROUP BY c.id
    `;
    if (!campaign) throw new NotFoundException('Campaign not found');

    const assets = await this.db`
      SELECT ca.*, ca.role as campaign_role,
        a.serial_number, a.status,
        p.name as product_name, p.sku as product_sku, p.vertical,
        p.attributes_json as product_attributes
      FROM campaign_assets ca
      JOIN assets   a ON a.id = ca.asset_id
      JOIN products p ON p.id = a.product_id
      WHERE ca.campaign_id = ${id}
      ORDER BY p.name, a.serial_number
    `;

    const rewards = await this.db`
      SELECT r.*,
        COUNT(rc.id)::int as claim_count
      FROM rewards r
      LEFT JOIN reward_claims rc ON rc.reward_id = r.id
      WHERE r.campaign_id = ${id}
      GROUP BY r.id
      ORDER BY r.created_at DESC
    `;

    const recentEngagement = await this.db`
      SELECT ee.*,
        a.serial_number, p.name as product_name,
        pt.name as party_name
      FROM engagement_events ee
      JOIN assets   a  ON a.id  = ee.asset_id
      JOIN products p  ON p.id  = a.product_id
      LEFT JOIN parties pt ON pt.id = ee.party_id
      WHERE ee.campaign_id = ${id}
      ORDER BY ee.created_at DESC
      LIMIT 20
    `;

    return { ...campaign, assets, rewards, recentEngagement };
  }

  async create(dto: any) {
    const [campaign] = await this.db`
      INSERT INTO campaigns (
        organization_id, name, description, campaign_type,
        start_date, end_date, location_id, metadata_json
      ) VALUES (
        ${DEFAULT_ORG},
        ${dto.name},
        ${dto.description ?? null},
        ${dto.campaignType ?? 'BRAND_ACTIVATION'},
        ${dto.startDate    ?? null},
        ${dto.endDate      ?? null},
        ${dto.locationId   ?? null},
        ${dto.metadataJson ?? {}}
      )
      RETURNING *
    `;
    return campaign;
  }

  async update(id: string, dto: any) {
    const [campaign] = await this.db`
      UPDATE campaigns SET
        name          = COALESCE(${dto.name        ?? null}, name),
        description   = COALESCE(${dto.description ?? null}, description),
        active        = COALESCE(${dto.active       ?? null}, active),
        end_date      = COALESCE(${dto.endDate      ?? null}, end_date)
      WHERE id = ${id} AND organization_id = ${DEFAULT_ORG}
      RETURNING *
    `;
    return campaign;
  }

  async findActiveCampaignForAsset(assetId: string) {
    const [campaign] = await this.db`
      SELECT c.*, r.id as reward_id, r.name as reward_name,
        r.description as reward_description, r.reward_type, r.rules_json
      FROM campaigns c
      JOIN campaign_assets ca ON ca.campaign_id = c.id
      LEFT JOIN rewards r ON r.campaign_id = c.id AND r.active = true
      WHERE ca.asset_id = ${assetId}
        AND c.active = true
        AND (c.end_date IS NULL OR c.end_date > NOW())
      ORDER BY c.start_date DESC
      LIMIT 1
    `;
    return campaign ?? null;
  }

  // ── Campaign Assets ────────────────────────────────────────
  async addAsset(campaignId: string, dto: { assetId: string; role: string }) {
    const [ca] = await this.db`
      INSERT INTO campaign_assets (campaign_id, asset_id, role)
      VALUES (${campaignId}, ${dto.assetId}, ${dto.role}::campaign_asset_role)
      ON CONFLICT (campaign_id, asset_id) DO UPDATE SET role = ${dto.role}::campaign_asset_role
      RETURNING *
    `;
    return ca;
  }

  async removeAsset(campaignId: string, assetId: string) {
    await this.db`
      DELETE FROM campaign_assets
      WHERE campaign_id = ${campaignId} AND asset_id = ${assetId}
    `;
    return { deleted: true };
  }

  async addAssetsByProduct(campaignId: string, dto: { productId: string; role: string; status?: string }) {
    const status = dto.status ?? 'IN_STOCK';
    const assets = await this.db`
      SELECT id FROM assets
      WHERE product_id = ${dto.productId} AND status = ${status}::asset_status
    `;

    let added = 0;
    for (const asset of assets) {
      await this.db`
        INSERT INTO campaign_assets (campaign_id, asset_id, role)
        VALUES (${campaignId}, ${asset.id}, ${dto.role}::campaign_asset_role)
        ON CONFLICT DO NOTHING
      `;
      added++;
    }
    return { added };
  }

  // ── Rewards ────────────────────────────────────────────────
  async createReward(campaignId: string, dto: {
    name:        string
    description?: string
    rewardType:  string
    rulesJson?:  any
  }) {
    const [reward] = await this.db`
      INSERT INTO rewards (campaign_id, name, description, reward_type, rules_json)
      VALUES (
        ${campaignId},
        ${dto.name},
        ${dto.description ?? null},
        ${dto.rewardType}::reward_type,
        ${dto.rulesJson   ?? {}}
      )
      RETURNING *
    `;
    return reward;
  }

  async updateReward(rewardId: string, dto: any) {
    const [reward] = await this.db`
      UPDATE rewards SET
        name        = COALESCE(${dto.name        ?? null}, name),
        description = COALESCE(${dto.description ?? null}, description),
        active      = COALESCE(${dto.active       ?? null}, active),
        rules_json  = COALESCE(${dto.rulesJson    ?? null}, rules_json)
      WHERE id = ${rewardId}
      RETURNING *
    `;
    return reward;
  }

  async deleteReward(rewardId: string) {
    await this.db`DELETE FROM rewards WHERE id = ${rewardId}`;
    return { deleted: true };
  }
}
