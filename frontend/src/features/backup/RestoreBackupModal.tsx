import { useState, type FormEvent } from 'react';
import { AlertTriangle, RotateCcw, X } from 'lucide-react';
import { formatDateTime } from '@/shared/lib/formatters';
import type { BackupFileItem } from './backupApi';

interface RestoreBackupModalProps {
  open: boolean;
  selectedFile: BackupFileItem | null;
  availableFiles: BackupFileItem[];
  isSubmitting: boolean;
  errorMessage: string | null;
  onClose: () => void;
  onSubmit: (payload: { backupId: string; password: string }) => void;
}

export function RestoreBackupModal({
  open,
  selectedFile,
  availableFiles,
  isSubmitting,
  errorMessage,
  onClose,
  onSubmit,
}: RestoreBackupModalProps) {
  const [backupId, setBackupId] = useState(
    selectedFile?.backupId ?? availableFiles[0]?.backupId ?? '',
  );
  const [password, setPassword] = useState('');

  if (!open) return null;

  const activeId = backupId || selectedFile?.backupId || availableFiles[0]?.backupId || '';

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!activeId || !password.trim()) return;
    onSubmit({ backupId: activeId, password });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/30 p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="w-full max-w-lg rounded-panel border border-border bg-surface shadow-popover">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2">
            <RotateCcw className="h-5 w-5 text-accent" />
            <h2 className="font-display text-[17px] font-semibold text-ink">
              Khôi phục dữ liệu (Safe Restore)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setPassword('');
              onClose();
            }}
            className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-border text-ink-secondary hover:bg-canvas"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <div className="flex gap-2.5 rounded-control border border-accent/40 bg-accent-soft px-3.5 py-3 text-[13px] text-accent">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            <div>
              Hệ thống sẽ tự động bật <strong>chế độ bảo trì (HTTP 503)</strong>,
              tạo bản sao lưu an toàn tạm thời trước khi ghi đè{' '}
              <span className="font-mono">eMarketDB</span>. Nhập sai mật khẩu quá
              3 lần sẽ bị khóa tạm thao tác.
            </div>
          </div>

          <label className="block text-[13px] font-medium text-ink">
            Chọn bản sao lưu hợp lệ
            <select
              required
              value={activeId}
              onChange={(e) => setBackupId(e.target.value)}
              className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 font-mono text-[13px] text-ink focus:border-primary focus:outline-none"
            >
              {availableFiles.map((file) => (
                <option key={file.backupId} value={file.backupId}>
                  {file.fileName} ({formatDateTime(file.createdAt)})
                </option>
              ))}
            </select>
          </label>

          <label className="block text-[13px] font-medium text-ink">
            Mật khẩu xác thực SuperAdmin (*)
            <input
              type="password"
              required
              autoFocus
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Nhập mật khẩu tài khoản SuperAdmin..."
              className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
            />
          </label>

          {errorMessage ? (
            <div className="rounded-control border border-status-danger/40 bg-status-danger-bg px-3.5 py-2.5 text-[13px] text-status-danger">
              {errorMessage}
            </div>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={() => {
                setPassword('');
                onClose();
              }}
              className="inline-flex h-9 items-center rounded-control border border-border-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-canvas"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !activeId}
              className="inline-flex h-9 items-center gap-1.5 rounded-control bg-primary px-4 text-[14px] font-medium text-white hover:bg-primary-hover disabled:opacity-60"
            >
              <RotateCcw className="h-4 w-4" />
              <span>
                {isSubmitting ? 'Đang khôi phục...' : 'Xác nhận khôi phục'}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
