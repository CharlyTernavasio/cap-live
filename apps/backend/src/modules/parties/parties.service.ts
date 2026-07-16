import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { DB_TOKEN } from '../../database/database.module';

@Injectable()
export class PartiesService {
  constructor(@Inject(DB_TOKEN) private readonly db: any) {}

  async findAll(partyType?: string) {
    if (partyType) {
      return this.db`SELECT * FROM parties WHERE party_type = ${partyType} ORDER BY name`;
    }
    return this.db`SELECT * FROM parties ORDER BY party_type, name`;
  }

  async findOne(id: string) {
    const [row] = await this.db`SELECT * FROM parties WHERE id = ${id}`;
    if (!row) throw new NotFoundException(`Party ${id} not found`);
    return row;
  }

  async getDetail(id: string) {
    const [party] = await this.db`SELECT * FROM parties WHERE id = ${id}`;
    if (!party) throw new NotFoundException(`Party ${id} not found`);

    // Órdenes del cliente
    const orders = await this.db`
      SELECT o.id, o.order_number, o.channel, o.status, o.invoice_type,
        o.total_amount, o.net_amount, o.tax_amount, o.created_at,
        COUNT(oa.id)::int as asset_count
      FROM orders o
      LEFT JOIN order_assets oa ON oa.order_id = o.id
      WHERE o.party_id = ${id}
      GROUP BY o.id
      ORDER BY o.created_at DESC
    `;

    // Assets que posee actualmente
    const currentAssets = await this.db`
      SELECT a.id, a.serial_number, a.status,
        ao.ownership_type, ao.started_at,
        p.name as product_name, p.sku as product_sku, p.vertical,
        l.name as location_name
      FROM asset_ownerships ao
      JOIN assets a ON a.id = ao.asset_id
      JOIN products p ON p.id = a.product_id
      LEFT JOIN locations l ON l.id = a.current_location_id
      WHERE ao.party_id = ${id} AND ao.active = true
      ORDER BY ao.started_at DESC
    `;

    // Historial completo de ownership
    const ownershipHistory = await this.db`
      SELECT ao.ownership_type, ao.started_at, ao.ended_at, ao.active,
        a.id as asset_id, a.serial_number, a.status,
        p.name as product_name, p.sku as product_sku
      FROM asset_ownerships ao
      JOIN assets a ON a.id = ao.asset_id
      JOIN products p ON p.id = a.product_id
      WHERE ao.party_id = ${id}
      ORDER BY ao.started_at DESC
    `;

    // Engagement del cliente
    const engagementEvents = await this.db`
      SELECT ee.event_type, ee.channel, ee.created_at,
        a.serial_number, p.name as product_name,
        c.name as campaign_name
      FROM engagement_events ee
      JOIN assets a ON a.id = ee.asset_id
      JOIN products p ON p.id = a.product_id
      LEFT JOIN campaigns c ON c.id = ee.campaign_id
      WHERE ee.party_id = ${id}
      ORDER BY ee.created_at DESC
      LIMIT 20
    `;

    // Totales del cliente
    const totalSpent = orders
      .filter((o: any) => o.status !== 'CANCELLED')
      .reduce((sum: number, o: any) => sum + Number(o.total_amount), 0);

    return {
      party,
      orders,
      currentAssets,
      ownershipHistory,
      engagementEvents,
      summary: {
        totalOrders:    orders.length,
        totalSpent,
        assetsOwned:    currentAssets.length,
        totalInteractions: engagementEvents.length,
      },
    };
  }

  async create(dto: any) {
    const [row] = await this.db`
      INSERT INTO parties (
        party_type, name, email, phone,
        external_reference, metadata_json,
        tax_id, tax_condition, legal_name, tax_address
      ) VALUES (
        ${dto.partyType}, ${dto.name},
        ${dto.email             ?? null},
        ${dto.phone             ?? null},
        ${dto.externalReference ?? null},
        ${dto.metadataJson      ?? {}},
        ${dto.taxId             ?? null},
        ${dto.taxCondition      ?? 'CONSUMIDOR_FINAL'},
        ${dto.legalName         ?? null},
        ${dto.taxAddress        ?? null}
      )
      RETURNING *
    `;
    return row;
  }

  async update(id: string, dto: any) {
    const [row] = await this.db`
      UPDATE parties SET
        name          = COALESCE(${dto.name          ?? null}, name),
        email         = COALESCE(${dto.email         ?? null}, email),
        phone         = COALESCE(${dto.phone         ?? null}, phone),
        tax_id        = COALESCE(${dto.taxId         ?? null}, tax_id),
        tax_condition = COALESCE(${dto.taxCondition  ?? null}, tax_condition),
        legal_name    = COALESCE(${dto.legalName     ?? null}, legal_name),
        tax_address   = COALESCE(${dto.taxAddress    ?? null}, tax_address),
        metadata_json = COALESCE(${dto.metadataJson  ?? null}, metadata_json)
      WHERE id = ${id}
      RETURNING *
    `;
    return row;
  }
}
