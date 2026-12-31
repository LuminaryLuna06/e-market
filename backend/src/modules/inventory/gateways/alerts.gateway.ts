import { Logger } from '@nestjs/common';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { AlertStatus, AlertType } from '../../../common/constants/enums';

export interface StockAlertSocketPayload {
  warehouseId: string;
  productId: string;
  alertType: AlertType;
  status: AlertStatus;
  message: string;
  triggeredBy: string;
  timestamp: string;
}

export interface MaintenanceSocketPayload {
  active: boolean;
  reason: string | null;
  startedAt: string | null;
}

@WebSocketGateway({
  cors: {
    origin: process.env.CORS_ORIGIN
      ? process.env.CORS_ORIGIN.split(',').map((origin) => origin.trim())
      : true,
    credentials: true,
  },
})
export class AlertsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(AlertsGateway.name);

  @WebSocketServer()
  server: Server;

  handleConnection(client: Socket): void {
    this.logger.log(`Socket connected: ${client.id}`);
  }

  handleDisconnect(client: Socket): void {
    this.logger.log(`Socket disconnected: ${client.id}`);
  }

  emitStockAlert(payload: StockAlertSocketPayload): void {
    if (!this.server) {
      return;
    }
    this.server.emit('stock:alert', payload);
  }

  emitMaintenanceMode(payload: MaintenanceSocketPayload): void {
    if (!this.server) {
      return;
    }
    this.server.emit('system:maintenance', payload);
  }
}
