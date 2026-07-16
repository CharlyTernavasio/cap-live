import { Injectable, Inject, NotFoundException } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { DB_TOKEN } from '../../database/database.module';
import { CreateSessionDto } from './dto/create-session.dto';

const DEFAULT_ORG = '00000000-0000-0000-0000-000000000001';

@Injectable()
export class InventoryService {
  constructor(
    @Inject(DB_TOKEN) private readonly db: any,
    private readonly eventEmitter: EventEmitter2,
  ) {}

  async createSession(dto: CreateSessionDto) {
    const [session] = await this.db`
      INSERT INTO inventory_sessions (organization_id, location_id, started_by, notes)
      VALUES (${DEFAULT_ORG}, ${dto.locationId ?? null}, ${dto.startedBy ?? null}, ${dto.notes ?? null})
      RETURNING *
    `;
    return session;
  }

  async findAllSessions() {
    return this.db`
      SELECT s.*, l.name as location_name,
        COUNT(DISTINCT ie.asset_id)::int as scanned_count
      FROM inventory_sessions s
      LEFT JOIN locations l ON l.id = s.location_id
      LEFT JOIN inventory_events ie ON ie.inventory_session_id = s.id AND ie.event_type = 'SCANNED'
      WHERE s.organization_id = ${DEFAULT_ORG}
      GROUP BY s.id, l.name
      ORDER BY s.started_at DESC
    `;
  }

  async getSessionResult(sessionId: string) {
    const [session] = await this.db`
      SELECT s.*, l.name as location_name
      FROM inventory_sessions s
      LEFT JOIN locations l ON l.id = s.location_id
      WHERE s.id = ${sessionId}
    `;
    if (!session) throw new NotFoundException(`Session ${sessionId} not found`);

    const locationId = session.location_id ?? session.locationId;

    // Assets esperados en esa ubicación
    const expected = locationId ? await this.db`
      SELECT a.*, p.name as product_name, p.sku,
        COALESCE(json_agg(
          json_build_object('type', ai.identifier_type, 'value', ai.identifier_value)
        ) FILTER (WHERE ai.id IS NOT NULL), '[]') as identifiers
      FROM assets a
      JOIN products p ON p.id = a.product_id
      LEFT JOIN asset_identifiers ai ON ai.asset_id = a.id AND ai.active = true
      WHERE a.current_location_id = ${locationId}
      GROUP BY a.id, p.name, p.sku
    ` : [];

    // Assets detectados en esta sesión
    const detected = await this.db`
      SELECT DISTINCT a.*, p.name as product_name, p.sku
      FROM inventory_events ie
      JOIN assets a ON a.id = ie.asset_id
      JOIN products p ON p.id = a.product_id
      WHERE ie.inventory_session_id = ${sessionId}
        AND ie.event_type = 'SCANNED'
    `;

    const detectedIds = new Set(detected.map((a: any) => a.id));
    const expectedIds = new Set(expected.map((a: any) => a.id));

    const missing = expected.filter((a: any) => !detectedIds.has(a.id));
    const unknown = detected.filter((a: any) => !expectedIds.has(a.id));

    return {
      session,
      expected,
      detected,
      missing,
      unknown,
      summary: {
        expectedCount: expected.length,
        detectedCount: detected.length,
        missingCount:  missing.length,
        unknownCount:  unknown.length,
        accuracy:      expected.length > 0
          ? Math.round((detectedIds.size / expected.length) * 100)
          : 0,
      },
    };
  }

  async closeSession(sessionId: string) {
    const [session] = await this.db`
      UPDATE inventory_sessions
      SET status = 'CLOSED', ended_at = now()
      WHERE id = ${sessionId}
      RETURNING *
    `;
    if (!session) throw new NotFoundException(`Session ${sessionId} not found`);
    return session;
  }

  // Listen to read.processed events and generate inventory_events
  @OnEvent('read.processed')
  async handleReadProcessed(payload: { readEvent: any; assetId: string | null; resolved: boolean }) {
    if (!payload.assetId) return;

    // Find open session for this location
    const locationId = payload.readEvent.location_id ?? payload.readEvent.locationId;
    if (!locationId) return;

    const [openSession] = await this.db`
      SELECT id FROM inventory_sessions
      WHERE status = 'OPEN'
        AND location_id = ${locationId}
        AND organization_id = ${DEFAULT_ORG}
      ORDER BY started_at DESC
      LIMIT 1
    `;
    if (!openSession) return;

    const sessionId = openSession.id ?? openSession.id;

    // Check if already scanned in this session
    const [already] = await this.db`
      SELECT id FROM inventory_events
      WHERE inventory_session_id = ${sessionId}
        AND asset_id = ${payload.assetId}
        AND event_type = 'SCANNED'
      LIMIT 1
    `;
    if (already) return;

    // Create inventory event
    await this.db`
      INSERT INTO inventory_events (asset_id, inventory_session_id, event_type, location_id, source)
      VALUES (${payload.assetId}, ${sessionId}, 'SCANNED', ${locationId}, 'READ_EVENT')
    `;

    // Emit WS update
    const result = await this.getSessionResult(sessionId);
    this.eventEmitter.emit('ws.inventory', {
      type: 'INVENTORY_UPDATE',
      payload: { sessionId, ...result.summary },
    });
  }
}
