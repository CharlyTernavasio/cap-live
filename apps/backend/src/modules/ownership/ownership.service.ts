import { Injectable, Inject } from '@nestjs/common';
import { DB_TOKEN } from '../../database/database.module';

@Injectable()
export class OwnershipService {
  constructor(@Inject(DB_TOKEN) private readonly db: any) {}

  async assign(assetId: string, partyId: string, ownershipType: string) {
    await this.db`
      UPDATE asset_ownerships SET active = false, ended_at = now()
      WHERE asset_id = ${assetId} AND active = true
    `;
    const [row] = await this.db`
      INSERT INTO asset_ownerships (asset_id, party_id, ownership_type)
      VALUES (${assetId}, ${partyId}, ${ownershipType})
      RETURNING *
    `;
    return row;
  }

  async findByAsset(assetId: string) {
    return this.db`
      SELECT ao.*, p.name as party_name, p.party_type, p.email
      FROM asset_ownerships ao
      JOIN parties p ON p.id = ao.party_id
      WHERE ao.asset_id = ${assetId}
      ORDER BY ao.started_at DESC
    `;
  }

  async findActiveOwner(assetId: string) {
    const [row] = await this.db`
      SELECT ao.*, p.name as party_name, p.party_type, p.email
      FROM asset_ownerships ao
      JOIN parties p ON p.id = ao.party_id
      WHERE ao.asset_id = ${assetId} AND ao.active = true
      LIMIT 1
    `;
    return row ?? null;
  }
}
