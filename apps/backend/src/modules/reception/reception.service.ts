import { Injectable, Inject, NotFoundException, BadRequestException } from '@nestjs/common';
import { DB_TOKEN } from '../../database/database.module';

const DEFAULT_ORG = '00000000-0000-0000-0000-000000000001';

@Injectable()
export class ReceptionService {
  constructor(@Inject(DB_TOKEN) private readonly db: any) {}

  async list() {
    return this.db`
      SELECT r.*,
        l.name as location_name,
        COUNT(DISTINCT ri.id)::int as item_count
      FROM reception_orders r
      LEFT JOIN locations      l  ON l.id = r.location_id
      LEFT JOIN reception_items ri ON ri.reception_order_id = r.id
      WHERE r.organization_id = ${DEFAULT_ORG}
      GROUP BY r.id, l.name
      ORDER BY r.created_at DESC
    `;
  }

  async get(id: string) {
    const [order] = await this.db`
      SELECT r.*, l.name as location_name
      FROM reception_orders r
      LEFT JOIN locations l ON l.id = r.location_id
      WHERE r.id = ${id} AND r.organization_id = ${DEFAULT_ORG}
    `;
    if (!order) throw new NotFoundException('Reception order not found');

    const items = await this.db`
      SELECT ri.*, p.name as product_name, p.sku as product_sku,
        p.attributes_json, p.sale_price, p.cost_price
      FROM reception_items ri
      JOIN products p ON p.id = ri.product_id
      WHERE ri.reception_order_id = ${id}
    `;

    const events = await this.db`
      SELECT re.*, p.name as product_name, p.sku as product_sku
      FROM reception_events re
      LEFT JOIN products p ON p.id = re.product_id
      WHERE re.reception_order_id = ${id}
      ORDER BY re.created_at DESC
      LIMIT 100
    `;

    return { ...order, items, events };
  }

  async create(dto: {
    supplier?:  string
    locationId?: string
    notes?:     string
    items:      { productId: string; expectedQuantity: number }[]
  }) {
    const [seq] = await this.db`SELECT nextval('reception_number_seq')::int as n`;
    const orderNumber = `REC-${new Date().getFullYear()}-${String(seq.n).padStart(5, '0')}`;

    const expectedCount = dto.items.reduce((sum, i) => sum + i.expectedQuantity, 0);

    const [order] = await this.db`
      INSERT INTO reception_orders (
        organization_id, order_number, supplier,
        location_id, notes, expected_count
      ) VALUES (
        ${DEFAULT_ORG}, ${orderNumber},
        ${dto.supplier   ?? null},
        ${dto.locationId ?? null},
        ${dto.notes      ?? null},
        ${expectedCount}
      )
      RETURNING *
    `;

    for (const item of dto.items) {
      await this.db`
        INSERT INTO reception_items (reception_order_id, product_id, expected_quantity)
        VALUES (${order.id}, ${item.productId}, ${item.expectedQuantity})
      `;
    }

    return this.get(order.id);
  }

  async startReception(id: string) {
    const [order] = await this.db`
      UPDATE reception_orders SET
        status     = 'IN_PROGRESS',
        started_at = now()
      WHERE id = ${id} AND organization_id = ${DEFAULT_ORG}
      RETURNING *
    `;
    return order;
  }

