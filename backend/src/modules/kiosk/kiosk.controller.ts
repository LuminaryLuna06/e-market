import {
  Controller,
  Get,
  NotFoundException,
  Param,
  Query,
} from '@nestjs/common';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { RecordStatus } from '../../common/constants/enums';
import { MESSAGE_CODES } from '../../common/constants/message-codes';
import { Public } from '../../common/decorators/public.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { KioskProductDTO, KioskStoreDTO } from './dto/kiosk-product.dto';

interface ProductKioskRow {
  productId: bigint;
  productCode: string;
  productName: string;
  unit: string;
  listPrice: { toNumber: () => number };
  memberPrice: { toNumber: () => number } | null;
  bulkPrice: { toNumber: () => number } | null;
  minBulkQuantity: { toNumber: () => number };
  origin: string | null;
  shelfLocation: string | null;
  description: string | null;
  imageUrl: string | null;
}

@ApiTags('Kiosk (Public Read-Only)')
@Public()
@Throttle({ default: { limit: 30, ttl: 60000 } })
@Controller('kiosk')
export class KioskController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('stores')
  @ApiOperation({ summary: 'Danh sách chi nhánh đang hoạt động cho Kiosk' })
  async getStores(): Promise<{
    success: boolean;
    code: string;
    message: string;
    data: KioskStoreDTO[];
  }> {
    const stores = await this.prisma.store.findMany({
      where: { status: RecordStatus.ACTIVE },
      select: {
        storeId: true,
        storeCode: true,
        name: true,
        address: true,
        phone: true,
      },
      orderBy: { storeId: 'asc' },
    });

    const data: KioskStoreDTO[] = stores.map((store) => ({
      storeId: store.storeId.toString(),
      storeCode: store.storeCode,
      name: store.name,
      address: store.address,
      phone: store.phone,
    }));

    return {
      success: true,
      code: 'MS01',
      message: MESSAGE_CODES.MS01,
      data,
    };
  }

  @Get('products')
  @ApiOperation({
    summary: 'Tìm kiếm sản phẩm theo tên/SKU/barcode (ẩn giá vốn và tồn kho)',
  })
  @ApiQuery({ name: 'q', required: false, description: 'Từ khóa tên/mã/barcode' })
  @ApiQuery({
    name: 'storeId',
    required: false,
    description: 'ID chi nhánh để lấy HSD gần nhất theo FEFO',
  })
  async searchProducts(
    @Query('q') query?: string,
    @Query('storeId') storeId?: string,
  ): Promise<{
    success: boolean;
    code: string;
    message: string;
    data: KioskProductDTO[];
  }> {
    const keyword = query?.trim();
    const warehouseId = await this.resolveWarehouseId(storeId);

    const products = await this.prisma.product.findMany({
      where: {
        status: RecordStatus.ACTIVE,
        ...(keyword
          ? {
              OR: [
                { productName: { contains: keyword } },
                { productCode: { contains: keyword } },
                { barcode: { contains: keyword } },
              ],
            }
          : {}),
      },
      select: {
        productId: true,
        productCode: true,
        productName: true,
        unit: true,
        listPrice: true,
        memberPrice: true,
        bulkPrice: true,
        minBulkQuantity: true,
        origin: true,
        shelfLocation: true,
        description: true,
        imageUrl: true,
      },
      take: 30,
      orderBy: { productName: 'asc' },
    });

    const expiryMap = await this.getNearestExpiryMap(
      products.map((item) => item.productId),
      warehouseId,
    );

    const data: KioskProductDTO[] = products.map((product) =>
      this.toKioskDto(product, expiryMap.get(product.productId.toString()) ?? null),
    );

    return {
      success: true,
      code: 'MS01',
      message: MESSAGE_CODES.MS01,
      data,
    };
  }

  @Get('products/:code')
  @ApiOperation({
    summary:
      'Chi tiết sản phẩm theo mã SKU hoặc barcode kèm HSD lô gần nhất (FEFO)',
  })
  @ApiQuery({
    name: 'storeId',
    required: false,
    description: 'ID chi nhánh để lấy HSD gần nhất theo FEFO',
  })
  async getProductByCode(
    @Param('code') code: string,
    @Query('storeId') storeId?: string,
  ): Promise<{
    success: boolean;
    code: string;
    message: string;
    data: KioskProductDTO;
  }> {
    const normalizedCode = code.trim();
    const warehouseId = await this.resolveWarehouseId(storeId);

    const product = await this.prisma.product.findFirst({
      where: {
        status: RecordStatus.ACTIVE,
        OR: [{ productCode: normalizedCode }, { barcode: normalizedCode }],
      },
      select: {
        productId: true,
        productCode: true,
        productName: true,
        unit: true,
        listPrice: true,
        memberPrice: true,
        bulkPrice: true,
        minBulkQuantity: true,
        origin: true,
        shelfLocation: true,
        description: true,
        imageUrl: true,
      },
    });

    if (!product) {
      throw new NotFoundException({
        code: 'MS03',
        message: MESSAGE_CODES.MS03,
      });
    }

    const expiryMap = await this.getNearestExpiryMap(
      [product.productId],
      warehouseId,
    );

    return {
      success: true,
      code: 'MS01',
      message: MESSAGE_CODES.MS01,
      data: this.toKioskDto(
        product,
        expiryMap.get(product.productId.toString()) ?? null,
      ),
    };
  }

  private async resolveWarehouseId(storeId?: string): Promise<bigint | null> {
    if (!storeId) {
      return null;
    }

    let parsedStoreId: bigint;
    try {
      parsedStoreId = BigInt(storeId);
    } catch {
      return null;
    }

    const store = await this.prisma.store.findUnique({
      where: { storeId: parsedStoreId },
      select: { warehouseId: true },
    });

    return store?.warehouseId ?? null;
  }

  private async getNearestExpiryMap(
    productIds: bigint[],
    warehouseId: bigint | null,
  ): Promise<Map<string, string>> {
    const expiryMap = new Map<string, string>();
    if (productIds.length === 0) {
      return expiryMap;
    }

    const batches = await this.prisma.productBatch.findMany({
      where: {
        productId: { in: productIds },
        qtyRemaining: { gt: 0 },
        ...(warehouseId !== null ? { warehouseId } : {}),
      },
      select: {
        productId: true,
        expiryDate: true,
      },
      orderBy: [{ expiryDate: 'asc' }, { batchId: 'asc' }],
    });

    for (const batch of batches) {
      const key = batch.productId.toString();
      if (!expiryMap.has(key)) {
        expiryMap.set(key, batch.expiryDate.toISOString().slice(0, 10));
      }
    }

    return expiryMap;
  }

  private toKioskDto(
    product: ProductKioskRow,
    nearestExpiryDate: string | null,
  ): KioskProductDTO {
    return {
      productCode: product.productCode,
      productName: product.productName,
      unit: product.unit,
      listPrice: Number(product.listPrice.toNumber()),
      memberPrice:
        product.memberPrice !== null
          ? Number(product.memberPrice.toNumber())
          : null,
      bulkPrice:
        product.bulkPrice !== null
          ? Number(product.bulkPrice.toNumber())
          : null,
      minBulkQuantity: Number(product.minBulkQuantity.toNumber()),
      nearestExpiryDate,
      origin: product.origin,
      shelfLocation: product.shelfLocation,
      description: product.description,
      imageUrl: product.imageUrl,
    };
  }
}
