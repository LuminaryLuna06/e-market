import { FeaturePlaceholder } from '@/shared/components/FeaturePlaceholder';

export function InventoryTransfersPage() {
  return (
    <FeaturePlaceholder
      epic="EPIC-02"
      title="Điều chuyển kho nội bộ"
      description="Tạo phiếu chuyển hàng giữa kho trung tâm và kho chi nhánh, xuất hàng theo FEFO (IN_TRANSIT) và xác nhận nhập tại kho đích (COMPLETED)."
      endpoints={[
        'POST /api/v1/inventory/transfers',
        'POST /api/v1/inventory/transfers/:id/dispatch',
        'POST /api/v1/inventory/transfers/:id/complete',
      ]}
    />
  );
}