  async processTag(id: string, dto: {
    identifierValue: string
    identifierType:  string
    technology:      string
    serialNumber?:   string
  }) {
    const [order] = await this.db`
      SELECT * FROM reception_orders WHERE id = ${id} AND organization_id = ${DEFAULT_ORG}
    `;
    if (!order) throw new NotFoundException('Reception order not found');
    if (order.status === 'COMPLETED') throw new BadRequestException('Reception already completed');
    if (order.status === 'CANCELLED') throw new BadRequestException('Reception is cancelled');

    // Auto-start if DRAFT
    if (order.status === 'DRAFT') {
      await this.startReception(id);
    }

    // Check if already received in this session
    const [alreadyReceived] = await this.db`
      SELECT id FROM reception_events
      WHERE reception_order_id = ${id}
        AND identifier_value = ${dto.identifierValue}
        AND result != 'UNKNOWN_PRODUCT'
    `;
    if (alreadyReceived) {
      return {
        result:   'ALREADY_RECEIVED',
        message:  'Este tag ya fue recibido en esta sesión',
        identifier: dto.identifierValue,
      };
    }

    // Try to resolve existing identifier
    const [existingId] = await this.db`
      SELECT ai.*, a.product_id, a.serial_number, a.status
      FROM asset_identifiers ai
      JOIN assets a ON a.id = ai.asset_id
      WHERE ai.identifier_value = ${dto.identifierValue} AND ai.active = true
      LIMIT 1
    `;

    let result: string;
    let assetId: string | null = null;
    let productId: string | null = null;
    let serialNumber: string | null = dto.serialNumber ?? null;

    if (existingId) {
      // Asset ya existe — actualizar a IN_STOCK
      assetId   = existingId.asset_id;
      productId = existingId.product_id;
      result    = 'EXISTING_ASSET';

      await this.db`
        UPDATE assets SET
          status = 'IN_STOCK',
          current_location_id = COALESCE(${order.location_id ?? null}, current_location_id)
        WHERE id = ${assetId}
      `;

      // Register inventory event
      await this.db`
        INSERT INTO inventory_events (asset_id, event_type, location_id, source)
        VALUES (${assetId}, 'RECEIVED', ${order.location_id ?? null}, ${`REC:${order.order_number}`})
      `;

    } else {
      // Asset nuevo — intentar asociar a un producto de la orden por el tipo de tag
      // Si hay solo un producto en la orden, asociar automáticamente
      const items = await this.db`
        SELECT ri.*, p.id as pid
        FROM reception_items ri
        JOIN products p ON p.id = ri.product_id
        WHERE ri.reception_order_id = ${id}
          AND ri.received_quantity < ri.expected_quantity
        ORDER BY ri.received_quantity ASC
        LIMIT 1
      `;

      if (items.length === 0) {
        result = 'UNKNOWN_PRODUCT';
      } else {
        const item = items[0];
        productId  = item.product_id;
        result     = 'NEW_ASSET';

        // Generate serial number if not provided
        if (!serialNumber) {
          const [count] = await this.db`
            SELECT COUNT(*)::int as c FROM assets WHERE product_id = ${productId}
          `;
          const sku = await this.db`SELECT sku FROM products WHERE id = ${productId}`;
          serialNumber = `${sku[0]?.sku ?? 'PROD'}-${String((count.c ?? 0) + 1).padStart(4, '0')}`;
        }

        // Create new asset
        const [newAsset] = await this.db`
          INSERT INTO assets (
            organization_id, product_id, serial_number, status, current_location_id
          ) VALUES (
            ${DEFAULT_ORG}, ${productId}, ${serialNumber},
            'IN_STOCK', ${order.location_id ?? null}
          )
          RETURNING *
        `;
        assetId = newAsset.id;

        // Create identifier
        await this.db`
          INSERT INTO asset_identifiers (asset_id, identifier_type, identifier_value, technology)
          VALUES (${assetId}, ${dto.identifierType}, ${dto.identifierValue}, ${dto.technology})
        `;

        // Register inventory event
        await this.db`
          INSERT INTO inventory_events (asset_id, event_type, location_id, source)
          VALUES (${assetId}, 'RECEIVED', ${order.location_id ?? null}, ${`REC:${order.order_number}`})
        `;

        // Update item received count
        await this.db`
          UPDATE reception_items SET received_quantity = received_quantity + 1
          WHERE reception_order_id = ${id} AND product_id = ${productId}
        `;
      }
    }

    // Log reception event
    await this.db`
      INSERT INTO reception_events (
        reception_order_id, asset_id, identifier_value,
        identifier_type, technology, result, product_id, serial_number
      ) VALUES (
        ${id}, ${assetId}, ${dto.identifierValue},
        ${dto.identifierType}, ${dto.technology},
        ${result}, ${productId}, ${serialNumber}
      )
    `;

    // Update received count
    await this.db`
      UPDATE reception_orders SET received_count = received_count + 1
      WHERE id = ${id} AND ${result} != 'ALREADY_RECEIVED'
    `;

    const [product] = productId
      ? await this.db`SELECT name, sku FROM products WHERE id = ${productId}`
      : [null];

    return {
      result,
      message: {
        NEW_ASSET:       `✓ Nuevo asset creado — ${serialNumber}`,
        EXISTING_ASSET:  `✓ Asset existente actualizado a IN_STOCK`,
        UNKNOWN_PRODUCT: `⚠ Tag no asociado a ningún producto de la orden`,
        ALREADY_RECEIVED:`⚠ Este tag ya fue recibido en esta sesión`,
      }[result],
      assetId,
      serialNumber,
      productName: product?.name,
      productSku:  product?.sku,
      identifier:  dto.identifierValue,
    };
  }

  async completeReception(id: string) {
    const [order] = await this.db`
      UPDATE reception_orders SET
        status       = 'COMPLETED',
        completed_at = now()
      WHERE id = ${id} AND organization_id = ${DEFAULT_ORG}
      RETURNING *
    `;
    return this.get(order.id);
  }

  async cancelReception(id: string) {
    await this.db`
      UPDATE reception_orders SET status = 'CANCELLED'
      WHERE id = ${id} AND organization_id = ${DEFAULT_ORG}
    `;
    return { cancelled: true };
  }
}
