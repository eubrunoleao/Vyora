import { cn } from '../../lib/cn';

interface StreakDisplayProps {
  streak: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

const FLAME_SVG = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
  </svg>
);

const FLAME_SAD_SVG = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
    <path d="M9 10h.01" />
    <path d="M15 10h.01" />
    <path d="M9.5 15a3.5 3.5 0 0 0 5 0" />
  </svg>
);

const FLAME_RISK_SVG = (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.072-2.143-.224-4.054 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.153.433-2.294 1-3a2.5 2.5 0 0 0 2.5 2.5z" />
    <path d="M12 9v4" />
    <path d="M12 17h.01" />
  </svg>
);

interface StreakDisplayProps {
  streak: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
}

/**
 * Exibe a sequência de dias consecutivos com foguinho roxo.
 * Estados:
 * - streak > 0: foguinho feliz (roxo)
 * - streak === 0 mas hadStreakRecently: foguinho triste (cinza)
 * - streak === 0: foguinho neutro (cinza claro)
 */
export function StreakDisplay({ streak, size = 'md', showLabel = true }: StreakDisplayProps) {
  const sizes = {
    sm: { icon: 14, font: 'text-xs', label: 'text-[10px]' },
    md: { icon: 18, font: 'text-sm', label: 'text-[11px]' },
    lg: { icon: 24, font: 'text-base', label: 'text-sm' },
  };

  const s = sizes[size];

  // Determine state
  const isActive = streak > 0;

  return (
    <div className="flex items-center gap-1.5">
      <div
        className={cn(
          'flex items-center justify-center rounded-full transition-colors',
          isActive ? 'bg-primary/15 text-primary-soft' : 'bg-white/5 text-muted/40',
          size === 'sm' && 'h-6 w-6',
          size === 'md' && 'h-8 w-8',
          size === 'lg' && 'h-10 w-10',
        )}
        aria-label={isActive ? `Sequência de ${streak} dias` : 'Sem sequência ativa'}
      >
        {isActive ? (
          <span dangerouslySetInnerHTML={{ __html: FLAME_SVG }} style={{ width: s.icon, height: s.icon }} />
        ) : streak === 0 ? (
          <span dangerouslySetInnerHTML={{ __html: FLAME_SAD_SVG }} style={{ width: s.icon, height: s.icon }} />
        ) : (
          <span dangerouslySetInnerHTML={{ __html: FLAME_RISK_SVG }} style={{ width: s.icon, height: s.icon }} />
        )}
      </div>
      {showLabel && streak > 0 && (
        <span className={cn('font-medium', s.font, 'text-ink')}>
          {streak} {streak === 1 ? 'dia' : 'dias'}
        </span>
      )}
    </div>
  );
}

/**
 * Componente maior para o card principal do Overview
 */
export function StreakCard({ streak, bestStreak }: { streak: number; bestStreak: number }) {
  const isActive = streak > 0;

  return (
    <div className="flex items-center gap-3">
      <div
        className={cn(
          'flex items-center justify-center rounded-2xl transition-colors',
          isActive ? 'bg-primary/15 text-primary-soft' : 'bg-white/5 text-muted/40',
          'h-16 w-16'
        )}
        aria-label={isActive ? `Sequência atual: ${streak} dias` : 'Sem sequência ativa'}
      >
        {isActive ? (
          <span dangerouslySetInnerHTML={{ __html: FLAME_SVG }} style={{ width: 32, height: 32 }} />
        ) : (
          <span dangerouslySetInnerHTML={{ __html: FLAME_SAD_SVG }} style={{ width: 32, height: 32 }} />
        )}
      </div>
      <div className="min-w-0">
        {isActive ? (
          <>
            <p className="text-[12px] uppercase tracking-[0.1em] text-muted">Sequência atual</p>
            <p className="text-2xl font-semibold leading-none text-ink tnum">{streak} {streak === 1 ? 'dia' : 'dias'}</p>
            {bestStreak > streak && (
              <p className="mt-1 text-xs text-muted">Melhor: {bestStreak} dias</p>
            )}
          </>
        ) : (
          <>
            <p className="text-[12px] uppercase tracking-[0.1em] text-muted">Sequência</p>
            <p className="text-2xl font-semibold leading-none text-muted tnum">—</p>
            <p className="mt-1 text-xs text-muted">Complete uma atividade hoje para iniciar</p>
          </>
        )}
      </div>
    </div>
  );
}