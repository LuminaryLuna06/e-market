import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { Type } from 'class-transformer';
import { RecordStatus } from '../../../common/constants/enums';

export class CreateProductDto {
  @ApiProperty({ example: 'SP0012', maxLength: 50 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  productCode!: string;

  @ApiProperty({ example: '1' })
  @IsNotEmpty()
  categoryId!: string | number;

  @ApiProperty({ example: 'Sữa tươi tiệt trùng Vinamilk 1L', maxLength: 200 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  productName!: string;

  @ApiProperty({ example: 'Hộp', maxLength: 50 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  unit!: string;

  @ApiProperty({ example: 34000 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  listPrice!: number;

  @ApiPropertyOptional({ example: 31500 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  memberPrice?: number | null;

  @ApiPropertyOptional({ example: 29500 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  bulkPrice?: number | null;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minBulkQuantity?: number;

  @ApiPropertyOptional({ example: 8 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  vatRate?: number;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  isWeighted?: boolean;

  @ApiPropertyOptional({ example: '8934673123456', maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  barcode?: string | null;

  @ApiPropertyOptional({ example: 'Việt Nam', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  origin?: string | null;

  @ApiPropertyOptional({ example: 'Kệ A2', maxLength: 50 })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  shelfLocation?: string | null;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  imageUrl?: string | null;
}

export class UpdateProductDto {
  @ApiProperty({ example: '1' })
  @IsNotEmpty()
  categoryId!: string | number;

  @ApiProperty({ example: 'Sữa tươi tiệt trùng Vinamilk 1L', maxLength: 200 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(200)
  productName!: string;

  @ApiProperty({ example: 'Hộp', maxLength: 50 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  unit!: string;

  @ApiProperty({ example: 34000 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  listPrice!: number;

  @ApiPropertyOptional({ example: 31500 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  memberPrice?: number | null;

  @ApiPropertyOptional({ example: 29500 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  bulkPrice?: number | null;

  @ApiPropertyOptional({ example: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  minBulkQuantity?: number;

  @ApiPropertyOptional({ example: 8 })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  vatRate?: number;

  @ApiPropertyOptional({ example: false })
  @IsOptional()
  @IsBoolean()
  isWeighted?: boolean;

  @ApiPropertyOptional({ example: '8934673123456', maxLength: 64 })
  @IsOptional()
  @IsString()
  @MaxLength(64)
  barcode?: string | null;

  @ApiPropertyOptional({ example: 'Việt Nam', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  origin?: string | null;

  @ApiPropertyOptional({ example: 'Kệ A2', maxLength: 50 })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  shelfLocation?: string | null;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string | null;

  @ApiPropertyOptional({ maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  imageUrl?: string | null;

  @ApiPropertyOptional({ enum: [RecordStatus.ACTIVE, RecordStatus.INACTIVE] })
  @IsOptional()
  @IsIn([RecordStatus.ACTIVE, RecordStatus.INACTIVE])
  status?: string;

  @ApiProperty({ example: 1, description: 'Optimistic lock version' })
  @IsInt()
  @Min(1)
  version!: number;
}
