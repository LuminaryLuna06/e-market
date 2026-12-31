import Dexie, { type EntityTable } from 'dexie';

export interface CachedProduct {
  productId: string;
  productCode: string;
  productName: string;
  barcode?: string | null;
  unit: string;
  listPrice: number;
  memberPrice?: number | null;
  bulkPrice?: number | null;
  minBulkQuantity: number;
  vatRate: number;
  isWeighted: boolean;
  updatedAt: string;
}

export interface CachedCustomer {
  customerId: string;
  phone: string;
  fullName: string;
  cardCode?: string | null;
  tierCode: 'STANDARD' | 'ELITE' | 'VIP';
  pointBalance: number;
  updatedAt: string;
}

export interface OfflineOrderItem {
  productId: string;
  productCode: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  appliedTier: 'TIER_1_RETAIL' | 'TIER_2_MEMBER' | 'TIER_3_BULK';
}

export interface OfflineOrderQueueRecord {
  offlineRef: string;
  storeId: string;
  shiftId?: string | null;
  customerPhone?: string | null;
  paymentMethod: 'CASH' | 'BANK_TRANSFER';
  subtotalAmount: number;
  totalAmount: number;
  items: OfflineOrderItem[];
  syncStatus: 'PENDING' | 'SYNCING' | 'FAILED';
  retryCount: number;
  createdAt: string;
}

export class EmarketOfflineDatabase extends Dexie {
  cachedProducts!: EntityTable<CachedProduct, 'productId'>;
  cachedCustomers!: EntityTable<CachedCustomer, 'customerId'>;
  offlineOrdersQueue!: EntityTable<OfflineOrderQueueRecord, 'offlineRef'>;

  constructor() {
    super('eMarketOfflineDB');
    this.version(1).stores({
      cachedProducts: 'productId, productCode, barcode, productName',
      cachedCustomers: 'customerId, phone, cardCode',
      offlineOrdersQueue: 'offlineRef, syncStatus, createdAt',
    });
  }
}

export const offlineDb = new EmarketOfflineDatabase();
