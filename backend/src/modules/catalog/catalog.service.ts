import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { RecordStatus } from '../../common/constants/enums';
import { MESSAGE_CODES } from '../../common/constants/message-codes';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import {
  AuditLogQueryDto,
  CatalogListQueryDto,
} from './dto/catalog-query.dto';
import { CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto';
import { CreateSupplierDto, UpdateSupplierDto } from './dto/supplier.dto';

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  private parseBigIntId(raw: string | number, field = 'id'): bigint {
    try {
      const value = BigInt(raw);
      if (value <= 0n) {
        throw new Error('non-positive');
      }
      return value;
    } catch {
      throw new BadRequestException({
        code: 'MS02',
        message: `${MESSAGE_CODES.MS02} (${field})`,
      });
    }
  }

  private toJsonString(value: unknown): string {
    return JSON.stringify(value, (_key, v) =>
      typeof v === 'bigint' ? v.toString() : v,
    );
  }

  private async writeAuditLog(
    tx: Prisma.TransactionClient,
    params: {
      actorUserId?: string;
      action: string;
      targetEntity: 'Category' | 'Product' | 'Supplier';
      targetId: string;
      oldValues?: unknown;
      newValues?: unknown;
      reason?: string;
    },
  ): Promise<void> {
    await tx.auditLog.create({
      data: {
        actorUserId: params.actorUserId
          ? this.parseBigIntId(params.actorUserId, 'actorUserId')
          : null,
        action: params.action,
        targetEntity: params.targetEntity,
        targetId: params.targetId,
        oldValues:
          params.oldValues !== undefined
            ? this.toJsonString(params.oldValues)
            : null,
        newValues:
          params.newValues !== undefined
            ? this.toJsonString(params.newValues)
            : null,
        reason: params.reason ?? null,
      },
    });
  }

  // ===========================================================================
  // CATEGORIES
  // ===========================================================================

  async listCategories(
    query: CatalogListQueryDto,
  ): Promise<PaginatedResult<unknown>> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const search = query.search?.trim();
    const where: Prisma.CategoryWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              { categoryCode: { contains: search } },
              { categoryName: { contains: search } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.category.findMany({
        where,
        orderBy: { categoryId: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          _count: { select: { products: true } },
        },
      }),
      this.prisma.category.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  async createCategory(
    dto: CreateCategoryDto,
    user: AuthenticatedUser,
  ): Promise<unknown> {
    const code = dto.categoryCode.trim().toUpperCase();
    const existing = await this.prisma.category.findUnique({
      where: { categoryCode: code },
    });
    if (existing) {
      throw new ConflictException({
        code: 'MS04',
        message: MESSAGE_CODES.MS04,
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.category.create({
        data: {
          categoryCode: code,
          categoryName: dto.categoryName.trim(),
          description: dto.description?.trim() || null,
          status: RecordStatus.ACTIVE,
        },
      });

      await this.writeAuditLog(tx, {
        actorUserId: user.userId,
        action: 'CREATE',
        targetEntity: 'Category',
        targetId: created.categoryId.toString(),
        newValues: created,
      });

      return created;
    });
  }

  async updateCategory(
    id: string,
    dto: UpdateCategoryDto,
    user: AuthenticatedUser,
  ): Promise<unknown> {
    const categoryId = this.parseBigIntId(id, 'categoryId');
    const existing = await this.prisma.category.findUnique({
      where: { categoryId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'MS03',
        message: MESSAGE_CODES.MS03,
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const result = await tx.category.updateMany({
        where: { categoryId, version: dto.version },
        data: {
          categoryName: dto.categoryName.trim(),
          description:
            dto.description !== undefined
              ? dto.description.trim() || null
              : existing.description,
          status: dto.status ?? existing.status,
          version: { increment: 1 },
        },
      });

      if (result.count === 0) {
        throw new ConflictException({
          code: 'MS09',
          message: MESSAGE_CODES.MS09,
        });
      }

      const updated = await tx.category.findUnique({ where: { categoryId } });
      await this.writeAuditLog(tx, {
        actorUserId: user.userId,
        action: 'UPDATE',
        targetEntity: 'Category',
        targetId: categoryId.toString(),
        oldValues: existing,
        newValues: updated,
      });

      return updated;
    });
  }

  async deleteCategory(id: string, user: AuthenticatedUser): Promise<void> {
    const categoryId = this.parseBigIntId(id, 'categoryId');
    const existing = await this.prisma.category.findUnique({
      where: { categoryId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'MS03',
        message: MESSAGE_CODES.MS03,
      });
    }

    const productCount = await this.prisma.product.count({
      where: { categoryId },
    });
    if (productCount > 0) {
      throw new ConflictException({
        code: 'MS10',
        message: MESSAGE_CODES.MS10,
      });
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.category.delete({ where: { categoryId } });
      await this.writeAuditLog(tx, {
        actorUserId: user.userId,
        action: 'DELETE',
        targetEntity: 'Category',
        targetId: categoryId.toString(),
        oldValues: existing,
      });
    });
  }

  // ===========================================================================
  // PRODUCTS
  // ===========================================================================

  async listProducts(
    query: CatalogListQueryDto,
  ): Promise<PaginatedResult<unknown>> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const search = query.search?.trim();

    const priceFilter: Prisma.DecimalFilter = {};
    if (query.minPrice !== undefined) {
      priceFilter.gte = query.minPrice;
    }
    if (query.maxPrice !== undefined) {
      priceFilter.lte = query.maxPrice;
    }

    const where: Prisma.ProductWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.categoryId
        ? { categoryId: this.parseBigIntId(query.categoryId, 'categoryId') }
        : {}),
      ...(Object.keys(priceFilter).length > 0 ? { listPrice: priceFilter } : {}),
      ...(search
        ? {
            OR: [
              { productCode: { contains: search } },
              { productName: { contains: search } },
              { barcode: { contains: search } },
              { category: { categoryName: { contains: search } } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        orderBy: { productId: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          category: {
            select: {
              categoryId: true,
              categoryCode: true,
              categoryName: true,
            },
          },
        },
      }),
      this.prisma.product.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  async getProductById(id: string): Promise<unknown> {
    const productId = this.parseBigIntId(id, 'productId');
    const product = await this.prisma.product.findUnique({
      where: { productId },
      include: {
        category: {
          select: {
            categoryId: true,
            categoryCode: true,
            categoryName: true,
          },
        },
      },
    });
    if (!product) {
      throw new NotFoundException({
        code: 'MS03',
        message: MESSAGE_CODES.MS03,
      });
    }
    return product;
  }

  async createProduct(
    dto: CreateProductDto,
    user: AuthenticatedUser,
  ): Promise<unknown> {
    const code = dto.productCode.trim().toUpperCase();
    const categoryId = this.parseBigIntId(dto.categoryId, 'categoryId');
    const barcode = dto.barcode?.trim() || null;

    const [existingCode, category, existingBarcode] = await Promise.all([
      this.prisma.product.findUnique({ where: { productCode: code } }),
      this.prisma.category.findUnique({ where: { categoryId } }),
      barcode
        ? this.prisma.product.findFirst({ where: { barcode } })
        : Promise.resolve(null),
    ]);

    if (existingCode || existingBarcode) {
      throw new ConflictException({
        code: 'MS04',
        message: MESSAGE_CODES.MS04,
      });
    }

    if (!category) {
      throw new NotFoundException({
        code: 'MS03',
        message: 'Không tìm thấy ngành hàng được chọn.',
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          productCode: code,
          categoryId,
          productName: dto.productName.trim(),
          unit: dto.unit.trim(),
          listPrice: dto.listPrice,
          memberPrice: dto.memberPrice ?? null,
          bulkPrice: dto.bulkPrice ?? null,
          minBulkQuantity: dto.minBulkQuantity ?? 0,
          vatRate: dto.vatRate ?? 0,
          isWeighted: dto.isWeighted ?? false,
          barcode,
          origin: dto.origin?.trim() || null,
          shelfLocation: dto.shelfLocation?.trim() || null,
          description: dto.description?.trim() || null,
          imageUrl: dto.imageUrl?.trim() || null,
          status: RecordStatus.ACTIVE,
        },
        include: {
          category: {
            select: {
              categoryId: true,
              categoryCode: true,
              categoryName: true,
            },
          },
        },
      });

      await this.writeAuditLog(tx, {
        actorUserId: user.userId,
        action: 'CREATE',
        targetEntity: 'Product',
        targetId: created.productId.toString(),
        newValues: created,
      });

      return created;
    });
  }

  async updateProduct(
    id: string,
    dto: UpdateProductDto,
    user: AuthenticatedUser,
  ): Promise<unknown> {
    const productId = this.parseBigIntId(id, 'productId');
    const categoryId = this.parseBigIntId(dto.categoryId, 'categoryId');
    const barcode = dto.barcode !== undefined ? dto.barcode?.trim() || null : undefined;

    const existing = await this.prisma.product.findUnique({
      where: { productId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'MS03',
        message: MESSAGE_CODES.MS03,
      });
    }

    const category = await this.prisma.category.findUnique({
      where: { categoryId },
    });
    if (!category) {
      throw new NotFoundException({
        code: 'MS03',
        message: 'Không tìm thấy ngành hàng được chọn.',
      });
    }

    if (barcode) {
      const duplicateBarcode = await this.prisma.product.findFirst({
        where: {
          barcode,
          productId: { not: productId },
        },
      });
      if (duplicateBarcode) {
        throw new ConflictException({
          code: 'MS04',
          message: MESSAGE_CODES.MS04,
        });
      }
    }

    return this.prisma.$transaction(async (tx) => {
      const result = await tx.product.updateMany({
        where: { productId, version: dto.version },
        data: {
          categoryId,
          productName: dto.productName.trim(),
          unit: dto.unit.trim(),
          listPrice: dto.listPrice,
          memberPrice:
            dto.memberPrice !== undefined
              ? dto.memberPrice
              : existing.memberPrice,
          bulkPrice:
            dto.bulkPrice !== undefined ? dto.bulkPrice : existing.bulkPrice,
          minBulkQuantity:
            dto.minBulkQuantity ?? Number(existing.minBulkQuantity),
          vatRate: dto.vatRate ?? Number(existing.vatRate),
          isWeighted: dto.isWeighted ?? existing.isWeighted,
          barcode: barcode !== undefined ? barcode : existing.barcode,
          origin:
            dto.origin !== undefined
              ? dto.origin?.trim() || null
              : existing.origin,
          shelfLocation:
            dto.shelfLocation !== undefined
              ? dto.shelfLocation?.trim() || null
              : existing.shelfLocation,
          description:
            dto.description !== undefined
              ? dto.description?.trim() || null
              : existing.description,
          imageUrl:
            dto.imageUrl !== undefined
              ? dto.imageUrl?.trim() || null
              : existing.imageUrl,
          status: dto.status ?? existing.status,
          version: { increment: 1 },
        },
      });

      if (result.count === 0) {
        throw new ConflictException({
          code: 'MS09',
          message: MESSAGE_CODES.MS09,
        });
      }

      const updated = await tx.product.findUnique({
        where: { productId },
        include: {
          category: {
            select: {
              categoryId: true,
              categoryCode: true,
              categoryName: true,
            },
          },
        },
      });

      await this.writeAuditLog(tx, {
        actorUserId: user.userId,
        action: 'UPDATE',
        targetEntity: 'Product',
        targetId: productId.toString(),
        oldValues: existing,
        newValues: updated,
      });

      return updated;
    });
  }

  async deactivateProduct(
    id: string,
    user: AuthenticatedUser,
  ): Promise<unknown> {
    const productId = this.parseBigIntId(id, 'productId');
    const existing = await this.prisma.product.findUnique({
      where: { productId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'MS03',
        message: MESSAGE_CODES.MS03,
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.product.update({
        where: { productId },
        data: {
          status: RecordStatus.INACTIVE,
          version: { increment: 1 },
        },
      });

      await this.writeAuditLog(tx, {
        actorUserId: user.userId,
        action: 'DEACTIVATE',
        targetEntity: 'Product',
        targetId: productId.toString(),
        oldValues: { status: existing.status },
        newValues: { status: updated.status },
      });

      return updated;
    });
  }

  async deleteProduct(id: string, user: AuthenticatedUser): Promise<void> {
    const productId = this.parseBigIntId(id, 'productId');
    const existing = await this.prisma.product.findUnique({
      where: { productId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'MS03',
        message: MESSAGE_CODES.MS03,
      });
    }

    const [
      orderCount,
      receiptCount,
      issueCount,
      transferCount,
      replenishCount,
      positiveStockCount,
      positiveBatchCount,
    ] = await Promise.all([
      this.prisma.orderItem.count({ where: { productId } }),
      this.prisma.goodsReceiptItem.count({ where: { productId } }),
      this.prisma.goodsIssueItem.count({ where: { productId } }),
      this.prisma.stockTransferItem.count({ where: { productId } }),
      this.prisma.storeReplenishmentItem.count({ where: { productId } }),
      this.prisma.inventoryBalance.count({
        where: { productId, quantityOnHand: { gt: 0 } },
      }),
      this.prisma.productBatch.count({
        where: { productId, qtyRemaining: { gt: 0 } },
      }),
    ]);

    if (
      orderCount > 0 ||
      receiptCount > 0 ||
      issueCount > 0 ||
      transferCount > 0 ||
      replenishCount > 0 ||
      positiveStockCount > 0 ||
      positiveBatchCount > 0
    ) {
      throw new ConflictException({
        code: 'MS10',
        message: MESSAGE_CODES.MS10,
      });
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.inventoryBalance.deleteMany({ where: { productId } });
      await tx.inventoryPolicy.deleteMany({ where: { productId } });
      await tx.productBarcode.deleteMany({ where: { productId } });
      await tx.product.delete({ where: { productId } });

      await this.writeAuditLog(tx, {
        actorUserId: user.userId,
        action: 'DELETE',
        targetEntity: 'Product',
        targetId: productId.toString(),
        oldValues: existing,
      });
    });
  }

  // ===========================================================================
  // SUPPLIERS
  // ===========================================================================

  async listSuppliers(
    query: CatalogListQueryDto,
  ): Promise<PaginatedResult<unknown>> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const search = query.search?.trim();

    const where: Prisma.SupplierWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(search
        ? {
            OR: [
              { supplierCode: { contains: search } },
              { name: { contains: search } },
              { phone: { contains: search } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.supplier.findMany({
        where,
        orderBy: { supplierId: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      this.prisma.supplier.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }

  async createSupplier(
    dto: CreateSupplierDto,
    user: AuthenticatedUser,
  ): Promise<unknown> {
    const code = dto.supplierCode.trim().toUpperCase();
    const existing = await this.prisma.supplier.findUnique({
      where: { supplierCode: code },
    });
    if (existing) {
      throw new ConflictException({
        code: 'MS04',
        message: MESSAGE_CODES.MS04,
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const created = await tx.supplier.create({
        data: {
          supplierCode: code,
          name: dto.name.trim(),
          phone: dto.phone?.trim() || null,
          email: dto.email?.trim() || null,
          address: dto.address?.trim() || null,
          status: RecordStatus.ACTIVE,
        },
      });

      await this.writeAuditLog(tx, {
        actorUserId: user.userId,
        action: 'CREATE',
        targetEntity: 'Supplier',
        targetId: created.supplierId.toString(),
        newValues: created,
      });

      return created;
    });
  }

  async updateSupplier(
    id: string,
    dto: UpdateSupplierDto,
    user: AuthenticatedUser,
  ): Promise<unknown> {
    const supplierId = this.parseBigIntId(id, 'supplierId');
    const existing = await this.prisma.supplier.findUnique({
      where: { supplierId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'MS03',
        message: MESSAGE_CODES.MS03,
      });
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.supplier.update({
        where: { supplierId },
        data: {
          name: dto.name.trim(),
          phone:
            dto.phone !== undefined ? dto.phone.trim() || null : existing.phone,
          email:
            dto.email !== undefined ? dto.email.trim() || null : existing.email,
          address:
            dto.address !== undefined
              ? dto.address.trim() || null
              : existing.address,
          status: dto.status ?? existing.status,
        },
      });

      await this.writeAuditLog(tx, {
        actorUserId: user.userId,
        action: 'UPDATE',
        targetEntity: 'Supplier',
        targetId: supplierId.toString(),
        oldValues: existing,
        newValues: updated,
      });

      return updated;
    });
  }

  async deleteSupplier(id: string, user: AuthenticatedUser): Promise<void> {
    const supplierId = this.parseBigIntId(id, 'supplierId');
    const existing = await this.prisma.supplier.findUnique({
      where: { supplierId },
    });
    if (!existing) {
      throw new NotFoundException({
        code: 'MS03',
        message: MESSAGE_CODES.MS03,
      });
    }

    const [receiptCount, warehouseSupplierCount] = await Promise.all([
      this.prisma.goodsReceipt.count({ where: { supplierId } }),
      this.prisma.warehouseSupplier.count({ where: { supplierId } }),
    ]);

    if (receiptCount > 0 || warehouseSupplierCount > 0) {
      throw new ConflictException({
        code: 'MS10',
        message: MESSAGE_CODES.MS10,
      });
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.supplier.delete({ where: { supplierId } });
      await this.writeAuditLog(tx, {
        actorUserId: user.userId,
        action: 'DELETE',
        targetEntity: 'Supplier',
        targetId: supplierId.toString(),
        oldValues: existing,
      });
    });
  }

  // ===========================================================================
  // BULK DELETE
  // ===========================================================================

  async bulkDelete(
    type: string,
    ids: string[],
    user: AuthenticatedUser,
  ): Promise<{
    deletedCount: number;
    failCount: number;
    failedItems: { id: string; message: string }[];
  }> {
    if (
      type !== 'products' &&
      type !== 'categories' &&
      type !== 'suppliers'
    ) {
      throw new BadRequestException({
        code: 'MS02',
        message: 'Loại danh mục không hợp lệ (products | categories | suppliers).',
      });
    }

    let deletedCount = 0;
    const failedItems: { id: string; message: string }[] = [];

    for (const id of ids) {
      try {
        if (type === 'products') {
          await this.deleteProduct(id, user);
        } else if (type === 'categories') {
          await this.deleteCategory(id, user);
        } else {
          await this.deleteSupplier(id, user);
        }
        deletedCount += 1;
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Không thể xóa bản ghi.';
        failedItems.push({ id, message });
      }
    }

    return {
      deletedCount,
      failCount: failedItems.length,
      failedItems,
    };
  }

  // ===========================================================================
  // AUDIT LOGS (READ-ONLY)
  // ===========================================================================

  async listAuditLogs(
    query: AuditLogQueryDto,
  ): Promise<PaginatedResult<unknown>> {
    const page = query.page ?? 1;
    const pageSize = query.pageSize ?? 20;
    const search = query.search?.trim();

    const where: Prisma.AuditLogWhereInput = {
      ...(query.targetEntity ? { targetEntity: query.targetEntity } : {}),
      ...(query.action ? { action: query.action } : {}),
      ...(search
        ? {
            OR: [
              { targetId: { contains: search } },
              { reason: { contains: search } },
              { actor: { username: { contains: search } } },
              { actor: { fullName: { contains: search } } },
            ],
          }
        : {}),
    };

    const [items, total] = await Promise.all([
      this.prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * pageSize,
        take: pageSize,
        include: {
          actor: {
            select: {
              userId: true,
              username: true,
              fullName: true,
              role: true,
            },
          },
        },
      }),
      this.prisma.auditLog.count({ where }),
    ]);

    return { items, total, page, pageSize };
  }
}
