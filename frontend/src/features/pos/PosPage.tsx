import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Camera,
  LayoutGrid,
  Minus,
  Plus,
  Search,
  Trash2,
  UserCheck,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { BarcodeScannerModal } from '@/shared/components/BarcodeScannerModal';
import { ConfirmPinDialog } from '@/shared/components/ConfirmPinDialog';
import { formatVnd } from '@/shared/lib/formatters';

type PricingTier = 'TIER_1_RETAIL' | 'TIER_2_MEMBER' | 'TIER_3_BULK';

interface SamplePosProduct {
  id: string;
  sku: string;
  barcode: string;
  name: string;
  category: string;
  unit: string;
  listPrice: number;
  memberPrice: number;
  bulkPrice: number;
  minBulkQty: number;
}

interface CartLine {
  product: SamplePosProduct;
  quantity: number;
}

const CATEGORIES = ['Tất cả', 'Sữa & Đồ uống', 'Thực phẩm tươi', 'Đồ khô'];

// Dữ liệu mẫu Pha 0 — sẽ thay bằng API /api/v1/pos/products/resolve ở Pha 1A
const SAMPLE_PRODUCTS: SamplePosProduct[] = [
  {
    id: '1',
    sku: 'SP0012',
    barcode: '8934673123456',
    name: 'Sữa tươi tiệt trùng Vinamilk 1L',
    category: 'Sữa & Đồ uống',
    unit: 'Hộp',
    listPrice: 34000,
    memberPrice: 31500,
    bulkPrice: 29500,
    minBulkQty: 6,
  },
  {
    id: '2',
    sku: 'SP0018',
    barcode: '8935049501234',
    name: 'Táo Fuji nhập khẩu',
    category: 'Thực phẩm tươi',
    unit: 'Kg',
    listPrice: 118000,
    memberPrice: 109000,
    bulkPrice: 98000,
    minBulkQty: 3,
  },
  {
    id: '3',
    sku: 'SP0024',
    barcode: '8934563138165',
    name: 'Gạo ST25 thượng hạng 5kg',
    category: 'Đồ khô',
    unit: 'Túi',
    listPrice: 195000,
    memberPrice: 185000,
    bulkPrice: 175000,
    minBulkQty: 4,
  },
  {
    id: '4',
    sku: 'SP0031',
    barcode: '8934588012112',
    name: 'Nước khoáng Lavie 1.5L',
    category: 'Sữa & Đồ uống',
    unit: 'Chai',
    listPrice: 12000,
    memberPrice: 11000,
    bulkPrice: 9500,
    minBulkQty: 12,
  },
  {
    id: '5',
    sku: 'SP0040',
    barcode: '8936017362019',
    name: 'Sữa chua Hy Lạp 500g',
    category: 'Sữa & Đồ uống',
    unit: 'Hũ',
    listPrice: 68000,
    memberPrice: 62000,
    bulkPrice: 58000,
    minBulkQty: 5,
  },
  {
    id: '6',
    sku: 'SP0055',
    barcode: '8936079123001',
    name: 'Dầu ô liu nguyên chất 500ml',
    category: 'Đồ khô',
    unit: 'Chai',
    listPrice: 285000,
    memberPrice: 268000,
    bulkPrice: 249000,
    minBulkQty: 3,
  },
];

const TIER_LABEL: Record<PricingTier, string> = {
  TIER_1_RETAIL: 'Tier 1 · Bán lẻ',
  TIER_2_MEMBER: 'Tier 2 · Thành viên',
  TIER_3_BULK: 'Tier 3 · Giá sỉ',
};

function resolvePrice(product: SamplePosProduct, qty: number, hasMember: boolean) {
  if (product.bulkPrice && qty >= product.minBulkQty) {
    return { unitPrice: product.bulkPrice, tier: 'TIER_3_BULK' as PricingTier };
  }
  if (hasMember && product.memberPrice) {
    return { unitPrice: product.memberPrice, tier: 'TIER_2_MEMBER' as PricingTier };
  }
  return { unitPrice: product.listPrice, tier: 'TIER_1_RETAIL' as PricingTier };
}

