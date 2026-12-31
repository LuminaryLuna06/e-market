import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class VerifyPinDto {
  @ApiProperty({
    example: '123456',
    description: 'Mã PIN xác nhận của Quản lý ca (StoreManager/SuperAdmin)',
  })
  @IsString()
  @IsNotEmpty({ message: 'Mã PIN không được để trống.' })
  pin: string;

  @ApiPropertyOptional({
    example: 'manager1',
    description: 'Tên đăng nhập Quản lý ca (tùy chọn)',
  })
  @IsOptional()
  @IsString()
  managerUsername?: string;
}
