import { QRCodeSVG } from 'qrcode.react';
import { Receipt } from 'lucide-react';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { formatDate, formatVnd } from '@/shared/lib/formatters';

interface PortalOrderRow {
  orderNo: string;
  purchasedAt: string;
  storeName: string;
  totalAmount: number;
  pointsEarned: number;
}

type LoyaltyTier = 'STANDARD' | 'ELITE' | 'VIP';

// Quy chuẩn viền nhấn trên cùng 3px trên thẻ nền trắng tối giản
const TIER_TOP_RULE: Record<LoyaltyTier, string> = {
  STANDARD: 'border-t-[3px] border-t-border-strong',
  ELITE: 'border-t-[3px] border-t-primary',
  VIP: 'border-t-[3px] border-t-[#D97706]',
};

// Dữ liệu mẫu Pha 0 — kết nối /api/v1/portal/* ở Pha 1D
const SAMPLE_MEMBER = {
  fullName: 'Nguyễn Minh Anh',
  cardCode: 'EMK-000128',
  phone: '0912 345 678',
  tier: 'ELITE' as LoyaltyTier,
  quarterSpend: 3_450_000,
  vipThreshold: 5_000_000,
  pointBalance: 420,
};

const SAMPLE_HISTORY: PortalOrderRow[] = [
  {
    orderNo: 'ORD-202612-0042',
    purchasedAt: '2026-12-28T18:15:00Z',
    storeName: 'Cầu Giấy',
    totalAmount: 172000,
    pointsEarned: 17,
  },
  {
    orderNo: 'ORD-202612-0031',
    purchasedAt: '2026-12-21T10:40:00Z',
    storeName: 'Cầu Giấy',
    totalAmount: 420000,
    pointsEarned: 42,
  },
  {
    orderNo: 'ORD-202612-0019',
    purchasedAt: '2026-12-11T19:05:00Z',
    storeName: 'Đống Đa',
    totalAmount: 685000,
    pointsEarned: 68,
  },
];

export function PortalPage() {
  const progressPct = Math.min(
    100,
    Math.round((SAMPLE_MEMBER.quarterSpend / SAMPLE_MEMBER.vipThreshold) * 100),
  );
  const remainingToVip = Math.max(0, SAMPLE_MEMBER.vipThreshold - SAMPLE_MEMBER.quarterSpend);

  return (
    <div className="min-h-screen bg-canvas px-4 py-6 text-ink">
      <div className="mx-auto max-w-[440px] space-y-4">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-[13px] text-ink-secondary">Cổng thành viên eMarket</p>
            <h1 className="font-display text-[20px] font-semibold text-ink">
              Xin chào, {SAMPLE_MEMBER.fullName}
            </h1>
          </div>
          <span className="rounded-badge border border-accent/40 bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
            Mẫu Pha 0
          </span>
        </header>

        {/* White minimalist member card with top Harvest Jade (#059669) rule for ELITE */}
        <section
          className={`rounded-panel border border-border-strong bg-surface p-5 ${TIER_TOP_RULE[SAMPLE_MEMBER.tier]}`}
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-[2px] bg-primary" />
              <span className="font-display text-[16px] font-semibold text-ink">eMarket</span>
            </div>
            <StatusBadge status={SAMPLE_MEMBER.tier} label={`Hạng ${SAMPLE_MEMBER.tier}`} />
          </div>

          <div className="my-5 flex flex-col items-center justify-center rounded-control border border-border bg-surface py-5">
            <QRCodeSVG
              value={SAMPLE_MEMBER.cardCode}
              size={168}
              level="M"
              bgColor="#FFFFFF"
              fgColor="#1F2933"
            />
            <p className="mt-3 font-mono text-[14px] font-medium text-ink">
              {SAMPLE_MEMBER.cardCode}
            </p>
            <p className="tabular-price mt-0.5 text-[13px] text-ink-secondary">
              {SAMPLE_MEMBER.phone}
            </p>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-3 text-[13px]">
            <span className="text-ink-secondary">Điểm khả dụng</span>
            <span className="tabular-price font-display text-[16px] font-semibold text-ink">
              {SAMPLE_MEMBER.pointBalance} điểm
            </span>
          </div>
        </section>

        {/* Quarterly spend progress toward VIP */}
        <section className="rounded-panel border border-border bg-surface p-4 space-y-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display text-[15px] font-semibold text-ink">
              Chi tiêu Quý 4
            </h2>
            <span className="tabular-price text-[14px] font-semibold text-ink">
              {formatVnd(SAMPLE_MEMBER.quarterSpend)} / {formatVnd(SAMPLE_MEMBER.vipThreshold)}
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${progressPct}%` }}
            />
          </div>

          <div className="flex items-center justify-between text-[13px] text-ink-secondary">
            <span>
              Còn <strong className="tabular-price text-ink">{formatVnd(remainingToVip)}</strong> để
              lên hạng VIP
            </span>
            <span className="tabular-price font-medium text-primary">{progressPct}%</span>
          </div>
        </section>

        {/* Read-only purchase history */}
        <section className="rounded-panel border border-border bg-surface">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <Receipt className="h-4 w-4 text-ink-secondary" />
            <h2 className="font-display text-[15px] font-semibold text-ink">
              Lịch sử mua sắm (Chỉ đọc)
            </h2>
          </div>

          <ul className="divide-y divide-border">
            {SAMPLE_HISTORY.map((order) => (
              <li key={order.orderNo} className="flex items-center justify-between px-4 py-3.5">
                <div>
                  <p className="font-mono text-[13px] font-medium text-ink">#{order.orderNo}</p>
                  <p className="mt-0.5 text-[12px] text-ink-secondary">
                    {formatDate(order.purchasedAt)} · {order.storeName}
                  </p>
                </div>
                <div className="text-right">
                  <p className="tabular-price font-display text-[15px] font-semibold text-ink">
                    {formatVnd(order.totalAmount)}
                  </p>
                  <p className="tabular-price text-[12px] text-primary">
                    +{order.pointsEarned} điểm
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
