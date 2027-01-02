import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { Prisma as BackupPrisma } from '@prisma/backup-client';
import * as bcrypt from 'bcryptjs';
import { createHash } from 'node:crypto';
import * as fs from 'node:fs';
import * as path from 'node:path';
import { MESSAGE_CODES } from '../../common/constants/message-codes';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { MaintenanceStateService } from '../../common/guards/maintenance.guard';
import { BackupPrismaService } from '../../prisma/backup-prisma.service';
import { PrismaService } from '../../prisma/prisma.service';
import {
  BackupFileQueryDto,
  BackupLogQueryDto,
  RestoreBackupDto,
  UpdateBackupConfigDto,
} from './dto/backup.dto';
import { createSingleFileZip, extractFirstFileFromZip } from './zip.util';

const MAX_PASSWORD_FAILURES = 3;
const LOCKOUT_DURATION_MS = 5 * 60 * 1000;

@Injectable()
export class BackupService {
  private readonly logger = new Logger(BackupService.name);
  private isBackupOrRestoreRunning = false;
  private readonly failedAttempts = new Map<
    string,
    { count: number; lockedUntil: number }
  >();

  constructor(
    private readonly backupPrisma: BackupPrismaService,
    private readonly prisma: PrismaService,
    private readonly maintenanceState: MaintenanceStateService,
    private readonly eventEmitter: EventEmitter2,
    private readonly configService: ConfigService,
  ) {}

