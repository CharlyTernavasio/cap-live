import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { DB_TOKEN } from '../../database/database.module';

const DEFAULT_ORG = '00000000-0000-0000-0000-000000000001';

const TAX_CONDITION_INVOICE: Record<string, string> = {
  RESPONSABLE_INSCRIPTO: 'A',
  CONSUMIDOR_FINAL:      'B',
  MONOTRIBUTISTA:        'B',
  EXENTO:                'B',
  EXTERIOR:              'E',
};

@Injectable()
export class OrdersService {
  constructor(@Inject(DB_TOKEN) private readonly db: any) {}

  async list(channel?: string, status?: string) {
    if (channel && status) {
      return this.db`
        SELECT o.*,
          p.name as party_name, p.email as party_email,
          p.tax_id, p.tax_condition, p.legal_name,
          l.name as location_name,
          COUNT(DISTINCT oi.id)::int as item_count,
          COUNT(DISTINCT oa.id)::int as asset_count
        FROM orders o
        LEFT JOIN parties      p  ON p.id = o.party_id
        LEFT JOIN locations    l  ON l.id = o.location_id
        LEFT JOIN order_items  oi ON oi.order_id = o.id
        LEFT JOIN order_assets oa ON oa.order_id = o.id
        WHERE o.organization_id = ${DEFAULT_ORG}
          AND o.channel = ${channel}::order_channel
          AND o.status  = ${status}::order_status
        GROUP BY o.id, p.name, p.email, p.tax_id, p.tax_condition, p.legal_name, l.name
        ORDER BY o.created_at DESC
      `;
    }
    if (channel) {
      return this.db`
        SELECT o.*,
          p.name as party_name, p.email as party_email,
          p.tax_id, p.tax_condition, p.legal_name,
          l.name as location_name,
          COUNT(DISTINCT oi.id)::int as item_count,
          COUNT(DISTINCT oa.id)::int as asset_count
        FROM orders o
        LEFT JOIN parties      p  ON p.id = o.party_id
        LEFT JOIN locations    l  ON l.id = o.location_id
        LEFT JOIN order_items  oi ON oi.order_id = o.id
        LEFT JOIN order_assets oa ON oa.order_id = o.id
        WHERE o.organization_id = ${DEFAULT_ORG}
          AND o.channel = ${channel}::order_channel
        GROUP BY o.id, p.name, p.email, p.tax_id, p.tax_condition, p.legal_name, l.name
        ORDER BY o.created_at DESC
      `;
    }
    if (status) {
      return this.db`
        SELECT o.*,
          p.name as party_name, p.email as party_email,
          p.tax_id, p.tax_condition, p.legal_name,
          l.name as location_name,
          COUNT(DISTINCT oi.id)::int as item_count,
          COUNT(DISTINCT oa.id)::int as asset_count
        FROM orders o
        LEFT JOIN parties      p  ON p.id = o.party_id
        LEFT JOIN locations    l  ON l.id = o.location_id
        LEFT JOIN order_items  oi ON oi.order_id = o.id
        LEFT JOIN order_assets oa ON oa.order_id = o.id
        WHERE o.organization_id = ${DEFAULT_ORG}
          AND o.status = ${status}::order_status
        GROUP BY o.id, p.name, p.email, p.tax_id, p.tax_condition, p.legal_name, l.name
        ORDER BY o.created_at DESC
      `;
    }
    return this.db`
      SELECT o.*,
        p.name as party_name, p.email as party_email,
        p.tax_id, p.tax_condition, p.legal_name,
        l.name as location_name,
        COUNT(DISTINCT oi.id)::int as item_count,
        COUNT(DISTINCT oa.id)::int as asset_count
      FROM orders o
      LEFT JOIN parties      p  ON p.id = o.party_id
      LEFT JOIN locations    l  ON l.id = o.location_id
      LEFT JOIN order_items  oi ON oi.order_id = o.id
      LEFT JOIN order_assets oa ON oa.order_id = o.id
      WHERE o.organization_id = ${DEFAULT_ORG}
      GROUP BY o.id, p.name, p.email, p.tax_id, p.tax_condition, p.legal_name, l.name
      ORDER BY o.created_at DESC
    `;
  }

