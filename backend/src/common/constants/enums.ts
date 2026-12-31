export enum UserRole {
  SUPER_ADMIN = 'SuperAdmin',
  SYSTEM_ADMIN = 'SystemAdmin',
  STORE_MANAGER = 'StoreManager',
  WAREHOUSE_MANAGER = 'WarehouseManager',
  WAREHOUSE_STAFF = 'WarehouseStaff',
  CASHIER = 'Cashier',
  CUSTOMER = 'Customer',
}

export enum RecordStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE',
}

export enum OrderStatus {
  DRAFT = 'DRAFT',
  PAID = 'PAID',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum PaymentMethod {
  CASH = 'CASH',
  BANK_TRANSFER = 'BANK_TRANSFER',
}

export enum PricingTier {
  TIER_1_RETAIL = 'TIER_1_RETAIL',
  TIER_2_MEMBER = 'TIER_2_MEMBER',
  TIER_3_BULK = 'TIER_3_BULK',
}

export enum LoyaltyTierCode {
  STANDARD = 'STANDARD',
  ELITE = 'ELITE',
  VIP = 'VIP',
}

export enum AlertType {
  LOW_STOCK = 'LOW_STOCK',
  OVERSTOCK = 'OVERSTOCK',
  OUT_OF_STOCK = 'OUT_OF_STOCK',
  NEAR_EXPIRY = 'NEAR_EXPIRY',
}

export enum AlertStatus {
  PENDING = 'PENDING',
  RESOLVED = 'RESOLVED',
}

export enum GoodsReceiptStatus {
  DRAFT = 'DRAFT',
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  RECEIVING = 'RECEIVING',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum GoodsIssueStatus {
  DRAFT = 'DRAFT',
  PENDING_APPROVAL = 'PENDING_APPROVAL',
  ISSUED = 'ISSUED',
  CANCELLED = 'CANCELLED',
}

export enum ReplenishmentStatus {
  DRAFT = 'DRAFT',
  SUBMITTED = 'SUBMITTED',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  FULFILLED = 'FULFILLED',
  CANCELLED = 'CANCELLED',
}

export enum TransferStatus {
  DRAFT = 'DRAFT',
  IN_TRANSIT = 'IN_TRANSIT',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

export enum WarehouseType {
  CENTRAL = 'CENTRAL',
  STORE = 'STORE',
}
