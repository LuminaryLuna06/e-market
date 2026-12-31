import { useCallback, useState, type FormEvent } from 'react';
import { CalendarClock, Camera, MapPin, RotateCcw, Search } from 'lucide-react';
import { BarcodeScannerModal } from '@/shared/components/BarcodeScannerModal';
import { formatDate, formatVnd } from '@/shared/lib/formatters';
import { useInactivityTimer } from './useInactivityTimer';

// Public DTO contract — NEVER exposes unit_cost or internal stock counts
interface KioskProductView {
  productCode: string;
  barcode: string;
  productName: string;
  unit: string;
  listPrice: number;
  memberPrice: number;
  origin: string;
  shelfLocation: string;
  nearestExpiryDate: string;
}

const KIOSK_TIMEOUT_MS = 45_000;

// Dữ liệu mẫu Pha 0 — kết nối GET /api/v1/kiosk/products ở Pha 1D
const SAMPLE_KIOSK_PRODUCTS: KioskProductView[] = [
  {
    productCode: 'SP0012',
    barcode: '8934673123456',
    productName: 'Sữa tươi tiệt trùng Vinamilk 1L',
    unit: 'Hộp',
    listPrice: 34000,
    memberPrice: 31500,
    origin: 'Việt Nam',
    shelfLocation: 'Kệ B2 · Tầng 3',
    nearestExpiryDate: '2027-05-18',
  },
  {
    productCode: 'SP0018',
    barcode: '8935049501234',
    productName: 'Táo Fuji nhập khẩu',
    unit: 'Kg',
    listPrice: 118000,
    memberPrice: 109000,
    origin: 'New Zealand',
    shelfLocation: 'Kệ A1 · Quầy tươi sống',
    nearestExpiryDate: '2027-01-12',
  },
  {
    productCode: 'SP0024',
    barcode: '8934563138165',
    productName: 'Gạo ST25 thượng hạng 5kg',
    unit: 'Túi',
    listPrice: 195000,
    memberPrice: 185000,
    origin: 'Sóc Trăng, Việt Nam',
    shelfLocation: 'Kệ D4 · Tầng 1',
    nearestExpiryDate: '2027-11-30',
  },
];

