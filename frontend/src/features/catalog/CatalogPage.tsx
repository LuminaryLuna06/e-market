import { useEffect, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Ban,
  ChevronDown,
  Pencil,
  Plus,
  ScanBarcode,
  Trash2,
  Upload,
} from 'lucide-react';
import { AdminShell } from '@/shared/components/AdminShell';
import { BarcodeScannerModal } from '@/shared/components/BarcodeScannerModal';
import {
  BaseCrudLayout,
  type CrudColumn,
} from '@/shared/components/BaseCrudLayout';
import { StatusBadge } from '@/shared/components/StatusBadge';
import {
  formatDateTime,
  formatThousands,
  formatVnd,
  parseFormattedNumber,
} from '@/shared/lib/formatters';
import { useAuthStore } from '@/shared/stores/authStore';
import {
  catalogApi,
  type AuditLogItem,
  type CategoryItem,
  type ProductItem,
  type SupplierItem,
} from './catalogApi';
import { CatalogFormModal, type EditableEntity } from './CatalogFormModal';
import { CatalogImportModal } from './CatalogImportModal';

type CatalogTab = 'products' | 'categories' | 'suppliers' | 'audit-logs';

const TAB_ITEMS: { id: CatalogTab; label: string }[] = [
  { id: 'products', label: 'Sản phẩm' },
  { id: 'categories', label: 'Ngành hàng' },
  { id: 'suppliers', label: 'Nhà cung cấp' },
  { id: 'audit-logs', label: 'Nhật ký kiểm tra' },
];

