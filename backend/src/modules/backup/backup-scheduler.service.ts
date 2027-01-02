import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { BackupService } from './backup.service';

@Injectable()
export class BackupSchedulerService {
  private readonly logger = new Logger(BackupSchedulerService.name);
  private lastRunDate: string | null = null;

  constructor(private readonly backupService: BackupService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleDailyBackupTick(): Promise<void> {
    try {
      const config = await this.backupService.getConfig();
      if (!config.isEnabled) {
        return;
      }

      const now = new Date();
      const currentHHmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      const todayKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

      if (currentHHmm === config.scheduledTime && this.lastRunDate !== todayKey) {
        this.lastRunDate = todayKey;
        this.logger.log(`Triggering scheduled Daily Backup at ${currentHHmm}`);
        await this.backupService.runBackup('DAILY', 'Scheduler');
      }
    } catch (error) {
      this.logger.error(
        `Scheduled Daily Backup error: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }
}
