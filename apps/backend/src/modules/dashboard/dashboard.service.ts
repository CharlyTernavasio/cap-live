import { Injectable, Inject } from '@nestjs/common';
import { DB_TOKEN } from '../../database/database.module';

const DEFAULT_ORG = '00000000-0000-0000-0000-000000000001';

@Injectable()
export class DashboardService {
  constructor(@Inject(DB_TOKEN) private readonly db: any) {}

  async getMetrics() {
    const assetsByStatus = await this.db`
      SELECT a.status, COUNT(*)::int as count
      FROM assets a
      JOIN products p ON p.id = a.product_id
      WHERE p.organization_id = ${DEFAULT_ORG}
      GROUP BY a.status ORDER BY count DESC
    `;

    const assetsByVertical = await this.db`
      SELECT p.vertical, COUNT(*)::int as count
      FROM assets a
      JOIN products p ON p.id = a.product_id
      WHERE p.organization_id = ${DEFAULT_ORG} AND p.vertical IS NOT NULL
      GROUP BY p.vertical ORDER BY count DESC
    `;

    const [totals] = await this.db`
      SELECT
        COUNT(DISTINCT p.id)::int                                          as total_products,
        COUNT(DISTINCT a.id)::int                                          as total_assets,
        COUNT(DISTINCT a.id) FILTER (WHERE a.status = 'IN_STOCK')::int    as in_stock,
        COUNT(DISTINCT a.id) FILTER (WHERE a.status = 'SOLD')::int        as sold,
        COUNT(DISTINCT a.id) FILTER (WHERE a.status = 'ASSIGNED')::int    as assigned,
        COUNT(DISTINCT a.id) FILTER (WHERE a.status = 'DAMAGED')::int     as damaged,
        COUNT(DISTINCT pt.id)::int                                         as total_parties
      FROM products p
      LEFT JOIN assets a ON a.product_id = p.id
      LEFT JOIN parties pt ON 1=1
      WHERE p.organization_id = ${DEFAULT_ORG}
    `;

    const [stockValue] = await this.db`
      SELECT
        COALESCE(SUM(p.cost_price), 0)::numeric  as total_cost_value,
        COALESCE(SUM(p.sale_price), 0)::numeric  as total_sale_value
      FROM assets a
      JOIN products p ON p.id = a.product_id
      WHERE p.organization_id = ${DEFAULT_ORG}
        AND a.status = 'IN_STOCK'
        AND p.cost_price IS NOT NULL
    `;

    const recentOrders = await this.db`
      SELECT o.order_number, o.channel, o.status, o.total_amount,
        o.created_at, p.name as party_name
      FROM orders o
      LEFT JOIN parties p ON p.id = o.party_id
      WHERE o.organization_id = ${DEFAULT_ORG}
      ORDER BY o.created_at DESC LIMIT 5
    `;

    const recentActivity = await this.db`
      SELECT
        DATE(re.created_at) as date,
        COUNT(*)::int as reads,
        COUNT(DISTINCT re.asset_id)::int as unique_assets
      FROM read_events re
      JOIN assets a ON a.id = re.asset_id
      JOIN products p ON p.id = a.product_id
      WHERE p.organization_id = ${DEFAULT_ORG}
        AND re.created_at > NOW() - INTERVAL '7 days'
      GROUP BY DATE(re.created_at)
      ORDER BY date ASC
    `;

    const [engagementTotals] = await this.db`
      SELECT
        COUNT(*)::int as total_events,
        COUNT(DISTINCT asset_id)::int as unique_assets,
        COUNT(DISTINCT party_id)::int as unique_parties
      FROM engagement_events ee
      JOIN assets a ON a.id = ee.asset_id
      JOIN products p ON p.id = a.product_id
      WHERE p.organization_id = ${DEFAULT_ORG}
    `;

    const topProducts = await this.db`
      SELECT
        p.id, p.name, p.sku, p.vertical,
        COUNT(a.id)::int                                          as total,
        COUNT(a.id) FILTER (WHERE a.status = 'IN_STOCK')::int    as in_stock,
        COUNT(a.id) FILTER (WHERE a.status = 'SOLD')::int        as sold,
        p.sale_price, p.min_stock
      FROM products p
      LEFT JOIN assets a ON a.product_id = p.id
      WHERE p.organization_id = ${DEFAULT_ORG}
      GROUP BY p.id
      ORDER BY total DESC LIMIT 6
    `;

    const recentReceptions = await this.db`
      SELECT order_number, supplier, status, received_count, expected_count, created_at
      FROM reception_orders
      WHERE organization_id = ${DEFAULT_ORG}
      ORDER BY created_at DESC LIMIT 5
    `;

    return {
      totals, stockValue, assetsByStatus, assetsByVertical,
      recentOrders, recentActivity, engagementTotals,
      topProducts, recentReceptions,
    };
  }

  async getAlerts() {
    const lowStock = await this.db`
      SELECT
        p.id, p.name, p.sku, p.vertical, p.min_stock,
        COUNT(a.id) FILTER (WHERE a.status = 'IN_STOCK')::int as stock_count,
        p.min_stock - COUNT(a.id) FILTER (WHERE a.status = 'IN_STOCK')::int as deficit
      FROM products p
      LEFT JOIN assets a ON a.product_id = p.id
      WHERE p.organization_id = ${DEFAULT_ORG} AND p.min_stock > 0
      GROUP BY p.id
      HAVING COUNT(a.id) FILTER (WHERE a.status = 'IN_STOCK') < p.min_stock
      ORDER BY deficit DESC
    `;

    const recentDamaged = await this.db`
      SELECT a.id, a.serial_number, a.updated_at,
        p.name as product_name, p.sku as product_sku
      FROM assets a
      JOIN products p ON p.id = a.product_id
      WHERE p.organization_id = ${DEFAULT_ORG} AND a.status = 'DAMAGED'
      ORDER BY a.updated_at DESC LIMIT 5
    `;

    const stalledReceptions = await this.db`
      SELECT order_number, supplier, started_at, received_count, expected_count
      FROM reception_orders
      WHERE organization_id = ${DEFAULT_ORG}
        AND status = 'IN_PROGRESS'
        AND started_at < NOW() - INTERVAL '24 hours'
    `;

    const stalledOrders = await this.db`
      SELECT order_number, channel, created_at, total_amount
      FROM orders
      WHERE organization_id = ${DEFAULT_ORG}
        AND status = 'DRAFT'
        AND created_at < NOW() - INTERVAL '48 hours'
    `;

    return {
      lowStock,
      recentDamaged,
      stalledReceptions,
      stalledOrders,
      totalAlerts: lowStock.length + recentDamaged.length +
                   stalledReceptions.length + stalledOrders.length,
    };
  }
}
