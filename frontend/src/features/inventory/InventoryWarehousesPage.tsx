import { FeaturePlaceholder } from '@/shared/components/FeaturePlaceholder';

export function InventoryWarehousesPage() {
  return (
    <FeaturePlaceholder
      epic="EPIC-02"
      title="Danh mục kho hàng & Tồn kho"
      description="Quản lý danh sách kho trung tâm (CENTRAL) và kho chi nhánh (STORE), đồng thời tra cứu tồn khả dụng kèm chi tiết lô/HSD (FEFO)."
      endpoints={[
        'GET/POST/PUT /api/v1/inventory/warehouses',
        'GET /api/v1/inventory/balances',
      ]}
    />
  );
}
