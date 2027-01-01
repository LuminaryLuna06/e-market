import { FeaturePlaceholder } from '@/shared/components/FeaturePlaceholder';

export function InventoryAlertsPage() {
  return (
    <FeaturePlaceholder
      epic="EPIC-02"
      title="Ngưỡng & Cảnh báo tồn kho"
      description="Cấu hình ngưỡng Min/Max/cận date theo từng cặp (kho, sản phẩm) và theo dõi cảnh báo thời gian thực (LOW_STOCK, OVERSTOCK, OUT_OF_STOCK, NEAR_EXPIRY) qua Socket.IO."
      endpoints={[
        'GET/PUT /api/v1/inventory/policies',
        'GET /api/v1/inventory/alerts',
        'Socket.IO: stock:alert',
      ]}
    />
  );
}
