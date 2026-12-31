import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { AdminShell } from '@/shared/components/AdminShell';
import { BaseCrudLayout, type CrudColumn } from '@/shared/components/BaseCrudLayout';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { formatDate, formatVnd } from '@/shared/lib/formatters';

interface ReceiptRow {
  id: string;
  receiptNo: string;
  warehouseName: string;
  supplierName: string;
  createdBy: string;
  approvedBy: string | null;
  totalAmount: number;
  createdAt: string;
  status: string;
}

// Dữ liệu mẫu Pha 0 — kết nối /api/v1/inventory/receipts ở Pha 1B
const SAMPLE_RECEIPTS: ReceiptRow[] = [
  {
    id: '1',
    receiptNo: 'GR-202612-0014',
    warehouseName: 'Kho Tổng Cầu Giấy',
    supplierName: 'Công ty CP Sữa Vinamilk',
    createdBy: 'Nguyễn Văn Kho',
    approvedBy: null,
    totalAmount: 24_800_000,
    createdAt: '2026-12-30T08:15:00Z',
    status: 'PENDING_APPROVAL',
  },
  {
    id: '2',
    receiptNo: 'GR-202612-0013',
    warehouseName: 'Cửa hàng Cầu Giấy',
    supplierName: 'TH True Milk',
    createdBy: 'Trần Thị Nhập',
    approvedBy: 'Lê Minh Quản Lý',
    totalAmount: 15_450_000,
    createdAt: '2026-12-29T14:20:00Z',
    status: 'RECEIVING',
  },
  {
    id: '3',
    receiptNo: 'GR-202612-0012',
    warehouseName: 'Kho Tổng Cầu Giấy',
    supplierName: 'Tập đoàn Masan',
    createdBy: 'Nguyễn Văn Kho',
    approvedBy: 'Lê Minh Quản Lý',
    totalAmount: 42_100_000,
    createdAt: '2026-12-28T09:00:00Z',
    status: 'COMPLETED',
  },
  {
    id: '4',
    receiptNo: 'GR-202612-0011',
    warehouseName: 'Cửa hàng Đống Đa',
    supplierName: 'Công ty Lương thực Miền Nam',
    createdBy: 'Trần Thị Nhập',
    approvedBy: null,
    totalAmount: 8_900_000,
    createdAt: '2026-12-27T16:40:00Z',
    status: 'DRAFT',
  },
];

export function InventoryReceiptsPage() {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return SAMPLE_RECEIPTS.filter((item) => {
      const matchStatus = statusFilter === 'ALL' || item.status === statusFilter;
      const matchText =
        !keyword ||
        item.receiptNo.toLowerCase().includes(keyword) ||
        item.supplierName.toLowerCase().includes(keyword) ||
        item.warehouseName.toLowerCase().includes(keyword);
      return matchStatus && matchText;
    });
  }, [search, statusFilter]);

  const columns: CrudColumn<ReceiptRow>[] = [
    {
      key: 'receiptNo',
      header: 'Số phiếu',
      render: (row) => <span className="font-mono text-[13px] font-medium">{row.receiptNo}</span>,
    },
    {
      key: 'warehouse',
      header: 'Kho nhận',
      render: (row) => row.warehouseName,
    },
    {
      key: 'supplier',
      header: 'Nhà cung cấp',
      render: (row) => row.supplierName,
    },
    {
      key: 'fourEyes',
      header: 'Người lập / Người duyệt',
      render: (row) => (
        <div className="text-[13px]">
          <p className="text-ink">{row.createdBy}</p>
          <p className="text-ink-muted">Duyệt: {row.approvedBy ?? 'Chưa duyệt'}</p>
        </div>
      ),
    },
    {
      key: 'amount',
      header: 'Tổng tiền',
      align: 'right',
      render: (row) => <span className="tabular-price font-medium">{formatVnd(row.totalAmount)}</span>,
    },
    {
      key: 'date',
      header: 'Ngày lập',
      render: (row) => <span className="tabular-price text-ink-secondary">{formatDate(row.createdAt)}</span>,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (row) => <StatusBadge status={row.status} />,
    },
  ];

  return (
    <AdminShell>
      <BaseCrudLayout
        title="Phiếu nhập kho (Quy trình 4 mắt)"
        subtitle="Dữ liệu mẫu Pha 0 · Người lập phiếu không được phép tự duyệt (created_by ≠ approved_by)."
        actions={
          <button
            type="button"
            className="inline-flex h-9 items-center gap-1.5 rounded-control bg-primary px-3.5 text-[14px] font-medium text-white hover:bg-primary-hover"
          >
            <Plus className="h-4 w-4" />
            <span>Lập phiếu nhập</span>
          </button>
        }
        searchValue={search}
        onSearchChange={(value) => {
          setSearch(value);
          setPage(1);
        }}
        searchPlaceholder="Tìm số phiếu, kho, nhà cung cấp..."
        filters={
          <select
            value={statusFilter}
            onChange={(event) => {
              setStatusFilter(event.target.value);
              setPage(1);
            }}
            aria-label="Lọc trạng thái"
            className="h-9 rounded-control border border-border-strong bg-surface px-3 text-[13px] text-ink focus:border-primary focus:outline-none"
          >
            <option value="ALL">Tất cả trạng thái</option>
            <option value="DRAFT">Nháp</option>
            <option value="PENDING_APPROVAL">Chờ duyệt</option>
            <option value="RECEIVING">Đang nhận hàng</option>
            <option value="COMPLETED">Hoàn tất</option>
          </select>
        }
        columns={columns}
        rows={filtered.slice((page - 1) * 20, page * 20)}
        rowKey={(row) => row.id}
        page={page}
        pageSize={20}
        totalItems={filtered.length}
        onPageChange={setPage}
        emptyMessage="Chưa có phiếu nhập kho nào phù hợp bộ lọc."
      />
    </AdminShell>
  );
}
