import { useState } from 'react';
import { HardDriveDownload, RotateCcw, ShieldCheck } from 'lucide-react';
import { AdminShell } from '@/shared/components/AdminShell';
import { StatusBadge } from '@/shared/components/StatusBadge';
import { formatDateTime } from '@/shared/lib/formatters';

interface BackupLogRow {
  id: string;
  action: 'BACKUP' | 'RESTORE';
  fileName: string;
  sizeLabel: string;
  checksumPrefix: string;
  executedBy: string;
  executedAt: string;
  durationMs: number;
  status: 'SUCCESS' | 'FAILED';
}

// Dữ liệu mẫu Pha 0 — kết nối /api/v1/backup/* trên eMarketBackupDB ở Pha 1C
const SAMPLE_LOGS: BackupLogRow[] = [
  {
    id: 'b1',
    action: 'BACKUP',
    fileName: 'Backup_20261231_020000.bak',
    sizeLabel: '48.2 MB',
    checksumPrefix: 'a4f9c2...81be',
    executedBy: 'Scheduler',
    executedAt: '2026-12-31T02:00:14Z',
    durationMs: 4120,
    status: 'SUCCESS',
  },
  {
    id: 'b2',
    action: 'BACKUP',
    fileName: 'Backup_20261230_020000.bak',
    sizeLabel: '47.9 MB',
    checksumPrefix: 'd2017b...44f0',
    executedBy: 'Scheduler',
    executedAt: '2026-12-30T02:00:12Z',
    durationMs: 3980,
    status: 'SUCCESS',
  },
  {
    id: 'b3',
    action: 'BACKUP',
    fileName: 'Backup_20261229_174510.bak',
    sizeLabel: '47.6 MB',
    checksumPrefix: '7c88ea...902d',
    executedBy: 'SuperAdmin',
    executedAt: '2026-12-29T17:45:10Z',
    durationMs: 3650,
    status: 'SUCCESS',
  },
];

export function BackupPage() {
  const [scheduledTime, setScheduledTime] = useState('02:00');
  const [fileFormat, setFileFormat] = useState('.bak');
  const [retentionDays, setRetentionDays] = useState(14);
  const [notice, setNotice] = useState<string | null>(null);

  return (
    <AdminShell>
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="font-display text-[22px] font-semibold leading-tight text-ink">
              Sao lưu &amp; Khôi phục dữ liệu
            </h1>
            <p className="mt-1 text-[13px] text-ink-secondary">
              Dữ liệu mẫu Pha 0 · Cơ sở dữ liệu metadata tách biệt hoàn toàn:{' '}
              <span className="font-mono text-[12px] text-ink">eMarketBackupDB</span>
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                setNotice('[MS01] Chức năng Khôi phục an toàn (yêu cầu mật khẩu SuperAdmin) sẵn sàng ở Pha 1C.')
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-control border border-border-strong bg-surface px-3.5 text-[14px] font-medium text-ink hover:bg-canvas"
            >
              <RotateCcw className="h-4 w-4 text-ink-secondary" />
              <span>Khôi phục bản lưu</span>
            </button>
            <button
              type="button"
              onClick={() =>
                setNotice('[MS01] Sẽ kích hoạt BACKUP DATABASE [eMarketDB] + SHA-256 ở Pha 1C.')
              }
              className="inline-flex h-9 items-center gap-1.5 rounded-control bg-primary px-3.5 text-[14px] font-medium text-white hover:bg-primary-hover"
            >
              <HardDriveDownload className="h-4 w-4" />
              <span>Sao lưu ngay</span>
            </button>
          </div>
        </div>

        {notice ? (
          <div className="rounded-control border border-border bg-surface px-4 py-2.5 text-[13px] text-ink-secondary">
            {notice}
          </div>
        ) : null}

        <section className="rounded-panel border border-border bg-surface p-5">
          <div className="mb-4 flex items-center justify-between border-b border-border pb-3">
            <div>
              <h2 className="font-display text-[16px] font-semibold text-ink">
                Cấu hình lịch sao lưu tự động (Daily Backup)
              </h2>
              <p className="text-[13px] text-ink-secondary">
                Kiểm tra toàn vẹn SHA-256 sau mỗi lần sao lưu và tự dọn bản cũ quá hạn lưu trữ.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-badge border border-primary/30 bg-primary-soft px-2 py-0.5 text-[12px] font-medium text-status-success">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Tách biệt eMarketBackupDB</span>
            </span>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
                onChange={(event) => setFileFormat(event.target.value)}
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
                onChange={(event) => setRetentionDays(Number(event.target.value) || 14)}
                className="tabular-price mt-1.5 h-10 w-full rounded-control border border-border-strong bg-surface px-3 text-[14px] text-ink focus:border-primary focus:outline-none"
              />
            </label>
          </div>

          <div className="mt-4 flex justify-end border-t border-border pt-4">
            <button
              type="button"
              onClick={() =>
                setNotice(
                  `[MS01] Đã lưu cấu hình mẫu: chạy lúc ${scheduledTime}, định dạng ${fileFormat}, giữ ${retentionDays} ngày.`,
                )
              }
              className="inline-flex h-9 items-center rounded-control border border-border-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-canvas"
            >
              Lưu cấu hình
            </button>
          </div>
        </section>

        <section className="rounded-panel border border-border bg-surface">
          <div className="border-b border-border px-5 py-3.5">
            <h2 className="font-display text-[16px] font-semibold text-ink">
              Nhật ký sao lưu &amp; khôi phục (Append-only)
            </h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-[14px]">
              <thead>
                <tr className="border-b border-border bg-canvas text-[12px] font-medium text-ink-secondary">
                  <th className="px-4 py-2.5 text-left">Tác vụ</th>
                  <th className="px-4 py-2.5 text-left">Tệp sao lưu</th>
                  <th className="px-4 py-2.5 text-right">Dung lượng</th>
                  <th className="px-4 py-2.5 text-left">SHA-256</th>
                  <th className="px-4 py-2.5 text-left">Thực hiện bởi</th>
                  <th className="px-4 py-2.5 text-left">Thời điểm</th>
                  <th className="px-4 py-2.5 text-right">Thời lượng</th>
                  <th className="px-4 py-2.5 text-left">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {SAMPLE_LOGS.map((log) => (
                  <tr key={log.id} className="hover:bg-canvas">
                    <td className="px-4 py-3">
                      <StatusBadge status={log.action} />
                    </td>
                    <td className="px-4 py-3 font-mono text-[13px] text-ink">{log.fileName}</td>
                    <td className="tabular-price px-4 py-3 text-right text-ink-secondary">
                      {log.sizeLabel}
                    </td>
                    <td className="px-4 py-3 font-mono text-[12px] text-ink-muted">
                      {log.checksumPrefix}
                    </td>
                    <td className="px-4 py-3 text-ink-secondary">{log.executedBy}</td>
                    <td className="tabular-price px-4 py-3 text-ink-secondary">
                      {formatDateTime(log.executedAt)}
                    </td>
                    <td className="tabular-price px-4 py-3 text-right text-ink-secondary">
                      {(log.durationMs / 1000).toFixed(1)}s
                    </td>
                    <td className="px-4 py-3">
                      <StatusBadge status={log.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </AdminShell>
  );
}
