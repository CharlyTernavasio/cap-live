import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { DB_TOKEN } from '../../database/database.module';
import { CreateIdentifierDto, IdentifierType } from './dto/create-identifier.dto';

@Injectable()
export class IdentifiersService {
  constructor(@Inject(DB_TOKEN) private readonly db: any) {}

  async resolveIdentifier(identifierValue: string, identifierType?: IdentifierType) {
    let rows: any[];
    if (identifierType) {
      rows = await this.db`
        SELECT * FROM asset_identifiers
        WHERE identifier_value = ${identifierValue}
          AND identifier_type = ${identifierType}
          AND active = true
        LIMIT 1
      `;
    } else {
      rows = await this.db`
        SELECT * FROM asset_identifiers
        WHERE identifier_value = ${identifierValue}
          AND active = true
        LIMIT 1
      `;
    }
    if (!rows.length) return null;
    const row = rows[0];
    // support both snake_case and camelCase
    const assetId = row.asset_id ?? row.assetId;
    return { assetId, identifier: row };
  }

  async resolve(identifierValue: string, identifierType?: string) {
    const result = await this.resolveIdentifier(
      identifierValue,
      identifierType ? identifierType as IdentifierType : undefined,
    );
    if (!result) throw new NotFoundException(`No asset found for identifier: ${identifierValue}`);

    const [asset] = await this.db`
      SELECT a.*, p.name as product_name, p.sku, p.vertical
      FROM assets a JOIN products p ON p.id = a.product_id
      WHERE a.id = ${result.assetId}
    `;
    return { identifier: result.identifier, asset };
  }

  async findByAsset(assetId: string) {
    return this.db`
      SELECT * FROM asset_identifiers
      WHERE asset_id = ${assetId}
      ORDER BY assigned_at ASC
    `;
  }

  async create(dto: CreateIdentifierDto) {
    const [row] = await this.db`
      INSERT INTO asset_identifiers (asset_id, identifier_type, identifier_value, metadata_json)
      VALUES (${dto.assetId}, ${dto.identifierType}, ${dto.identifierValue}, ${dto.metadataJson ?? {}})
      RETURNING *
    `;
    return row;
  }

  async deactivate(id: string) {
    const [row] = await this.db`
      UPDATE asset_identifiers SET active = false WHERE id = ${id} RETURNING *
    `;
    if (!row) throw new NotFoundException(`Identifier ${id} not found`);
    return row;
  }
}
