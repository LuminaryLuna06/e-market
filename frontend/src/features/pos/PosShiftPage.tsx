import { FeaturePlaceholder } from '@/shared/components/FeaturePlaceholder';

export function PosShiftPage() {
  return (
    <FeaturePlaceholder
      epic="EPIC-01"
      title="Quản lý ca bán hàng & Z-Report"
      description="Mở ca với tiền đầu ca (Opening Float), theo dõi ca đang hoạt động, kiểm đếm tiền mặt cuối ca và xuất báo cáo kết ca (Z-Report)."
      inAdminShell={false}
      backTo={{ to: '/pos', label: 'Quay lại quầy POS' }}
      endpoints={[
        'POST /api/v1/pos/shifts/open',
        'GET /api/v1/pos/shifts/current',
        'POST /api/v1/pos/shifts/:id/close',
      ]}
    />
  );
}