export function PosPage() {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator === 'undefined' ? true : navigator.onLine,
  );
  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('Tất cả');
  const [hasMember, setHasMember] = useState(true);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [cart, setCart] = useState<CartLine[]>([
    { product: SAMPLE_PRODUCTS[0], quantity: 2 },
    { product: SAMPLE_PRODUCTS[1], quantity: 3 },
  ]);

  const [pinDialogState, setPinDialogState] = useState<{
    open: boolean;
    mode: 'VOID_BILL' | 'REMOVE_ITEM';
    itemId?: string;
    amount: number;
  }>({ open: false, mode: 'VOID_BILL', amount: 0 });
  const [statusNotice, setStatusNotice] = useState<string | null>(null);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    return SAMPLE_PRODUCTS.filter((item) => {
      const matchCat = activeCategory === 'Tất cả' || item.category === activeCategory;
      const matchText =
        !keyword ||
        item.name.toLowerCase().includes(keyword) ||
        item.sku.toLowerCase().includes(keyword) ||
        item.barcode.includes(keyword);
      return matchCat && matchText;
    });
  }, [search, activeCategory]);

  const addProduct = (product: SamplePosProduct) => {
    setStatusNotice(null);
    setCart((prev) => {
      const existing = prev.find((line) => line.product.id === product.id);
      if (existing) {
        return prev.map((line) =>
          line.product.id === product.id ? { ...line, quantity: line.quantity + 1 } : line,
        );
      }
      return [...prev, { product, quantity: 1 }];
    });
  };

  const updateQuantity = (productId: string, delta: number) => {
    setCart((prev) =>
      prev
        .map((line) =>
          line.product.id === productId
            ? { ...line, quantity: Math.max(0, line.quantity + delta) }
            : line,
        )
        .filter((line) => line.quantity > 0),
    );
  };

  const requestRemoveItem = (line: CartLine) => {
    const priced = resolvePrice(line.product, line.quantity, hasMember);
    const lineTotal = priced.unitPrice * line.quantity;
    if (lineTotal > 500_000) {
      setPinDialogState({
        open: true,
        mode: 'REMOVE_ITEM',
        itemId: line.product.id,
        amount: lineTotal,
      });
      return;
    }
    setCart((prev) => prev.filter((item) => item.product.id !== line.product.id));
  };

  const handleScanCode = (code: string) => {
    const found = SAMPLE_PRODUCTS.find(
      (item) => item.sku.toLowerCase() === code.toLowerCase() || item.barcode === code,
    );
    if (found) {
      addProduct(found);
      setStatusNotice(`Đã thêm ${found.name} (${found.sku}).`);
    } else {
      setSearch(code);
      setStatusNotice(`Không tìm thấy trong dữ liệu mẫu: ${code}.`);
    }
  };

  const subtotal = useMemo(() => {
    return cart.reduce((sum, line) => {
      const { unitPrice } = resolvePrice(line.product, line.quantity, hasMember);
      return sum + unitPrice * line.quantity;
    }, 0);
  }, [cart, hasMember]);

  const handlePinConfirm = () => {
    if (pinDialogState.mode === 'VOID_BILL') {
      setCart([]);
      setStatusNotice('[MS01] Đã hủy đơn nháp (Void Bill) sau xác nhận Quản lý ca (mô phỏng Pha 0).');
    } else if (pinDialogState.itemId) {
      setCart((prev) => prev.filter((item) => item.product.id !== pinDialogState.itemId));
      setStatusNotice('[MS01] Đã xóa dòng hàng > 500.000đ sau xác nhận PIN (mô phỏng Pha 0).');
    }
    setPinDialogState({ open: false, mode: 'VOID_BILL', amount: 0 });
  };

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="flex h-14 items-center justify-between border-b border-border bg-surface px-4 lg:px-6">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[2px] bg-primary" />
          <span className="font-display text-[17px] font-semibold tracking-tight text-ink">
            eMarket POS
          </span>
          <span className="hidden rounded-badge border border-border px-2 py-0.5 text-[12px] text-ink-secondary sm:inline-block">
            Ca #12 · Chi nhánh Cầu Giấy
          </span>
          <span className="rounded-badge border border-accent/40 bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
            Dữ liệu mẫu Pha 0
          </span>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-badge border px-2.5 py-1 text-[12px] font-medium ${
              isOnline
                ? 'border-primary/30 bg-primary-soft text-status-success'
                : 'border-accent/40 bg-accent-soft text-accent'
            }`}
          >
            {isOnline ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            <span>{isOnline ? 'Online · Sẵn sàng' : 'Offline · Hàng đợi IndexedDB'}</span>
          </span>
          <Link
            to="/admin/catalog"
            className="inline-flex h-9 items-center gap-1.5 rounded-control border border-border-strong bg-surface px-3 text-[13px] font-medium text-ink hover:bg-canvas"
          >
            <LayoutGrid className="h-4 w-4 text-ink-secondary" />
            <span className="hidden sm:inline">Quản trị</span>
          </Link>
        </div>
      </header>

      <div className="grid flex-1 grid-cols-1 lg:grid-cols-[minmax(0,65%)_minmax(340px,35%)]">
        {/* Left column: Search, Categories & Product Grid */}
        <section className="flex flex-col border-b border-border p-4 lg:border-b-0 lg:border-r lg:p-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[220px]">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Quét hoặc nhập SKU, barcode, tên sản phẩm..."
                className="h-12 w-full rounded-control border border-border-strong bg-surface pl-10 pr-4 text-[16px] text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
              />
            </div>
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="inline-flex h-12 min-w-[128px] items-center justify-center gap-2 rounded-control border border-border-strong bg-surface px-4 text-[15px] font-medium text-ink hover:bg-canvas"
            >
              <Camera className="h-4 w-4 text-primary" />
              <span>Quét mã</span>
            </button>
          </div>

          <div className="mt-3 flex flex-wrap gap-2 border-b border-border pb-3">
            {CATEGORIES.map((category) => {
              const active = activeCategory === category;
              return (
                <button
                  key={category}
                  type="button"
                  onClick={() => setActiveCategory(category)}
                  className={`min-h-[40px] rounded-control border px-3.5 text-[14px] font-medium transition-colors ${
                    active
                      ? 'border-primary bg-primary-soft text-primary'
                      : 'border-border bg-surface text-ink-secondary hover:border-border-strong hover:text-ink'
                  }`}
                >
                  {category}
                </button>
              );
            })}
          </div>

          {statusNotice ? (
            <div className="mt-3 rounded-control border border-border bg-surface px-3 py-2 text-[13px] text-ink-secondary">
              {statusNotice}
            </div>
          ) : null}

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {filteredProducts.map((product) => (
              <button
                key={product.id}
                type="button"
                onClick={() => addProduct(product)}
                className="flex min-h-[124px] flex-col justify-between rounded-panel border border-border bg-surface p-3.5 text-left transition-colors hover:border-primary"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[12px] text-ink-muted">{product.sku}</span>
                    <span className="text-[12px] text-ink-muted">{product.unit}</span>
                  </div>
                  <p className="mt-1.5 line-clamp-2 font-display text-[16px] font-medium leading-snug text-ink">
                    {product.name}
                  </p>
                </div>

                <div className="mt-3 flex items-end justify-between gap-2 border-t border-border pt-2.5">
                  <div>
                    <p className="tabular-price font-display text-[18px] font-semibold text-ink">
                      {formatVnd(product.listPrice)}
                    </p>
                    <p className="tabular-price text-[12px] text-accent">
                      TV: {formatVnd(product.memberPrice)}
                    </p>
                  </div>
                  <span className="rounded-badge border border-accent/40 bg-accent-soft px-1.5 py-0.5 text-[11px] font-medium text-accent">
                    Sỉ ≥ {product.minBulkQty}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Right column: Sticky Cart & Checkout Panel */}
        <aside className="flex flex-col bg-surface">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div className="flex items-center gap-2 text-[14px]">
              <UserCheck className={`h-4 w-4 ${hasMember ? 'text-primary' : 'text-ink-muted'}`} />
              <span className="font-medium text-ink">
                {hasMember ? 'Nguyễn Minh Anh · ELITE' : 'Khách vãng lai'}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setHasMember((prev) => !prev)}
              className="rounded-control border border-border-strong px-2.5 py-1 text-[12px] font-medium text-ink-secondary hover:bg-canvas hover:text-ink"
            >
              {hasMember ? 'Đổi khách lẻ' : 'Gắn hội viên'}
            </button>
          </div>

          <div className="flex-1 divide-y divide-border overflow-y-auto px-4">
            {cart.length === 0 ? (
              <div className="py-16 text-center text-[14px] text-ink-muted">
                Chưa có sản phẩm trong đơn. Chọn mặt hàng hoặc quét mã để bắt đầu.
              </div>
            ) : (
              cart.map((line) => {
                const priced = resolvePrice(line.product, line.quantity, hasMember);
                const lineTotal = priced.unitPrice * line.quantity;
                const isPromotionalTier = priced.tier !== 'TIER_1_RETAIL';

                return (
                  <div key={line.product.id} className="py-3.5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-[15px] font-medium leading-snug text-ink">
                          {line.product.name}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2">
                          <span className="tabular-price text-[13px] text-ink-secondary">
                            {formatVnd(priced.unitPrice)} / {line.product.unit}
                          </span>
                          <span
                            className={`rounded-badge border px-1.5 py-0.5 text-[11px] font-medium ${
                              isPromotionalTier
                                ? 'border-accent/40 bg-accent-soft text-accent'
                                : 'border-border bg-canvas text-ink-secondary'
                            }`}
                          >
                            {TIER_LABEL[priced.tier]}
                          </span>
                        </div>
                      </div>
                      <p className="tabular-price shrink-0 font-display text-[16px] font-semibold text-ink">
                        {formatVnd(lineTotal)}
                      </p>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => updateQuantity(line.product.id, -1)}
                          aria-label={`Giảm ${line.product.name}`}
                          className="inline-flex h-12 w-12 items-center justify-center rounded-control border border-border-strong bg-surface text-ink hover:bg-canvas"
                        >
                          <Minus className="h-4 w-4" />
                        </button>
                        <span className="tabular-price w-10 text-center text-[16px] font-semibold text-ink">
                          {line.quantity}
                        </span>
                        <button
                          type="button"
                          onClick={() => updateQuantity(line.product.id, 1)}
                          aria-label={`Tăng ${line.product.name}`}
                          className="inline-flex h-12 w-12 items-center justify-center rounded-control border border-border-strong bg-surface text-ink hover:bg-canvas"
                        >
                          <Plus className="h-4 w-4" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => requestRemoveItem(line)}
                        aria-label={`Xóa ${line.product.name}`}
                        className="inline-flex h-12 w-12 items-center justify-center rounded-control border border-border text-ink-muted hover:border-status-danger/40 hover:bg-status-danger-bg hover:text-status-danger"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="border-t border-border bg-canvas p-4 space-y-3">
            <div className="flex items-center justify-between text-[14px] text-ink-secondary">
              <span>Số dòng hàng</span>
              <span className="tabular-price font-medium text-ink">{cart.length}</span>
            </div>
            <div className="flex items-baseline justify-between border-t border-border pt-3">
              <span className="font-display text-[15px] font-semibold text-ink">PHẢI THU</span>
              <span className="tabular-price font-display text-[28px] font-bold leading-none text-ink">
                {formatVnd(subtotal)}
              </span>
            </div>

            <div className="grid grid-cols-[140px_1fr] gap-2.5 pt-1">
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() =>
                  setPinDialogState({ open: true, mode: 'VOID_BILL', amount: subtotal })
                }
                className="min-h-[48px] rounded-control border border-border-strong bg-surface px-3 text-[14px] font-medium text-ink hover:bg-muted disabled:cursor-not-allowed disabled:opacity-45"
              >
                Hủy đơn (PIN)
              </button>
              <button
                type="button"
                disabled={cart.length === 0}
                onClick={() =>
                  setStatusNotice(
                    isOnline
                      ? `[MS01] Sẵn sàng thanh toán ${formatVnd(subtotal)} (API checkout gắn ở Pha 1A).`
                      : `[MS13] Đang ngoại tuyến — sẽ lưu tạm vào eMarketOfflineDB (Dexie).`,
                  )
                }
                className="min-h-[48px] rounded-control bg-primary px-4 text-[16px] font-semibold text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-45"
              >
                THANH TOÁN
              </button>
            </div>
          </div>
        </aside>
      </div>

      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={handleScanCode}
        title="Quét sản phẩm tại quầy POS"
      />

      <ConfirmPinDialog
        open={pinDialogState.open}
        onClose={() => setPinDialogState({ open: false, mode: 'VOID_BILL', amount: 0 })}
        onConfirm={handlePinConfirm}
        title={
          pinDialogState.mode === 'VOID_BILL'
            ? 'Xác nhận hủy đơn nháp (Void Bill)'
            : 'Xác nhận xóa món > 500.000đ'
        }
        amountLabel={pinDialogState.mode === 'VOID_BILL' ? 'Tổng giá trị đơn' : 'Thành tiền dòng hàng'}
        amountValue={pinDialogState.amount}
      />
    </div>
  );
}
