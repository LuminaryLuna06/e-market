import { ConflictException, NotFoundException } from '@nestjs/common';
import { AuthenticatedUser } from '../../common/decorators/current-user.decorator';
import { PrismaService } from '../../prisma/prisma.service';
import { CatalogService } from './catalog.service';

describe('CatalogService', () => {
  let service: CatalogService;
  let mockPrisma: any;
  const mockUser: AuthenticatedUser = {
    userId: '1',
    userCode: 'NV-001',
    username: 'superadmin',
    fullName: 'Super Admin',
    role: 'SuperAdmin',
    storeId: null,
    warehouseId: null,
  };

  beforeEach(() => {
    mockPrisma = {
      category: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        updateMany: jest.fn(),
        delete: jest.fn(),
      },
      product: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        updateMany: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      supplier: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      orderItem: { count: jest.fn().mockResolvedValue(0) },
      goodsReceiptItem: { count: jest.fn().mockResolvedValue(0) },
      goodsIssueItem: { count: jest.fn().mockResolvedValue(0) },
      stockTransferItem: { count: jest.fn().mockResolvedValue(0) },
      storeReplenishmentItem: { count: jest.fn().mockResolvedValue(0) },
      inventoryBalance: {
        count: jest.fn().mockResolvedValue(0),
        deleteMany: jest.fn(),
      },
      inventoryPolicy: { deleteMany: jest.fn() },
      productBarcode: { deleteMany: jest.fn() },
      productBatch: { count: jest.fn().mockResolvedValue(0) },
      goodsReceipt: { count: jest.fn().mockResolvedValue(0) },
      warehouseSupplier: { count: jest.fn().mockResolvedValue(0) },
      auditLog: {
        findMany: jest.fn(),
        count: jest.fn(),
        create: jest.fn(),
      },
      $transaction: jest.fn((cb: (tx: any) => Promise<unknown>) => cb(mockPrisma)),
    };

    service = new CatalogService(mockPrisma as unknown as PrismaService);
  });

  describe('Categories', () => {
    it('creates a category and records CREATE audit log', async () => {
      mockPrisma.category.findUnique.mockResolvedValue(null);
      mockPrisma.category.create.mockResolvedValue({
        categoryId: 1n,
        categoryCode: 'NH01',
        categoryName: 'Sữa & Đồ uống',
        version: 1,
        status: 'ACTIVE',
      });

      const result: any = await service.createCategory(
        { categoryCode: 'nh01', categoryName: 'Sữa & Đồ uống' },
        mockUser,
      );

      expect(result.categoryCode).toBe('NH01');
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            action: 'CREATE',
            targetEntity: 'Category',
          }),
        }),
      );
    });

    it('throws ConflictException (MS09) when updating category with stale version', async () => {
      mockPrisma.category.findUnique.mockResolvedValue({
        categoryId: 1n,
        categoryCode: 'NH01',
        categoryName: 'Old',
        description: null,
        status: 'ACTIVE',
        version: 2,
      });
      mockPrisma.category.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.updateCategory(
          '1',
          { categoryName: 'New', version: 1 },
          mockUser,
        ),
      ).rejects.toThrow(ConflictException);
    });

    it('blocks deleting category when products still reference it (MS10)', async () => {
      mockPrisma.category.findUnique.mockResolvedValue({
        categoryId: 1n,
        categoryCode: 'NH01',
      });
      mockPrisma.product.count.mockResolvedValue(3);

      await expect(service.deleteCategory('1', mockUser)).rejects.toThrow(
        ConflictException,
      );
      expect(mockPrisma.category.delete).not.toHaveBeenCalled();
    });
  });

  describe('Products', () => {
    it('throws ConflictException (MS04) when productCode already exists', async () => {
      mockPrisma.product.findUnique.mockResolvedValue({ productId: 1n });
      mockPrisma.category.findUnique.mockResolvedValue({ categoryId: 1n });

      await expect(
        service.createProduct(
          {
            productCode: 'SP001',
            categoryId: '1',
            productName: 'Sữa',
            unit: 'Hộp',
            listPrice: 30000,
          },
          mockUser,
        ),
      ).rejects.toThrow(ConflictException);
    });

    it('throws ConflictException (MS09) when updating product with mismatched version', async () => {
      mockPrisma.product.findUnique.mockResolvedValue({
        productId: 10n,
        productCode: 'SP010',
        version: 4,
      });
      mockPrisma.category.findUnique.mockResolvedValue({ categoryId: 1n });
      mockPrisma.product.updateMany.mockResolvedValue({ count: 0 });

      await expect(
        service.updateProduct(
          '10',
          {
            categoryId: '1',
            productName: 'Updated',
            unit: 'Hộp',
            listPrice: 35000,
            version: 3,
          },
          mockUser,
        ),
      ).rejects.toThrow(ConflictException);
    });

    it('blocks deleting product that has positive inventory or transactions', async () => {
      mockPrisma.product.findUnique.mockResolvedValue({ productId: 10n });
      mockPrisma.orderItem.count.mockResolvedValue(2);

      await expect(service.deleteProduct('10', mockUser)).rejects.toThrow(
        ConflictException,
      );
      expect(mockPrisma.product.delete).not.toHaveBeenCalled();
    });

    it('deactivates product and writes DEACTIVATE audit log', async () => {
      mockPrisma.product.findUnique.mockResolvedValue({
        productId: 10n,
        status: 'ACTIVE',
      });
      mockPrisma.product.update.mockResolvedValue({
        productId: 10n,
        status: 'INACTIVE',
        version: 2,
      });

      const res: any = await service.deactivateProduct('10', mockUser);
      expect(res.status).toBe('INACTIVE');
      expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            action: 'DEACTIVATE',
            targetEntity: 'Product',
          }),
        }),
      );
    });

    it('throws NotFoundException when product does not exist', async () => {
      mockPrisma.product.findUnique.mockResolvedValue(null);
      await expect(service.getProductById('999')).rejects.toThrow(
        NotFoundException,
      );
    });
  });
});
