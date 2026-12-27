import {
  forwardRef,
  useId,
  type ButtonHTMLAttributes,
  type HTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from 'react';
import { Loader2, type LucideIcon } from 'lucide-react';
import { cn } from '../../lib/cn';

/* ------------------------------------------------------------------ Button */

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'outline' | 'danger';
type ButtonSize = 'sm' | 'md' | 'lg' | 'icon';

const BUTTON_VARIANTS: Record<ButtonVariant, string> = {
  primary:
    'bg-primary text-white shadow-glow hover:bg-primary-soft hover:text-[#17121F] active:bg-primary-deep',
  secondary:
    'border border-line bg-elevated text-ink hover:border-primary/40 hover:bg-card',
  ghost: 'text-muted hover:bg-white/[0.03] hover:text-ink',
  outline: 'border border-primary/40 text-primary-soft hover:bg-primary/10',
  danger: 'border border-red-500/25 bg-red-500/10 text-red-300 hover:bg-red-500/20',
};

const BUTTON_SIZES: Record<ButtonSize, string> = {
  sm: 'h-11 gap-1.5 rounded-lg px-3 text-xs',
  md: 'h-12 gap-2 rounded-xl px-4 text-sm',
  lg: 'h-12 gap-2 rounded-xl px-5 text-[15px]',
  icon: 'h-11 w-11 rounded-xl',
};

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { className, variant = 'primary', size = 'md', loading, disabled, children, ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      disabled={disabled || loading}
      className={cn(
        'inline-flex select-none items-center justify-center font-medium transition-all duration-200 active:scale-[0.985] disabled:pointer-events-none disabled:opacity-40 focus-visible:ring-2 focus-visible:ring-primary/60',
        BUTTON_VARIANTS[variant],
        BUTTON_SIZES[size],
        className,
      )}
      {...props}
    >
      {loading && <Loader2 size={15} className="animate-spin" />}
      {children}
    </button>
  );
});

/* -------------------------------------------------------------------- Card */

export function Card({ className, children, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        'relative rounded-2xl border border-line/50 bg-card/60 shadow-card',
        className,
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function SectionHeader({
  title,
  subtitle,
  action,
  className,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('mb-3 flex items-end justify-between gap-3', className)}>
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold tracking-tight text-ink">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs leading-relaxed text-muted">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------ Inputs */

const FIELD_BASE =
  'w-full rounded-xl border border-line/50 bg-surface px-3.5 py-2.5 text-sm text-ink outline-none transition placeholder:text-muted/50 focus:border-primary/60 focus:ring-2 focus:ring-primary/20 disabled:opacity-50';

export const Input = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, ...props }, ref) {
    return <input ref={ref} className={cn(FIELD_BASE, className)} {...props} />;
  },
);

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, ...props }, ref) {
    return <textarea ref={ref} className={cn(FIELD_BASE, 'min-h-20 resize-y', className)} {...props} />;
  },
);

export const Select = forwardRef<HTMLSelectElement, SelectHTMLAttributes<HTMLSelectElement>>(
  function Select({ className, children, ...props }, ref) {
    return (
      <select ref={ref} className={cn(FIELD_BASE, 'appearance-none pr-9', className)} {...props}>
        {children}
      </select>
    );
  },
);

export function Field({
  label,
  hint,
  error,
  htmlFor,
  children,
  className,
}: {
  label?: string;
  hint?: string;
  error?: string;
  htmlFor?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('block', className)}>
      {label && (
        <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-medium text-muted">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="mt-1 text-[11px] text-red-300">{error}</p>
      ) : hint ? (
        <p className="mt-1 text-[11px] leading-relaxed text-muted/70">{hint}</p>
      ) : null}
    </div>
  );
}

/* ------------------------------------------------------------------ Chips */

export function Chip({
  selected,
  onClick,
  children,
  className,
  disabled,
}: {
  selected?: boolean;
  onClick?: () => void;
  children: ReactNode;
  className?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        'rounded-full border px-3 py-1.5 text-xs font-medium transition-all duration-150 disabled:opacity-40',
        selected
          ? 'border-primary/60 bg-primary/10 text-primary-soft'
          : 'border-line/50 bg-elevated text-muted hover:border-line hover:bg-card hover:text-ink',
        className,
      )}
    >
      {children}
    </button>
  );
}

type BadgeTone = 'neutral' | 'primary' | 'purple' | 'blue' | 'green' | 'amber' | 'red';

const BADGE_TONES: Record<BadgeTone, string> = {
  neutral: 'border-line/50 bg-elevated text-muted',
  primary: 'border-primary/30 bg-primary/10 text-primary-soft',
  purple: 'border-primary/30 bg-primary/10 text-primary-soft',
  blue: 'border-accent/30 bg-accent/10 text-[#A9BBFF]',
  green: 'border-emerald-400/25 bg-emerald-400/10 text-emerald-300',
  amber: 'border-amber-400/25 bg-amber-400/10 text-amber-300',
  red: 'border-red-400/25 bg-red-400/10 text-red-300',
};