  private escapeSqlLiteral(value: string): string {
    return value.replace(/'/g, "''");
  }

  private formatTimestampForFile(date = new Date()): string {
    const pad = (n: number) => String(n).padStart(2, '0');
    return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}_${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
  }

  private getDefaultSqlBackupDir(): string {
    return (
      this.configService.get<string>('BACKUP_DIR') || '/var/opt/mssql/backups'
    );
  }

  private resolveLocalBackupDir(sqlBackupDir: string): string {
    if (fs.existsSync(sqlBackupDir)) {
      return sqlBackupDir;
    }
    const repoBackupDir = path.resolve(process.cwd(), '..', 'backups');
    if (!fs.existsSync(repoBackupDir)) {
      fs.mkdirSync(repoBackupDir, { recursive: true });
    }
    return repoBackupDir;
  }

  private computeSha256(filePath: string): string {
    const hash = createHash('sha256');
    const data = fs.readFileSync(filePath);
    hash.update(data);
    return hash.digest('hex');
  }

  private parseBigIntId(raw: string | number, field = 'backupId'): bigint {
    try {
      const value = BigInt(raw);
      if (value <= 0n) throw new Error('non-positive');
      return value;
    } catch {
      throw new BadRequestException({
        code: 'MS02',
        message: `${MESSAGE_CODES.MS02} (${field})`,
      });
    }
  }

  async getConfig() {
    const existing = await this.backupPrisma.backupConfig.findUnique({
      where: { configId: 1 },
    });
    if (existing) {
      return existing;
    }
    return this.backupPrisma.backupConfig.create({
      data: {
        configId: 1,
        scheduledTime: '02:00',
        backupDirectory: this.getDefaultSqlBackupDir(),
        fileFormat: '.bak',
        retentionDays: 30,
        isEnabled: true,
        updatedBy: 'System',
      },
    });
  }

  async updateConfig(dto: UpdateBackupConfigDto, user: AuthenticatedUser) {
    const backupDirectory =
      dto.backupDirectory?.trim() || this.getDefaultSqlBackupDir();
    return this.backupPrisma.backupConfig.upsert({
      where: { configId: 1 },
      update: {
        scheduledTime: dto.scheduledTime,
        fileFormat: dto.fileFormat,
        retentionDays: dto.retentionDays,
        isEnabled: dto.isEnabled,
        backupDirectory,
        updatedBy: user.username,
      },
      create: {
        configId: 1,
        scheduledTime: dto.scheduledTime,
        fileFormat: dto.fileFormat,
        retentionDays: dto.retentionDays,
        isEnabled: dto.isEnabled,
        backupDirectory,
        updatedBy: user.username,
      },
    });
  }

  async listBackupFiles(query: BackupFileQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const where: BackupPrisma.BackupFileWhereInput = {
      ...(query.status ? { status: query.status } : {}),
    };

    const [items, total] = await Promise.all([
      this.backupPrisma.backupFile.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.backupPrisma.backupFile.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  async listBackupLogs(query: BackupLogQueryDto) {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;

    const createdFilter: BackupPrisma.DateTimeFilter = {};
    if (query.fromDate) {
      const from = new Date(query.fromDate);
      if (!Number.isNaN(from.getTime())) {
        createdFilter.gte = from;
      }
    }
    if (query.toDate) {
      const to = new Date(query.toDate);
      if (!Number.isNaN(to.getTime())) {
        to.setHours(23, 59, 59, 999);
        createdFilter.lte = to;
      }
    }

    const where: BackupPrisma.BackupLogWhereInput = {
      ...(query.operationType ? { operationType: query.operationType } : {}),
      ...(query.status ? { status: query.status } : {}),
      ...(Object.keys(createdFilter).length > 0
        ? { executedAt: createdFilter }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.backupPrisma.backupLog.findMany({
        where,
        orderBy: { executedAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          backupFile: {
            select: {
              backupId: true,
              fileName: true,
              fileFormat: true,
              fileSize: true,
              checksum: true,
              backupType: true,
              status: true,
            },
          },
        },
      }),
      this.backupPrisma.backupLog.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  async runBackup(
    backupType: 'DAILY' | 'MANUAL' | 'SAFETY',
    executedBy: string,
  ) {
    if (this.isBackupOrRestoreRunning && backupType !== 'SAFETY') {
      throw new ConflictException({
        code: 'MS09',
        message: 'Đang có tiến trình sao lưu hoặc khôi phục khác đang chạy.',
      });
    }

    const manageLock = backupType !== 'SAFETY';
    if (manageLock) {
      this.isBackupOrRestoreRunning = true;
    }

    const startTime = Date.now();
    const config = await this.getConfig();
    const sqlDir = config.backupDirectory || this.getDefaultSqlBackupDir();
    const localDir = this.resolveLocalBackupDir(sqlDir);

    const timestamp = this.formatTimestampForFile();
    const prefix = backupType === 'SAFETY' ? 'Safety' : 'Backup';
    const bakFileName = `${prefix}_${timestamp}.bak`;
    const sqlBakPath = path.posix.join(sqlDir.replace(/\\/g, '/'), bakFileName);
    const localBakPath = path.join(localDir, bakFileName);

    try {
      await this.backupPrisma.$executeRawUnsafe(
        `BACKUP DATABASE [eMarketDB] TO DISK = N'${this.escapeSqlLiteral(sqlBakPath)}' WITH COPY_ONLY, INIT, CHECKSUM`,
      );

      let finalFileName = bakFileName;
      let finalSqlPath = sqlBakPath;
      let finalLocalPath = localBakPath;
      let fileFormat = '.bak';

      if (config.fileFormat === '.zip' && backupType !== 'SAFETY') {
        if (fs.existsSync(localBakPath)) {
          const zipFileName = `${prefix}_${timestamp}.zip`;
          const localZipPath = path.join(localDir, zipFileName);
          createSingleFileZip(localBakPath, localZipPath);
          fs.unlinkSync(localBakPath);

          finalFileName = zipFileName;
          finalSqlPath = path.posix.join(
            sqlDir.replace(/\\/g, '/'),
            zipFileName,
          );
          finalLocalPath = localZipPath;
          fileFormat = '.zip';
        }
      }

      let fileSize = 0n;
      let checksum = '';
      if (fs.existsSync(finalLocalPath)) {
        const stat = fs.statSync(finalLocalPath);
        fileSize = BigInt(stat.size);
        checksum = this.computeSha256(finalLocalPath);
      } else {
        checksum = createHash('sha256')
          .update(`${finalFileName}:${Date.now()}`)
          .digest('hex');
      }

      const backupFile = await this.backupPrisma.backupFile.create({
        data: {
          fileName: finalFileName,
          filePath: finalSqlPath,
          fileFormat,
          fileSize,
          checksum,
          backupType,
          status: 'Valid',
          createdBy: executedBy,
        },
      });

      const durationMs = Date.now() - startTime;
      await this.backupPrisma.backupLog.create({
        data: {
          backupId: backupFile.backupId,
          operationType: 'BACKUP',
          status: 'SUCCESS',
          durationMs,
          executedBy,
        },
      });

      if (backupType !== 'SAFETY') {
        await this.cleanupExpiredBackups(config.retentionDays, localDir);
      }

      return backupFile;
    } catch (error) {
      const durationMs = Date.now() - startTime;
      const errorMessage =
        error instanceof Error ? error.message : 'Lỗi sao lưu CSDL';
      this.logger.error(`Backup failed: ${errorMessage}`);

      await this.backupPrisma.backupLog.create({
        data: {
          operationType: 'BACKUP',
          status: 'FAILED',
          durationMs,
          errorCode: 'MS15',
          errorMessage: errorMessage.slice(0, 1000),
          executedBy,
        },
      });

      throw error;
    } finally {
      if (manageLock) {
        this.isBackupOrRestoreRunning = false;
      }
    }
  }

  private async cleanupExpiredBackups(
    retentionDays: number,
    localDir: string,
  ): Promise<void> {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - retentionDays);

    const expired = await this.backupPrisma.backupFile.findMany({
      where: {
        status: 'Valid',
        backupType: { in: ['DAILY', 'MANUAL'] },
        createdAt: { lt: cutoff },
      },
    });

    for (const file of expired) {
      const localPath = path.join(localDir, file.fileName);
      if (fs.existsSync(localPath)) {
        try {
          fs.unlinkSync(localPath);
        } catch (err) {
          this.logger.warn(
            `Could not unlink expired backup ${localPath}: ${String(err)}`,
          );
        }
      }
      await this.backupPrisma.backupFile.update({
        where: { backupId: file.backupId },
        data: { status: 'Deleted' },
      });
    }
  }

  private async verifySuperAdminPassword(
    user: AuthenticatedUser,
    password: string,
  ): Promise<void> {
    const attemptState = this.failedAttempts.get(user.userId);
    if (attemptState && attemptState.lockedUntil > Date.now()) {
      const remainingSec = Math.ceil(
        (attemptState.lockedUntil - Date.now()) / 1000,
      );
      throw new ForbiddenException({
        code: 'MS06',
        message: `Thao tác khôi phục tạm khóa do nhập sai mật khẩu 3 lần. Vui lòng thử lại sau ${remainingSec} giây.`,
      });
    }

    const account = await this.prisma.userAccount.findUnique({
      where: { userId: BigInt(user.userId) },
      select: { passwordHash: true },
    });

    const matched =
      account !== null && (await bcrypt.compare(password, account.passwordHash));

    if (!matched) {
      const nextCount = (attemptState?.count ?? 0) + 1;
      if (nextCount >= MAX_PASSWORD_FAILURES) {
        this.failedAttempts.set(user.userId, {
          count: 0,
          lockedUntil: Date.now() + LOCKOUT_DURATION_MS,
        });
        throw new ForbiddenException({
          code: 'MS06',
          message:
            'Nhập sai mật khẩu 3 lần liên tiếp. Chức năng khôi phục đã bị khóa tạm trong 5 phút.',
        });
      }

      this.failedAttempts.set(user.userId, {
        count: nextCount,
        lockedUntil: 0,
      });

      throw new UnauthorizedException({
        code: 'MS07',
        message: `Mật khẩu xác thực không chính xác (${nextCount}/${MAX_PASSWORD_FAILURES}).`,
      });
    }

    this.failedAttempts.delete(user.userId);
  }

  async restoreBackup(dto: RestoreBackupDto, user: AuthenticatedUser) {
    if (this.isBackupOrRestoreRunning) {
      throw new ConflictException({
        code: 'MS09',
        message: 'Đang có tiến trình sao lưu hoặc khôi phục khác đang chạy.',
      });
    }

    await this.verifySuperAdminPassword(user, dto.password);

    const backupId = this.parseBigIntId(dto.backupId, 'backupId');
    const targetFile = await this.backupPrisma.backupFile.findUnique({
      where: { backupId },
    });

    if (!targetFile || targetFile.status !== 'Valid') {
      throw new NotFoundException({
        code: 'MS03',
        message: 'Không tìm thấy bản sao lưu hợp lệ để khôi phục.',
      });
    }

    const config = await this.getConfig();
    const sqlDir = config.backupDirectory || this.getDefaultSqlBackupDir();
    const localDir = this.resolveLocalBackupDir(sqlDir);
    const localTargetPath = path.join(localDir, targetFile.fileName);

    if (fs.existsSync(localTargetPath)) {
      const currentChecksum = this.computeSha256(localTargetPath);
      if (currentChecksum !== targetFile.checksum) {
        await this.backupPrisma.backupFile.update({
          where: { backupId },
          data: { status: 'Corrupted' },
        });
        throw new BadRequestException({
          code: 'MS02',
          message:
            'Tệp sao lưu không khớp mã kiểm tra toàn vẹn SHA-256 (Corrupted).',
        });
      }
    }

    this.isBackupOrRestoreRunning = true;
    const startTime = Date.now();
    this.maintenanceState.enable(MESSAGE_CODES.MS14);
    this.eventEmitter.emit('system:maintenance', {
      active: true,
      reason: MESSAGE_CODES.MS14,
    });

    let safetyBackupFile: { filePath: string } | null = null;
    let extractedBakPath: string | null = null;

    try {
      safetyBackupFile = await this.runBackup('SAFETY', user.username);

      let sqlRestorePath = targetFile.filePath;
      if (targetFile.fileFormat === '.zip' && fs.existsSync(localTargetPath)) {
        extractedBakPath = extractFirstFileFromZip(localTargetPath, localDir);
        const extractedName = path.basename(extractedBakPath);
        sqlRestorePath = path.posix.join(
          sqlDir.replace(/\\/g, '/'),
          extractedName,
        );
      }

      const escapedPath = this.escapeSqlLiteral(sqlRestorePath);
      await this.backupPrisma.$executeRawUnsafe(
        `ALTER DATABASE [eMarketDB] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
         RESTORE DATABASE [eMarketDB] FROM DISK = N'${escapedPath}' WITH REPLACE;
         ALTER DATABASE [eMarketDB] SET MULTI_USER;`,
      );

      const durationMs = Date.now() - startTime;
      await this.backupPrisma.backupLog.create({
        data: {
          backupId: targetFile.backupId,
          operationType: 'RESTORE',
          status: 'SUCCESS',
          durationMs,
          executedBy: user.username,
        },
      });

      return {
        restoredFile: targetFile.fileName,
        safetyBackupPath: safetyBackupFile.filePath,
        durationMs,
      };
    } catch (error) {
      const durationMs = Date.now() - startTime;
      const errorMessage =
        error instanceof Error ? error.message : 'Lỗi khôi phục CSDL';
      this.logger.error(`Restore failed: ${errorMessage}`);

      if (safetyBackupFile) {
        try {
          const escapedSafety = this.escapeSqlLiteral(safetyBackupFile.filePath);
          await this.backupPrisma.$executeRawUnsafe(
            `ALTER DATABASE [eMarketDB] SET SINGLE_USER WITH ROLLBACK IMMEDIATE;
             RESTORE DATABASE [eMarketDB] FROM DISK = N'${escapedSafety}' WITH REPLACE;
             ALTER DATABASE [eMarketDB] SET MULTI_USER;`,
          );
        } catch (rollbackErr) {
          this.logger.error(
            `Safety rollback failed: ${String(rollbackErr)}`,
          );
        }
      }

      await this.backupPrisma.backupLog.create({
        data: {
          backupId: targetFile.backupId,
          operationType: 'RESTORE',
          status: 'FAILED',
          durationMs,
          errorCode: 'MS15',
          errorMessage: errorMessage.slice(0, 1000),
          executedBy: user.username,
        },
      });

      throw error;
    } finally {
      if (extractedBakPath && fs.existsSync(extractedBakPath)) {
        try {
          fs.unlinkSync(extractedBakPath);
        } catch {
          // ignore cleanup failure
        }
      }
      this.maintenanceState.disable();
      this.eventEmitter.emit('system:maintenance', {
        active: false,
        reason: null,
      });
      this.isBackupOrRestoreRunning = false;
    }
  }
}
