import { Body, Controller, Get, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { UserRole } from '../../common/constants/enums';
import { MESSAGE_CODES } from '../../common/constants/message-codes';
import {
  AuthenticatedUser,
  CurrentUser,
} from '../../common/decorators/current-user.decorator';
import { Roles } from '../../common/decorators/roles.decorator';
import { BackupService } from './backup.service';
import {
  BackupFileQueryDto,
  BackupLogQueryDto,
  RestoreBackupDto,
  UpdateBackupConfigDto,
} from './dto/backup.dto';

@ApiTags('Backup (EPIC-03)')
@ApiBearerAuth()
@Roles(UserRole.SUPER_ADMIN)
@Controller('backup')
export class BackupController {
  constructor(private readonly backupService: BackupService) {}

  @Get('config')
  @ApiOperation({ summary: 'Lấy cấu hình lịch Daily Backup' })
  async getConfig() {
    const data = await this.backupService.getConfig();
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data };
  }

  @Put('config')
  @ApiOperation({ summary: 'Cập nhật cấu hình lịch Daily Backup' })
  async updateConfig(
    @Body() dto: UpdateBackupConfigDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const data = await this.backupService.updateConfig(dto, user);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data };
  }

  @Post('run')
  @ApiOperation({
    summary: 'Chạy sao lưu thủ công ngay lập tức (BACKUP DATABASE + SHA-256)',
  })
  async runManualBackup(@CurrentUser() user: AuthenticatedUser) {
    const data = await this.backupService.runBackup('MANUAL', user.username);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data };
  }

  @Get('files')
  @ApiOperation({ summary: 'Danh sách bản sao lưu hợp lệ (Valid)' })
  async listFiles(@Query() query: BackupFileQueryDto) {
    const data = await this.backupService.listBackupFiles(query);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data };
  }

  @Get('logs')
  @ApiOperation({
    summary: 'Nhật ký sao lưu & khôi phục (chỉ đọc, 20 dòng/trang)',
  })
  async listLogs(@Query() query: BackupLogQueryDto) {
    const data = await this.backupService.listBackupLogs(query);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data };
  }

  @Post('restore')
  @ApiOperation({
    summary:
      'Khôi phục dữ liệu an toàn (xác thực mật khẩu SuperAdmin, bật chế độ bảo trì, backup an toàn trước khi RESTORE)',
  })
  async restore(
    @Body() dto: RestoreBackupDto,
    @CurrentUser() user: AuthenticatedUser,
  ) {
    const data = await this.backupService.restoreBackup(dto, user);
    return { success: true, code: 'MS01', message: MESSAGE_CODES.MS01, data };
  }
}
