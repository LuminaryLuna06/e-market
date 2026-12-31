import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

function addDays(base: Date, days: number): Date {
  const d = new Date(base);
  d.setUTCHours(0, 0, 0, 0);
  d.setUTCDate(d.getUTCDate() + days);
  return d;
}

async function main(): Promise<void> {
  console.log('Seeding eMarketDB...');
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);

  // ---------------------------------------------------------------------------
  // 1. Warehouses (1 CENTRAL + 2 STORE) & Stores (mapped 1:1 to STORE warehouses)
  // ---------------------------------------------------------------------------
  const whCentral = await prisma.warehouse.upsert({
    where: { code: 'KHO-TONG' },
    update: {},
    create: {
      code: 'KHO-TONG',
      name: 'Kho Tổng eMarket Hà Nội',
      warehouseType: 'CENTRAL',
      address: 'KCN Quang Minh, Mê Linh, Hà Nội',
      phone: '02438001001',
      status: 'ACTIVE',
    },
  });

  const whCauGiay = await prisma.warehouse.upsert({
    where: { code: 'KHO-CG' },
    update: {},
    create: {
      code: 'KHO-CG',
      name: 'Kho Chi nhánh Cầu Giấy',
      warehouseType: 'STORE',
      address: '125 Xuân Thủy, Cầu Giấy, Hà Nội',
      phone: '02438001002',
      status: 'ACTIVE',
    },
  });

  const whDongDa = await prisma.warehouse.upsert({
    where: { code: 'KHO-DD' },
    update: {},
    create: {
      code: 'KHO-DD',
      name: 'Kho Chi nhánh Đống Đa',
      warehouseType: 'STORE',
      address: '88 Chùa Bộc, Đống Đa, Hà Nội',
      phone: '02438001003',
      status: 'ACTIVE',
    },
  });

  const storeCauGiay = await prisma.store.upsert({
    where: { storeCode: 'CH-CG' },
    update: {},
    create: {
      storeCode: 'CH-CG',
      name: 'eMarket Cầu Giấy',
      address: '125 Xuân Thủy, Cầu Giấy, Hà Nội',
      phone: '02438002001',
      warehouseId: whCauGiay.id,
      status: 'ACTIVE',
    },
  });

  const storeDongDa = await prisma.store.upsert({
    where: { storeCode: 'CH-DD' },
    update: {},
    create: {
      storeCode: 'CH-DD',
      name: 'eMarket Đống Đa',
      address: '88 Chùa Bộc, Đống Đa, Hà Nội',
      phone: '02438002002',
      warehouseId: whDongDa.id,
      status: 'ACTIVE',
    },
  });

  // ---------------------------------------------------------------------------
  // 2. User Accounts (all 6 roles)
  // Default password: Password123! | Manager PIN: 123456
  // ---------------------------------------------------------------------------
  const passwordHash = await bcrypt.hash('Password123!', 10);
  const pinHash = await bcrypt.hash('123456', 10);

  const usersData = [
    {
      userCode: 'NV-001',
      username: 'superadmin',
      fullName: 'Đinh Trọng Anh (SuperAdmin)',
      role: 'SuperAdmin',
      pinHash,
      storeId: null,
      warehouseId: null,
    },
    {
      userCode: 'NV-002',
      username: 'sysadmin',
      fullName: 'Hà Nguyễn Minh Hiếu (SystemAdmin)',
      role: 'SystemAdmin',
      pinHash,
      storeId: null,
      warehouseId: null,
    },
    {
      userCode: 'NV-003',
      username: 'storemanager',
      fullName: 'Nguyễn Thị Mai (Quản lý cửa hàng)',
      role: 'StoreManager',
      pinHash,
      storeId: storeCauGiay.storeId,
      warehouseId: whCauGiay.id,
    },
    {
      userCode: 'NV-004',
      username: 'whmanager',
      fullName: 'Nghiêm Trường An (Quản lý kho)',
      role: 'WarehouseManager',
      pinHash,
      storeId: null,
      warehouseId: whCentral.id,
    },
    {
      userCode: 'NV-005',
      username: 'whstaff',
      fullName: 'Lê Văn Hùng (Thủ kho)',
      role: 'WarehouseStaff',
      pinHash: null,
      storeId: null,
      warehouseId: whCentral.id,
    },
    {
      userCode: 'NV-006',
      username: 'cashier',
      fullName: 'Nguyễn Dương Nhật Minh (Thu ngân)',
      role: 'Cashier',
      pinHash: null,
      storeId: storeCauGiay.storeId,
      warehouseId: whCauGiay.id,
    },
  ];

  const usersByUsername = new Map<string, bigint>();
  for (const u of usersData) {
    const user = await prisma.userAccount.upsert({
      where: { username: u.username },
      update: {},
      create: {
        userCode: u.userCode,
        username: u.username,
        fullName: u.fullName,
        passwordHash,
        pinHash: u.pinHash,
        role: u.role,
        storeId: u.storeId,
        warehouseId: u.warehouseId,
        status: 'ACTIVE',
      },
    });
    usersByUsername.set(u.username, user.userId);
  }

  // Assign warehouse managers
  await prisma.warehouse.update({
    where: { id: whCentral.id },
    data: { managerId: usersByUsername.get('whmanager') ?? null },
  });
  await prisma.warehouse.update({
    where: { id: whCauGiay.id },
    data: { managerId: usersByUsername.get('storemanager') ?? null },
  });
  await prisma.warehouse.update({
    where: { id: whDongDa.id },
    data: { managerId: usersByUsername.get('whmanager') ?? null },
  });

  // ---------------------------------------------------------------------------
  // 3. Customer Tiers (STANDARD, ELITE, VIP)
  // ---------------------------------------------------------------------------
  const tierStandard = await prisma.customerTier.upsert({
    where: { tierCode: 'STANDARD' },
    update: {},
    create: {
      tierCode: 'STANDARD',
      tierName: 'Tiêu chuẩn (Standard)',
      minQuarterSpend: 0,
      description: 'Hạng mặc định khi đăng ký thẻ thành viên eMarket.',
    },
  });

  const tierElite = await prisma.customerTier.upsert({
    where: { tierCode: 'ELITE' },
    update: {},
    create: {
      tierCode: 'ELITE',
      tierName: 'Thân thiết (Elite)',
      minQuarterSpend: 2000000,
      description: 'Tổng chi tiêu trong Quý từ 2.000.000đ đến dưới 5.000.000đ.',
    },
  });

  await prisma.customerTier.upsert({
    where: { tierCode: 'VIP' },
    update: {},
    create: {
      tierCode: 'VIP',
      tierName: 'Đặc quyền (VIP)',
      minQuarterSpend: 5000000,
      description: 'Tổng chi tiêu trong Quý từ 5.000.000đ trở lên.',
    },
  });

  // ---------------------------------------------------------------------------
  // 4. Sample Customers + Loyalty Accounts
  // ---------------------------------------------------------------------------
  const customerElite = await prisma.customer.upsert({
    where: { phone: '0912345678' },
    update: {},
    create: {
      phone: '0912345678',
      fullName: 'Nguyễn Minh Anh',
      email: 'minhanh@example.com',
      address: '24 Trần Thái Tông, Cầu Giấy, Hà Nội',
      passwordHash,
      cardCode: 'EMK-000001',
      cardIssuedDate: addDays(today, -90),
      tierId: tierElite.tierId,
      quarterSpend: 2500000,
      status: 'ACTIVE',
    },
  });

  await prisma.loyaltyAccount.upsert({
    where: { customerId: customerElite.customerId },
    update: {},
    create: {
      customerId: customerElite.customerId,
      pointBalance: 250,
      pointsEarnedTotal: 250,
      pointsUsedTotal: 0,
    },
  });

  const customerStandard = await prisma.customer.upsert({
    where: { phone: '0987654321' },
    update: {},
    create: {
      phone: '0987654321',
      fullName: 'Trần Hoàng Nam',
      email: 'hoangnam@example.com',
      address: '15 Chùa Láng, Đống Đa, Hà Nội',
      passwordHash,
      cardCode: 'EMK-000002',
      cardIssuedDate: addDays(today, -30),
      tierId: tierStandard.tierId,
      quarterSpend: 450000,
      status: 'ACTIVE',
    },
  });

  await prisma.loyaltyAccount.upsert({
    where: { customerId: customerStandard.customerId },
    update: {},
    create: {
      customerId: customerStandard.customerId,
      pointBalance: 45,
      pointsEarnedTotal: 45,
      pointsUsedTotal: 0,
    },
  });

  // ---------------------------------------------------------------------------
  // 5. Categories (4) & Suppliers (3)
  // ---------------------------------------------------------------------------
  const catDairy = await prisma.category.upsert({
    where: { categoryCode: 'SUA-TP' },
    update: {},
    create: {
      categoryCode: 'SUA-TP',
      categoryName: 'Sữa & Chế phẩm từ sữa',
      description: 'Sữa tươi tiệt trùng, sữa chua, bơ phô mai',
      status: 'ACTIVE',
    },
  });

  const catFresh = await prisma.category.upsert({
    where: { categoryCode: 'RAU-CU' },
    update: {},
    create: {
      categoryCode: 'RAU-CU',
      categoryName: 'Nông sản & Trái cây tươi',
      description: 'Trái cây nhập khẩu, nông sản tươi sống, trứng sạch',
      status: 'ACTIVE',
    },
  });

  const catDry = await prisma.category.upsert({
    where: { categoryCode: 'THUC-PHAM-KHO' },
    update: {},
    create: {
      categoryCode: 'THUC-PHAM-KHO',
      categoryName: 'Thực phẩm khô & Gia vị',
      description: 'Gạo đặc sản, dầu ăn, nước mắm, đường, gia vị nấu ăn',
      status: 'ACTIVE',
    },
  });

  const catBeverage = await prisma.category.upsert({
    where: { categoryCode: 'DO-UONG-AN-LIEN' },
    update: {},
    create: {
      categoryCode: 'DO-UONG-AN-LIEN',
      categoryName: 'Đồ uống & Thực phẩm ăn liền',
      description: 'Cà phê hòa tan, trà đóng chai, mì ăn liền thùng',
      status: 'ACTIVE',
    },
  });

  const supVinamilk = await prisma.supplier.upsert({
    where: { supplierCode: 'NCC-VINAMILK' },
    update: {},
    create: {
      supplierCode: 'NCC-VINAMILK',
      name: 'Công ty CP Sữa Việt Nam (Vinamilk)',
      phone: '02854155555',
      email: 'order@vinamilk.com.vn',
      address: '10 Tân Trào, Phú Mỹ Hưng, Quận 7, TP.HCM',
      status: 'ACTIVE',
    },
  });

  const supFresh = await prisma.supplier.upsert({
    where: { supplierCode: 'NCC-FRESHFOOD' },
    update: {},
    create: {
      supplierCode: 'NCC-FRESHFOOD',
      name: 'HTX Nông sản Sạch Việt Fresh',
      phone: '02437991122',
      email: 'kinhdoanh@vietfresh.vn',
      address: 'Đông Anh, Hà Nội',
      status: 'ACTIVE',
    },
  });

  const supFmcg = await prisma.supplier.upsert({
    where: { supplierCode: 'NCC-FMCG' },
    update: {},
    create: {
      supplierCode: 'NCC-FMCG',
      name: 'Công ty Phân phối Tiêu dùng nhanh Miền Bắc',
      phone: '02436668899',
      email: 'supply@fmcgmb.vn',
      address: 'Long Biên, Hà Nội',
      status: 'ACTIVE',
    },
  });

  for (const sup of [
    { supplierId: supVinamilk.supplierId, isPreferred: true, leadTimeDays: 2 },
    { supplierId: supFresh.supplierId, isPreferred: true, leadTimeDays: 1 },
    { supplierId: supFmcg.supplierId, isPreferred: false, leadTimeDays: 3 },
  ]) {
    await prisma.warehouseSupplier.upsert({
      where: {
        warehouseId_supplierId: {
          warehouseId: whCentral.id,
          supplierId: sup.supplierId,
        },
      },
      update: {},
      create: {
        warehouseId: whCentral.id,
        supplierId: sup.supplierId,
        isPreferred: sup.isPreferred,
        leadTimeDays: sup.leadTimeDays,
      },
    });
  }

  // ---------------------------------------------------------------------------
  // 6. Products (12 realistic Vietnamese SKUs)
  // ---------------------------------------------------------------------------
  const productsSeed = [
    {
      productCode: 'SP-001',
      categoryId: catDairy.categoryId,
      productName: 'Sữa tươi tiệt trùng Vinamilk 1L',
      unit: 'Hộp',
      listPrice: 36000,
      memberPrice: 34000,
      bulkPrice: 31500,
      minBulkQuantity: 6,
      vatRate: 8,
      isWeighted: false,
      barcode: '8934673100112',
      origin: 'Việt Nam',
      shelfLocation: 'A1-01',
      description: 'Sữa tươi 100% tiệt trùng không đường hộp 1 lít.',
      unitCost: 27000,
      centralQty: 120,
      cgQty: 30,
      ddQty: 40,
      minQtyCG: 15,
      maxQtyCG: 80,
      extraBarcode: { barcode: '8934673100129', unitName: 'Thùng 12 hộp', unitMultiplier: 12 },
    },
    {
      productCode: 'SP-002',
      categoryId: catFresh.categoryId,
      productName: 'Táo Fuji Nhật Bản',
      unit: 'Kg',
      listPrice: 89000,
      memberPrice: 82000,
      bulkPrice: 75000,
      minBulkQuantity: 3,
      vatRate: 0,
      isWeighted: true,
      barcode: '2000000000021',
      origin: 'Nhật Bản (Aomori)',
      shelfLocation: 'B1-02',
      description: 'Táo Fuji giòn ngọt, bán theo khối lượng thực tế.',
      unitCost: 62000,
      centralQty: 80,
      cgQty: 22,
      ddQty: 18,
      minQtyCG: 10,
      maxQtyCG: 50,
    },
    {
      productCode: 'SP-003',
      categoryId: catDry.categoryId,
      productName: 'Gạo ST25 Ông Cua túi 5kg',
      unit: 'Túi',
      listPrice: 185000,
      memberPrice: 175000,
      bulkPrice: 165000,
      minBulkQuantity: 4,
      vatRate: 0,
      isWeighted: false,
      barcode: '8936012345034',
      origin: 'Sóc Trăng, Việt Nam',
      shelfLocation: 'C2-01',
      description: 'Gạo đặc sản ST25 thơm dẻo, đóng túi 5kg chính hãng.',
      unitCost: 140000,
      centralQty: 60,
      cgQty: 18,
      ddQty: 20,
      minQtyCG: 8,
      maxQtyCG: 40,
    },
    {
      productCode: 'SP-004',
      categoryId: catFresh.categoryId,
      productName: 'Trứng gà ta sạch hộp 10 quả',
      unit: 'Hộp',
      listPrice: 42000,
      memberPrice: 39000,
      bulkPrice: 36000,
      minBulkQuantity: 5,
      vatRate: 0,
      isWeighted: false,
      barcode: '8936012345041',
      origin: 'Đông Anh, Hà Nội',
      shelfLocation: 'B2-03',
      description: 'Trứng gà ta nuôi thả tự nhiên, hộp 10 quả đã tiệt trùng.',
      unitCost: 30000,
      centralQty: 100,
      cgQty: 12,
      ddQty: 25,
      minQtyCG: 10,
      maxQtyCG: 60,
    },
    {
      productCode: 'SP-005',
      categoryId: catBeverage.categoryId,
      productName: 'Cà phê hòa tan G7 3in1 hộp 16 gói',
      unit: 'Hộp',
      listPrice: 68000,
      memberPrice: 64000,
      bulkPrice: 59000,
      minBulkQuantity: 5,
      vatRate: 8,
      isWeighted: false,
      barcode: '8935024120058',
      origin: 'Buôn Ma Thuột, Việt Nam',
      shelfLocation: 'D1-04',
      description: 'Cà phê hòa tan Trung Nguyên G7 hộp 16 gói x 16g.',
      unitCost: 49000,
      centralQty: 90,
      cgQty: 8, // Intentionally LOW_STOCK at CH-CG (minQtyCG = 15) for StockAlertObserver testing
      ddQty: 30,
      minQtyCG: 15,
      maxQtyCG: 70,
    },
    {
      productCode: 'SP-006',
      categoryId: catDry.categoryId,
      productName: 'Nước mắm Phú Quốc Khải Hoàn 500ml',
      unit: 'Chai',
      listPrice: 95000,
      memberPrice: 89000,
      bulkPrice: 82000,
      minBulkQuantity: 6,
      vatRate: 8,
      isWeighted: false,
      barcode: '8936012345065',
      origin: 'Phú Quốc, Kiên Giang',
      shelfLocation: 'C1-02',
      description: 'Nước mắm truyền thống 40 độ đạm chai thủy tinh 500ml.',
      unitCost: 68000,
      centralQty: 70,
      cgQty: 20,
      ddQty: 24,
      minQtyCG: 8,
      maxQtyCG: 50,
    },
    {
      productCode: 'SP-007',
      categoryId: catDry.categoryId,
      productName: 'Dầu ăn đậu nành Simply 1L',
      unit: 'Chai',
      listPrice: 62000,
      memberPrice: 58000,
      bulkPrice: 54000,
      minBulkQuantity: 6,
      vatRate: 8,
      isWeighted: false,
      barcode: '8936012345072',
      origin: 'Việt Nam',
      shelfLocation: 'C1-05',
      description: 'Dầu ăn nguyên chất 100% đậu nành chai 1 lít.',
      unitCost: 46000,
      centralQty: 110,
      cgQty: 28,
      ddQty: 32,
      minQtyCG: 10,
      maxQtyCG: 60,
    },
    {
      productCode: 'SP-008',
      categoryId: catBeverage.categoryId,
      productName: 'Mì Hảo Hảo tôm chua cay thùng 30 gói',
      unit: 'Thùng',
      listPrice: 128000,
      memberPrice: 122000,
      bulkPrice: 115000,
      minBulkQuantity: 3,
      vatRate: 8,
      isWeighted: false,
      barcode: '8934563138080',
      origin: 'Việt Nam',
      shelfLocation: 'D2-01',
      description: 'Mì ăn liền Acecook Hảo Hảo vị tôm chua cay thùng 30 gói.',
      unitCost: 98000,
      centralQty: 75,
      cgQty: 16,
      ddQty: 22,
      minQtyCG: 8,
      maxQtyCG: 45,
    },
    {
      productCode: 'SP-009',
      categoryId: catDry.categoryId,
      productName: 'Đường tinh luyện Biên Hòa 1kg',
      unit: 'Gói',
      listPrice: 32000,
      memberPrice: 30000,
      bulkPrice: 28000,
      minBulkQuantity: 10,
      vatRate: 8,
      isWeighted: false,
      barcode: '8936012345096',
      origin: 'Đồng Nai, Việt Nam',
      shelfLocation: 'C3-01',
      description: 'Đường kính trắng tinh luyện gói 1kg.',
      unitCost: 23000,
      centralQty: 100,
      cgQty: 35,
      ddQty: 28,
      minQtyCG: 12,
      maxQtyCG: 80,
    },
    {
      productCode: 'SP-010',
      categoryId: catDry.categoryId,
      productName: 'Nước tương Maggi đậu nành 700ml',
      unit: 'Chai',
      listPrice: 45000,
      memberPrice: 42000,
      bulkPrice: 39000,
      minBulkQuantity: 6,
      vatRate: 8,
      isWeighted: false,
      barcode: '8934804021107',
      origin: 'Việt Nam',
      shelfLocation: 'C1-03',
      description: 'Nước tương lên men tự nhiên từ đậu nành chai 700ml.',
      unitCost: 32000,
      centralQty: 85,
      cgQty: 24,
      ddQty: 20,
      minQtyCG: 10,
      maxQtyCG: 50,
    },
    {
      productCode: 'SP-011',
      categoryId: catBeverage.categoryId,
      productName: 'Trà xanh Không Độ 455ml',
      unit: 'Chai',
      listPrice: 12000,
      memberPrice: 11000,
      bulkPrice: 9500,
      minBulkQuantity: 6,
      vatRate: 8,
      isWeighted: false,
      barcode: '8934588012113',
      origin: 'Bình Dương, Việt Nam',
      shelfLocation: 'D1-01',
      description: 'Trà xanh giải nhiệt vị chanh chai 455ml.',
      unitCost: 7500,
      centralQty: 240,
      cgQty: 60,
      ddQty: 72,
      minQtyCG: 24,
      maxQtyCG: 150,
      extraBarcode: { barcode: '8934588012168', unitName: 'Lốc 6 chai', unitMultiplier: 6 },
    },
    {
      productCode: 'SP-012',
      categoryId: catFresh.categoryId,
      productName: 'Cam sành Vĩnh Long',
      unit: 'Kg',
      listPrice: 35000,
      memberPrice: 32000,
      bulkPrice: 28000,
      minBulkQuantity: 5,
      vatRate: 0,
      isWeighted: true,
      barcode: '2000000000120',
      origin: 'Vĩnh Long, Việt Nam',
      shelfLocation: 'B1-05',
      description: 'Cam sành mọng nước giàu vitamin C, bán theo kg.',
      unitCost: 22000,
      centralQty: 120,
      cgQty: 40,
      ddQty: 35,
      minQtyCG: 15,
      maxQtyCG: 80,
    },
  ];

  for (const item of productsSeed) {
    const product = await prisma.product.upsert({
      where: { productCode: item.productCode },
      update: {},
      create: {
        productCode: item.productCode,
        categoryId: item.categoryId,
        productName: item.productName,
        unit: item.unit,
        listPrice: item.listPrice,
        memberPrice: item.memberPrice,
        bulkPrice: item.bulkPrice,
        minBulkQuantity: item.minBulkQuantity,
        vatRate: item.vatRate,
        isWeighted: item.isWeighted,
        barcode: item.barcode,
        origin: item.origin,
        shelfLocation: item.shelfLocation,
        description: item.description,
        status: 'ACTIVE',
      },
    });

    // Primary barcode mapping
    await prisma.productBarcode.upsert({
      where: { barcode: item.barcode },
      update: {},
      create: {
        productId: product.productId,
        barcode: item.barcode,
        unitName: item.unit,
        unitMultiplier: 1,
        isPrimary: true,
      },
    });

    // Optional pack barcode mapping
    if (item.extraBarcode) {
      await prisma.productBarcode.upsert({
        where: { barcode: item.extraBarcode.barcode },
        update: {},
        create: {
          productId: product.productId,
          barcode: item.extraBarcode.barcode,
          unitName: item.extraBarcode.unitName,
          unitMultiplier: item.extraBarcode.unitMultiplier,
          isPrimary: false,
        },
      });
    }

    // Inventory policies & balances for all 3 warehouses
    const warehouseStocks = [
      { warehouseId: whCentral.id, qty: item.centralQty, minQty: item.minQtyCG * 2, maxQty: item.maxQtyCG * 3 },
      { warehouseId: whCauGiay.id, qty: item.cgQty, minQty: item.minQtyCG, maxQty: item.maxQtyCG },
      { warehouseId: whDongDa.id, qty: item.ddQty, minQty: item.minQtyCG, maxQty: item.maxQtyCG },
    ];

    for (const ws of warehouseStocks) {
      await prisma.inventoryPolicy.upsert({
        where: {
          warehouseId_productId: {
            warehouseId: ws.warehouseId,
            productId: product.productId,
          },
        },
        update: {},
        create: {
          warehouseId: ws.warehouseId,
          productId: product.productId,
          minQty: ws.minQty,
          maxQty: ws.maxQty,
          reorderPoint: ws.minQty + 5,
          nearExpiryDays: 30,
        },
      });

      await prisma.inventoryBalance.upsert({
        where: {
          warehouseId_productId: {
            warehouseId: ws.warehouseId,
            productId: product.productId,
          },
        },
        update: {},
        create: {
          warehouseId: ws.warehouseId,
          productId: product.productId,
          quantityOnHand: ws.qty,
          quantityReserved: 0,
          quantityAvailable: ws.qty,
        },
      });

      // Product batches (SP-001 at CH-CG splits into 1 near-expiry batch + 1 fresh batch for FEFO)
      if (item.productCode === 'SP-001' && ws.warehouseId === whCauGiay.id) {
        const nearExpBatch = await prisma.productBatch.upsert({
          where: {
            warehouseId_productId_batchNo: {
              warehouseId: ws.warehouseId,
              productId: product.productId,
              batchNo: 'LOT-SP001-EXP',
            },
          },
          update: {},
          create: {
            warehouseId: ws.warehouseId,
            productId: product.productId,
            batchNo: 'LOT-SP001-EXP',
            expiryDate: addDays(today, 7),
            qtyRemaining: 10,
            unitCost: item.unitCost,
          },
        });

        await prisma.productBatch.upsert({
          where: {
            warehouseId_productId_batchNo: {
              warehouseId: ws.warehouseId,
              productId: product.productId,
              batchNo: 'LOT-SP001-NEW',
            },
          },
          update: {},
          create: {
            warehouseId: ws.warehouseId,
            productId: product.productId,
            batchNo: 'LOT-SP001-NEW',
            expiryDate: addDays(today, 150),
            qtyRemaining: ws.qty - 10,
            unitCost: item.unitCost,
          },
        });

        const existingNearAlert = await prisma.stockAlert.findFirst({
          where: {
            warehouseId: ws.warehouseId,
            productId: product.productId,
            batchId: nearExpBatch.batchId,
            alertType: 'NEAR_EXPIRY',
            status: 'PENDING',
          },
        });
        if (!existingNearAlert) {
          await prisma.stockAlert.create({
            data: {
              warehouseId: ws.warehouseId,
              productId: product.productId,
              batchId: nearExpBatch.batchId,
              alertType: 'NEAR_EXPIRY',
              currentQty: 10,
              thresholdQty: 30,
              message: `Lô LOT-SP001-EXP (${item.productName}) tại eMarket Cầu Giấy sắp hết hạn trong 7 ngày.`,
              status: 'PENDING',
            },
          });
        }
      } else {
        await prisma.productBatch.upsert({
          where: {
            warehouseId_productId_batchNo: {
              warehouseId: ws.warehouseId,
              productId: product.productId,
              batchNo: `LOT-${item.productCode}-01`,
            },
          },
          update: {},
          create: {
            warehouseId: ws.warehouseId,
            productId: product.productId,
            batchNo: `LOT-${item.productCode}-01`,
            expiryDate: addDays(today, item.isWeighted ? 18 : 180),
            qtyRemaining: ws.qty,
            unitCost: item.unitCost,
          },
        });
      }

      // Seed initial LOW_STOCK alert for SP-005 at CH-CG
      if (item.productCode === 'SP-005' && ws.warehouseId === whCauGiay.id) {
        const existingLowAlert = await prisma.stockAlert.findFirst({
          where: {
            warehouseId: ws.warehouseId,
            productId: product.productId,
            alertType: 'LOW_STOCK',
            status: 'PENDING',
          },
        });
        if (!existingLowAlert) {
          await prisma.stockAlert.create({
            data: {
              warehouseId: ws.warehouseId,
              productId: product.productId,
              alertType: 'LOW_STOCK',
              currentQty: ws.qty,
              thresholdQty: ws.minQty,
              message: `Tồn khả dụng ${item.productName} tại eMarket Cầu Giấy (${ws.qty}) dưới mức tối thiểu (${ws.minQty}).`,
              status: 'PENDING',
            },
          });
        }
      }
    }
  }

  // ---------------------------------------------------------------------------
  // 7. Vouchers (2 active)
  // ---------------------------------------------------------------------------
  await prisma.voucher.upsert({
    where: { code: 'WELCOME10K' },
    update: {},
    create: {
      code: 'WELCOME10K',
      name: 'Chào mừng thành viên — Giảm 10.000đ',
      discountType: 'FIXED',
      discountValue: 10000,
      maxDiscountAmount: 10000,
      minOrderValue: 50000,
      usageLimit: 500,
      usedCount: 0,
      startDate: addDays(today, -7),
      expiryDate: addDays(today, 90),
      status: 'ACTIVE',
    },
  });

  await prisma.voucher.upsert({
    where: { code: 'GIAM10' },
    update: {},
    create: {
      code: 'GIAM10',
      name: 'Giảm 10% (tối đa 50.000đ)',
      discountType: 'PERCENT',
      discountValue: 10,
      maxDiscountAmount: 50000,
      minOrderValue: 100000,
      usageLimit: 200,
      usedCount: 0,
      startDate: addDays(today, -7),
      expiryDate: addDays(today, 90),
      status: 'ACTIVE',
    },
  });

  console.log('Seed completed successfully!');
}

main()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
