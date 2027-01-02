import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class UpdateBackupConfigDto {
  @ApiProperty({ example: '02:00', description: 'Giờ chạy hằng ngày (HH:mm)' })
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/, {
    message: 'scheduledTime phải theo định dạng HH:mm (00:00 - 23:59).',
  })
  scheduledTime!: string;

  @ApiProperty({ enum: ['.bak', '.zip'], example: '.bak' })
  @IsIn(['.bak', '.zip'])
  fileFormat!: '.bak' | '.zip';

  @ApiProperty({ example: 30, minimum: 1, maximum: 365 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(365)
  retentionDays!: number;

  @ApiProperty({ example: true })
  @IsBoolean()
  isEnabled!: boolean;

  @ApiPropertyOptional({ example: '/var/opt/mssql/backups' })
  @IsOptional()
  @IsString()
  backupDirectory?: string;
}

export class RestoreBackupDto {
  @ApiProperty({ example: '1', description: 'ID bản sao lưu hợp lệ' })
  @IsNotEmpty()
  backupId!: string | number;

  @ApiProperty({ description: 'Mật khẩu xác thực của SuperAdmin' })
  @IsString()
  @IsNotEmpty()
  password!: string;
}

export class BackupFileQueryDto {
  @ApiPropertyOptional({ default: 'Valid' })
  @IsOptional()
  @IsString()
  status?: string = 'Valid';

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number = 20;
}

export class BackupLogQueryDto {
  @ApiPropertyOptional({ enum: ['BACKUP', 'RESTORE'] })
  @IsOptional()
  @IsIn(['BACKUP', 'RESTORE'])
  operationType?: 'BACKUP' | 'RESTORE';

  @ApiPropertyOptional({ enum: ['SUCCESS', 'FAILED'] })
  @IsOptional()
  @IsIn(['SUCCESS', 'FAILED'])
  status?: 'SUCCESS' | 'FAILED';

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  fromDate?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  toDate?: string;

  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ default: 20 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  pageSize?: number = 20;
}