  async get(id: string) {
    const [order] = await this.db`
      SELECT o.*,
        p.name as party_name, p.email as party_email,
        p.tax_id, p.tax_condition, p.legal_name, p.tax_address,
        l.name as location_name
      FROM orders o
      LEFT JOIN parties   p ON p.id = o.party_id
      LEFT JOIN locations l ON l.id = o.location_id
      WHERE o.id = ${id} AND o.organization_id = ${DEFAULT_ORG}
    `;
    if (!order) throw new NotFoundException(`Order ${id} not found`);

    const items = await this.db`
      SELECT oi.*, pr.name as product_name, pr.sku as product_sku
      FROM order_items oi
      JOIN products pr ON pr.id = oi.product_id
      WHERE oi.order_id = ${id}
    `;

    const assets = await this.db`
      SELECT oa.*, a.serial_number, a.status,
        pr.name as product_name, pr.sku as product_sku
      FROM order_assets oa
      JOIN assets a   ON a.id  = oa.asset_id
      JOIN products pr ON pr.id = a.product_id
      WHERE oa.order_id = ${id}
    `;

    return { ...order, items, assets };
  }

  async create(dto: {
    partyId?:    string
    channel:     string
    locationId?: string
    notes?:      string
    saleNotes?:  string
    items:       { productId: string; quantity: number; unitPrice?: number }[]
  }) {
    const [seq] = await this.db`SELECT nextval('order_number_seq')::int as n`;
    const orderNumber = `ORD-${new Date().getFullYear()}-${String(seq.n).padStart(5, '0')}`;

    let invoiceType = 'B';
    if (dto.partyId) {
      const [party] = await this.db`SELECT tax_condition FROM parties WHERE id = ${dto.partyId}`;
      if (party?.tax_condition) {
        invoiceType = TAX_CONDITION_INVOICE[party.tax_condition] ?? 'B';
      }
    }

    const netAmount   = dto.items.reduce((sum, i) => sum + (i.unitPrice ?? 0) * i.quantity, 0);
    const taxRate     = invoiceType === 'A' ? 0.21 : 0;
    const taxAmount   = netAmount * taxRate;
    const totalAmount = netAmount + taxAmount;

    const [order] = await this.db`
      INSERT INTO orders (
        organization_id, order_number, party_id, channel, invoice_type,
        location_id, net_amount, tax_amount, total_amount, notes, sale_notes
      ) VALUES (
        ${DEFAULT_ORG}, ${orderNumber},
        ${dto.partyId    ?? null},
        ${dto.channel}::order_channel,
        ${invoiceType}::invoice_type,
        ${dto.locationId ?? null},
        ${netAmount}, ${taxAmount}, ${totalAmount},
        ${dto.notes      ?? null},
        ${dto.saleNotes  ?? null}
      )
      RETURNING *
    `;

    for (const item of dto.items) {
      const subtotal = (item.unitPrice ?? 0) * item.quantity;
      await this.db`
        INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal)
        VALUES (${order.id}, ${item.productId}, ${item.quantity}, ${item.unitPrice ?? 0}, ${subtotal})
      `;
    }

    return this.get(order.id);
  }

  async assignAssets(orderId: string, assetIds: string[]) {
    const [order] = await this.db`SELECT * FROM orders WHERE id = ${orderId}`;
    if (!order) throw new NotFoundException('Order not found');
    if (order.status === 'CANCELLED') throw new BadRequestException('Order is cancelled');

    const results = [];
    for (const assetId of assetIds) {
      try {
        await this.db`
          INSERT INTO order_assets (order_id, asset_id)
          VALUES (${orderId}, ${assetId})
          ON CONFLICT DO NOTHING
        `;
        await this.db`
          UPDATE assets SET
            status = 'SOLD'::asset_status,
            current_location_id = COALESCE(${order.location_id ?? null}, current_location_id)
          WHERE id = ${assetId}
        `;
        if (order.party_id) {
          await this.db`UPDATE asset_ownerships SET active = false WHERE asset_id = ${assetId}`;
          await this.db`
            INSERT INTO asset_ownerships (asset_id, party_id, ownership_type, active)
            VALUES (${assetId}, ${order.party_id}, 'OWNER', true)
          `;
        }
        results.push({ assetId, success: true });
      } catch (e: any) {
        results.push({ assetId, success: false, error: e.message });
      }
    }

    return { orderId, assigned: results.filter(r => r.success).length, results };
  }

  async updateStatus(id: string, status: string) {
    const [order] = await this.db`
      UPDATE orders SET status = ${status}::order_status
      WHERE id = ${id} AND organization_id = ${DEFAULT_ORG}
      RETURNING *
    `;
    return order;
  }

  async getPartyOrders(partyId: string) {
    return this.db`
      SELECT o.*,
        COUNT(DISTINCT oi.id)::int as item_count,
        COUNT(DISTINCT oa.id)::int as asset_count
      FROM orders o
      LEFT JOIN order_items  oi ON oi.order_id = o.id
      LEFT JOIN order_assets oa ON oa.order_id = o.id
      WHERE o.party_id = ${partyId}
      GROUP BY o.id
      ORDER BY o.created_at DESC
    `;
  }
}
