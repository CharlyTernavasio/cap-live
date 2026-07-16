import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { DB_TOKEN } from '../../database/database.module';

@Injectable()
export class AssetsService {
  constructor(@Inject(DB_TOKEN) private readonly db: any) {}

  async findAll(filters: { productId?: string; status?: string; locationId?: string }) {
    const { productId, status } = filters;

    if (productId && status) {
      return this.db`
        SELECT a.*,
          p.name as product_name, p.sku as product_sku,
          p.vertical, p.attributes_json as product_attributes,
          l.name as location_name, l.location_type,
          COALESCE(json_agg(
            json_build_object(
              'identifier_type', ai.identifier_type,
              'identifier_value', ai.identifier_value,
              'technology', ai.identifier_type
            )
          ) FILTER (WHERE ai.id IS NOT NULL), '[]') as identifiers
        FROM assets a
        JOIN products p ON p.id = a.product_id
        LEFT JOIN locations l ON l.id = a.current_location_id
        LEFT JOIN asset_identifiers ai ON ai.asset_id = a.id AND ai.active = true
        WHERE a.product_id = ${productId} AND a.status = ${status}::asset_status
        GROUP BY a.id, p.name, p.sku, p.vertical, p.attributes_json, l.name, l.location_type
        ORDER BY a.created_at DESC
      `;
    }

    if (productId) {
      return this.db`
        SELECT a.*,
          p.name as product_name, p.sku as product_sku,
          p.vertical, p.attributes_json as product_attributes,
          l.name as location_name, l.location_type,
          COALESCE(json_agg(
            json_build_object(
              'identifier_type', ai.identifier_type,
              'identifier_value', ai.identifier_value,
              'technology', ai.identifier_type
            )
          ) FILTER (WHERE ai.id IS NOT NULL), '[]') as identifiers
        FROM assets a
        JOIN products p ON p.id = a.product_id
        LEFT JOIN locations l ON l.id = a.current_location_id
        LEFT JOIN asset_identifiers ai ON ai.asset_id = a.id AND ai.active = true
        WHERE a.product_id = ${productId}
        GROUP BY a.id, p.name, p.sku, p.vertical, p.attributes_json, l.name, l.location_type
        ORDER BY a.created_at DESC
      `;
    }

    if (status) {
      return this.db`
        SELECT a.*,
          p.name as product_name, p.sku as product_sku,
          p.vertical, p.attributes_json as product_attributes,
          l.name as location_name, l.location_type,
          COALESCE(json_agg(
            json_build_object(
              'identifier_type', ai.identifier_type,
              'identifier_value', ai.identifier_value,
              'technology', ai.identifier_type
            )
          ) FILTER (WHERE ai.id IS NOT NULL), '[]') as identifiers
        FROM assets a
        JOIN products p ON p.id = a.product_id
        LEFT JOIN locations l ON l.id = a.current_location_id
        LEFT JOIN asset_identifiers ai ON ai.asset_id = a.id AND ai.active = true
        WHERE a.status = ${status}::asset_status
        GROUP BY a.id, p.name, p.sku, p.vertical, p.attributes_json, l.name, l.location_type
        ORDER BY a.created_at DESC
      `;
    }

    return this.db`
      SELECT a.*,
        p.name as product_name, p.sku as product_sku,
        p.vertical, p.attributes_json as product_attributes,
        l.name as location_name, l.location_type,
        COALESCE(json_agg(
          json_build_object(
            'identifier_type', ai.identifier_type,
            'identifier_value', ai.identifier_value,
            'technology', ai.identifier_type
          )
        ) FILTER (WHERE ai.id IS NOT NULL), '[]') as identifiers
      FROM assets a
      JOIN products p ON p.id = a.product_id
      LEFT JOIN locations l ON l.id = a.current_location_id
      LEFT JOIN asset_identifiers ai ON ai.asset_id = a.id AND ai.active = true
      GROUP BY a.id, p.name, p.sku, p.vertical, p.attributes_json, l.name, l.location_type
      ORDER BY a.created_at DESC
    `;
  }

  async findOne(id: string) {
    const [asset] = await this.db`
      SELECT a.*,
        p.name as product_name, p.sku as product_sku,
        p.vertical, p.attributes_json as product_attributes,
        l.name as location_name, l.location_type,
        COALESCE(json_agg(
          json_build_object(
            'identifier_type', ai.identifier_type,
            'identifier_value', ai.identifier_value,
            'technology', ai.identifier_type
          )
        ) FILTER (WHERE ai.id IS NOT NULL), '[]') as identifiers
      FROM assets a
      JOIN products p ON p.id = a.product_id
      LEFT JOIN locations l ON l.id = a.current_location_id
      LEFT JOIN asset_identifiers ai ON ai.asset_id = a.id AND ai.active = true
      WHERE a.id = ${id}
      GROUP BY a.id, p.name, p.sku, p.vertical, p.attributes_json, l.name, l.location_type
    `;
    if (!asset) throw new NotFoundException(`Asset ${id} not found`);
    return asset;
  }

