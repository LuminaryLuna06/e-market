import { FeaturePlaceholder } from '@/shared/components/FeaturePlaceholder';

export function InventoryReplenishmentPage() {
  return (
    <FeaturePlaceholder
      epic="EPIC-02"
      title="Gọi hàng (Cửa hàng → Kho)"
      description="Lập yêu cầu gọi hàng từ cửa hàng chi nhánh về kho nguồn, gửi duyệt và giữ chỗ tồn khả dụng (quantity_reserved) trước khi điều chuyển."
      endpoints={[
        'POST /api/v1/inventory/replenishments',
        'POST /api/v1/inventory/replenishments/:id/submit',
        'POST /api/v1/inventory/replenishments/:id/approve',
        'POST /api/v1/inventory/replenishments/:id/fulfill',
      ]}
    />
  );
}
