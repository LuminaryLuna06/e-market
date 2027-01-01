import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { AdminShell } from '@/shared/components/AdminShell';

interface FeaturePlaceholderProps {
  epic: string;
  title: string;
  description: string;
  endpoints: string[];
  inAdminShell?: boolean;
  backTo?: {
    to: string;
    label: string;
  };
}

export function FeaturePlaceholder({
  epic,
  title,
  description,
  endpoints,
  inAdminShell = true,
  backTo,
}: FeaturePlaceholderProps) {
  const content = (
    <div className="mx-auto max-w-[760px] space-y-4">
      {backTo ? (
        <Link
          to={backTo.to}
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-ink-secondary hover:text-ink"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>{backTo.label}</span>
        </Link>
      ) : null}

      <section className="rounded-panel border border-border bg-surface p-6">
        <div className="flex flex-wrap items-center gap-2">
          <span className="rounded-badge border border-primary/35 bg-canvas px-2 py-0.5 font-mono text-[11px] font-medium text-primary">
            {epic}
          </span>
          <span className="rounded-badge border border-accent/35 bg-accent-soft px-2 py-0.5 text-[11px] font-medium text-accent">
            Khung Pha 0 — Sẵn sàng phát triển
          </span>
        </div>

        <h1 className="mt-3 font-display text-[20px] font-semibold text-ink">{title}</h1>
        <p className="mt-1.5 text-[14px] text-ink-secondary">{description}</p>

        <div className="mt-5 border-t border-border pt-4">
          <p className="mb-2 text-[12px] font-medium text-ink-muted">
            API dự kiến kết nối ở Pha 1
          </p>
          <div className="flex flex-wrap gap-2">
            {endpoints.map((endpoint) => (
              <code
                key={endpoint}
                className="rounded-control border border-border bg-canvas px-2.5 py-1 font-mono text-[12px] text-ink"
              >
                {endpoint}
              </code>
            ))}
          </div>
        </div>
      </section>
    </div>
  );

  if (!inAdminShell) {
    return <div className="min-h-screen bg-canvas px-4 py-8 text-ink">{content}</div>;
  }

  return <AdminShell>{content}</AdminShell>;
}
