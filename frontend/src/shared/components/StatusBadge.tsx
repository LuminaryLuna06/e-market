import { getStatusMeta, type StatusTone } from '@/shared/constants/statusLabels';

interface StatusBadgeProps {
  status: string;
  label?: string;
  className?: string;
}

const DOT_COLORS: Record<StatusTone, string> = {
  success: 'bg-status-success',
  warning: 'bg-status-warning',
  danger: 'bg-status-danger',
  info: 'bg-status-info',
  neutral: 'bg-ink-muted',
};

const TEXT_COLORS: Record<StatusTone, string> = {
  success: 'text-status-success',
  warning: 'text-status-warning',
  danger: 'text-status-danger',
  info: 'text-status-info',
  neutral: 'text-ink-secondary',
};

/**
 * Japanese minimalist status indicator: crisp colored dot + readable Vietnamese label.
 */
export function StatusBadge({ status, label, className = '' }: StatusBadgeProps) {
  const meta = getStatusMeta(status);
  const displayLabel = label ?? meta.label;

  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-badge text-[13px] font-medium leading-tight ${TEXT_COLORS[meta.tone]} ${className}`}
    >
      <span
        aria-hidden="true"
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${DOT_COLORS[meta.tone]}`}
      />
      <span>{displayLabel}</span>
    </span>
  );
}
