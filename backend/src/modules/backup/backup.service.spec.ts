import {
  ConflictException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import * as bcrypt from 'bcryptjs';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { MaintenanceStateService } from '../../common/guards/maintenance.guard';
import { BackupPrismaService } from '../../prisma/backup-prisma.service';
import { PrismaService } from '../../prisma/prisma.service';
import { BackupService } from './backup.service';

describe('BackupService', () => {
  let service: BackupService;
  let mockBackupPrisma: any;
  let mockPrisma: any;
  let maintenanceState: MaintenanceStateService;
  let eventEmitter: EventEmitter2;

  const superAdmin: AuthenticatedUser = {
    userId: '1',
    userCode: 'NV-001',
    username: 'superadmin',
    fullName: 'Super Admin',
    role: 'SuperAdmin',
    storeId: null,
    warehouseId: null,
  };

  beforeEach(() => {
    mockBackupPrisma = {
      backupConfig: {
        findUnique: jest.fn().mockResolvedValue({
          configId: 1,
          scheduledTime: '02:00',
          backupDirectory: '/tmp/emarket-test-backups',
          fileFormat: '.bak',
          retentionDays: 30,
          isEnabled: true,
        }),
        create: jest.fn(),
        upsert: jest.fn(),
      },
      backupFile: {
        findMany: jest.fn().mockResolvedValue([]),
        findUnique: jest.fn(),
        count: jest.fn().mockResolvedValue(0),
        create: jest.fn().mockResolvedValue({
          backupId: 1n,
          fileName: 'Backup_20270102_020000.bak',
          filePath: '/tmp/emarket-test-backups/Backup_20270102_020000.bak',
          fileFormat: '.bak',
          fileSize: 1024n,
          checksum: 'abc',
          backupType: 'MANUAL',
          status: 'Valid',
        }),
        update: jest.fn(),
      },
      backupLog: {
        findMany: jest.fn().mockResolvedValue([]),
        count: jest.fn().mockResolvedValue(0),
        create: jest.fn().mockResolvedValue({ logId: 1n }),
      },
      $executeRawUnsafe: jest.fn().mockResolvedValue(1),
    };

    mockPrisma = {
      userAccount: {
        findUnique: jest.fn(),
      },
    };

    maintenanceState = new MaintenanceStateService();
    eventEmitter = new EventEmitter2();
    const mockConfigService = {
      get: jest.fn().mockReturnValue('/tmp/emarket-test-backups'),
    } as unknown as ConfigService;

    service = new BackupService(
      mockBackupPrisma as unknown as BackupPrismaService,
      mockPrisma as unknown as PrismaService,
      maintenanceState,
      eventEmitter,
      mockConfigService,
    );
  });

  it('executes manual backup and logs SUCCESS to eMarketBackupDB', async () => {
    const file = await service.runBackup('MANUAL', 'superadmin');

    expect(file.fileName).toContain('Backup_');
    expect(mockBackupPrisma.$executeRawUnsafe).toHaveBeenCalledWith(
      expect.stringContaining('BACKUP DATABASE [eMarketDB]'),
    );
    expect(mockBackupPrisma.backupLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          operationType: 'BACKUP',
          status: 'SUCCESS',
          executedBy: 'superadmin',
        }),
      }),
    );
  });

  it('locks restore after 3 consecutive wrong SuperAdmin passwords', async () => {
    const hash = await bcrypt.hash('CorrectPass123!', 4);
    mockPrisma.userAccount.findUnique.mockResolvedValue({ passwordHash: hash });

    await expect(
      service.restoreBackup({ backupId: '1', password: 'wrong' }, superAdmin),
    ).rejects.toThrow(UnauthorizedException);

    await expect(
      service.restoreBackup({ backupId: '1', password: 'wrong' }, superAdmin),
    ).rejects.toThrow(UnauthorizedException);

    await expect(
      service.restoreBackup({ backupId: '1', password: 'wrong' }, superAdmin),
    ).rejects.toThrow(ForbiddenException);
  });

  it('enables maintenance mode, creates safety backup, runs RESTORE, and disables maintenance mode', async () => {
    const hash = await bcrypt.hash('CorrectPass123!', 4);
    mockPrisma.userAccount.findUnique.mockResolvedValue({ passwordHash: hash });
    mockBackupPrisma.backupFile.findUnique.mockResolvedValue({
      backupId: 5n,
      fileName: 'Backup_20270101_020000.bak',
      filePath: '/tmp/emarket-test-backups/Backup_20270101_020000.bak',
      fileFormat: '.bak',
      checksum: 'any',
      status: 'Valid',
    });

    const events: unknown[] = [];
    eventEmitter.on('system:maintenance', (payload) => events.push(payload));

    const result = await service.restoreBackup(
      { backupId: '5', password: 'CorrectPass123!' },
      superAdmin,
    );

    expect(result.restoredFile).toBe('Backup_20270101_020000.bak');
    expect(maintenanceState.isMaintenanceMode()).toBe(false);
    expect(events).toEqual([
      expect.objectContaining({ active: true }),
      expect.objectContaining({ active: false }),
    ]);
    expect(mockBackupPrisma.$executeRawUnsafe).toHaveBeenCalledWith(
      expect.stringContaining('RESTORE DATABASE [eMarketDB]'),
    );
  });

  it('prevents concurrent backup runs', async () => {
    let resolveRaw!: () => void;
    mockBackupPrisma.$executeRawUnsafe.mockImplementationOnce(
      () =>
        new Promise<void>((resolve) => {
          resolveRaw = resolve;
        }),
    );

    const firstRun = service.runBackup('MANUAL', 'superadmin');
    await expect(service.runBackup('DAILY', 'Scheduler')).rejects.toThrow(
      ConflictException,
    );
    resolveRaw();
    await firstRun;
  });
});