export function KioskPage() {
  const [isStandby, setIsStandby] = useState(true);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<KioskProductView | null>(null);
  const [notFoundText, setNotFoundText] = useState<string | null>(null);
  const [scannerOpen, setScannerOpen] = useState(false);

  const resetToStandby = useCallback(() => {
    setQuery('');
    setSelected(null);
    setNotFoundText(null);
    setScannerOpen(false);
    setIsStandby(true);
  }, []);

  const { secondsLeft, resetTimer } = useInactivityTimer(
    KIOSK_TIMEOUT_MS,
    !isStandby,
    resetToStandby,
  );

  const lookupProduct = (rawInput: string) => {
    const keyword = rawInput.trim().toLowerCase();
    setIsStandby(false);
    resetTimer();
    if (!keyword) {
      setSelected(SAMPLE_KIOSK_PRODUCTS[0]);
      setNotFoundText(null);
      return;
    }

    const found = SAMPLE_KIOSK_PRODUCTS.find(
      (item) =>
        item.productCode.toLowerCase() === keyword ||
        item.barcode === keyword ||
        item.productName.toLowerCase().includes(keyword),
    );

    if (found) {
      setSelected(found);
      setNotFoundText(null);
    } else {
      setSelected(null);
      setNotFoundText(`Không tìm thấy sản phẩm cho "${rawInput.trim()}". Thử mã SP0012 hoặc SP0018.`);
    }
  };

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    lookupProduct(query);
  };

  const progressPct = Math.max(0, Math.min(100, (secondsLeft / 45) * 100));

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-ink">
      <header className="flex h-16 items-center justify-between border-b border-border bg-surface px-6">
        <div className="flex items-center gap-2.5">
          <span aria-hidden="true" className="h-3 w-3 rounded-[2px] bg-primary" />
          <span className="font-display text-[19px] font-semibold tracking-tight text-ink">
            eMarket
          </span>
          <span className="text-[14px] text-ink-secondary">· Chi nhánh Cầu Giấy</span>
        </div>
        {!isStandby ? (
          <button
            type="button"
            onClick={resetToStandby}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-control border border-border-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-canvas"
          >
            <RotateCcw className="h-4 w-4 text-ink-secondary" />
            <span>Về màn chờ</span>
          </button>
        ) : null}
      </header>

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col justify-center px-5 py-10">
        {isStandby ? (
          <div className="rounded-panel border border-border bg-surface px-8 py-14 text-center">
            <p className="font-display text-[28px] font-semibold leading-snug text-ink sm:text-[32px]">
              Chạm hoặc quét mã để kiểm tra giá &amp; hạn sử dụng
            </p>
            <p className="mx-auto mt-3 max-w-lg text-[16px] text-ink-secondary">
              Trạm tra cứu công cộng không cần đăng nhập. Hiển thị giá niêm yết, giá thành viên,
              hạn sử dụng lô gần nhất (FEFO) và vị trí kệ hàng.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => {
                  setIsStandby(false);
                  setScannerOpen(true);
                }}
                className="inline-flex min-h-[54px] items-center gap-2.5 rounded-control bg-primary px-7 text-[17px] font-semibold text-white hover:bg-primary-hover"
              >
                <Camera className="h-5 w-5" />
                <span>Quét mã bằng camera</span>
              </button>
              <button
                type="button"
                onClick={() => lookupProduct('SP0012')}
                className="inline-flex min-h-[54px] items-center gap-2 rounded-control border border-border-strong bg-surface px-6 text-[16px] font-medium text-ink hover:bg-canvas"
              >
                <Search className="h-5 w-5 text-ink-secondary" />
                <span>Tra cứu theo tên / SKU</span>
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <form onSubmit={handleSearchSubmit} className="flex flex-wrap gap-2.5">
              <div className="relative min-w-[220px] flex-1">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted"
                />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    resetTimer();
                  }}
                  placeholder="Nhập tên, mã SKU (SP0012, SP0018...) hoặc barcode"
                  className="h-14 w-full rounded-control border border-border-strong bg-surface pl-12 pr-4 text-[17px] text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
                />
              </div>
              <button
                type="submit"
                className="inline-flex h-14 items-center justify-center rounded-control border border-border-strong bg-surface px-6 text-[16px] font-medium text-ink hover:bg-canvas"
              >
                Tìm kiếm
              </button>
              <button
                type="button"
                onClick={() => setScannerOpen(true)}
                className="inline-flex h-14 items-center justify-center gap-2 rounded-control bg-primary px-6 text-[16px] font-semibold text-white hover:bg-primary-hover"
              >
                <Camera className="h-5 w-5" />
                <span>Quét mã</span>
              </button>
            </form>

            {notFoundText ? (
              <div className="rounded-panel border border-accent/40 bg-accent-soft px-6 py-8 text-center text-[17px] text-accent">
                {notFoundText}
              </div>
            ) : null}

            {selected ? (
              <article className="rounded-panel border border-border bg-surface p-7 sm:p-9">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <span className="font-mono text-[14px] text-ink-muted">
                    SKU: {selected.productCode}
                  </span>
                  <span className="text-[14px] text-ink-secondary">
                    Xuất xứ: {selected.origin}
                  </span>
                </div>

                <h1 className="mt-2 font-display text-[26px] font-semibold leading-snug text-ink sm:text-[30px]">
                  {selected.productName}
                </h1>

                <div className="mt-7 flex flex-wrap items-baseline gap-x-10 gap-y-4 border-y border-border py-6">
                  <div>
                    <p className="text-[13px] font-medium text-ink-secondary">Giá niêm yết</p>
                    <p className="tabular-price mt-1 font-display text-[42px] font-bold leading-none text-ink sm:text-[48px]">
                      {formatVnd(selected.listPrice)}
                      <span className="ml-2 text-[18px] font-normal text-ink-secondary">
                        / {selected.unit}
                      </span>
                    </p>
                  </div>

                  <div>
                    <p className="text-[13px] font-medium text-accent">Giá thành viên (Tier 2)</p>
                    <p className="tabular-price mt-1 font-display text-[30px] font-semibold leading-none text-accent">
                      {formatVnd(selected.memberPrice)}
                    </p>
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="flex items-center gap-3 rounded-control border border-border bg-canvas px-4 py-3.5">
                    <CalendarClock className="h-5 w-5 shrink-0 text-primary" />
                    <div>
                      <p className="text-[13px] text-ink-secondary">HSD lô gần nhất (FEFO)</p>
                      <p className="tabular-price text-[18px] font-semibold text-ink">
                        {formatDate(selected.nearestExpiryDate)}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 rounded-control border border-border bg-canvas px-4 py-3.5">
                    <MapPin className="h-5 w-5 shrink-0 text-primary" />
                    <div>
                      <p className="text-[13px] text-ink-secondary">Vị trí quầy kệ</p>
                      <p className="text-[18px] font-semibold text-ink">{selected.shelfLocation}</p>
                    </div>
                  </div>
                </div>
              </article>
            ) : null}
          </div>
        )}
      </main>

      {!isStandby ? (
        <footer className="border-t border-border bg-surface px-6 py-3">
          <div className="mx-auto flex max-w-3xl items-center gap-4">
            <span className="tabular-price shrink-0 text-[13px] text-ink-secondary">
              Tự động về màn chờ sau {secondsLeft}s
            </span>
            <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
              <div
                className="h-full bg-primary transition-all duration-700 ease-linear"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </footer>
      ) : null}

      <BarcodeScannerModal
        open={scannerOpen}
        onClose={() => setScannerOpen(false)}
        onScan={(code) => {
          setQuery(code);
          lookupProduct(code);
        }}
        title="Quét mã vạch sản phẩm"
        description="Hệ thống chỉ hiển thị giá bán, HSD gần nhất (FEFO) và vị trí kệ."
      />
    </div>
  );
}
