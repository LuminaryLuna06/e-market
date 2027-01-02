import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';
import { RecordStatus } from '../../../common/constants/enums';

export class CreateSupplierDto {
  @ApiProperty({ example: 'NCC01', maxLength: 50 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  supplierCode!: string;

  @ApiProperty({ example: 'Công ty CP Sữa Vinamilk', maxLength: 200 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name!: string;

  @ApiPropertyOptional({ example: '02854155555', maxLength: 20 })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiPropertyOptional({ example: 'b2b@vinamilk.com.vn', maxLength: 150 })
  @IsOptional()
  @IsEmail()
  @MaxLength(150)
  email?: string;

  @ApiPropertyOptional({ example: 'Số 10 Tân Trào, Q.7, TP.HCM', maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  address?: string;
}

export class UpdateSupplierDto {
  @ApiProperty({ example: 'Công ty CP Sữa Vinamilk', maxLength: 200 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  name!: string;

  @ApiPropertyOptional({ example: '02854155555', maxLength: 20 })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  phone?: string;

  @ApiPropertyOptional({ example: 'b2b@vinamilk.com.vn', maxLength: 150 })
  @IsOptional()
  @IsEmail()
  @MaxLength(150)
  email?: string;

  @ApiPropertyOptional({ example: 'Số 10 Tân Trào, Q.7, TP.HCM', maxLength: 300 })
  @IsOptional()
  @IsString()
  @MaxLength(300)
  address?: string;

  @ApiPropertyOptional({ enum: [RecordStatus.ACTIVE, RecordStatus.INACTIVE] })
  @IsOptional()
  @IsIn([RecordStatus.ACTIVE, RecordStatus.INACTIVE])
  status?: string;
}