export function Badge({
  tone = 'neutral',
  children,
  className,
}: {
  tone?: BadgeTone;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10.5px] font-medium leading-4',
        BADGE_TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

/* ----------------------------------------------------------------- Toggle */

export function Toggle({
  checked,
  onChange,
  label,
  description,
  disabled,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  label: string;
  description?: string;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className="flex w-full items-center justify-between gap-4 py-2 text-left disabled:opacity-40"
    >
      <span className="min-w-0">
        <span className="block text-sm text-ink">{label}</span>
        {description && <span className="mt-0.5 block text-[11px] leading-relaxed text-muted">{description}</span>}
      </span>
      <span
        className={cn(
          'relative h-6 w-10 shrink-0 rounded-full transition-colors duration-200',
          checked ? 'bg-primary' : 'bg-line/50',
        )}
      >
        <span
          className={cn(
            'absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all duration-200',
            checked ? 'left-[18px]' : 'left-0.5',
          )}
        />
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ Stats */

export function Stat({
  icon: Icon,
  label,
  value,
  sub,
  accent,
  onClick,
}: {
  icon?: LucideIcon;
  label: string;
  value: ReactNode;
  sub?: ReactNode;
  accent?: 'primary' | 'purple' | 'blue' | 'green' | 'amber';
  onClick?: () => void;
}) {
  const accents = {
    primary: 'text-primary-soft bg-primary/10',
    purple: 'text-primary-soft bg-primary/10',
    blue: 'text-[#A9BBFF] bg-accent/10',
    green: 'text-emerald-300 bg-emerald-400/10',
    amber: 'text-amber-300 bg-amber-400/10',
  } as const;
  const Wrapper = onClick ? 'button' : 'div';
  return (
    <Wrapper
      onClick={onClick}
      className={cn(
        'relative w-full overflow-hidden rounded-2xl border border-line/80 bg-card/80 p-3.5 text-left shadow-card transition',
        onClick && 'hover:border-primary/40 hover:bg-card active:scale-[0.99]',
      )}
    >
      <div className="flex items-center gap-2">
        {Icon && (
          <span className={cn('flex h-6 w-6 items-center justify-center rounded-lg', accents[accent ?? 'purple'])}>
            <Icon size={13} />
          </span>
        )}
        <span className="truncate text-[10.5px] font-medium uppercase tracking-[0.08em] text-muted">{label}</span>
      </div>
      <div className="mt-2.5 truncate text-[19px] font-semibold leading-none tracking-tight text-ink tnum">{value}</div>
      {sub && <div className="mt-1.5 truncate text-[11px] text-muted">{sub}</div>}
    </Wrapper>
  );
}

/* ------------------------------------------------------------- ProgressRing */

export function ProgressRing({
  value,
  size = 64,
  stroke = 5,
  children,
  from = '#8065C9',
  to = '#A58BEE',
}: {
  value: number;
  size?: number;
  stroke?: number;
  children?: ReactNode;
  from?: string;
  to?: string;
}) {
  const id = useId().replace(/:/g, '');
  const clamped = Math.max(0, Math.min(1, value));
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={from} />
            <stop offset="1" stopColor={to} />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.06)"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - clamped)}
          className="transition-all duration-700 ease-out"
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">{children}</div>
    </div>
  );
}

/* -------------------------------------------------------------- EmptyState */

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  compact,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
  compact?: boolean;
}) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center rounded-2xl border border-dashed border-line/80 bg-white/[0.01] text-center',
        compact ? 'px-4 py-6' : 'px-6 py-10',
      )}
    >
      <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-primary/10 text-primary-soft">
        <Icon size={17} />
      </div>
      <p className="text-sm font-medium text-ink">{title}</p>
      <p className="mt-1 max-w-[300px] text-xs leading-relaxed text-muted">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/* ------------------------------------------------------------------- Misc */

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div
      role="tablist"
      className={cn('inline-flex overflow-x-auto rounded-xl border border-line/50 bg-elevated p-0.5 scrollbar-none', className)}
    >
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          role="tab"
          aria-selected={value === option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            'shrink-0 rounded-[10px] px-3 py-1.5 text-[11.5px] font-medium transition-all',
            value === option.value
              ? 'bg-primary/15 text-primary-soft'
              : 'text-muted hover:text-ink hover:bg-card',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function Divider({ className }: { className?: string }) {
  return <div className={cn('h-px w-full bg-line/70', className)} />;
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('animate-spin text-muted', className)} size={18} />;
}

export function PageLoader() {
  return (
    <div className="flex h-[60dvh] items-center justify-center">
      <Spinner className="text-primary-soft" />
    </div>
  );
}