export function CatalogPage() {
  const queryClient = useQueryClient();
  const userRole = useAuthStore((state) => state.user?.role);
  const canWrite = userRole === 'SystemAdmin' || userRole === 'SuperAdmin';

  const [activeTab, setActiveTab] = useState<CatalogTab>('products');
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);
  const [minPriceInput, setMinPriceInput] = useState('');
  const [maxPriceInput, setMaxPriceInput] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [page, setPage] = useState(1);
  const [notice, setNotice] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  const [scannerOpen, setScannerOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<
    ProductItem | CategoryItem | SupplierItem | null
  >(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [isConflict, setIsConflict] = useState(false);

  useEffect(() => {
    if (!categoryMenuOpen) return;
    const handleOutside = (event: MouseEvent) => {
      if (
        categoryMenuRef.current &&
        !categoryMenuRef.current.contains(event.target as Node)
      ) {
        setCategoryMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [categoryMenuOpen]);

  const parsedMinPrice = parseFormattedNumber(minPriceInput);
  const parsedMaxPrice = parseFormattedNumber(maxPriceInput);

  const productsQuery = useQuery({
    queryKey: [
      'catalog',
      'products',
      search,
      categoryFilter,
      parsedMinPrice,
      parsedMaxPrice,
      statusFilter,
      page,
    ],
    queryFn: () =>
      catalogApi.listProducts({
        search: search || undefined,
        categoryId: categoryFilter || undefined,
        minPrice: parsedMinPrice,
        maxPrice: parsedMaxPrice,
        status: statusFilter || undefined,
        page,
        pageSize: 20,
      }),
    enabled: activeTab === 'products',
  });

  const categoriesQuery = useQuery({
    queryKey: ['catalog', 'categories', search, statusFilter, page],
    queryFn: () =>
      catalogApi.listCategories({
        search: search || undefined,
        status: statusFilter || undefined,
        page,
        pageSize: 20,
      }),
    enabled: activeTab === 'categories',
  });

  const categoryOptionsQuery = useQuery({
    queryKey: ['catalog', 'categories', 'options'],
    queryFn: () =>
      catalogApi.listCategories({ page: 1, pageSize: 100 }),
    enabled: activeTab === 'products',
  });

  const suppliersQuery = useQuery({
    queryKey: ['catalog', 'suppliers', search, statusFilter, page],
    queryFn: () =>
      catalogApi.listSuppliers({
        search: search || undefined,
        status: statusFilter || undefined,
        page,
        pageSize: 20,
      }),
    enabled: activeTab === 'suppliers',
  });

  const auditLogsQuery = useQuery({
    queryKey: ['catalog', 'audit-logs', search, page],
    queryFn: () =>
      catalogApi.listAuditLogs({ search, page, pageSize: 20 }),
    enabled: activeTab === 'audit-logs',
  });

  const invalidateCatalog = () => {
    void queryClient.invalidateQueries({ queryKey: ['catalog'] });
  };

  const saveMutation = useMutation({
    mutationFn: async (payload: Record<string, unknown>) => {
      if (activeTab === 'categories') {
        if (editingItem) {
          return catalogApi.updateCategory(
            (editingItem as CategoryItem).categoryId,
            payload,
          );
        }
        return catalogApi.createCategory(payload);
      }
      if (activeTab === 'suppliers') {
        if (editingItem) {
          return catalogApi.updateSupplier(
            (editingItem as SupplierItem).supplierId,
            payload,
          );
        }
        return catalogApi.createSupplier(payload);
      }
      if (editingItem) {
        return catalogApi.updateProduct(
          (editingItem as ProductItem).productId,
          payload,
        );
      }
      return catalogApi.createProduct(payload);
    },
    onSuccess: (res) => {
      setFormOpen(false);
      setEditingItem(null);
      setFormError(null);
      setIsConflict(false);
      setNotice({ tone: 'success', text: `[${res.code}] ${res.message}` });
      invalidateCatalog();
    },
    onError: (err: any) => {
      const code = err?.response?.data?.code;
      const msg = err?.response?.data?.message || 'Thao tác thất bại.';
      setFormError(`[${code ?? 'ERR'}] ${msg}`);
      setIsConflict(err?.response?.status === 409 && code === 'MS09');
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      if (activeTab === 'categories') return catalogApi.deleteCategory(id);
      if (activeTab === 'suppliers') return catalogApi.deleteSupplier(id);
      return catalogApi.deleteProduct(id);
    },
    onSuccess: (res) => {
      setNotice({ tone: 'success', text: `[${res.code}] ${res.message}` });
      invalidateCatalog();
    },
    onError: (err: any) => {
      const code = err?.response?.data?.code;
      const msg = err?.response?.data?.message || 'Không thể xóa bản ghi.';
      setNotice({ tone: 'error', text: `[${code ?? 'ERR'}] ${msg}` });
    },
  });

  const deactivateMutation = useMutation({
    mutationFn: (id: string) => catalogApi.deactivateProduct(id),
    onSuccess: (res) => {
      setNotice({
        tone: 'success',
        text: `[${res.code}] Đã ngừng hoạt động sản phẩm.`,
      });
      invalidateCatalog();
    },
    onError: (err: any) => {
      const msg =
        err?.response?.data?.message || 'Không thể ngừng hoạt động sản phẩm.';
      setNotice({ tone: 'error', text: msg });
    },
  });

  const bulkDeleteMutation = useMutation({
    mutationFn: (ids: string[]) =>
      catalogApi.bulkDelete(activeTab as EditableEntity, ids),
    onSuccess: (res) => {
      setSelectedIds([]);
      if (res.failCount > 0) {
        setNotice({
          tone: 'error',
          text: `Đã xóa ${res.deletedCount} mục; ${res.failCount} mục không thể xóa do đang được tham chiếu (MS10).`,
        });
      } else {
        setNotice({
          tone: 'success',
          text: `[MS01] Đã xóa thành công ${res.deletedCount} mục đã chọn.`,
        });
      }
      invalidateCatalog();
    },
    onError: (err: any) => {
      setNotice({
        tone: 'error',
        text: err?.response?.data?.message || 'Xóa hàng loạt thất bại.',
      });
    },
  });

  const openCreateModal = () => {
    setEditingItem(null);
    setFormError(null);
    setIsConflict(false);
    setFormOpen(true);
  };

  const openEditModal = (
    item: ProductItem | CategoryItem | SupplierItem,
  ) => {
    setEditingItem(item);
    setFormError(null);
    setIsConflict(false);
    setFormOpen(true);
  };

  const productColumns: CrudColumn<ProductItem>[] = [
    {
      key: 'code',
      header: 'SKU',
      render: (row) => (
        <span className="whitespace-nowrap font-mono text-[13px]">
          {row.productCode}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Tên sản phẩm',
      render: (row) => (
        <div>
          <div className="font-medium">{row.productName}</div>
          {row.barcode ? (
            <div className="font-mono text-[11px] text-ink-muted">
              {row.barcode}
            </div>
          ) : null}
        </div>
      ),
    },
    {
      key: 'category',
      header: 'Ngành hàng',
      render: (row) => row.category?.categoryName ?? '—',
    },
    { key: 'unit', header: 'ĐVT', render: (row) => row.unit },
    {
      key: 'listPrice',
      header: 'Giá lẻ (T1)',
      align: 'right',
      render: (row) => (
        <span className="tabular-price">{formatVnd(row.listPrice)}</span>
      ),
    },
    {
      key: 'memberPrice',
      header: 'Thành viên (T2)',
      align: 'right',
      render: (row) => (
        <span className="tabular-price text-accent">
          {row.memberPrice !== null ? formatVnd(row.memberPrice) : '—'}
        </span>
      ),
    },
    {
      key: 'bulkPrice',
      header: 'Giá sỉ (T3)',
      align: 'right',
      render: (row) => (
        <span className="tabular-price text-ink-secondary">
          {row.bulkPrice !== null ? formatVnd(row.bulkPrice) : '—'}
        </span>
      ),
    },
    {
      key: 'version',
      header: 'Ver',
      align: 'center',
      render: (row) => (
        <span className="font-mono text-[12px] text-ink-muted">
          v{row.version}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            title="Chỉnh sửa"
            onClick={() => openEditModal(row)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-border text-ink-secondary hover:bg-canvas hover:text-ink"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          {row.status === 'ACTIVE' ? (
            <button
              type="button"
              title="Ngừng hoạt động"
              onClick={() => deactivateMutation.mutate(row.productId)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-border text-ink-secondary hover:bg-canvas hover:text-accent"
            >
              <Ban className="h-3.5 w-3.5" />
            </button>
          ) : null}
          <button
            type="button"
            title="Xóa"
            onClick={() => {
              if (
                window.confirm(
                  `Xác nhận xóa sản phẩm ${row.productCode}?`,
                )
              ) {
                deleteMutation.mutate(row.productId);
              }
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-border text-ink-secondary hover:bg-canvas hover:text-status-danger"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const categoryColumns: CrudColumn<CategoryItem>[] = [
    {
      key: 'code',
      header: 'Mã ngành',
      render: (row) => (
        <span className="font-mono text-[13px]">{row.categoryCode}</span>
      ),
    },
    {
      key: 'name',
      header: 'Tên ngành hàng',
      render: (row) => <span className="font-medium">{row.categoryName}</span>,
    },
    {
      key: 'count',
      header: 'Số sản phẩm',
      align: 'right',
      render: (row) => (
        <span className="tabular-price">{row._count?.products ?? 0}</span>
      ),
    },
    {
      key: 'version',
      header: 'Ver',
      align: 'center',
      render: (row) => (
        <span className="font-mono text-[12px] text-ink-muted">
          v{row.version}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            title="Chỉnh sửa"
            onClick={() => openEditModal(row)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-border text-ink-secondary hover:bg-canvas hover:text-ink"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Xóa"
            onClick={() => {
              if (
                window.confirm(
                  `Xác nhận xóa ngành hàng ${row.categoryCode}?`,
                )
              ) {
                deleteMutation.mutate(row.categoryId);
              }
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-border text-ink-secondary hover:bg-canvas hover:text-status-danger"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const supplierColumns: CrudColumn<SupplierItem>[] = [
    {
      key: 'code',
      header: 'Mã NCC',
      render: (row) => (
        <span className="font-mono text-[13px]">{row.supplierCode}</span>
      ),
    },
    {
      key: 'name',
      header: 'Tên nhà cung cấp',
      render: (row) => <span className="font-medium">{row.name}</span>,
    },
    {
      key: 'phone',
      header: 'Điện thoại',
      render: (row) => (
        <span className="tabular-price">{row.phone ?? '—'}</span>
      ),
    },
    {
      key: 'email',
      header: 'Email',
      render: (row) => (
        <span className="text-ink-secondary">{row.email ?? '—'}</span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1">
          <button
            type="button"
            title="Chỉnh sửa"
            onClick={() => openEditModal(row)}
            className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-border text-ink-secondary hover:bg-canvas hover:text-ink"
          >
            <Pencil className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            title="Xóa"
            onClick={() => {
              if (
                window.confirm(
                  `Xác nhận xóa nhà cung cấp ${row.supplierCode}?`,
                )
              ) {
                deleteMutation.mutate(row.supplierId);
              }
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-border text-ink-secondary hover:bg-canvas hover:text-status-danger"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  const auditColumns: CrudColumn<AuditLogItem>[] = [
    {
      key: 'createdAt',
      header: 'Thời điểm',
      render: (row) => (
        <span className="tabular-price text-ink-secondary">
          {formatDateTime(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'actor',
      header: 'Người thực hiện',
      render: (row) => {
        if (!row.actor) return 'Hệ thống';
        const { fullName, username } = row.actor;
        if (fullName.toLowerCase().includes(`(${username.toLowerCase()})`)) {
          return fullName;
        }
        return `${fullName} (${username})`;
      },
    },
    {
      key: 'action',
      header: 'Hành động',
      render: (row) => (
        <span className="font-mono text-[12px] font-medium">{row.action}</span>
      ),
    },
    {
      key: 'target',
      header: 'Đối tượng',
      render: (row) => (
        <span className="font-mono text-[12px]">
          {row.targetEntity} #{row.targetId}
        </span>
      ),
    },
    {
      key: 'reason',
      header: 'Ghi chú',
      render: (row) => (
        <span className="text-ink-secondary">{row.reason ?? '—'}</span>
      ),
    },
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
              setCategoryFilter('');
              setCategoryMenuOpen(false);
              setMinPriceInput('');
              setMaxPriceInput('');
              setStatusFilter('');
              setSelectedIds([]);
              setPage(1);
              setNotice(null);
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

  const actionsNode =
    canWrite && activeTab !== 'audit-logs' ? (
      <>
        <button
          type="button"
          onClick={() => setImportOpen(true)}
          className="inline-flex h-9 items-center gap-1.5 rounded-control border border-border-strong bg-surface px-3.5 text-[14px] font-medium text-ink hover:bg-canvas"
        >
          <Upload className="h-4 w-4 text-ink-secondary" />
          <span>Import Excel</span>
        </button>
        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-9 items-center gap-1.5 rounded-control bg-primary px-3.5 text-[14px] font-medium text-white hover:bg-primary-hover"
        >
          <Plus className="h-4 w-4" />
          <span>Thêm mới</span>
        </button>
      </>
    ) : null;

  const hasActiveFilters = Boolean(
    categoryFilter ||
      minPriceInput.trim() ||
      maxPriceInput.trim() ||
      statusFilter,
  );

  const categoryOptions = categoryOptionsQuery.data?.items ?? [];
  const selectedCategoryName =
    categoryOptions.find((c) => c.categoryId === categoryFilter)
      ?.categoryName ?? 'Ngành hàng';

  const filterControls =
    activeTab !== 'audit-logs' ? (
      <>
        {activeTab === 'products' ? (
          <>
            <div ref={categoryMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setCategoryMenuOpen((prev) => !prev)}
                className="inline-flex h-9 w-[150px] items-center justify-between gap-1.5 rounded-control border border-border-strong bg-surface px-2.5 text-[13px] text-ink hover:bg-canvas focus:border-primary focus:outline-none"
                title={selectedCategoryName}
              >
                <span className="truncate">{selectedCategoryName}</span>
                <ChevronDown className="h-3.5 w-3.5 shrink-0 text-ink-muted" />
              </button>

              {categoryMenuOpen ? (
                <div className="absolute left-0 top-10 z-30 max-h-48 w-56 overflow-y-auto rounded-control border border-border bg-surface py-1 shadow-popover">
                  <button
                    type="button"
                    onClick={() => {
                      setCategoryFilter('');
                      setCategoryMenuOpen(false);
                      setPage(1);
                    }}
                    className={`block w-full px-3 py-1.5 text-left text-[13px] hover:bg-canvas ${
                      categoryFilter === ''
                        ? 'font-medium text-primary'
                        : 'text-ink'
                    }`}
                  >
                    Tất cả ngành hàng
                  </button>
                  {categoryOptions.map((cat) => (
                    <button
                      key={cat.categoryId}
                      type="button"
                      onClick={() => {
                        setCategoryFilter(cat.categoryId);
                        setCategoryMenuOpen(false);
                        setPage(1);
                      }}
                      className={`block w-full truncate px-3 py-1.5 text-left text-[13px] hover:bg-canvas ${
                        categoryFilter === cat.categoryId
                          ? 'font-medium text-primary'
                          : 'text-ink'
                      }`}
                      title={cat.categoryName}
                    >
                      {cat.categoryName}
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="flex items-center gap-1">
              <input
                type="text"
                inputMode="numeric"
                value={minPriceInput}
                onChange={(e) => {
                  setMinPriceInput(formatThousands(e.target.value));
                  setPage(1);
                }}
                placeholder="Từ (VNĐ)"
                aria-label="Giá từ (VNĐ)"
                className="tabular-price h-9 w-24 rounded-control border border-border-strong bg-surface px-2.5 text-[13px] text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
              />
              <span className="text-[12px] text-ink-muted">–</span>
              <input
                type="text"
                inputMode="numeric"
                value={maxPriceInput}
                onChange={(e) => {
                  setMaxPriceInput(formatThousands(e.target.value));
                  setPage(1);
                }}
                placeholder="Đến (VNĐ)"
                aria-label="Giá đến (VNĐ)"
                className="tabular-price h-9 w-24 rounded-control border border-border-strong bg-surface px-2.5 text-[13px] text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
              />
            </div>
          </>
        ) : null}

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-control border border-border-strong bg-surface px-2.5 text-[13px] text-ink focus:border-primary focus:outline-none"
        >
          <option value="">Tất cả trạng thái</option>
          <option value="ACTIVE">Hoạt động</option>
          <option value="INACTIVE">Ngừng hoạt động</option>
        </select>

        {hasActiveFilters ? (
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('');
              setCategoryMenuOpen(false);
              setMinPriceInput('');
              setMaxPriceInput('');
              setStatusFilter('');
              setPage(1);
            }}
            className="inline-flex h-9 items-center rounded-control border border-border bg-canvas px-2.5 text-[12px] font-medium text-ink-secondary hover:text-ink"
          >
            Xóa lọc
          </button>
        ) : null}

        {activeTab === 'products' ? (
          <button
            type="button"
            onClick={() => setScannerOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-control border border-border-strong bg-surface px-3 text-[13px] font-medium text-ink hover:bg-canvas"
          >
            <ScanBarcode className="h-4 w-4 text-primary" />
            <span>Quét mã</span>
          </button>
        ) : null}
      </>
    ) : null;

  const bulkActionsNode = (
    <button
      type="button"
      disabled={bulkDeleteMutation.isPending}
      onClick={() => {
        if (
          window.confirm(
            `Xác nhận xóa ${selectedIds.length} mục đã chọn? (Các mục đã phát sinh giao dịch sẽ được giữ lại).`,
          )
        ) {
          bulkDeleteMutation.mutate(selectedIds);
        }
      }}
      className="inline-flex h-8 items-center gap-1.5 rounded-control border border-status-danger/40 bg-surface px-3 text-[12px] font-medium text-status-danger hover:bg-status-danger-bg disabled:opacity-60"
    >
      <Trash2 className="h-3.5 w-3.5" />
      <span>
        {bulkDeleteMutation.isPending ? 'Đang xóa...' : 'Xóa đã chọn'}
      </span>
    </button>
  );

  return (
    <AdminShell>
      {notice ? (
        <div
          className={`mb-4 rounded-control border px-4 py-2.5 text-[13px] ${
            notice.tone === 'success'
              ? 'border-primary/30 bg-primary-soft text-status-success'
              : 'border-status-danger/40 bg-status-danger-bg text-status-danger'
          }`}
        >
          {notice.text}
        </div>
      ) : null}

      {activeTab === 'products' ? (
        <BaseCrudLayout
          title="Danh mục dùng chung"
          subtitle="Quản lý Sản phẩm toàn chuỗi · Optimistic Lock (version), Import Excel & Audit Log."
          actions={actionsNode}
          tabs={tabsNode}
          searchValue={search}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          searchPlaceholder="Tìm SKU, Barcode, tên sản phẩm, ngành hàng..."
          filters={filterControls}
          selectable={canWrite}
          selectedKeys={selectedIds}
          onSelectedKeysChange={setSelectedIds}
          bulkActions={bulkActionsNode}
          columns={
            canWrite
              ? productColumns
              : productColumns.filter((col) => col.key !== 'actions')
          }
          rows={productsQuery.data?.items ?? []}
          rowKey={(row) => row.productId}
          page={page}
          totalItems={productsQuery.data?.total ?? 0}
          onPageChange={setPage}
          isLoading={productsQuery.isLoading}
        />
      ) : activeTab === 'categories' ? (
        <BaseCrudLayout
          title="Danh mục dùng chung"
          subtitle="Quản lý Ngành hàng · Kiểm tra Optimistic Lock (version) khi cập nhật."
          actions={actionsNode}
          tabs={tabsNode}
          searchValue={search}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          searchPlaceholder="Tìm mã hoặc tên ngành hàng..."
          filters={filterControls}
          selectable={canWrite}
          selectedKeys={selectedIds}
          onSelectedKeysChange={setSelectedIds}
          bulkActions={bulkActionsNode}
          columns={
            canWrite
              ? categoryColumns
              : categoryColumns.filter((col) => col.key !== 'actions')
          }
          rows={categoriesQuery.data?.items ?? []}
          rowKey={(row) => row.categoryId}
          page={page}
          totalItems={categoriesQuery.data?.total ?? 0}
          onPageChange={setPage}
          isLoading={categoriesQuery.isLoading}
        />
      ) : activeTab === 'suppliers' ? (
        <BaseCrudLayout
          title="Danh mục dùng chung"
          subtitle="Quản lý Nhà cung cấp dùng chung cho phiếu nhập kho (EPIC-02)."
          actions={actionsNode}
          tabs={tabsNode}
          searchValue={search}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          searchPlaceholder="Tìm mã, tên hoặc số điện thoại NCC..."
          filters={filterControls}
          selectable={canWrite}
          selectedKeys={selectedIds}
          onSelectedKeysChange={setSelectedIds}
          bulkActions={bulkActionsNode}
          columns={
            canWrite
              ? supplierColumns
              : supplierColumns.filter((col) => col.key !== 'actions')
          }
          rows={suppliersQuery.data?.items ?? []}
          rowKey={(row) => row.supplierId}
          page={page}
          totalItems={suppliersQuery.data?.total ?? 0}
          onPageChange={setPage}
          isLoading={suppliersQuery.isLoading}
        />
      ) : (
        <BaseCrudLayout
          title="Danh mục dùng chung"
          subtitle="Nhật ký kiểm tra thao tác danh mục (chỉ đọc · Append-only)."
          tabs={tabsNode}
          searchValue={search}
          onSearchChange={(value) => {
            setSearch(value);
            setPage(1);
          }}
          searchPlaceholder="Tìm mã đối tượng, người thực hiện, ghi chú..."
          columns={auditColumns}
          rows={auditLogsQuery.data?.items ?? []}
          rowKey={(row) => row.logId}
          page={page}
          totalItems={auditLogsQuery.data?.total ?? 0}
          onPageChange={setPage}
          isLoading={auditLogsQuery.isLoading}
        />
      )}

      {activeTab !== 'audit-logs' ? (
        <>
          <CatalogFormModal
            open={formOpen}
            entity={activeTab as EditableEntity}
            initialData={editingItem}
            categories={categoryOptionsQuery.data?.items ?? []}
            isSubmitting={saveMutation.isPending}
            errorMessage={formError}
            isConflict={isConflict}
            onReloadConflict={() => {
              invalidateCatalog();
              setFormOpen(false);
              setEditingItem(null);
              setFormError(null);
              setIsConflict(false);
            }}
            onClose={() => {
              setFormOpen(false);
              setEditingItem(null);
              setFormError(null);
              setIsConflict(false);
            }}
            onSubmit={(payload) => saveMutation.mutate(payload)}
          />

          <CatalogImportModal
            open={importOpen}
            entity={activeTab as EditableEntity}
            onClose={() => setImportOpen(false)}
            onImported={invalidateCatalog}
          />
        </>
      ) : null}

      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={(code) => {
          setSearch(code);
          setPage(1);
        }}
        title="Quét mã tìm sản phẩm"
      />
    </AdminShell>
  );
}
