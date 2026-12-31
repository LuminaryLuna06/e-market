import { useMemo, useState } from 'react';
import { Plus, Upload } from 'lucide-react';
import { AdminShell } from '@/shared/components/AdminShell';
import { BaseCrudLayout, type CrudColumn } from '@/shared/components/BaseCrudLayout';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { formatVnd } from '@/shared/lib/formatters';

type CatalogTab = 'products' | 'categories' | 'suppliers';

interface ProductRow {
  id: string;
  code: string;
  name: string;
  category: string;
  unit: string;
  listPrice: number;
  memberPrice: number;
  bulkPrice: number;
  version: number;
  status: string;
}

interface CategoryRow {
  id: string;
  code: string;
  name: string;
  productCount: number;
  version: number;
  status: string;
}

interface SupplierRow {
  id: string;
  code: string;
  name: string;
  phone: string;
  email: string;
  status: string;
}

// Dữ liệu mẫu Pha 0 — kết nối /api/v1/catalog/* ở Pha 1C
const SAMPLE_PRODUCTS: ProductRow[] = [
  {
    id: '1',
    code: 'SP0012',
    name: 'Sữa tươi tiệt trùng Vinamilk 1L',
    category: 'Sữa & Đồ uống',
    unit: 'Hộp',
    listPrice: 34000,
    memberPrice: 31500,
    bulkPrice: 29500,
    version: 3,
    status: 'ACTIVE',
  },
  {
    id: '2',
    code: 'SP0018',
    name: 'Táo Fuji nhập khẩu',
    category: 'Thực phẩm tươi',
    unit: 'Kg',
    listPrice: 118000,
    memberPrice: 109000,
    bulkPrice: 98000,
    version: 2,
    status: 'ACTIVE',
  },
  {
    id: '3',
    code: 'SP0024',
    name: 'Gạo ST25 thượng hạng 5kg',
    category: 'Đồ khô',
    unit: 'Túi',
    listPrice: 195000,
    memberPrice: 185000,
    bulkPrice: 175000,
    version: 1,
    status: 'ACTIVE',
  },
  {
    id: '4',
    code: 'SP0062',
    name: 'Trà xanh đóng chai 500ml (Cũ)',
    category: 'Sữa & Đồ uống',
    unit: 'Chai',
    listPrice: 12000,
    memberPrice: 11000,
    bulkPrice: 9500,
    version: 4,
    status: 'INACTIVE',
  },
];

const SAMPLE_CATEGORIES: CategoryRow[] = [
  { id: 'c1', code: 'NH01', name: 'Sữa & Đồ uống', productCount: 14, version: 1, status: 'ACTIVE' },
  { id: 'c2', code: 'NH02', name: 'Thực phẩm tươi', productCount: 9, version: 2, status: 'ACTIVE' },
  { id: 'c3', code: 'NH03', name: 'Đồ khô', productCount: 11, version: 1, status: 'ACTIVE' },
];

const SAMPLE_SUPPLIERS: SupplierRow[] = [
  {
    id: 's1',
    code: 'NCC01',
    name: 'Công ty CP Sữa Vinamilk',
    phone: '02854155555',
    email: 'b2b@vinamilk.com.vn',
    status: 'ACTIVE',
  },
  {
    id: 's2',
    code: 'NCC02',
    name: 'TH True Milk',
    phone: '02435147777',
    email: 'phanphoi@thgroup.vn',
    status: 'ACTIVE',
  },
  {
    id: 's3',
    code: 'NCC03',
    name: 'Tập đoàn Masan',
    phone: '02862563862',
    email: 'orders@masangroup.com',
    status: 'ACTIVE',
  },
];

const TAB_ITEMS: { id: CatalogTab; label: string }[] = [
  { id: 'products', label: 'Sản phẩm' },
  { id: 'categories', label: 'Ngành hàng' },
  { id: 'suppliers', label: 'Nhà cung cấp' },
];

