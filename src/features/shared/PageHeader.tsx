import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { cn } from '../../lib/cn';

export function PageHeader({
  title,
  subtitle,
  eyebrow,
  action,
  onBack,
  className,
}: {
  title: ReactNode;
  subtitle?: ReactNode;
  eyebrow?: string;
  action?: ReactNode;
  onBack?: () => void;
  className?: string;
}) {
  return (
    <header className={cn('mb-5 flex items-start justify-between gap-4', className)}>
      <div className="flex min-w-0 items-start gap-3">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            aria-label="Voltar"
            className="mt-0.5 rounded-xl border border-line bg-white/[0.03] p-2 text-muted transition hover:text-ink"
          >
            <ArrowLeft size={16} />
          </button>
        )}
        <div className="min-w-0">
          {eyebrow && (
            <p className="mb-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-primary-soft/80">
              {eyebrow}
            </p>
          )}
          <h1 className="truncate text-[22px] font-semibold leading-tight tracking-[-0.02em] text-ink sm:text-2xl">
            {title}
          </h1>
          {subtitle && <p className="mt-1 text-[13px] leading-relaxed text-muted">{subtitle}</p>}
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}
