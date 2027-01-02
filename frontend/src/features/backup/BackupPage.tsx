import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ChevronLeft,
  ChevronRight,
  HardDriveDownload,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import { AdminShell } from '@/shared/components/AdminShell';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { formatDateTime } from '@/shared/lib/formatters';
import { backupApi, type BackupFileItem } from './backupApi';
import { RestoreBackupModal } from './RestoreBackupModal';

function formatBytes(raw: string | number): string {
  const bytes = typeof raw === 'string' ? Number(raw) : raw;
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function BackupPage() {
  const queryClient = useQueryClient();

  const [scheduledTime, setScheduledTime] = useState('02:00');
  const [fileFormat, setFileFormat] = useState<'.bak' | '.zip'>('.bak');
  const [retentionDays, setRetentionDays] = useState(30);
  const [isEnabled, setIsEnabled] = useState(true);

  const [logOperationFilter, setLogOperationFilter] = useState('');
  const [logStatusFilter, setLogStatusFilter] = useState('');
  const [logPage, setLogPage] = useState(1);

  const [restoreOpen, setRestoreOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<BackupFileItem | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);

  const [notice, setNotice] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);

  const configQuery = useQuery({
    queryKey: ['backup', 'config'],
    queryFn: () => backupApi.getConfig(),
  });

  useEffect(() => {
    if (configQuery.data) {
      setScheduledTime(configQuery.data.scheduledTime);
      setFileFormat(configQuery.data.fileFormat);
      setRetentionDays(configQuery.data.retentionDays);
      setIsEnabled(configQuery.data.isEnabled);
    }
  }, [configQuery.data]);

  const filesQuery = useQuery({
    queryKey: ['backup', 'files'],
    queryFn: () => backupApi.listFiles({ status: 'Valid', page: 1, pageSize: 20 }),
  });

  const logsQuery = useQuery({
    queryKey: ['backup', 'logs', logOperationFilter, logStatusFilter, logPage],
    queryFn: () =>
      backupApi.listLogs({
        operationType: logOperationFilter || undefined,
        status: logStatusFilter || undefined,
        page: logPage,
        pageSize: 20,
      }),
  });

  const invalidateAll = () => {
    void queryClient.invalidateQueries({ queryKey: ['backup'] });
  };

  const updateConfigMutation = useMutation({
    mutationFn: () =>
      backupApi.updateConfig({
        scheduledTime,
        fileFormat,
        retentionDays,
        isEnabled,
      }),
    onSuccess: (res) => {
      setNotice({
        tone: 'success',
        text: `[${res.code}] Đã lưu cấu hình Daily Backup (${scheduledTime}, ${fileFormat}, giữ ${retentionDays} ngày).`,
      });
      invalidateAll();
    },
    onError: (err: any) => {
      setNotice({
        tone: 'error',
        text: err?.response?.data?.message || 'Không thể lưu cấu hình sao lưu.',
      });
    },
  });

  const runBackupMutation = useMutation({
    mutationFn: () => backupApi.runManualBackup(),
    onSuccess: (res) => {
      setNotice({
        tone: 'success',
        text: `[${res.code}] Đã sao lưu thành công tệp ${res.data.fileName}.`,
      });
      invalidateAll();
    },
    onError: (err: any) => {
      setNotice({
        tone: 'error',
        text: err?.response?.data?.message || 'Sao lưu dữ liệu thất bại.',
      });
    },
  });

  const restoreMutation = useMutation({
    mutationFn: (payload: { backupId: string; password: string }) =>
      backupApi.restore(payload),
    onSuccess: (res) => {
      setRestoreOpen(false);
      setRestoreError(null);
      setNotice({
        tone: 'success',
        text: `[${res.code}] Đã khôi phục dữ liệu từ ${res.data.restoredFile} trong ${(res.data.durationMs / 1000).toFixed(1)}s.`,
      });
      invalidateAll();
    },
    onError: (err: any) => {
      const code = err?.response?.data?.code;
      const msg = err?.response?.data?.message || 'Khôi phục dữ liệu thất bại.';
      setRestoreError(`[${code ?? 'ERR'}] ${msg}`);
    },
  });

  const totalLogPages = Math.max(
    1,
    Math.ceil((logsQuery.data?.total ?? 0) / 20),
  );
  const validFiles = filesQuery.data?.items ?? [];

  return (
    <AdminShell>
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-[22px] font-semibold leading-tight text-ink">
              Sao lưu &amp; Khôi phục dữ liệu
            </h1>
            <p className="mt-1 text-[13px] text-ink-secondary">
              Cơ sở dữ liệu metadata tách biệt hoàn toàn:{' '}
              <span className="font-mono text-[12px] text-ink">
                eMarketBackupDB
              </span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={validFiles.length === 0}
              onClick={() => {
                setSelectedFile(validFiles[0] ?? null);
                setRestoreError(null);
                setRestoreOpen(true);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-control border border-border-strong bg-surface px-3.5 text-[14px] font-medium text-ink hover:bg-canvas disabled:opacity-50"
            >
              <RotateCcw className="h-4 w-4 text-ink-secondary" />
              <span>Khôi phục bản lưu</span>
            </button>
            <button
              type="button"
              disabled={runBackupMutation.isPending}
              onClick={() => runBackupMutation.mutate()}
              className="inline-flex h-9 items-center gap-1.5 rounded-control bg-primary px-3.5 text-[14px] font-medium text-white hover:bg-primary-hover disabled:opacity-60"
            >
              <HardDriveDownload className="h-4 w-4" />
              <span>
                {runBackupMutation.isPending ? 'Đang sao lưu...' : 'Sao lưu ngay'}
              </span>
            </button>
          </div>
        </div>

        {notice ? (
          <div
            className={`rounded-control border px-4 py-2.5 text-[13px] ${
              notice.tone === 'success'
                ? 'border-primary/30 bg-primary-soft text-status-success'
                : 'border-status-danger/40 bg-status-danger-bg text-status-danger'
            }`}
          >
            {notice.text}
          </div>
        ) : null}

        <section className="rounded-panel border border-border bg-surface p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div>
              <h2 className="font-display text-[16px] font-semibold text-ink">
                Cấu hình lịch sao lưu tự động (Daily Backup)
              </h2>
              <p className="text-[13px] text-ink-secondary">
                Kiểm tra toàn vẹn SHA-256 sau mỗi lần sao lưu và tự dọn bản cũ
                quá hạn lưu trữ.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-badge border border-primary/30 bg-primary-soft px-2 py-0.5 text-[12px] font-medium text-status-success">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Tách biệt eMarketBackupDB</span>
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
            <label className="block text-[13px] font-medium text-ink">
              Giờ chạy hằng ngày
              <input
                type="time"
                value={scheduledTime}
                onChange={(event) => setScheduledTime(event.target.value)}
                className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
              />
            </label>
            <label className="block text-[13px] font-medium text-ink">
              Định dạng tệp
              <select
                value={fileFormat}
                onChange={(event) =>
                  setFileFormat(event.target.value as '.bak' | '.zip')
                }
                className="mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
              >
                <option value=".bak">SQL Server Backup (.bak)</option>
                <option value=".zip">Nén ZIP (.zip)</option>
              </select>
            </label>
            <label className="block text-[13px] font-medium text-ink">
              Số ngày lưu trữ (Retention)
              <input
                type="number"
                min={1}
                max={365}
                value={retentionDays}
                onChange={(event) =>
                  setRetentionDays(Number(event.target.value) || 30)
                }
                className="tabular-price mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
              />
            </label>
            <div className="flex items-end pb-2">
              <label className="inline-flex cursor-pointer items-center gap-2 text-[13px] font-medium text-ink">
                <input
                  type="checkbox"
                  checked={isEnabled}
                  onChange={(e) => setIsEnabled(e.target.checked)}
                  className="h-4 w-4 rounded border-border-strong text-primary focus:ring-primary"
                />
                <span>Bật lịch Daily Backup</span>
              </label>
            </div>
          </div>

          <div className="mt-4 flex justify-end border-t border-border pt-4">
            <button
              type="button"
              disabled={updateConfigMutation.isPending}
              onClick={() => updateConfigMutation.mutate()}
              className="inline-flex h-9 items-center rounded-control border border-border-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-canvas disabled:opacity-60"
            >
              {updateConfigMutation.isPending ? 'Đang lưu...' : 'Lưu cấu hình'}
            </button>
          </div>
        </section>

        <section className="rounded-panel border border-border bg-surface">
          <div className="border-b border-border px-5 py-3.5">
            <h2 className="font-display text-[16px] font-semibold text-ink">
              Bản sao lưu hợp lệ (Sẵn sàng khôi phục)
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[14px]">
              <thead>
                <tr className="border-b border-border bg-canvas text-[12px] font-medium text-ink-secondary">
                  <th className="px-4 py-2.5 text-left">Tệp sao lưu</th>
                  <th className="px-4 py-2.5 text-left">Loại</th>
                  <th className="px-4 py-2.5 text-right">Dung lượng</th>
                  <th className="px-4 py-2.5 text-left">SHA-256</th>
                  <th className="px-4 py-2.5 text-left">Tạo bởi</th>
                  <th className="px-4 py-2.5 text-left">Thời điểm</th>
                  <th className="px-4 py-2.5 text-left">Trạng thái</th>
                  <th className="px-4 py-2.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {validFiles.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-4 py-8 text-center text-[13px] text-ink-secondary"
                    >
                      Chưa có bản sao lưu hợp lệ nào. Nhấn &ldquo;Sao lưu ngay&rdquo;
                      để tạo bản sao lưu đầu tiên.
                    </td>
                  </tr>
                ) : (
                  validFiles.map((file) => (
                    <tr key={file.backupId} className="hover:bg-canvas">
                      <td className="px-4 py-3 font-mono text-[13px] text-ink">
                        {file.fileName}
                      </td>
                      <td className="px-4 py-3 font-mono text-[12px] text-ink-secondary">
                        {file.backupType}
                      </td>
                      <td className="tabular-price px-4 py-3 text-right text-ink-secondary">
                        {formatBytes(file.fileSize)}
                      </td>
                      <td
                        className="px-4 py-3 font-mono text-[12px] text-ink-muted"
                        title={file.checksum}
                      >
                        {file.checksum.slice(0, 12)}...
                      </td>
                      <td className="px-4 py-3 text-ink-secondary">
                        {file.createdBy}
                      </td>
                      <td className="tabular-price px-4 py-3 text-ink-secondary">
                        {formatDateTime(file.createdAt)}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={file.status} />
                      </td>
                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedFile(file);
                            setRestoreError(null);
                            setRestoreOpen(true);
                          }}
                          className="inline-flex h-8 items-center gap-1 rounded-control border border-border-strong bg-surface px-2.5 text-[12px] font-medium text-ink hover:bg-canvas"
                        >
                          <RotateCcw className="h-3.5 w-3.5 text-accent" />
                          <span>Khôi phục</span>
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="rounded-panel border border-border bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-3.5">
            <h2 className="font-display text-[16px] font-semibold text-ink">
              Nhật ký sao lưu &amp; khôi phục (Append-only)
            </h2>
            <div className="flex items-center gap-2">
              <select
                value={logOperationFilter}
                onChange={(e) => {
                  setLogOperationFilter(e.target.value);
                  setLogPage(1);
                }}
                className="h-8 rounded-control border border-border-strong bg-surface px-2.5 text-[13px] text-ink focus:border-primary focus:outline-none"
              >
                <option value="">Tất cả tác vụ</option>
                <option value="BACKUP">BACKUP</option>
                <option value="RESTORE">RESTORE</option>
              </select>
              <select
                value={logStatusFilter}
                onChange={(e) => {
                  setLogStatusFilter(e.target.value);
                  setLogPage(1);
                }}
                className="h-8 rounded-control border border-border-strong bg-surface px-2.5 text-[13px] text-ink focus:border-primary focus:outline-none"
              >
                <option value="">Tất cả trạng thái</option>
                <option value="SUCCESS">Thành công</option>
                <option value="FAILED">Thất bại</option>
              </select>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[14px]">
              <thead>
                <tr className="border-b border-border bg-canvas text-[12px] font-medium text-ink-secondary">
                  <th className="px-4 py-2.5 text-left">Tác vụ</th>
                  <th className="px-4 py-2.5 text-left">Tệp sao lưu</th>
                  <th className="px-4 py-2.5 text-left">Thực hiện bởi</th>
                  <th className="px-4 py-2.5 text-left">Thời điểm</th>
                  <th className="px-4 py-2.5 text-right">Thời lượng</th>
                  <th className="px-4 py-2.5 text-left">Trạng thái</th>
                  <th className="px-4 py-2.5 text-left">Ghi chú lỗi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {(logsQuery.data?.items ?? []).length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-4 py-8 text-center text-[13px] text-ink-secondary"
                    >
                      Chưa có nhật ký sao lưu/khôi phục.
                    </td>
                  </tr>
                ) : (
                  (logsQuery.data?.items ?? []).map((log) => (
                    <tr key={log.logId} className="hover:bg-canvas">
                      <td className="px-4 py-3">
                        <StatusBadge status={log.operationType} />
                      </td>
                      <td className="px-4 py-3 font-mono text-[13px] text-ink">
                        {log.backupFile?.fileName ?? '—'}
                      </td>
                      <td className="px-4 py-3 text-ink-secondary">
                        {log.executedBy}
                      </td>
                      <td className="tabular-price px-4 py-3 text-ink-secondary">
                        {formatDateTime(log.executedAt)}
                      </td>
                      <td className="tabular-price px-4 py-3 text-right text-ink-secondary">
                        {(log.durationMs / 1000).toFixed(1)}s
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={log.status} />
                      </td>
                      <td className="px-4 py-3 text-[12px] text-status-danger">
                        {log.errorMessage ?? '—'}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-border px-4 py-2.5 text-[13px] text-ink-secondary">
            <span className="tabular-price">
              Tổng {logsQuery.data?.total ?? 0} bản ghi (20 dòng/trang)
            </span>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={logPage <= 1}
                onClick={() => setLogPage((p) => Math.max(1, p - 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-border bg-surface text-ink hover:bg-canvas disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <span className="tabular-price px-2 font-medium text-ink">
                {logPage} / {totalLogPages}
              </span>
              <button
                type="button"
                disabled={logPage >= totalLogPages}
                onClick={() => setLogPage((p) => Math.min(totalLogPages, p + 1))}
                className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-border bg-surface text-ink hover:bg-canvas disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </section>
      </div>

      <RestoreBackupModal
        open={restoreOpen}
        selectedFile={selectedFile}
        availableFiles={validFiles}
        isSubmitting={restoreMutation.isPending}
        errorMessage={restoreError}
        onClose={() => {
          setRestoreOpen(false);
          setRestoreError(null);
        }}
        onSubmit={(payload) => restoreMutation.mutate(payload)}
      />
    </AdminShell>
  );
}
