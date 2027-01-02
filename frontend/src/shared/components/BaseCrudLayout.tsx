import type { ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Search } from 'lucide-react';

export interface CrudColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'right' | 'center';
  className?: string;
  render: (row: T) => ReactNode;
}

interface BaseCrudLayoutProps<T> {
  title: string;
  subtitle?: string;
  actions?: ReactNode;
  tabs?: ReactNode;
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  filters?: ReactNode;
  selectable?: boolean;
  selectedKeys?: string[];
  onSelectedKeysChange?: (keys: string[]) => void;
  bulkActions?: ReactNode;
  columns: CrudColumn<T>[];
  rows: T[];
  rowKey: (row: T) => string;
  emptyMessage?: string;
  page: number;
  pageSize?: number;
  totalItems: number;
  onPageChange: (nextPage: number) => void;
  isLoading?: boolean;
}

const ALIGN_CLASS: Record<'left' | 'right' | 'center', string> = {
  left: 'text-left',
  right: 'text-right',
  center: 'text-center',
};

export function BaseCrudLayout<T>({
  title,
  subtitle,
  actions,
  tabs,
  searchValue,
  onSearchChange,
  searchPlaceholder = 'Tìm kiếm...',
  filters,
  selectable = false,
  selectedKeys = [],
  onSelectedKeysChange,
  bulkActions,
  columns,
  rows,
  rowKey,
  emptyMessage = 'Chưa có dữ liệu phù hợp.',
  page,
  pageSize = 20,
  totalItems,
  onPageChange,
  isLoading = false,
}: BaseCrudLayoutProps<T>) {
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const startItem = totalItems === 0 ? 0 : (safePage - 1) * pageSize + 1;
  const endItem = Math.min(safePage * pageSize, totalItems);

  const rowKeysOnPage = rows.map((row) => rowKey(row));
  const allOnPageSelected =
    selectable &&
    rowKeysOnPage.length > 0 &&
    rowKeysOnPage.every((key) => selectedKeys.includes(key));

  const toggleSelectAllOnPage = () => {
    if (!onSelectedKeysChange) return;
    if (allOnPageSelected) {
      onSelectedKeysChange(
        selectedKeys.filter((key) => !rowKeysOnPage.includes(key)),
      );
    } else {
      const merged = new Set([...selectedKeys, ...rowKeysOnPage]);
      onSelectedKeysChange(Array.from(merged));
    }
  };

  const toggleRowSelection = (key: string) => {
    if (!onSelectedKeysChange) return;
    if (selectedKeys.includes(key)) {
      onSelectedKeysChange(selectedKeys.filter((k) => k !== key));
    } else {
      onSelectedKeysChange([...selectedKeys, key]);
    }
  };

  const totalColSpan = columns.length + (selectable ? 1 : 0);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-semibold leading-tight text-ink">
            {title}
          </h1>
          {subtitle ? <p className="mt-1 text-[13px] text-ink-secondary">{subtitle}</p> : null}
        </div>
        {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
      </div>

      {tabs ? <div className="border-b border-border">{tabs}</div> : null}

      <div className="rounded-panel border border-border bg-surface">
        <div className="flex flex-wrap items-center gap-2.5 border-b border-border p-3">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            />
            <input
              type="search"
              value={searchValue}
              onChange={(event) => onSearchChange(event.target.value)}
              placeholder={searchPlaceholder}
              className="h-9 w-full rounded-control border border-border-strong bg-surface pl-9 pr-3 text-[14px] text-ink placeholder:text-ink-muted focus:border-primary focus:outline-none"
            />
          </div>
          {filters ? <div className="flex flex-wrap items-center gap-2">{filters}</div> : null}
        </div>

        {selectable && selectedKeys.length > 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-primary-soft/60 px-4 py-2 text-[13px]">
            <span className="font-medium text-ink">
              Đã chọn <strong className="tabular-price">{selectedKeys.length}</strong>{' '}
              mục
            </span>
            <div className="flex items-center gap-2">
              {bulkActions}
              <button
                type="button"
                onClick={() => onSelectedKeysChange?.([])}
                className="inline-flex h-8 items-center rounded-control border border-border-strong bg-surface px-2.5 text-[12px] font-medium text-ink-secondary hover:bg-canvas"
              >
                Bỏ chọn
              </button>
            </div>
          </div>
        ) : null}

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-[14px]">
            <thead>
              <tr className="border-b border-border bg-canvas text-[12px] font-medium text-ink-secondary">
                {selectable ? (
                  <th scope="col" className="w-10 px-4 py-2.5 text-center">
                    <input
                      type="checkbox"
                      aria-label="Chọn tất cả trang này"
                      checked={allOnPageSelected}
                      onChange={toggleSelectAllOnPage}
                      className="h-4 w-4 cursor-pointer rounded border-border-strong text-primary focus:ring-primary"
                    />
                  </th>
                ) : null}
                {columns.map((column) => (
                  <th
                    key={column.key}
                    scope="col"
                    className={`whitespace-nowrap px-4 py-2.5 ${ALIGN_CLASS[column.align ?? 'left']} ${column.className ?? ''}`}
                  >
                    {column.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={totalColSpan}
                    className="px-4 py-10 text-center text-[13px] text-ink-muted"
                  >
                    Đang tải dữ liệu...
                  </td>
                </tr>
              ) : rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={totalColSpan}
                    className="px-4 py-12 text-center text-[14px] text-ink-secondary"
                  >
                    {emptyMessage}
                  </td>
                </tr>
              ) : (
                rows.map((row) => {
                  const key = rowKey(row);
                  const isSelected = selectable && selectedKeys.includes(key);
                  return (
                    <tr
                      key={key}
                      className={`transition-colors hover:bg-canvas ${
                        isSelected ? 'bg-primary-soft/40' : ''
                      }`}
                    >
                      {selectable ? (
                        <td className="w-10 px-4 py-3 text-center">
                          <input
                            type="checkbox"
                            aria-label={`Chọn dòng ${key}`}
                            checked={isSelected}
                            onChange={() => toggleRowSelection(key)}
                            className="h-4 w-4 cursor-pointer rounded border-border-strong text-primary focus:ring-primary"
                          />
                        </td>
                      ) : null}
                      {columns.map((column) => (
                        <td
                          key={column.key}
                          className={`px-4 py-3 text-ink ${ALIGN_CLASS[column.align ?? 'left']} ${column.className ?? ''}`}
                        >
                          {column.render(row)}
                        </td>
                      ))}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border px-4 py-2.5 text-[13px] text-ink-secondary">
          <span className="tabular-price">
            Hiển thị {startItem}–{endItem} / {totalItems} dòng ({pageSize} dòng/trang)
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={safePage <= 1}
              onClick={() => onPageChange(safePage - 1)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-border bg-surface text-ink hover:border-border-strong hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Trang trước"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="tabular-price px-2 font-medium text-ink">
              {safePage} / {totalPages}
            </span>
            <button
              type="button"
              disabled={safePage >= totalPages}
              onClick={() => onPageChange(safePage + 1)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-control border border-border bg-surface text-ink hover:border-border-strong hover:bg-canvas disabled:cursor-not-allowed disabled:opacity-40"
              aria-label="Trang sau"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