  async getTimeline(id: string) {
    const readEvents = await this.db`
      SELECT 'read' as type, technology as subtype, created_at as timestamp,
        raw_payload_json as data
      FROM read_events WHERE asset_id = ${id}
      ORDER BY created_at DESC LIMIT 50
    `;

    const inventoryEvents = await this.db`
      SELECT 'inventory' as type, event_type as subtype, created_at as timestamp,
        json_build_object('source', source, 'locationId', location_id) as data
      FROM inventory_events WHERE asset_id = ${id}
      ORDER BY created_at DESC LIMIT 50
    `;

    const engagementEvents = await this.db`
      SELECT 'engagement' as type, event_type as subtype, created_at as timestamp,
        metadata_json as data
      FROM engagement_events WHERE asset_id = ${id}
      ORDER BY created_at DESC LIMIT 50
    `;

    return [...readEvents, ...inventoryEvents, ...engagementEvents]
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 100);
  }

  async create(dto: any) {
    const [asset] = await this.db`
      INSERT INTO assets (product_id, serial_number, status, current_location_id)
      VALUES (
        ${dto.productId},
        ${dto.serialNumber      ?? null},
        ${dto.status ?? 'CREATED'}::asset_status,
        ${dto.currentLocationId ?? null}
      )
      RETURNING *
    `;
    return asset;
  }

  async update(id: string, dto: any) {
    const [asset] = await this.db`
      UPDATE assets SET
        status              = COALESCE(${dto.status              ?? null}::asset_status, status),
        current_location_id = COALESCE(${dto.currentLocationId  ?? null}, current_location_id),
        serial_number       = COALESCE(${dto.serialNumber        ?? null}, serial_number)
      WHERE id = ${id}
      RETURNING *
    `;
    if (!asset) throw new NotFoundException(`Asset ${id} not found`);

    if (dto.status || dto.currentLocationId) {
      const statusToEvent: Record<string, string> = {
        IN_STOCK: 'RECEIVED', SOLD: 'SOLD', ASSIGNED: 'ASSIGNED_TO_EVENT',
        DAMAGED: 'DAMAGED', RETURNED: 'RETURNED', LOST: 'MISSING',
      };
      const eventType = statusToEvent[dto.status] ?? 'MOVED';
      await this.db`
        INSERT INTO inventory_events (asset_id, event_type, location_id, source)
        VALUES (${id}, ${eventType}::inventory_event_type, ${dto.currentLocationId ?? null}, 'UI')
      `;
    }
    return asset;
  }

  async remove(id: string) {
    await this.db`DELETE FROM assets WHERE id = ${id}`;
    return { deleted: true };
  }

  async bulkCreate(dto: {
    productId:          string
    quantity:           number
    identifierType:     string
    technology:         string
    locationId?:        string
    serialPrefix?:      string
    identifierPrefix?:  string
  }) {
    const [product] = await this.db`
      SELECT * FROM products WHERE id = ${dto.productId}
    `;
    if (!product) throw new NotFoundException('Product not found');

    const [maxSerial] = await this.db`
      SELECT COUNT(*)::int as count FROM assets WHERE product_id = ${dto.productId}
    `;
    const startIdx = (maxSerial?.count ?? 0) + 1;
    const prefix   = dto.serialPrefix || product.sku;
    const created  = [];

    for (let i = 0; i < dto.quantity; i++) {
      const idx          = startIdx + i;
      const serialNumber = `${prefix}-${String(idx).padStart(4, '0')}`;

      const [asset] = await this.db`
        INSERT INTO assets (product_id, serial_number, status, current_location_id)
        VALUES (
          ${dto.productId},
          ${serialNumber},
          'CREATED'::asset_status,
          ${dto.locationId ?? null}
        )
        RETURNING *
      `;

      if (dto.identifierPrefix) {
        const identifierValue = `${dto.identifierPrefix}-${String(idx).padStart(6, '0')}`;
        await this.db`
          INSERT INTO asset_identifiers (asset_id, identifier_type, identifier_value)
          VALUES (${asset.id}, ${dto.identifierType}::identifier_type, ${identifierValue})
        `;
      }

      await this.db`
        INSERT INTO inventory_events (asset_id, event_type, location_id, source)
        VALUES (${asset.id}, 'RECEIVED', ${dto.locationId ?? null}, 'BULK_CREATE')
      `;

      created.push({ ...asset, serial_number: serialNumber });
    }

    return {
      created:     created.length,
      productName: product.name,
      productSku:  product.sku,
      assets:      created,
    };
  }
}
