import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { DB_TOKEN } from '../../database/database.module';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto } from './dto/update-product.dto';

const DEFAULT_ORG = '00000000-0000-0000-0000-000000000001';

@Injectable()
export class ProductsService {
  constructor(@Inject(DB_TOKEN) private readonly db: any) {}

  async findAll(vertical?: string) {
    if (vertical) {
      return this.db`
        SELECT p.*,
        s.name as supplier_name,
          COUNT(a.id)::int                                          as asset_count,
          COUNT(a.id) FILTER (WHERE a.status = 'IN_STOCK')::int    as stock_count,
          COUNT(a.id) FILTER (WHERE a.status = 'SOLD')::int        as sold_count,
          COUNT(a.id) FILTER (WHERE a.status = 'ASSIGNED')::int    as assigned_count,
          COUNT(a.id) FILTER (WHERE a.status = 'DAMAGED')::int     as damaged_count
        FROM products p
        LEFT JOIN assets a ON a.product_id = p.id
        WHERE p.organization_id = ${DEFAULT_ORG} AND p.vertical = ${vertical}
        GROUP BY p.id
        ORDER BY p.created_at DESC
      `;
    }
    return this.db`
      SELECT p.*,
        COUNT(a.id)::int                                          as asset_count,
        COUNT(a.id) FILTER (WHERE a.status = 'IN_STOCK')::int    as stock_count,
        COUNT(a.id) FILTER (WHERE a.status = 'SOLD')::int        as sold_count,
        COUNT(a.id) FILTER (WHERE a.status = 'ASSIGNED')::int    as assigned_count,
        COUNT(a.id) FILTER (WHERE a.status = 'DAMAGED')::int     as damaged_count
      FROM products p
      LEFT JOIN assets a ON a.product_id = p.id
      WHERE p.organization_id = ${DEFAULT_ORG}
      GROUP BY p.id
      ORDER BY p.created_at DESC
    `;
  }

  async findOne(id: string) {
    const [row] = await this.db`
      SELECT p.*,
        COUNT(a.id)::int                                          as asset_count,
        COUNT(a.id) FILTER (WHERE a.status = 'IN_STOCK')::int    as stock_count,
        COUNT(a.id) FILTER (WHERE a.status = 'SOLD')::int        as sold_count,
        COUNT(a.id) FILTER (WHERE a.status = 'ASSIGNED')::int    as assigned_count,
        COUNT(a.id) FILTER (WHERE a.status = 'DAMAGED')::int     as damaged_count,
        COUNT(a.id) FILTER (WHERE a.status = 'LOST')::int        as lost_count
      FROM products p
      LEFT JOIN assets a ON a.product_id = p.id
      WHERE p.id = ${id} AND p.organization_id = ${DEFAULT_ORG}
      GROUP BY p.id
    `;
    if (!row) throw new NotFoundException(`Product ${id} not found`);
    return row;
  }

  async create(dto: CreateProductDto) {
    const [row] = await this.db`
      INSERT INTO products (
        organization_id, sku, name, description, category, vertical,
        brand, supplier_id, barcode, cost_price, sale_price, min_stock,
        unit, country_of_origin, internal_notes, attributes_json
      ) VALUES (
        ${DEFAULT_ORG}, ${dto.sku}, ${dto.name}, ${dto.description ?? null},
        ${dto.category ?? null}, ${dto.vertical ?? null},
        ${dto.brand ?? null}, ${dto.supplierId ?? null}, ${dto.barcode ?? null},
        ${dto.costPrice ?? null}, ${dto.salePrice ?? null}, ${dto.minStock ?? 0},
        ${dto.unit ?? 'unidad'}, ${dto.countryOfOrigin ?? null},
        ${dto.internalNotes ?? null}, ${dto.attributesJson ?? {}}
      )
      RETURNING *
    `;
    return row;
  }

  async update(id: string, dto: UpdateProductDto) {
    await this.findOne(id);
    const [row] = await this.db`
      UPDATE products SET
        name               = COALESCE(${dto.name              ?? null}, name),
        description        = COALESCE(${dto.description       ?? null}, description),
        category           = COALESCE(${dto.category          ?? null}, category),
        vertical           = COALESCE(${dto.vertical          ?? null}, vertical),
        brand              = COALESCE(${dto.brand             ?? null}, brand),
        supplier_id        = COALESCE(${dto.supplierId         ?? null}, supplier_id),
        barcode            = COALESCE(${dto.barcode           ?? null}, barcode),
        cost_price         = COALESCE(${dto.costPrice         ?? null}, cost_price),
        sale_price         = COALESCE(${dto.salePrice         ?? null}, sale_price),
        min_stock          = COALESCE(${dto.minStock          ?? null}, min_stock),
        unit               = COALESCE(${dto.unit              ?? null}, unit),
        country_of_origin  = COALESCE(${dto.countryOfOrigin  ?? null}, country_of_origin),
        internal_notes     = COALESCE(${dto.internalNotes     ?? null}, internal_notes),
        attributes_json    = COALESCE(${dto.attributesJson    ?? null}, attributes_json)
      WHERE id = ${id}
      RETURNING *
    `;
    return row;
  }

