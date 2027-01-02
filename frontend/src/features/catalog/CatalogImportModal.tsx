import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, Upload, X } from 'lucide-react';
import { catalogApi, type ImportExcelResult } from './catalogApi';
import type { EditableEntity } from './CatalogFormModal';

interface CatalogImportModalProps {
  open: boolean;
  entity: EditableEntity;
  onClose: () => void;
  onImported: () => void;
}

function triggerBlobDownload(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function CatalogImportModal({
  open,
  entity,
  onClose,
  onImported,
}: CatalogImportModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [isDownloadingTemplate, setIsDownloadingTemplate] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<ImportExcelResult | null>(null);

  useEffect(() => {
    if (!open) {
      setFile(null);
      setResult(null);
      setErrorMessage(null);
    }
  }, [open, entity]);

  if (!open) return null;

  const entityLabel =
    entity === 'products'
      ? 'Sản phẩm'
      : entity === 'categories'
        ? 'Ngành hàng'
        : 'Nhà cung cấp';

  const handleDownloadTemplate = async () => {
    setIsDownloadingTemplate(true);
    setErrorMessage(null);
    try {
      const blob = await catalogApi.downloadTemplate(entity);
      triggerBlobDownload(blob, `template-${entity}.xlsx`);
    } catch (err: any) {
      setErrorMessage(
        err?.response?.data?.message ||
          'Không thể tải tệp mẫu Excel. Kiểm tra kết nối Backend.',
      );
    } finally {
      setIsDownloadingTemplate(false);
    }
  };

  const handleUpload = async () => {
    if (!file) {
      setErrorMessage('Vui lòng chọn tệp .xlsx để tải lên.');
      return;
    }
    setIsUploading(true);
    setErrorMessage(null);
    try {
      const res = await catalogApi.importExcel(entity, file);
      setResult(res);
      if (res.successCount > 0) {
        onImported();
      }
    } catch (err: any) {
      setErrorMessage(
        err?.response?.data?.message || 'Import Excel thất bại.',
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleDownloadErrorReport = async () => {
    if (!result?.errorReportUrl) return;
    try {
      const blob = await catalogApi.downloadErrorReport(result.errorReportUrl);
      triggerBlobDownload(blob, `import-errors-${entity}.xlsx`);
    } catch {
      setErrorMessage('Không thể tải báo cáo dòng lỗi.');
    }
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
            <FileSpreadsheet className="h-5 w-5 text-primary" />
            <h2 className="font-display text-[17px] font-semibold text-ink">
              Import Excel — {entityLabel}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-border text-ink-secondary hover:bg-canvas"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div className="flex items-center justify-between gap-2 rounded-control border border-border bg-canvas px-4 py-3">
            <div className="text-[13px] text-ink-secondary">
              Tải tệp mẫu <span className="font-mono text-ink">.xlsx</span> chuẩn
              trước khi nhập liệu hàng loạt.
            </div>
            <button
              type="button"
              disabled={isDownloadingTemplate}
              onClick={handleDownloadTemplate}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-control border border-border-strong bg-surface px-3 text-[13px] font-medium text-ink hover:bg-canvas disabled:opacity-60"
            >
              <Download className="h-3.5 w-3.5 text-primary" />
              <span>
                {isDownloadingTemplate ? 'Đang tải...' : 'Tải file mẫu'}
              </span>
            </button>
          </div>

          <label className="block text-[13px] font-medium text-ink">
            Chọn tệp Excel (.xlsx)
            <input
              type="file"
              accept=".xlsx"
              onChange={(e) => {
                setFile(e.target.files?.[0] ?? null);
                setResult(null);
                setErrorMessage(null);
              }}
              className="mt-1.5 block w-full rounded-control border border-border-strong bg-surface px-3 py-2 text-[13px] text-ink file:mr-3 file:rounded-control file:border-0 file:bg-primary-soft file:px-3 file:py-1 file:text-[13px] file:font-medium file:text-primary"
            />
          </label>

          {errorMessage ? (
            <div className="rounded-control border border-status-danger/40 bg-status-danger-bg px-3.5 py-2.5 text-[13px] text-status-danger">
              {errorMessage}
            </div>
          ) : null}

          {result ? (
            <div className="space-y-2.5 rounded-control border border-border bg-canvas p-4 text-[13px]">
              <div className="flex items-center justify-between">
                <span>
                  Thành công:{' '}
                  <strong className="text-status-success">
                    {result.successCount}
                  </strong>{' '}
                  dòng
                </span>
                <span>
                  Lỗi:{' '}
                  <strong className="text-status-danger">
                    {result.failCount}
                  </strong>{' '}
                  dòng
                </span>
              </div>

              {result.errors.length > 0 ? (
                <div className="max-h-36 space-y-1 overflow-y-auto border-t border-border pt-2 text-[12px] text-status-danger">
                  {result.errors.map((err, idx) => (
                    <div key={`${err.rowNumber}-${idx}`}>
                      Dòng {err.rowNumber} ({err.code}): {err.message}
                    </div>
                  ))}
                </div>
              ) : null}

              {result.errorReportUrl ? (
                <button
                  type="button"
                  onClick={handleDownloadErrorReport}
                  className="inline-flex h-8 items-center gap-1.5 rounded-control border border-status-danger/40 bg-surface px-3 text-[12px] font-medium text-status-danger hover:bg-canvas"
                >
                  <Download className="h-3.5 w-3.5" />
                  <span>Tải file Excel báo lỗi</span>
                </button>
              ) : null}
            </div>
          ) : null}

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex h-9 items-center rounded-control border border-border-strong bg-surface px-4 text-[14px] font-medium text-ink hover:bg-canvas"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={isUploading || !file}
              onClick={handleUpload}
              className="inline-flex h-9 items-center gap-1.5 rounded-control bg-primary px-4 text-[14px] font-medium text-white hover:bg-primary-hover disabled:opacity-60"
            >
              <Upload className="h-4 w-4" />
              <span>{isUploading ? 'Đang xử lý...' : 'Thực hiện Import'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
