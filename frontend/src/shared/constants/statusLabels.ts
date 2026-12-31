export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral';

export interface StatusMeta {
  label: string;
  tone: StatusTone;
}

export const STATUS_LABELS: Record<string, StatusMeta> = {
  // General & Catalog
  ACTIVE: { label: 'Hoạt động', tone: 'success' },
  INACTIVE: { label: 'Ngừng hoạt động', tone: 'neutral' },
  OK: { label: 'An toàn', tone: 'success' },

  // Inventory Alerts
  OUT_OF_STOCK: { label: 'Hết hàng', tone: 'danger' },
  LOW_STOCK: { label: 'Tồn thấp', tone: 'warning' },
  NEAR_EXPIRY: { label: 'Cận hạn sử dụng', tone: 'warning' },
  OVERSTOCK: { label: 'Vượt ngưỡng Max', tone: 'info' },
  PENDING: { label: 'Đang chờ xử lý', tone: 'warning' },
  RESOLVED: { label: 'Đã xử lý', tone: 'success' },

  // 4-Eyes Workflow Documents
  DRAFT: { label: 'Nháp', tone: 'neutral' },
  SUBMITTED: { label: 'Đã gửi duyệt', tone: 'warning' },
  PENDING_APPROVAL: { label: 'Chờ duyệt', tone: 'warning' },
  APPROVED: { label: 'Đã duyệt', tone: 'info' },
  RECEIVING: { label: 'Đang nhận hàng', tone: 'info' },
  IN_TRANSIT: { label: 'Đang điều chuyển', tone: 'info' },
  RECEIVED: { label: 'Đã nhận', tone: 'success' },
  ISSUED: { label: 'Đã xuất kho', tone: 'success' },
  FULFILLED: { label: 'Đã cấp hàng', tone: 'success' },
  COMPLETED: { label: 'Hoàn tất', tone: 'success' },
  PAID: { label: 'Đã thanh toán', tone: 'success' },
  REJECTED: { label: 'Từ chối', tone: 'danger' },
  CANCELLED: { label: 'Đã hủy', tone: 'danger' },

  // Backup
  VALID: { label: 'Hợp lệ', tone: 'success' },
  CORRUPTED: { label: 'Lỗi checksum', tone: 'danger' },
  DELETED: { label: 'Đã xóa', tone: 'neutral' },
  SUCCESS: { label: 'Thành công', tone: 'success' },
  FAILED: { label: 'Thất bại', tone: 'danger' },
  BACKUP: { label: 'Sao lưu', tone: 'info' },
  RESTORE: { label: 'Khôi phục', tone: 'warning' },

  // Loyalty Tiers
  STANDARD: { label: 'Phổ thông', tone: 'neutral' },
  ELITE: { label: 'Thân thiết', tone: 'success' },
  VIP: { label: 'Đặc quyền', tone: 'warning' },

  // Pricing Tiers
  TIER_1_RETAIL: { label: 'Tier 1 · Bán lẻ', tone: 'neutral' },
  TIER_2_MEMBER: { label: 'Tier 2 · Thành viên', tone: 'warning' },
  TIER_3_BULK: { label: 'Tier 3 · Giá sỉ', tone: 'warning' },
};

export function getStatusMeta(status: string): StatusMeta {
  const normalized = status.trim().toUpperCase();
  return STATUS_LABELS[normalized] ?? { label: status, tone: 'neutral' };
}
