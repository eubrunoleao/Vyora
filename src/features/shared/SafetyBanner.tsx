import { Link } from 'react-router-dom';
import { ShieldAlert, ShieldCheck, ShieldQuestion } from 'lucide-react';
import type { SafetySnapshot } from '../../domain/safety';
import { cn } from '../../lib/cn';

export function SafetyBanner({
  snapshot,
  className,
  showGuidance = true,
}: {
  snapshot: SafetySnapshot;
  className?: string;
  showGuidance?: boolean;
}) {
  const frozen = snapshot.frozen;
  const tone = frozen ? 'danger' : snapshot.tone;
  const Icon = tone === 'ok' ? ShieldCheck : tone === 'caution' ? ShieldAlert : ShieldQuestion;

  const title = frozen
    ? 'Atenção aos sintomas recentes'
    : snapshot.status === 'not_assessed' || snapshot.status === 'unconfigured'
      ? 'Recomendações gerais ativas'
      : snapshot.label;

  const description = frozen ? snapshot.freezeReason : snapshot.explanation;

  return (
    <div
      className={cn(
        'flex items-start gap-3 rounded-2xl border px-4 py-3.5',
        tone === 'danger' && 'border-amber-400/25 bg-amber-400/[0.06]',
        tone === 'blocked' && 'border-amber-400/25 bg-amber-400/[0.06]',
        tone === 'caution' && 'border-primary/25 bg-primary/[0.07]',
        tone === 'ok' && 'border-emerald-400/25 bg-emerald-400/[0.06]',
        className,
      )}
    >
      <Icon
        size={17}
        className={cn(
          'mt-0.5 shrink-0',
          tone === 'ok' ? 'text-emerald-300' : tone === 'caution' ? 'text-primary-soft' : 'text-amber-300',
        )}
      />
      <div className="min-w-0 text-xs leading-relaxed">
        <p
          className={cn(
            'text-[12.5px] font-medium',
            tone === 'ok' ? 'text-emerald-100' : tone === 'caution' ? 'text-primary-soft' : 'text-amber-100',
          )}
        >
          {title}
        </p>
        {description && <p className="mt-0.5 text-muted">{description}</p>}
        {showGuidance && (
          <p className="mt-1 text-[11px] text-muted/80">
            O VYORA recomenda e orienta, mas não diagnostica nem libera exercícios.{' '}
            <Link to="/recovery" className="underline decoration-line underline-offset-2 hover:text-ink">
              Abrir Recovery Center
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}