export function CatalogPage() {
  const [activeTab, setActiveTab] = useState<CatalogTab>('products');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);

  const keyword = search.trim().toLowerCase();

  const filteredProducts = useMemo(
    () =>
      SAMPLE_PRODUCTS.filter(
        (item) =>
          !keyword ||
          item.name.toLowerCase().includes(keyword) ||
          item.code.toLowerCase().includes(keyword) ||
          item.category.toLowerCase().includes(keyword),
      ),
    [keyword],
  );

  const filteredCategories = useMemo(
    () =>
      SAMPLE_CATEGORIES.filter(
        (item) =>
          !keyword ||
          item.name.toLowerCase().includes(keyword) ||
          item.code.toLowerCase().includes(keyword),
      ),
    [keyword],
  );

  const filteredSuppliers = useMemo(
    () =>
      SAMPLE_SUPPLIERS.filter(
        (item) =>
          !keyword ||
          item.name.toLowerCase().includes(keyword) ||
          item.code.toLowerCase().includes(keyword) ||
          item.phone.includes(keyword),
      ),
    [keyword],
  );

  const productColumns: CrudColumn<ProductRow>[] = [
    {
      key: 'code',
      header: 'SKU',
      render: (row) => <span className="font-mono text-[13px]">{row.code}</span>,
    },
    { key: 'name', header: 'Tên sản phẩm', render: (row) => <span className="font-medium">{row.name}</span> },
    { key: 'category', header: 'Ngành hàng', render: (row) => row.category },
    { key: 'unit', header: 'ĐVT', render: (row) => row.unit },
    {
      key: 'listPrice',
      header: 'Giá lẻ (T1)',
      align: 'right',
      render: (row) => <span className="tabular-price">{formatVnd(row.listPrice)}</span>,
    },
    {
      key: 'memberPrice',
      header: 'Thành viên (T2)',
      align: 'right',
      render: (row) => <span className="tabular-price text-accent">{formatVnd(row.memberPrice)}</span>,
    },
    {
      key: 'bulkPrice',
      header: 'Giá sỉ (T3)',
      align: 'right',
      render: (row) => <span className="tabular-price text-ink-secondary">{formatVnd(row.bulkPrice)}</span>,
    },
    {
      key: 'version',
      header: 'Ver',
      align: 'center',
      render: (row) => <span className="font-mono text-[12px] text-ink-muted">v{row.version}</span>,
    },
    { key: 'status', header: 'Trạng thái', render: (row) => <StatusBadge status={row.status} /> },
  ];

  const categoryColumns: CrudColumn<CategoryRow>[] = [
    {
      key: 'code',
      header: 'Mã ngành',
      render: (row) => <span className="font-mono text-[13px]">{row.code}</span>,
    },
    { key: 'name', header: 'Tên ngành hàng', render: (row) => <span className="font-medium">{row.name}</span> },
    {
      key: 'count',
      header: 'Số sản phẩm',
      align: 'right',
      render: (row) => <span className="tabular-price">{row.productCount}</span>,
    },
    {
      key: 'version',
      header: 'Ver',
      align: 'center',
      render: (row) => <span className="font-mono text-[12px] text-ink-muted">v{row.version}</span>,
    },
    { key: 'status', header: 'Trạng thái', render: (row) => <StatusBadge status={row.status} /> },
  ];

  const supplierColumns: CrudColumn<SupplierRow>[] = [
    {
      key: 'code',
      header: 'Mã NCC',
      render: (row) => <span className="font-mono text-[13px]">{row.code}</span>,
    },
    { key: 'name', header: 'Tên nhà cung cấp', render: (row) => <span className="font-medium">{row.name}</span> },
    { key: 'phone', header: 'Điện thoại', render: (row) => <span className="tabular-price">{row.phone}</span> },
    { key: 'email', header: 'Email', render: (row) => <span className="text-ink-secondary">{row.email}</span> },
    { key: 'status', header: 'Trạng thái', render: (row) => <StatusBadge status={row.status} /> },
  ];

  const tabsNode = (
    <div className="flex gap-6" role="tablist" aria-label="Nhóm danh mục">
      {TAB_ITEMS.map((tab) => {
        const isActive = activeTab === tab.id;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => {
              setActiveTab(tab.id);
              setSearch('');
              setPage(1);
            }}
            className={`-mb-px border-b-2 pb-2.5 text-[14px] font-medium transition-colors ${
              isActive
                ? 'border-primary text-primary'
                : 'border-transparent text-ink-secondary hover:text-ink'
            }`}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );

  const actionsNode = (
    <>
      <button
        type="button"
        className="inline-flex h-9 items-center gap-1.5 rounded-control border border-border-strong bg-surface px-3.5 text-[14px] font-medium text-ink hover:bg-canvas"
      >
        <Upload className="h-4 w-4 text-ink-secondary" />
        <span>Import Excel</span>
      </button>
      <button
        type="button"
        className="inline-flex h-9 items-center gap-1.5 rounded-control bg-primary px-3.5 text-[14px] font-medium text-white hover:bg-primary-hover"
      >
        <Plus className="h-4 w-4" />
        <span>Thêm mới</span>
      </button>
    </>
  );

  return (
    <AdminShell>
      {activeTab === 'products' ? (
        <BaseCrudLayout
          title="Danh mục dùng chung"
          subtitle="Dữ liệu mẫu Pha 0 · Hỗ trợ Optimistic Lock (version) và Import Excel báo lỗi dòng."
          actions={actionsNode}
          tabs={tabsNode}
          searchValue={search}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          searchPlaceholder="Tìm SKU, tên sản phẩm, ngành hàng..."
          columns={productColumns}
          rows={filteredProducts.slice((page - 1) * 20, page * 20)}
          rowKey={(row) => row.id}
          page={page}
          totalItems={filteredProducts.length}
          onPageChange={setPage}
        />
      ) : activeTab === 'categories' ? (
        <BaseCrudLayout
          title="Danh mục dùng chung"
          subtitle="Dữ liệu mẫu Pha 0 · Ngành hàng được kiểm tra Optimistic Lock (version) khi cập nhật."
          actions={actionsNode}
          tabs={tabsNode}
          searchValue={search}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          searchPlaceholder="Tìm mã hoặc tên ngành hàng..."
          columns={categoryColumns}
          rows={filteredCategories.slice((page - 1) * 20, page * 20)}
          rowKey={(row) => row.id}
          page={page}
          totalItems={filteredCategories.length}
          onPageChange={setPage}
        />
      ) : (
        <BaseCrudLayout
          title="Danh mục dùng chung"
          subtitle="Dữ liệu mẫu Pha 0 · Nhà cung cấp dùng chung cho phiếu nhập kho (EPIC-02)."
          actions={actionsNode}
          tabs={tabsNode}
          searchValue={search}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          searchPlaceholder="Tìm mã, tên hoặc số điện thoại NCC..."
          columns={supplierColumns}
          rows={filteredSuppliers.slice((page - 1) * 20, page * 20)}
          rowKey={(row) => row.id}
          page={page}
          totalItems={filteredSuppliers.length}
          onPageChange={setPage}
        />
      )}
    </AdminShell>
  );
}
