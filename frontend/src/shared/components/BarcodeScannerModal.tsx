import { useEffect, useId, useRef, useState, type FormEvent } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, Keyboard, X } from 'lucide-react';

interface BarcodeScannerModalProps {
  open: boolean;
  onClose: () => void;
  onScan: (code: string) => void;
  title?: string;
  description?: string;
}

export function BarcodeScannerModal({
  open,
  onClose,
  onScan,
  title = 'Quét mã vạch / QR',
  description = 'Đưa mã vào khung hình camera hoặc nhập mã SKU / Barcode thủ công.',
}: BarcodeScannerModalProps) {
  const reactId = useId();
  const containerId = `emarket-scanner-${reactId.replace(/:/g, '')}`;
  const scannerRef = useRef<Html5Qrcode | null>(null);
  const hasHandledScanRef = useRef(false);

  const [mode, setMode] = useState<'camera' | 'manual'>('camera');
  const [manualCode, setManualCode] = useState('');
  const [cameraError, setCameraError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      hasHandledScanRef.current = false;
      setCameraError(null);
      setManualCode('');
      return;
    }

    if (mode !== 'camera') {
      return;
    }

    let isMounted = true;
    const scanner = new Html5Qrcode(containerId);
    scannerRef.current = scanner;

    scanner
      .start(
        { facingMode: 'environment' },
        { fps: 10, qrbox: { width: 240, height: 150 } },
        (decodedText) => {
          if (!isMounted || hasHandledScanRef.current) return;
          hasHandledScanRef.current = true;
          const cleaned = decodedText.trim();
          onScan(cleaned);
          onClose();
        },
        () => {
          // Ignore per-frame decode misses
        },
      )
      .catch(() => {
        if (!isMounted) return;
        setCameraError(
          'Không thể mở camera (trình duyệt yêu cầu quyền camera qua HTTPS hoặc localhost). Bạn có thể nhập mã thủ công bên dưới.',
        );
      });

    return () => {
      isMounted = false;
      const active = scannerRef.current;
      scannerRef.current = null;
      if (active) {
        if (active.isScanning) {
          active
            .stop()
            .then(() => active.clear())
            .catch(() => undefined);
        } else {
          try {
            active.clear();
          } catch {
            // ignore cleanup errors
          }
        }
      }
    };
  }, [open, mode, containerId, onScan, onClose]);

  if (!open) return null;

  const handleManualSubmit = (event: FormEvent) => {
    event.preventDefault();
    const cleaned = manualCode.trim();
    if (!cleaned) return;
    onScan(cleaned);
    setManualCode('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={`${containerId}-title`}
    >
      <div className="w-full max-w-md rounded-panel border border-border bg-surface shadow-popover">
        <div className="flex items-start justify-between gap-3 border-b border-border px-5 py-4">
          <div>
            <h2
              id={`${containerId}-title`}
              className="font-display text-[17px] font-semibold text-ink"
            >
              {title}
            </h2>
            <p className="mt-0.5 text-[13px] text-ink-secondary">{description}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-border text-ink-secondary hover:bg-canvas hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex border-b border-border px-5">
          <button
            type="button"
            onClick={() => {
              setCameraError(null);
              setMode('camera');
            }}
            className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-[13px] font-medium transition-colors ${
              mode === 'camera'
                ? 'border-primary text-primary'
                : 'border-transparent text-ink-secondary hover:text-ink'
            }`}
          >
            <Camera className="h-4 w-4" />
            Camera
          </button>
          <button
            type="button"
            onClick={() => setMode('manual')}
            className={`inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-[13px] font-medium transition-colors ${
              mode === 'manual'
                ? 'border-primary text-primary'
                : 'border-transparent text-ink-secondary hover:text-ink'
            }`}
          >
            <Keyboard className="h-4 w-4" />
            Nhập thủ công
          </button>
        </div>

        <div className="p-5">
          {mode === 'camera' ? (
            <div className="space-y-3">
              <div
                id={containerId}
                className="min-h-[220px] w-full overflow-hidden rounded-control border border-border bg-canvas"
              />
              {cameraError ? (
                <div className="rounded-control border border-accent/40 bg-accent-soft px-3 py-2.5 text-[13px] text-accent">
                  {cameraError}
                </div>
              ) : null}
            </div>
          ) : (
            <form onSubmit={handleManualSubmit} className="space-y-3">
              <label className="block text-[13px] font-medium text-ink">
                Mã SKU hoặc Barcode
                <input
                  type="text"
                  autoFocus
                  value={manualCode}
                  onChange={(event) => setManualCode(event.target.value)}
                  placeholder="Ví dụ: SP0012 hoặc 8934673123456"
                  className="mt-1.5 h-11 w-full rounded-control border border-border-strong bg-surface px-3 font-mono text-[14px] text-ink placeholder:font-sans placeholder:text-ink-muted focus:border-primary focus:outline-none"
                />
              </label>
              <button
                type="submit"
                className="inline-flex h-11 w-full items-center justify-center rounded-control bg-primary px-4 text-[14px] font-medium text-white hover:bg-primary-hover"
              >
                Xác nhận mã
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
