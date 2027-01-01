import { FeaturePlaceholder } from '@/shared/components/FeaturePlaceholder';

export function InventoryIssuesPage() {
  return (
    <FeaturePlaceholder
      epic="EPIC-02"
      title="Phiếu xuất kho (4 mắt)"
      description="Quản lý quy trình lập phiếu xuất kho và phê duyệt 4 mắt (người lập ≠ người duyệt), trừ tồn kho theo lô gần hết hạn nhất (FEFO) và chống âm kho."
      endpoints={[
        'POST /api/v1/inventory/issues',
        'POST /api/v1/inventory/issues/:id/submit',
        'POST /api/v1/inventory/issues/:id/approve',
        'POST /api/v1/inventory/issues/:id/cancel',
      ]}
    />
  );
}
