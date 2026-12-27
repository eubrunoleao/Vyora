import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Activity,
  CheckCircle2,
  Dumbbell,
  Droplets,
  HeartPulse,
  Moon,
  Stethoscope,
  Target,
  Timer,
} from "lucide-react";
import { db } from "../../db/db";
import { addDays, formatMedium, formatShort, sleepHours, todayISO } from "../../lib/date";
import { cn } from "../../lib/cn";
import { PageHeader } from "../shared/PageHeader";
import { Badge, Card, EmptyState, SectionHeader, Segmented } from "../../components/ui/primitives";
import { ChartTooltip, CHART } from "../../components/charts";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { CLEARANCE_LABELS } from "../../domain/labels";

type Period = '7' | '30' | '90' | 'all';

const PERIODS: Array<{ value: string; label: string }> = [
  { value: '7', label: '7 dias' },
  { value: '30', label: '30 dias' },
  { value: '90', label: '90 dias' },
  { value: 'all', label: 'Todo o período' },
];

interface IndicatorConfig {
  key: string;
  label: string;
  unit: string;
  icon: typeof Activity;
  color: string;
  betterWhen: 'up' | 'down' | 'neutral';
  decimals: number;
  formatValue: (data: any[], start: string, end: string, today: string) => { current: number | null; previous: number | null; currentSample: number; previousSample: number; series: Array<{ label: string; value: number | null }> };
  interpretation: (delta: number | null) => string;
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function inRange(date: string, start: string, end: string): boolean {
  return date >= start && date <= end;
}

function getPeriodBounds(period: Period, today: string): { currentStart: string; previousStart: string; previousEnd: string } {
  if (period === 'all') {
    return { currentStart: '1970-01-01', previousStart: '1970-01-01', previousEnd: '1970-01-01' };
  }
  const p = parseInt(period, 10);
  const currentStart = addDays(today, -(p - 1));
  const previousEnd = addDays(currentStart, -1);
  const previousStart = addDays(previousEnd, -(p - 1));
  return { currentStart, previousStart, previousEnd };
}

function buildSeries(data: any[], start: string, end: string, _today: string, valueFn: (item: any) => number, labelFn: (item: any) => string) {
  if (start === '1970-01-01') {
    const dates = [...new Set(data.map(labelFn).filter(Boolean))].sort();
    return dates.map((date) => ({
      label: formatShort(date),
      value: average(data.filter((d) => labelFn(d) === date).map(valueFn)),
    }));
  }
  const days = [];
  let current = start;
  while (current <= end) {
    const dayData = data.filter((d) => labelFn(d) === current);
    days.push({
      label: formatShort(current),
      value: dayData.length ? average(dayData.map(valueFn)) : null,
    });
    current = addDays(current, 1);
  }
  return days;
}

export function Evolution() {
  const today = todayISO();
  const [period, setPeriod] = useState<Period>('30');
  const [selectedIndicator, setSelectedIndicator] = useState<string>('trainingLoad');

  const isAllPeriod = (p: Period): p is 'all' => p === 'all';

  const sessions = useLiveQuery(() => db.sessions.toArray(), [], []);
  const checkIns = useLiveQuery(() => db.checkIns.toArray(), [], []);
  const sleep = useLiveQuery(() => db.sleep.toArray(), [], []);
  const hydration = useLiveQuery(() => db.hydration.toArray(), [], []);
  const meals = useLiveQuery(() => db.meals.toArray(), [], []);
  const setLogs = useLiveQuery(() => db.setLogs.toArray(), [], []);
  const assessments = useLiveQuery(() => db.assessments.orderBy('date').reverse().toArray(), [], []);

  const { currentStart, previousEnd } = getPeriodBounds(period, today);

  // All indicators configuration
  const indicators: IndicatorConfig[] = useMemo(() => [
    {
      key: 'trainingLoad',
      label: 'Carga de treino (UA)',
      unit: 'UA',
      icon: Timer,
      color: CHART.soft,
      betterWhen: 'up',
      decimals: 0,
      interpretation: (delta) => delta === null ? '' : delta > 0 ? 'Carga aumentando — progresso se recuperação acompanhar' : delta < 0 ? 'Carga reduzindo — pode ser planejado ou fadiga' : 'Estável',
      formatValue: (_sessions, start, end, _today) => {
        const filtered = sessions.filter((s) => inRange(s.date, start, end) && s.status === 'completed');
        const series = buildSeries(filtered, start, end, today, (s) => (s.durationMin || 0) * (s.rpe || 0), (s) => s.date);
        const current = series.reduce((sum, d) => sum + (d.value || 0), 0);
        const pStart = addDays(start, -(parseInt(String(period === 'all' ? '90' : period)) * 2 - 1));
        const pEnd = addDays(start, -1);
        const prevFiltered = sessions.filter((s) => inRange(s.date, pStart, pEnd) && s.status === 'completed');
        const _prevSeriesData = buildSeries(prevFiltered, pStart, pEnd, today, (s) => (s.durationMin || 0) * (s.rpe || 0), (s) => s.date);
        const previous = _prevSeriesData.reduce((sum, d) => sum + (d.value || 0), 0);
        return { current, previous, currentSample: filtered.length, previousSample: prevFiltered.length, series };
      },
    },
    {
      key: 'completedSessions',
      label: 'Sessões concluídas',
      unit: '',
      icon: CheckCircle2,
      color: CHART.soft,
      betterWhen: 'up',
      decimals: 0,
      interpretation: (delta) => delta === null ? '' : delta > 0 ? 'Mais sessões concluídas — consistência melhorando' : delta < 0 ? 'Menos sessões — rever planejamento' : 'Estável',
      formatValue: (_sessions, start, end, _today) => {
        const filtered = sessions.filter((s) => inRange(s.date, start, end) && s.status === 'completed');
        const series = buildSeries(filtered, start, end, today, () => 1, (s) => s.date);
        const pStart = addDays(start, -(parseInt(String(period === 'all' ? '90' : period)) * 2 - 1));
        const pEnd = addDays(start, -1);
        const prevFiltered = sessions.filter((s) => inRange(s.date, pStart, pEnd) && s.status === 'completed');
        return { current: filtered.length, previous: prevFiltered.length, currentSample: filtered.length, previousSample: prevFiltered.length, series };
      },
    },
    {
      key: 'volumeKg',
      label: 'Volume total (kg)',
      unit: 'kg',
      icon: Dumbbell,
      color: CHART.blue,
      betterWhen: 'up',
      decimals: 0,
      interpretation: (delta) => delta === null ? '' : delta > 0 ? 'Volume aumentando — progresso de força' : delta < 0 ? 'Volume caindo — pode ser deload ou fadiga' : 'Estável',
      formatValue: (_sessions, start, end, _today) => {
        const sessionIds = new Set(sessions.filter((s) => inRange(s.date, start, end) && s.status === 'completed').map(s => s.id));
        const filteredLogs = setLogs.filter((l) => sessionIds.has(l.sessionId));
        const series = buildSeries(filteredLogs, start, end, today, (l) => l.reps * l.loadKg, (l) => {
          const sess = sessions.find(s => s.id === l.sessionId);
          return sess?.date || '';
        });
        const current = series.reduce((sum, d) => sum + (d.value || 0), 0);
        const pStart = addDays(start, -(parseInt(String(period === 'all' ? '90' : period)) * 2 - 1));
        const pEnd = addDays(start, -1);
        const prevSessionIds = new Set(sessions.filter((s) => inRange(s.date, pStart, pEnd) && s.status === 'completed').map(s => s.id));
        const prevLogs = setLogs.filter((l) => prevSessionIds.has(l.sessionId));
        const _prevSeriesData = buildSeries(prevLogs, pStart, pEnd, today, (l) => l.reps * l.loadKg, (l) => {
          const sess = sessions.find(s => s.id === l.sessionId);
          return sess?.date || '';
        });
        const previous = _prevSeriesData.reduce((sum, d) => sum + (d.value || 0), 0);
        return { current, previous, currentSample: filteredLogs.length, previousSample: prevLogs.length, series };
      },
    },
    {
      key: 'avgLoadPerSet',
      label: 'Carga média por série',
      unit: 'kg',
      icon: Dumbbell,
      color: CHART.purple,
      betterWhen: 'neutral',
      decimals: 1,
      interpretation: (delta) => delta === null ? '' : delta > 0 ? 'Carga média subindo — ganhos de força' : delta < 0 ? 'Carga média caindo — pode ser mais repetições com menos peso' : 'Estável',
      formatValue: (_sessions, start, end, _today) => {
        const sessionIds = new Set(sessions.filter((s) => inRange(s.date, start, end) && s.status === 'completed').map(s => s.id));
        const filteredLogs = setLogs.filter((l) => sessionIds.has(l.sessionId));
        const currentLogs = filteredLogs.length;
        const current = currentLogs > 0 ? average(filteredLogs.map(l => l.loadKg)) : null;
        const pStart = addDays(start, -(parseInt(String(period === 'all' ? '90' : period)) * 2 - 1));
        const pEnd = addDays(start, -1);
        const prevSessionIds = new Set(sessions.filter((s) => inRange(s.date, pStart, pEnd) && s.status === 'completed').map(s => s.id));
        const prevLogs = setLogs.filter((l) => prevSessionIds.has(l.sessionId));
        const previous = prevLogs.length > 0 ? average(prevLogs.map(l => l.loadKg)) : null;
        const series = buildSeries(filteredLogs, start, end, today, (l) => l.loadKg, (l) => {
          const sess = sessions.find(s => s.id === l.sessionId);
          return sess?.date || '';
        });
        return { current, previous, currentSample: currentLogs, previousSample: prevLogs.length, series };
      },
    },
    {
      key: 'totalReps',
      label: 'Repetições totais',
      unit: 'reps',
      icon: Activity,
      color: CHART.blue,
      betterWhen: 'up',
      decimals: 0,
      interpretation: (delta) => delta === null ? '' : delta > 0 ? 'Mais repetições — volume de trabalho maior' : delta < 0 ? 'Menos repetições — intensidade ou volume menor' : 'Estável',
      formatValue: (_sessions, start, end, _today) => {
        const sessionIds = new Set(sessions.filter((s) => inRange(s.date, start, end) && s.status === 'completed').map(s => s.id));
        const filteredLogs = setLogs.filter((l) => sessionIds.has(l.sessionId));
        const series = buildSeries(filteredLogs, start, end, today, (l) => l.reps, (l) => {
          const sess = sessions.find(s => s.id === l.sessionId);
          return sess?.date || '';
        });
        const current = series.reduce((sum, d) => sum + (d.value || 0), 0);
        const pStart = addDays(start, -(parseInt(String(period === 'all' ? '90' : period)) * 2 - 1));
        const pEnd = addDays(start, -1);
        const prevSessionIds = new Set(sessions.filter((s) => inRange(s.date, pStart, pEnd) && s.status === 'completed').map(s => s.id));
        const prevLogs = setLogs.filter((l) => prevSessionIds.has(l.sessionId));
        const prevSeriesData = buildSeries(prevLogs, pStart, pEnd, today, (l) => l.reps, (l) => {
          const sess = sessions.find(s => s.id === l.sessionId);
          return sess?.date || '';
        });
        const previous = prevSeriesData.reduce((sum, d) => sum + (d.value || 0), 0);
        return { current, previous, currentSample: filteredLogs.length, previousSample: prevLogs.length, series };
      },
    },
    {
      key: 'hydration',
      label: 'Hidratação média',
      unit: 'L/dia',
      icon: Droplets,
      color: CHART.blue,
      betterWhen: 'up',
      decimals: 1,
      interpretation: (delta) => delta === null ? '' : delta > 0 ? 'Hidratação melhorando' : delta < 0 ? 'Hidratação caindo — atenção' : 'Estável',
      formatValue: (_sessions, start, end, _today) => {
        const filtered = hydration.filter((h) => inRange(h.date, start, end));
        const series = buildSeries(filtered, start, end, today, (h) => h.ml / 1000, (h) => h.date);
        const days = new Set(filtered.map(h => h.date)).size;
        const current = days > 0 ? average(filtered.map(h => h.ml / 1000)) : null;
        const pStart = addDays(start, -(parseInt(String(period === 'all' ? '90' : period)) * 2 - 1));
        const pEnd = addDays(start, -1);
        const prevFiltered = hydration.filter((h) => inRange(h.date, pStart, pEnd));
        const prevDays = new Set(prevFiltered.map(h => h.date)).size;
        const previous = prevDays > 0 ? average(prevFiltered.map(h => h.ml / 1000)) : null;
        return { current, previous, currentSample: days, previousSample: prevDays, series };
      },
    },
    {
      key: 'sleep',
      label: 'Sono médio',
      unit: 'h',
      icon: Moon,
      color: CHART.purple,
      betterWhen: 'up',
      decimals: 1,
      interpretation: (delta) => delta === null ? '' : delta > 0 ? 'Sono melhorando — recuperação favorecida' : delta < 0 ? 'Sono reduzindo — risco de fadiga' : 'Estável',
      formatValue: (_sessions, start, end, _today) => {
        const filtered = sleep.filter((s) => inRange(s.date, start, end));
        const series = buildSeries(filtered, start, end, today, (s) => sleepHours(s.bedTime, s.wakeTime), (s) => s.date);
        const current = series.filter(d => d.value != null).length ? average(series.map(d => d.value!).filter(v => v != null)) : null;
        const pStart = addDays(start, -(parseInt(String(period === 'all' ? '90' : period)) * 2 - 1));
        const pEnd = addDays(start, -1);
        const prevFiltered = sleep.filter((s) => inRange(s.date, pStart, pEnd));
        const prevSeries = buildSeries(prevFiltered, pStart, pEnd, today, (s) => sleepHours(s.bedTime, s.wakeTime), (s) => s.date);
        const previous = prevSeries.filter(d => d.value != null).length ? average(prevSeries.map(d => d.value!).filter(v => v != null)) : null;
        return { current, previous, currentSample: filtered.length, previousSample: prevFiltered.length, series };
      },
    },
    {
      key: 'pain',
      label: 'Dor média',
      unit: '/10',
      icon: HeartPulse,
      color: CHART.soft,
      betterWhen: 'down',
      decimals: 1,
      interpretation: (delta) => delta === null ? '' : delta > 0 ? 'Dor aumentando — atenção necessária' : delta < 0 ? 'Dor diminuindo — boa evolução' : 'Estável',
      formatValue: (_sessions, start, end, _today) => {
        const filtered = checkIns.filter((c) => inRange(c.date, start, end));
        const series = buildSeries(filtered, start, end, today, (c) => c.pain, (c) => c.date);
        const current = filtered.length ? average(filtered.map(c => c.pain)) : null;
        const pStart = addDays(start, -(parseInt(String(period === 'all' ? '90' : period)) * 2 - 1));
        const pEnd = addDays(start, -1);
        const prevFiltered = checkIns.filter((c) => inRange(c.date, pStart, pEnd));
        const previous = prevFiltered.length ? average(prevFiltered.map(c => c.pain)) : null;
        return { current, previous, currentSample: filtered.length, previousSample: prevFiltered.length, series };
      },
    },
    {
      key: 'consistency',
      label: 'Consistência (dias ativos)',
      unit: '%',
      icon: Target,
      color: CHART.purple,
      betterWhen: 'up',
      decimals: 0,
      interpretation: (delta) => delta === null ? '' : delta > 0 ? 'Mais dias com registro — hábito fortalecendo' : delta < 0 ? 'Menos dias ativos — risco de parada' : 'Estável',
      formatValue: (_sessions, start, end, _today) => {
        const totalDays = period === 'all' ? 90 : parseInt(period, 10);
        const activeDays = new Set([
          ...sessions.filter(s => inRange(s.date, start, end) && s.status === 'completed').map(s => s.date),
          ...checkIns.filter(c => inRange(c.date, start, end)).map(c => c.date),
          ...sleep.filter(s => inRange(s.date, start, end)).map(s => s.date),
          ...hydration.filter(h => inRange(h.date, start, end)).map(h => h.date),
          ...meals.filter(m => inRange(m.date, start, end)).map(m => m.date),
        ]).size;
        const current = totalDays > 0 ? Math.round((activeDays / totalDays) * 100) : 0;
        const pStart = addDays(start, -(parseInt(String(period === 'all' ? '90' : period)) * 2 - 1));
        const pEnd = addDays(start, -1);
        const prevActiveDays = new Set([
          ...sessions.filter(s => inRange(s.date, pStart, pEnd) && s.status === 'completed').map(s => s.date),
          ...checkIns.filter(c => inRange(c.date, pStart, pEnd)).map(c => c.date),
          ...sleep.filter(s => inRange(s.date, pStart, pEnd)).map(s => s.date),
          ...hydration.filter(h => inRange(h.date, pStart, pEnd)).map(h => h.date),
          ...meals.filter(m => inRange(m.date, pStart, pEnd)).map(m => m.date),
        ]).size;
        const previous = totalDays > 0 ? Math.round((prevActiveDays / totalDays) * 100) : 0;
        const series = Array.from({ length: totalDays }, (_, i) => {
          const date = addDays(start, i);
          const hasRecord = 
            sessions.some(s => s.date === date && s.status === 'completed') ||
            checkIns.some(c => c.date === date) ||
            sleep.some(s => s.date === date) ||
            hydration.some(h => h.date === date) ||
            meals.some(m => m.date === date);
          return { label: formatShort(date), value: hasRecord ? 100 : 0 };
        });
        return { current, previous, currentSample: activeDays, previousSample: prevActiveDays, series };
      },
    },
    {
      key: 'meals',
      label: 'Refeições/dia',
      unit: '/dia',
      icon: Activity,
      color: CHART.blue,
      betterWhen: 'neutral',
      decimals: 1,
      interpretation: (delta) => delta === null ? '' : delta > 0 ? 'Mais refeições registradas' : delta < 0 ? 'Menos refeições — atenção à alimentação' : 'Estável',
      formatValue: (_sessions, start, end, _today) => {
        const filtered = meals.filter((m) => inRange(m.date, start, end));
        const days = new Set(filtered.map(m => m.date)).size;
        const current = days > 0 ? filtered.length / days : 0;
        const pStart = addDays(start, -(parseInt(String(period === 'all' ? '90' : period)) * 2 - 1));
        const pEnd = addDays(start, -1);
        const prevFiltered = meals.filter((m) => inRange(m.date, pStart, pEnd));
        const prevDays = new Set(prevFiltered.map(m => m.date)).size;
        const previous = prevDays > 0 ? prevFiltered.length / prevDays : 0;
        const series = buildSeries(filtered, start, end, today, (_m) => 1, (m) => m.date);
        return { current, previous, currentSample: days, previousSample: prevDays, series };
      },
    },
  ], [period, sessions, checkIns, sleep, hydration, meals, setLogs, today]);

  const selectedConfig = indicators.find(i => i.key === selectedIndicator);
  if (!selectedConfig) return null;

  // Compute selected indicator data
  const indicatorData = useMemo(() => {
    return selectedConfig.formatValue(sessions, currentStart, period === 'all' ? today : previousEnd, today);
  }, [selectedConfig, sessions, currentStart, period, today]);

  const delta = indicatorData.current != null && indicatorData.previous != null
    ? indicatorData.current - indicatorData.previous
    : null;

  const tone = delta == null || delta === 0 || selectedConfig.betterWhen === 'neutral'
    ? 'text-muted'
    : (delta > 0) === (selectedConfig.betterWhen === 'up')
      ? 'text-emerald-300'
      : 'text-amber-300';

  const formatValue = (value: number | null) => {
    if (value == null) return '—';
    const decimals = selectedConfig.decimals;
    const factor = 10 ** decimals;
    const rounded = Math.round(value * factor) / factor;
    const unit = selectedConfig.unit;
    return unit.startsWith('/') ? `${rounded}${unit}` : `${rounded} ${unit}`;
  };

  const seriesData = indicatorData.series.filter(d => d.value != null).map(d => ({
    label: d.label,
    value: d.value!,
  }));

  const showComparison = !isAllPeriod(period) && indicatorData.current != null && indicatorData.previous != null;

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader
        eyebrow="Módulo"
        title="Evolution"
        subtitle="Gráficos interativos da sua evolução. Selecione o indicador e o período."
        action={
          <div className="flex items-center gap-2">
            <Segmented
              options={PERIODS}
              value={String(period)}
              onChange={(value) => setPeriod(value as Period)}
            />
            <select
              value={selectedIndicator}
              onChange={(e) => setSelectedIndicator(e.target.value)}
              className="rounded-xl border border-line/50 bg-surface px-3 py-1.5 text-sm text-ink focus:border-primary/60"
            >
              {indicators.map((ind) => (
                <option key={ind.key} value={ind.key}>{ind.label}</option>
              ))}
            </select>
          </div>
        }
      />

      {/* Main Chart */}
      <Card className="p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-semibold text-ink">
              <selectedConfig.icon size={18} className="text-primary-soft" />
              {selectedConfig.label}
            </h2>
            <p className="text-xs text-muted">
              {showComparison ? `Comparando últimos ${isAllPeriod(period) ? 'todo o período' : String(period) + ' dias'} com período anterior` : 'Dados do período selecionado'}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Badge tone={selectedConfig.betterWhen === 'down' ? 'green' : selectedConfig.betterWhen === 'up' ? 'green' : 'neutral'}>
              {selectedConfig.betterWhen === 'down' ? 'Menor é melhor' : selectedConfig.betterWhen === 'up' ? 'Maior é melhor' : 'Neutro'}
            </Badge>
          </div>
        </div>

        {seriesData.length < 2 ? (
          <EmptyState
            icon={selectedConfig.icon}
            title="Dados insuficientes"
            description="Registre mais dados para ver a evolução deste indicador."
          />
        ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={seriesData} margin={{ top: 6, right: 20, left: -26, bottom: 0 }}>
                <defs>
                  <linearGradient id="evoGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={selectedConfig.color} stopOpacity={0.3} />
                    <stop offset="100%" stopColor={selectedConfig.color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} interval="preserveStartEnd" padding={{ left: 10, right: 10 }} />
                <YAxis axisLine={false} tickLine={false} width={50} />
                <Tooltip content={<ChartTooltip unit={selectedConfig.unit.startsWith('/') ? selectedConfig.unit : ' ' + selectedConfig.unit} />} cursor={{ fill: 'rgba(128,101,201,0.06)' }} />
                <Line
                  type="monotone"
                  dataKey="value"
                  name={selectedConfig.label}
                  stroke={selectedConfig.color}
                  strokeWidth={2}
                  dot={{ r: 3, fill: selectedConfig.color, strokeWidth: 0 }}
                  activeDot={{ r: 5, strokeWidth: 2 }}
                />
                <defs>
                  <linearGradient id="evoArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={selectedConfig.color} stopOpacity={0.15} />
                    <stop offset="100%" stopColor={selectedConfig.color} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <Line
                  type="monotone"
                  dataKey="value"
                  stroke="transparent"
                  fill="url(#evoArea)"
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* Current Value + Delta */}
        <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border border-line/50 bg-elevated p-4">
            <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Valor atual</p>
            <p className="mt-1 text-2xl font-semibold text-ink tnum">{formatValue(indicatorData.current)}</p>
          </div>
          {showComparison && (
            <>
              <div className="rounded-xl border border-line/50 bg-elevated p-4">
                <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Período anterior</p>
                <p className="mt-1 text-2xl font-semibold text-muted tnum">{formatValue(indicatorData.previous)}</p>
              </div>
              <div className="rounded-xl border border-line/50 bg-elevated p-4">
                <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Variação</p>
                <p className={cn('mt-1 text-2xl font-semibold tnum', tone)}>
                  {delta == null ? '—' : delta > 0 ? '+' : ''}{formatValue(delta)}
                </p>
              </div>
              <div className="rounded-xl border border-line/50 bg-elevated p-4">
                <p className="text-[10px] uppercase tracking-[0.1em] text-muted">Amostras</p>
                <p className="mt-1 text-2xl font-semibold text-muted tnum">{indicatorData.currentSample} / {indicatorData.previousSample}</p>
              </div>
            </>
          )}
        </div>

        {/* Interpretation */}
        <div className="mt-4 rounded-xl border border-line/50 bg-white/[0.015] px-3.5 py-3 text-[11px] leading-relaxed text-muted">
          <span className="inline-flex items-center gap-1.5">
            <Activity size={12} className="text-primary-soft" />
            <span className="font-medium text-ink">Interpretação:</span>
          </span>
          <span className="ml-2">{selectedConfig.interpretation(delta)}</span>
        </div>

        {/* UA Explanation for training load */}
        {selectedConfig.key === 'trainingLoad' && (
          <div className="mt-4 rounded-xl border border-primary/30 bg-primary/5 px-3.5 py-3 text-[11px] leading-relaxed text-primary-soft">
            <span className="inline-flex items-center gap-1.5">
              <Timer size={12} />
              <span className="font-medium">Sobre UA (Unidades Arbitrárias):</span>
            </span>
            <span className="ml-4">UA = soma de (duração em min × RPE) de cada sessão. Ex.: 60 min × RPE 7 = 420 UA. 
              Não é medida fisiológica direta — serve para comparar carga relativa entre semanas. 
              Aumento sustentado + boa recuperação = adaptação. Aumento + dor/fadiga = risco de overtraining.</span>
          </div>
        )}
      </Card>

      {/* Secondary Charts Grid */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <SectionHeader title="Sono no período" subtitle="Horas por noite registrada." />
          {sleep.length < 2 ? (
            <EmptyState compact icon={Moon} title="Poucos dados de sono" description="Registre pelo menos duas noites para ver a evolução." />
          ) : (
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={sleep.map((log) => ({ label: formatShort(log.date), hours: sleepHours(log.bedTime, log.wakeTime) })).filter(d => d.hours != null).slice(-30)} margin={{ top: 6, right: 6, left: -26, bottom: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} interval="preserveStartEnd" padding={{ left: 10, right: 10 }} />
                  <YAxis domain={[0, 12]} axisLine={false} tickLine={false} width={30} />
                  <Tooltip content={<ChartTooltip unit=" h" />} />
                  <Line type="monotone" dataKey="hours" name="Sono" stroke={CHART.purple} strokeWidth={2} dot={{ r: 2, fill: CHART.purple, strokeWidth: 0 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <SectionHeader title="Dor no período" subtitle="Check-ins registrados (0–10)." />
          {checkIns.length < 2 ? (
            <EmptyState compact icon={HeartPulse} title="Poucos check-ins" description="Faça check-ins no Recovery Center para acompanhar sintomas." />
          ) : (
            <div className="h-44">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={checkIns.map((c) => ({ label: formatShort(c.date), pain: c.pain })).slice(-30)} margin={{ top: 6, right: 6, left: -26, bottom: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} interval="preserveStartEnd" padding={{ left: 10, right: 10 }} />
                  <YAxis domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} axisLine={false} tickLine={false} width={30} />
                  <Tooltip content={<ChartTooltip unit="/10" />} />
                  <Line type="monotone" dataKey="pain" name="Dor" stroke={CHART.soft} strokeWidth={2} dot={{ r: 2, fill: CHART.soft, strokeWidth: 0 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Consistency Heatmap */}
      <Card className="p-5">
        <SectionHeader title="Consistência (90 dias)" subtitle="Qualquer registro conta: treino, check-in, sono, água, refeição." />
        <div className="flex gap-1.5 overflow-x-auto pb-1">
          <div className="grid grid-rows-7 gap-1 shrink-0">
            {['seg', 'ter', 'qua', 'qui', 'sex', 'sáb', 'dom'].map((day) => (
              <span key={day} className="flex h-[13px] items-center text-[8px] uppercase text-muted/50">{day}</span>
            ))}
          </div>
          <div className="grid grid-flow-col grid-rows-7 gap-1 shrink-0">
            {Array.from({ length: 90 }, (_, i) => {
              const date = addDays(today, i - 89);
              let score = 0;
              if (sessions.some(s => s.date === date && s.status === 'completed')) score += 1;
              if (checkIns.some(c => c.date === date)) score += 1;
              if (sleep.some(s => s.date === date)) score += 1;
              if (hydration.some(h => h.date === date)) score += 1;
              if (meals.some(m => m.date === date)) score += 1;
              return (
                <span
                  key={date}
                  title={`${formatMedium(date)} · ${score} tipo(s)}`}
                  className={cn(
                    'h-[13px] w-[13px] rounded-[3px]',
                    score === 0 && 'bg-white/[0.035]',
                    score === 1 && 'bg-primary/25',
                    score === 2 && 'bg-primary/40',
                    score === 3 && 'bg-primary/60',
                    score >= 4 && 'bg-primary-soft/85',
                  )}
                />
              );
            })}
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between text-[9.5px] text-muted/60">
          <span>menos</span>
          <div className="flex gap-1">
            {[0, 1, 2, 3, 4].map((score) => (
              <span key={score} className={cn('h-[9px] w-[9px] rounded-[2px]', score === 0 && 'bg-white/[0.035]', score === 1 && 'bg-primary/25', score === 2 && 'bg-primary/40', score === 3 && 'bg-primary/60', score === 4 && 'bg-primary-soft/85')} />
            ))}
          </div>
          <span>mais</span>
        </div>
      </Card>

      {/* Professional Assessments */}
      <Card className="p-5">
        <SectionHeader title="Acompanhamento profissional" subtitle="Avaliações registradas no Recovery Center." action={<Stethoscope size={14} className="text-muted" />} />
        {assessments.length === 0 ? (
          <EmptyState compact icon={Stethoscope} title="Nenhuma avaliação" description="Registre avaliações no Recovery Center para acompanhar aqui." />
        ) : (
          <ul className="divide-y divide-line/50">
            {assessments.map((assessment) => (
              <li key={assessment.id} className="flex flex-wrap items-center gap-2 py-2.5 text-[11.5px]">
                <span className="w-16 shrink-0 text-[10px] text-muted">{formatShort(assessment.date)}</span>
                <span className="min-w-0 flex-1 truncate text-ink">{assessment.professional}</span>
                <Badge tone={assessment.clearance === 'cleared' ? 'green' : assessment.clearance === 'partial' ? 'purple' : 'neutral'}>
                  {CLEARANCE_LABELS[assessment.clearance]}
                </Badge>
                <Badge tone="neutral">{assessment.allowed.length} categoria(s)</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="flex items-start gap-2.5 rounded-2xl border border-line/70 bg-white/[0.015] px-4 py-3.5 text-[11px] leading-relaxed text-muted">
        <Activity size={15} className="mt-0.5 shrink-0 text-primary-soft" />
        <span>
          O Evolution mostra apenas o que foi registrado. Não estima composição corporal, não projeta
          resultados e não tira conclusões de poucos dados.
        </span>
      </div>
    </div>
  );
}

// Need to import CheckCircle2 for the indicator
