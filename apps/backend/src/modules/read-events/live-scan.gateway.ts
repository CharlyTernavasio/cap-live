import {
  WebSocketGateway, WebSocketServer, SubscribeMessage,
  OnGatewayConnection, OnGatewayDisconnect,
  MessageBody, ConnectedSocket,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { OnEvent } from '@nestjs/event-emitter';
import { ReadEventsService } from './read-events.service';

interface MockTag {
  technology:      string;
  identifierType:  string;
  identifierValue: string;
  locationId?:     string;
  signalStrength?:  number;
}

const DEFAULT_TAGS: MockTag[] = [
  { technology: 'RFID', identifierType: 'RFID_EPC', identifierValue: 'E28011700000020818900001', signalStrength: -42 },
  { technology: 'RFID', identifierType: 'RFID_EPC', identifierValue: 'E28011700000020818900002', signalStrength: -45 },
  { technology: 'RFID', identifierType: 'RFID_EPC', identifierValue: 'E28011700000020818900003', signalStrength: -38 },
  { technology: 'RFID', identifierType: 'RFID_EPC', identifierValue: 'E28011700000020818900004', signalStrength: -51 },
  { technology: 'RFID', identifierType: 'RFID_EPC', identifierValue: 'E28011700000020818900005', signalStrength: -44 },
];

@WebSocketGateway({ cors: { origin: '*' }, namespace: '/live-scan' })
export class LiveScanGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer() server: Server;

  private sessions = new Map<string, { timer: NodeJS.Timeout }>();

  constructor(private readonly readEventsService: ReadEventsService) {}

  handleConnection(client: Socket) {
    console.log(`[WS] connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.stopSession(client.id);
    console.log(`[WS] disconnected: ${client.id}`);
  }

  @SubscribeMessage('start_scan')
  async handleStartScan(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: {
      sessionId:   string;
      locationId?: string;
      intervalMs?: number;
      tags?:       MockTag[];
      singlePass?: boolean;
    },
  ) {
    this.stopSession(client.id);

    const tags       = data.tags ?? DEFAULT_TAGS;
    const intervalMs = data.intervalMs ?? 900;
    const singlePass = data.singlePass ?? false;
    let tagIndex     = 0;

    const timer = setInterval(async () => {
      // Single pass — stop after all tags read once
      if (singlePass && tagIndex >= tags.length) {
        this.stopSession(client.id);
        client.emit('scan_complete', { total: tags.length });
        return;
      }

      const tag = tags[tagIndex % tags.length];
      tagIndex++;

      await this.readEventsService.processRead({
        technology:      tag.technology,
        identifierType:  tag.identifierType,
        identifierValue: tag.identifierValue,
        sourceId:        `MOCK_WS_${client.id.substring(0, 8)}`,
        locationId:      tag.locationId ?? data.locationId,
        signalStrength:  tag.signalStrength,
        readAt:          new Date().toISOString(),
        rawPayload: {
          epc:       tag.identifierValue,
          rssi:      tag.signalStrength,
          antenna:   1,
          reader:    `MOCK_WS_${client.id.substring(0, 8)}`,
          simulated: true,
        },
      });
    }, intervalMs);

    this.sessions.set(client.id, { timer });
    client.emit('scan_started', { sessionId: data.sessionId, intervalMs });
  }

  @SubscribeMessage('stop_scan')
  handleStopScan(@ConnectedSocket() client: Socket) {
    this.stopSession(client.id);
    client.emit('scan_stopped', {});
  }

  @SubscribeMessage('manual_read')
  async handleManualRead(
    @ConnectedSocket() client: Socket,
    @MessageBody() data: {
      identifierValue: string;
      technology:      string;
      identifierType:  string;
      locationId?:     string;
    },
  ) {
    const result = await this.readEventsService.processRead({
      technology:      data.technology,
      identifierType:  data.identifierType,
      identifierValue: data.identifierValue,
      sourceId:        'MANUAL_UI',
      locationId:      data.locationId,
      readAt:          new Date().toISOString(),
      rawPayload:      { manual: true, source: 'ui' },
    });
    client.emit('manual_read_result', result);
  }

  @OnEvent('ws.read')
  handleWsRead(payload: any) { this.server.emit('read_event', payload); }

  @OnEvent('ws.inventory')
  handleWsInventory(payload: any) { this.server.emit('inventory_update', payload); }

  private stopSession(clientId: string) {
    const session = this.sessions.get(clientId);
    if (session) {
      clearInterval(session.timer);
      this.sessions.delete(clientId);
    }
  }
}
