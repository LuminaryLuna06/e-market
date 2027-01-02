import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';
import { RecordStatus } from '../../../common/constants/enums';

export class CreateCategoryDto {
  @ApiProperty({ example: 'NH01', maxLength: 50 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  categoryCode!: string;

  @ApiProperty({ example: 'Sữa & Đồ uống', maxLength: 150 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  categoryName!: string;

  @ApiPropertyOptional({ example: 'Các loại sữa tươi, nước giải khát' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;
}

export class UpdateCategoryDto {
  @ApiProperty({ example: 'Sữa & Đồ uống dinh dưỡng', maxLength: 150 })
  @IsString()
  @IsNotEmpty()
  @MaxLength(150)
  categoryName!: string;

  @ApiPropertyOptional({ example: 'Cập nhật mô tả ngành hàng' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @ApiPropertyOptional({ enum: [RecordStatus.ACTIVE, RecordStatus.INACTIVE] })
  @IsOptional()
  @IsIn([RecordStatus.ACTIVE, RecordStatus.INACTIVE])
  status?: string;

  @ApiProperty({ example: 1, description: 'Optimistic lock version' })
  @IsInt()
  @Min(1)
  version!: number;
}
