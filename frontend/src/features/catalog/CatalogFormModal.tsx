import { useEffect, useState, type FormEvent } from 'react';
import { ScanBarcode, X } from 'lucide-react';
import { BarcodeScannerModal } from '@/shared/components/BarcodeScannerModal';
import {
  formatThousands,
  parseFormattedNumber,
} from '@/shared/lib/formatters';
import type {
  CategoryItem,
  ProductItem,
  SupplierItem,
} from './catalogApi';

export type EditableEntity = 'products' | 'categories' | 'suppliers';

interface CatalogFormModalProps {
  open: boolean;
  entity: EditableEntity;
  initialData: ProductItem | CategoryItem | SupplierItem | null;
  categories: CategoryItem[];
  isSubmitting: boolean;
  errorMessage: string | null;
  isConflict: boolean;
  onReloadConflict: () => void;
  onClose: () => void;
  onSubmit: (payload: Record<string, unknown>) => void;
}

export function CatalogFormModal({
  open,
  entity,
  initialData,
  categories,
  isSubmitting,
  errorMessage,
  isConflict,
  onReloadConflict,
  onClose,
  onSubmit,
}: CatalogFormModalProps) {
  const isEdit = Boolean(initialData);
  const [scannerOpen, setScannerOpen] = useState(false);

  // Category fields
  const [categoryCode, setCategoryCode] = useState('');
  const [categoryName, setCategoryName] = useState('');
  const [categoryDesc, setCategoryDesc] = useState('');

  // Supplier fields
  const [supplierCode, setSupplierCode] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [supplierPhone, setSupplierPhone] = useState('');
  const [supplierEmail, setSupplierEmail] = useState('');
  const [supplierAddress, setSupplierAddress] = useState('');

  // Product fields
  const [productCode, setProductCode] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [productName, setProductName] = useState('');
  const [unit, setUnit] = useState('Hộp');
  const [listPrice, setListPrice] = useState('0');
  const [memberPrice, setMemberPrice] = useState('');
  const [bulkPrice, setBulkPrice] = useState('');
  const [minBulkQuantity, setMinBulkQuantity] = useState('0');
  const [vatRate, setVatRate] = useState('0');
  const [isWeighted, setIsWeighted] = useState(false);
  const [barcode, setBarcode] = useState('');
  const [origin, setOrigin] = useState('');
  const [shelfLocation, setShelfLocation] = useState('');

  // Shared
  const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');

  useEffect(() => {
    if (!open) return;

    if (entity === 'categories') {
      const cat = initialData as CategoryItem | null;
      setCategoryCode(cat?.categoryCode ?? '');
      setCategoryName(cat?.categoryName ?? '');
      setCategoryDesc(cat?.description ?? '');
      setStatus((cat?.status as 'ACTIVE' | 'INACTIVE') ?? 'ACTIVE');
    } else if (entity === 'suppliers') {
      const sup = initialData as SupplierItem | null;
      setSupplierCode(sup?.supplierCode ?? '');
      setSupplierName(sup?.name ?? '');
      setSupplierPhone(sup?.phone ?? '');
      setSupplierEmail(sup?.email ?? '');
      setSupplierAddress(sup?.address ?? '');
      setStatus((sup?.status as 'ACTIVE' | 'INACTIVE') ?? 'ACTIVE');
    } else {
      const prod = initialData as ProductItem | null;
      setProductCode(prod?.productCode ?? '');
      setCategoryId(prod?.categoryId ?? '');
      setProductName(prod?.productName ?? '');
      setUnit(prod?.unit ?? 'Hộp');
      setListPrice(
        prod ? formatThousands(Math.round(Number(prod.listPrice))) : '0',
      );
      setMemberPrice(
        prod?.memberPrice !== null && prod?.memberPrice !== undefined
          ? formatThousands(Math.round(Number(prod.memberPrice)))
          : '',
      );
      setBulkPrice(
        prod?.bulkPrice !== null && prod?.bulkPrice !== undefined
          ? formatThousands(Math.round(Number(prod.bulkPrice)))
          : '',
      );
      setMinBulkQuantity(
        prod ? String(Number(prod.minBulkQuantity)) : '0',
      );
      setVatRate(prod ? String(Number(prod.vatRate)) : '0');
      setIsWeighted(prod?.isWeighted ?? false);
      setBarcode(prod?.barcode ?? '');
      setOrigin(prod?.origin ?? '');
      setShelfLocation(prod?.shelfLocation ?? '');
      setStatus((prod?.status as 'ACTIVE' | 'INACTIVE') ?? 'ACTIVE');
    }
  }, [open, entity, initialData]);

  useEffect(() => {
    if (open && entity === 'products' && !initialData && !categoryId && categories.length > 0) {
      setCategoryId(categories[0].categoryId);
    }
  }, [open, entity, initialData, categoryId, categories]);

  if (!open) return null;

  const titleMap: Record<EditableEntity, string> = {
    products: isEdit ? 'Cập nhật sản phẩm' : 'Thêm sản phẩm mới',
    categories: isEdit ? 'Cập nhật ngành hàng' : 'Thêm ngành hàng mới',
    suppliers: isEdit ? 'Cập nhật nhà cung cấp' : 'Thêm nhà cung cấp mới',
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (entity === 'categories') {
      const cat = initialData as CategoryItem | null;
      onSubmit(
        isEdit
          ? {
              categoryName: categoryName.trim(),
              description: categoryDesc.trim() || undefined,
              status,
              version: cat?.version ?? 1,
            }
          : {
              categoryCode: categoryCode.trim().toUpperCase(),
              categoryName: categoryName.trim(),
              description: categoryDesc.trim() || undefined,
            },
      );
    } else if (entity === 'suppliers') {
      onSubmit(
        isEdit
          ? {
              name: supplierName.trim(),
              phone: supplierPhone.trim() || undefined,
              email: supplierEmail.trim() || undefined,
              address: supplierAddress.trim() || undefined,
              status,
            }
          : {
              supplierCode: supplierCode.trim().toUpperCase(),
              name: supplierName.trim(),
              phone: supplierPhone.trim() || undefined,
              email: supplierEmail.trim() || undefined,
              address: supplierAddress.trim() || undefined,
            },
      );
    } else {
      const prod = initialData as ProductItem | null;
      const basePayload: Record<string, unknown> = {
        categoryId,
        productName: productName.trim(),
        unit: unit.trim(),
        listPrice: parseFormattedNumber(listPrice) ?? 0,
        memberPrice: parseFormattedNumber(memberPrice) ?? null,
        bulkPrice: parseFormattedNumber(bulkPrice) ?? null,
        minBulkQuantity: Number(minBulkQuantity) || 0,
        vatRate: Number(vatRate) || 0,
        isWeighted,
        barcode: barcode.trim() || null,
        origin: origin.trim() || null,
        shelfLocation: shelfLocation.trim() || null,
      };
      if (isEdit) {
        onSubmit({
          ...basePayload,
          status,
          version: prod?.version ?? 1,
        });
      } else {
        onSubmit({
          ...basePayload,
          productCode: productCode.trim().toUpperCase(),
        });
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-panel border border-border bg-surface shadow-popover">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <h2 className="font-display text-[17px] font-semibold text-ink">
              {titleMap[entity]}
            </h2>
            {isEdit && entity !== 'suppliers' ? (
              <span className="rounded-badge border border-border bg-canvas px-2 py-0.5 font-mono text-[11px] text-ink-secondary">
                v{(initialData as ProductItem | CategoryItem).version}
              </span>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-border text-ink-secondary hover:bg-canvas"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {errorMessage ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-status-danger/40 bg-status-danger-bg px-3.5 py-2.5 text-[13px] text-status-danger">
              <span>{errorMessage}</span>
              {isConflict ? (
                <button
                  type="button"
                  onClick={onReloadConflict}
                  className="rounded-control border border-status-danger bg-surface px-2.5 py-1 text-[12px] font-medium text-status-danger hover:bg-canvas"
                >
                  Tải lại dữ liệu mới
                </button>
              ) : null}
            </div>
          ) : null}

          {entity === 'categories' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-[13px] font-medium text-ink">
                Mã ngành hàng (*)
                <input
                  type="text"
                  required
                  disabled={isEdit}
                  value={categoryCode}
                  onChange={(e) => setCategoryCode(e.target.value)}
                  placeholder="VD: NH01"
                  className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 font-mono text-[14px] text-ink disabled:bg-canvas disabled:text-ink-muted focus:border-primary focus:outline-none"
                />
              </label>
              <label className="block text-[13px] font-medium text-ink">
                Tên ngành hàng (*)
                <input
                  type="text"
                  required
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  placeholder="VD: Sữa & Đồ uống"
                  className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
                />
              </label>
              <label className="block text-[13px] font-medium text-ink sm:col-span-2">
                Mô tả
                <input
                  type="text"
                  value={categoryDesc}
                  onChange={(e) => setCategoryDesc(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
                />
              </label>
              {isEdit ? (
                <label className="block text-[13px] font-medium text-ink">
                  Trạng thái
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as 'ACTIVE' | 'INACTIVE')
                    }
                    className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
                  >
                    <option value="ACTIVE">Hoạt động</option>
                    <option value="INACTIVE">Ngừng hoạt động</option>
                  </select>
                </label>
              ) : null}
            </div>
          ) : entity === 'suppliers' ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-[13px] font-medium text-ink">
                Mã nhà cung cấp (*)
                <input
                  type="text"
                  required
                  disabled={isEdit}
                  value={supplierCode}
                  onChange={(e) => setSupplierCode(e.target.value)}
                  placeholder="VD: NCC01"
                  className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 font-mono text-[14px] text-ink disabled:bg-canvas disabled:text-ink-muted focus:border-primary focus:outline-none"
                />
              </label>
              <label className="block text-[13px] font-medium text-ink">
                Tên nhà cung cấp (*)
                <input
                  type="text"
                  required
                  value={supplierName}
                  onChange={(e) => setSupplierName(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
                />
              </label>
              <label className="block text-[13px] font-medium text-ink">
                Số điện thoại
                <input
                  type="text"
                  value={supplierPhone}
                  onChange={(e) => setSupplierPhone(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
                />
              </label>
              <label className="block text-[13px] font-medium text-ink">
                Email
                <input
                  type="email"
                  value={supplierEmail}
                  onChange={(e) => setSupplierEmail(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
                />
              </label>
              <label className="block text-[13px] font-medium text-ink sm:col-span-2">
                Địa chỉ
                <input
                  type="text"
                  value={supplierAddress}
                  onChange={(e) => setSupplierAddress(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
                />
              </label>
              {isEdit ? (
                <label className="block text-[13px] font-medium text-ink">
                  Trạng thái
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as 'ACTIVE' | 'INACTIVE')
                    }
                    className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
                  >
                    <option value="ACTIVE">Hoạt động</option>
                    <option value="INACTIVE">Ngừng hoạt động</option>
                  </select>
                </label>
              ) : null}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label className="block text-[13px] font-medium text-ink">
                Mã SKU (*)
                <input
                  type="text"
                  required
                  disabled={isEdit}
                  value={productCode}
                  onChange={(e) => setProductCode(e.target.value)}
                  placeholder="VD: SP0012"
                  className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 font-mono text-[14px] text-ink disabled:bg-canvas disabled:text-ink-muted focus:border-primary focus:outline-none"
                />
              </label>
              <label className="block text-[13px] font-medium text-ink">
                Ngành hàng (*)
                <select
                  required
                  value={categoryId}
                  onChange={(e) => setCategoryId(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
                >
                  {categories.map((cat) => (
                    <option key={cat.categoryId} value={cat.categoryId}>
                      {cat.categoryCode} — {cat.categoryName}
                    </option>
                  ))}
                </select>
              </label>
              <label className="block text-[13px] font-medium text-ink sm:col-span-2">
                Tên sản phẩm (*)
                <input
                  type="text"
                  required
                  value={productName}
                  onChange={(e) => setProductName(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
                />
              </label>
              <label className="block text-[13px] font-medium text-ink">
                Đơn vị tính (*)
                <input
                  type="text"
                  required
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
                />
              </label>
              <div className="block text-[13px] font-medium text-ink">
                <span>Barcode</span>
                <div className="mt-1.5 flex gap-1.5">
                  <input
                    type="text"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    placeholder="8934673..."
                    className="h-10 flex-1 rounded-control border border-border-strong bg-surface px-3 font-mono text-[14px] text-ink focus:border-primary focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setScannerOpen(true)}
                    title="Quét bằng camera"
                    className="inline-flex h-10 items-center gap-1 rounded-control border border-border-strong bg-surface px-2.5 text-[13px] text-ink hover:bg-canvas"
                  >
                    <ScanBarcode className="h-4 w-4 text-primary" />
                  </button>
                </div>
              </div>
              <label className="block text-[13px] font-medium text-ink">
                Giá bán lẻ Tier 1 (VNĐ) (*)
                <input
                  type="text"
                  inputMode="numeric"
                  required
                  value={listPrice}
                  onChange={(e) =>
                    setListPrice(formatThousands(e.target.value) || '0')
                  }
                  className="tabular-price mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
                />
              </label>
              <label className="block text-[13px] font-medium text-ink">
                Giá thành viên Tier 2 (VNĐ)
                <input
                  type="text"
                  inputMode="numeric"
                  value={memberPrice}
                  onChange={(e) =>
                    setMemberPrice(formatThousands(e.target.value))
                  }
                  placeholder="Để trống nếu không áp dụng"
                  className="tabular-price mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
                />
              </label>
              <label className="block text-[13px] font-medium text-ink">
                Giá sỉ Tier 3 (VNĐ)
                <input
                  type="text"
                  inputMode="numeric"
                  value={bulkPrice}
                  onChange={(e) =>
                    setBulkPrice(formatThousands(e.target.value))
                  }
                  placeholder="Để trống nếu không áp dụng"
                  className="tabular-price mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
                />
              </label>
              <label className="block text-[13px] font-medium text-ink">
                SL sỉ tối thiểu
                <input
                  type="number"
                  min={0}
                  step="0.001"
                  value={minBulkQuantity}
                  onChange={(e) => setMinBulkQuantity(e.target.value)}
                  className="tabular-price mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
                />
              </label>
              <label className="block text-[13px] font-medium text-ink">
                Thuế VAT (%)
                <input
                  type="number"
                  min={0}
                  max={100}
                  step="0.1"
                  value={vatRate}
                  onChange={(e) => setVatRate(e.target.value)}
                  className="tabular-price mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
                />
              </label>
              <label className="block text-[13px] font-medium text-ink">
                Vị trí kệ (Kiosk)
                <input
                  type="text"
                  value={shelfLocation}
                  onChange={(e) => setShelfLocation(e.target.value)}
                  placeholder="VD: Kệ A2"
                  className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
                />
              </label>
              <label className="block text-[13px] font-medium text-ink">
                Xuất xứ
                <input
                  type="text"
                  value={origin}
                  onChange={(e) => setOrigin(e.target.value)}
                  placeholder="VD: Việt Nam"
                  className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
                />
              </label>
              <div className="flex items-center gap-4 pt-6">
                <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-ink">
                  <input
                    type="checkbox"
                    checked={isWeighted}
                    onChange={(e) => setIsWeighted(e.target.checked)}
                    className="h-4 w-4 rounded border-border-strong text-primary focus:ring-primary"
                  />
                  <span>Hàng cân ký (POS)</span>
                </label>
              </div>
              {isEdit ? (
                <label className="block text-[13px] font-medium text-ink">
                  Trạng thái
                  <select
                    value={status}
                    onChange={(e) =>
                      setStatus(e.target.value as 'ACTIVE' | 'INACTIVE')
                    }
                    className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
                  >
                    <option value="ACTIVE">Hoạt động</option>
                    <option value="INACTIVE">Ngừng hoạt động</option>
                  </select>
                </label>
              ) : null}
            </div>
          )}

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center rounded-control border border-border-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-canvas"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-9 items-center rounded-control bg-primary px-4 text-[14px] font-medium text-white hover:bg-primary-hover disabled:opacity-60"
            >
              {isSubmitting ? 'Đang lưu...' : isEdit ? 'Cập nhật' : 'Tạo mới'}
            </button>
          </div>
        </form>
      </div>

      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={(code) => setBarcode(code)}
        title="Quét Barcode sản phẩm"
      />
    </div>
  );
}
