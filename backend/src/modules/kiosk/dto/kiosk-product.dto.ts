import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

/**
 * DTO công khai dành riêng cho trạm Kiosk (/api/v1/kiosk/*).
 * TUYỆT ĐỐI KHÔNG chứa unit_cost, quantity_on_hand, qty_remaining hay thông tin nội bộ kho.
 */
export class KioskProductDTO {
  @ApiProperty({ example: 'SP001' })
  productCode: string;

  @ApiProperty({ example: 'Sữa tươi tiệt trùng Vinamilk 1L' })
  productName: string;

  @ApiProperty({ example: 'Hộp' })
  unit: string;

  @ApiProperty({ example: 36000 })
  listPrice: number;

  @ApiPropertyOptional({ example: 34000, nullable: true })
  memberPrice: number | null;

  @ApiPropertyOptional({ example: 32000, nullable: true })
  bulkPrice: number | null;

  @ApiProperty({ example: 6 })
  minBulkQuantity: number;

  @ApiPropertyOptional({
    example: '2027-02-15',
    nullable: true,
    description: 'Hạn sử dụng lô còn hàng gần nhất theo nguyên tắc FEFO',
  })
  nearestExpiryDate: string | null;

  @ApiPropertyOptional({ example: 'Việt Nam', nullable: true })
  origin: string | null;

  @ApiPropertyOptional({ example: 'A2-K3', nullable: true })
  shelfLocation: string | null;

  @ApiPropertyOptional({ nullable: true })
  description: string | null;

  @ApiPropertyOptional({ nullable: true })
  imageUrl: string | null;
}

export class KioskStoreDTO {
  @ApiProperty({ example: '1' })
  storeId: string;

  @ApiProperty({ example: 'ST01' })
  storeCode: string;

  @ApiProperty({ example: 'eMarket Hoàn Kiếm' })
  name: string;

  @ApiPropertyOptional({ nullable: true })
  address: string | null;

  @ApiPropertyOptional({ nullable: true })
  phone: string | null;
}
