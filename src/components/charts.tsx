import { useId } from 'react';

export const CHART = {
  purple: '#8065C9',
  soft: '#A58BEE',
  blue: '#647FEA',
  green: '#34D399',
  amber: '#FBBF24',
  red: '#F87171',
  muted: '#9994A6',
} as const;

/** Tiny dependency-free area sparkline for stat cards. */
export function Sparkline({
  values,
  width = 116,
  height = 34,
  color = CHART.soft,
}: {
  values: number[];
  width?: number;
  height?: number;
  color?: string;
}) {
  const id = useId().replace(/:/g, '');
  if (values.length < 2) {
    return (
      <svg width={width} height={height} aria-hidden>
        <line x1="0" y1={height - 1} x2={width} y2={height - 1} stroke="rgba(255,255,255,0.08)" strokeWidth="1" />
      </svg>
    );
  }
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const step = width / (values.length - 1);
  const points = values.map((v, i) => {
    const x = i * step;
    const y = height - 3 - ((v - min) / span) * (height - 6);
    return [x, y] as const;
  });
  const line = points.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
  const area = `${line} L${width},${height} L0,${height} Z`;
  return (
    <svg width={width} height={height} aria-hidden className="overflow-visible">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <path d={line} fill="none" stroke={color} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={points[points.length - 1]?.[0]} cy={points[points.length - 1]?.[1]} r="2.2" fill={color} />
    </svg>
  );
}

/** Recharts tooltip styled for the VYORA theme. */
export function ChartTooltip({
  active,
  payload,
  label,
  unit,
}: {
  active?: boolean;
  payload?: ReadonlyArray<{ value?: number | string | Array<number | string>; name?: string; color?: string }>;
  label?: string | number;
  unit?: string;
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-line bg-[#141020]/95 px-3 py-2 text-xs shadow-lift backdrop-blur">
      {label !== undefined && <p className="mb-1 text-[10.5px] uppercase tracking-wider text-muted">{label}</p>}
      {payload.map((entry, index) => (
        <p key={index} className="flex items-center gap-2 text-ink">
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: entry.color ?? CHART.soft }} />
          <span className="text-muted">{entry.name}</span>
          <span className="font-medium tnum">
            {typeof entry.value === 'number' ? Math.round(entry.value * 10) / 10 : entry.value}
            {unit}
          </span>
        </p>
      ))}
    </div>
  );
}
