import { useState, type FormEvent } from 'react';
import { ShieldAlert, X } from 'lucide-react';
import { formatVnd } from '@/shared/lib/formatters';

interface ConfirmPinDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (pin: string) => void | Promise<void>;
  title?: string;
  description?: string;
  amountLabel?: string;
  amountValue?: number;
  errorMessage?: string | null;
  isSubmitting?: boolean;
}

/**
 * Shift Manager PIN / password confirmation dialog required for Void Bill
 * or deleting draft line items above 500.000đ.
 */
export function ConfirmPinDialog({
  open,
  onClose,
  onConfirm,
  title = 'Xác nhận PIN Quản lý ca',
  description = 'Thao tác hủy đơn nháp (Void Bill) hoặc xóa món > 500.000đ cần xác thực từ Quản lý ca.',
  amountLabel,
  amountValue,
  errorMessage,
  isSubmitting = false,
}: ConfirmPinDialogProps) {
  const [pin, setPin] = useState('');

  if (!open) return null;

  const handleClose = () => {
    setPin('');
    onClose();
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const cleaned = pin.trim();
    if (!cleaned) return;
    await onConfirm(cleaned);
    setPin('');
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="confirm-pin-title"
    >
      <div className="w-full max-w-sm rounded-panel border border-border bg-surface shadow-popover">
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div className="flex items-start gap-2.5">
            <span className="mt-0.5 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-control border border-accent/30 bg-accent-soft text-accent">
              <ShieldAlert className="h-4 w-4" />
            </span>
            <div>
              <h2
                id="confirm-pin-title"
                className="font-display text-[16px] font-semibold text-ink"
              >
                {title}
              </h2>
              <p className="mt-0.5 text-[13px] text-ink-secondary">{description}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Đóng"
            className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-border text-ink-secondary hover:bg-canvas hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          {amountValue !== undefined ? (
            <div className="flex items-center justify-between rounded-control border border-border bg-canvas px-3 py-2 text-[13px]">
              <span className="text-ink-secondary">{amountLabel ?? 'Giá trị thao tác'}</span>
              <span className="tabular-price font-display text-[15px] font-semibold text-ink">
                {formatVnd(amountValue)}
              </span>
            </div>
          ) : null}

          <label className="block text-[13px] font-medium text-ink">
            Mã PIN / Mật khẩu Quản lý ca
            <input
              type="password"
              autoFocus
              required
              value={pin}
              onChange={(event) => setPin(event.target.value)}
              placeholder="Nhập PIN xác nhận..."
              className="mt-1.5 h-12 w-full rounded-control border border-border-strong bg-surface px-3 text-[16px] tracking-widest text-ink placeholder:text-[14px] placeholder:tracking-normal placeholder:text-ink-muted focus:border-primary focus:outline-none"
            />
          </label>

          {errorMessage ? (
            <p className="rounded-control border border-status-danger/30 bg-status-danger-bg px-3 py-2 text-[13px] text-status-danger">
              {errorMessage}
            </p>
          ) : null}

          <div className="flex items-center justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex h-10 items-center justify-center rounded-control border border-border-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-canvas"
            >
              Quay lại
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !pin.trim()}
              className="inline-flex h-10 items-center justify-center rounded-control bg-primary px-4 text-[14px] font-medium text-white hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
            >
              {isSubmitting ? 'Đang xác thực...' : 'Xác nhận'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
