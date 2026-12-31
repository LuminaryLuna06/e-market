import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaClient as BackupPrismaClient } from '@prisma/backup-client';

@Injectable()
export class BackupPrismaService
  extends BackupPrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(BackupPrismaService.name);

  async onModuleInit(): Promise<void> {
    await this.$connect();
    this.logger.log('Connected to eMarketBackupDB');
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
    this.logger.log('Disconnected from eMarketBackupDB');
  }
}
