import { Injectable, Inject } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DB_TOKEN } from '../../database/database.module';
import { IdentifiersService } from '../identifiers/identifiers.service';

@Injectable()
export class ReadEventsService {
  constructor(
    @Inject(DB_TOKEN) private readonly db: any,
    private readonly identifiers: IdentifiersService,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  // Resolve sourceId: if it's a UUID use it directly, otherwise look up by name, otherwise null
  private async resolveSourceId(sourceId: string): Promise<string | null> {
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (uuidRegex.test(sourceId)) return sourceId;
    const [row] = await this.db`
      SELECT id FROM input_sources WHERE name = ${sourceId} OR id::text = ${sourceId} LIMIT 1
    `;
    return row?.id ?? null;
  }

  async processRead(event: {
    technology: string;
    identifierType: string;
    identifierValue: string;
    sourceId: string;
    locationId?: string;
    signalStrength?: number;
    readAt?: string;
    rawPayload?: Record<string, unknown>;
  }): Promise<any> {
    const resolved = await this.identifiers.resolveIdentifier(
      event.identifierValue,
      event.identifierType as any,
    );

    const assetId       = resolved?.assetId ?? null;
    const readAt        = event.readAt ?? new Date().toISOString();
    const rawPayload    = event.rawPayload ?? {};
    const locationId    = event.locationId ?? null;
    const signalStrength = event.signalStrength ?? null;
    const inputSourceId = await this.resolveSourceId(event.sourceId);

    const [readEvent] = await this.db`
      INSERT INTO read_events (
        input_source_id, technology, identifier_type, identifier_value,
        asset_id, location_id, read_at, signal_strength,
        raw_payload_json, normalized_payload_json
      ) VALUES (
        ${inputSourceId}, ${event.technology}, ${event.identifierType},
        ${event.identifierValue}, ${assetId}, ${locationId},
        ${readAt}, ${signalStrength}, ${rawPayload},
        ${JSON.stringify(event)}
      )
      RETURNING *
    `;

    this.eventEmitter.emit('read.processed', {
      readEvent,
      assetId,
      resolved: !!resolved,
      originalEvent: event,
    });

    this.eventEmitter.emit('ws.read', {
      type: 'READ_EVENT',
      payload: {
        readEventId:     readEvent.id,
        technology:      event.technology,
        identifierValue: event.identifierValue,
        identifierType:  event.identifierType,
        assetId,
        resolved:        !!resolved,
        signalStrength:  event.signalStrength,
        locationId:      event.locationId,
        readAt,
      },
    });

    return { readEvent, assetId, resolved: !!resolved };
  }

  async findRecent(limit = 50): Promise<any[]> {
    return this.db`
      SELECT
        re.*,
        a.serial_number as asset_serial,
        p.name as product_name,
        p.sku as product_sku,
        l.name as location_name
      FROM read_events re
      LEFT JOIN assets a ON a.id = re.asset_id
      LEFT JOIN products p ON p.id = a.product_id
      LEFT JOIN locations l ON l.id = re.location_id
      ORDER BY re.read_at DESC
      LIMIT ${limit}
    `;
  }

  async findByAsset(assetId: string): Promise<any[]> {
    return this.db`
      SELECT re.*, l.name as location_name
      FROM read_events re
      LEFT JOIN locations l ON l.id = re.location_id
      WHERE re.asset_id = ${assetId}
      ORDER BY re.read_at DESC
      LIMIT 100
    `;
  }
}