  async remove(id: string) {
    await this.findOne(id);
    const [count] = await this.db`
      SELECT COUNT(*)::int as count FROM assets WHERE product_id = ${id}
    `;
    if (count.count > 0) {
      throw new BadRequestException(
        `No se puede eliminar — tiene ${count.count} asset(s). Eliminá los assets primero.`
      );
    }
    await this.db`DELETE FROM products WHERE id = ${id}`;
    return { deleted: true };
  }

  async getStockReport(id: string) {
    const product = await this.findOne(id);

    const byStatus = await this.db`
      SELECT status, COUNT(*)::int as count
      FROM assets WHERE product_id = ${id}
      GROUP BY status ORDER BY status
    `;

    const byLocation = await this.db`
      SELECT
        l.name as location_name, l.location_type,
        COUNT(*)::int as count,
        COUNT(*) FILTER (WHERE a.status = 'IN_STOCK')::int  as in_stock,
        COUNT(*) FILTER (WHERE a.status = 'SOLD')::int      as sold,
        COUNT(*) FILTER (WHERE a.status = 'ASSIGNED')::int  as assigned
      FROM assets a
      LEFT JOIN locations l ON l.id = a.current_location_id
      WHERE a.product_id = ${id}
      GROUP BY l.name, l.location_type
      ORDER BY count DESC
    `;

    const recentSales = await this.db`
      SELECT
        a.id, a.serial_number, a.updated_at as sold_at,
        p.name as party_name, p.email as party_email, p.party_type,
        ao.ownership_type, l.name as location_name
      FROM assets a
      LEFT JOIN asset_ownerships ao ON ao.asset_id = a.id AND ao.active = true
      LEFT JOIN parties p ON p.id = ao.party_id
      LEFT JOIN locations l ON l.id = a.current_location_id
      WHERE a.product_id = ${id} AND a.status = 'SOLD'
      ORDER BY a.updated_at DESC LIMIT 20
    `;

    const assignments = await this.db`
      SELECT
        a.id, a.serial_number, a.status,
        p.name as party_name, p.email as party_email, p.party_type,
        ao.ownership_type, ao.started_at, l.name as location_name
      FROM assets a
      LEFT JOIN asset_ownerships ao ON ao.asset_id = a.id AND ao.active = true
      LEFT JOIN parties p ON p.id = ao.party_id
      LEFT JOIN locations l ON l.id = a.current_location_id
      WHERE a.product_id = ${id} AND a.status IN ('ASSIGNED', 'ACTIVE')
      ORDER BY ao.started_at DESC
    `;

    const recentMovements = await this.db`
      SELECT
        ie.event_type, ie.created_at, ie.source,
        a.serial_number, l.name as location_name
      FROM inventory_events ie
      JOIN assets a ON a.id = ie.asset_id
      LEFT JOIN locations l ON l.id = ie.location_id
      WHERE a.product_id = ${id}
      ORDER BY ie.created_at DESC LIMIT 30
    `;

    const stockValue = product.cost_price
      ? (product.stock_count ?? 0) * Number(product.cost_price) : null;
    const salesValue = product.sale_price
      ? (product.sold_count  ?? 0) * Number(product.sale_price) : null;

    return {
      product,
      summary: {
        total:         product.asset_count    ?? 0,
        inStock:       product.stock_count    ?? 0,
        sold:          product.sold_count     ?? 0,
        assigned:      product.assigned_count ?? 0,
        damaged:       product.damaged_count  ?? 0,
        stockValue,
        salesValue,
        belowMinStock: product.min_stock > 0 && (product.stock_count ?? 0) < product.min_stock,
      },
      byStatus,
      byLocation,
      recentSales,
      assignments,
      recentMovements,
    };
  }

  async findAllFiltered(allowedVerticals: string[]) {
    if (!allowedVerticals || allowedVerticals.length === 0) {
      return this.findAll();
    }
    return this.db`
      SELECT p.*,
        COUNT(a.id)::int as asset_count,
        COUNT(a.id) FILTER (WHERE a.status = 'IN_STOCK')::int as stock_count
      FROM products p
      LEFT JOIN assets a ON a.product_id = p.id
      WHERE p.organization_id = ${DEFAULT_ORG}
        AND p.vertical = ANY(${allowedVerticals})
      GROUP BY p.id
      ORDER BY p.name
    `;
  }
}
