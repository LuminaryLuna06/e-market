import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
} from '@nestjs/common';
import { Request } from 'express';
import { MESSAGE_CODES } from '../constants/message-codes';

@Injectable()
export class MaintenanceStateService {
  private active = false;
  private reason: string | null = null;
  private startedAt: Date | null = null;

  isMaintenanceMode(): boolean {
    return this.active;
  }

  getStatus(): {
    active: boolean;
    reason: string | null;
    startedAt: string | null;
  } {
    return {
      active: this.active,
      reason: this.reason,
      startedAt: this.startedAt ? this.startedAt.toISOString() : null,
    };
  }

  enable(reason = MESSAGE_CODES.MS14): void {
    this.active = true;
    this.reason = reason;
    this.startedAt = new Date();
  }

  disable(): void {
    this.active = false;
    this.reason = null;
    this.startedAt = null;
  }
}

@Injectable()
export class MaintenanceGuard implements CanActivate {
  private readonly bypassedPrefixes = [
    '/api/v1/backup',
    '/api/v1/auth/login',
    '/api/v1/auth/me',
  ];

  constructor(private readonly maintenanceState: MaintenanceStateService) {}

  canActivate(context: ExecutionContext): boolean {
    if (!this.maintenanceState.isMaintenanceMode()) {
      return true;
    }

    const request = context.switchToHttp().getRequest<Request>();
    const path = (request.path || request.url || '').split('?')[0];

    if (this.bypassedPrefixes.some((prefix) => path.startsWith(prefix))) {
      return true;
    }

    const status = this.maintenanceState.getStatus();
    throw new ServiceUnavailableException({
      code: 'MS14',
      message: status.reason ?? MESSAGE_CODES.MS14,
      maintenance: status,
    });
  }
}
