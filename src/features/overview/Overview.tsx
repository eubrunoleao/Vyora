import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  BedDouble,
  CalendarDays,
  CalendarPlus,
  CheckCircle2,
  ChevronRight,
  Droplets,
  Dumbbell,
  Flame,
  HeartPulse,
  Minus,
  MoonStar,
  Plus,
  ShieldAlert,
  Sparkles,
  Target,
  Timer,
  Trash2,
} from 'lucide-react';
import { db } from '../../db/db';
import type { CalendarEvent, EventKind } from '../../db/types';
import {
  addDays,
  formatLong,
  formatShort,
  formatTime,
  greeting,
  nowISO,
  sleepHours,
  startOfWeek,
  todayISO,
  weekdayShort,
} from '../../lib/date';
import { cn } from '../../lib/cn';
import { useProfile, useSafety } from '../shared/queries';
import { SafetyBanner } from '../shared/SafetyBanner';
import { PageHeader } from '../shared/PageHeader';
import { Avatar } from '../../app/Shell';
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  ProgressRing,
  SectionHeader,
  Segmented,
  Select,
  Stat,
} from '../../components/ui/primitives';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { ChartTooltip, CHART } from '../../components/charts';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CheckInModal } from '../recovery/CheckInModal';
import { EVENT_LABELS } from '../../domain/labels';
import { average, currentStreak, periodStats } from './progress';
import { StreakDisplay } from '../../components/ui/StreakDisplay';

const HYDRATION_REFERENCE = 2000;

type ProgressPeriod = 7 | 30 | 90;

const PROGRESS_PERIODS: Array<{ value: string; label: string }> = [
  { value: '7', label: '7 dias' },
  { value: '30', label: '30 dias' },
  { value: '90', label: '90 dias' },
];

function percent(value: number | null): string {
  return value == null ? '—' : `${Math.round(value * 100)}%`;
}

function points(delta: number): string {
  const value = Math.round(delta * 100);
  return `${value > 0 ? '+' : ''}${value} p.p.`;
}

function volumeLabel(kg: number): string {
  if (kg >= 10000) return `${(kg / 1000).toFixed(1)} t`;
  return `${Math.round(kg)} kg`;
}

export function Overview() {
  const profile = useProfile();
  const safety = useSafety();
  const toast = useToast();
  const today = todayISO();
  const weekStart = startOfWeek(today);

  const sessionsToday = useLiveQuery(() => db.sessions.where('date').equals(today).toArray(), [today], []);
  const allSessions = useLiveQuery(() => db.sessions.toArray(), [], []);
  const allCheckIns = useLiveQuery(() => db.checkIns.toArray(), [], []);
  const allHydration = useLiveQuery(() => db.hydration.toArray(), [], []);
  const allSleep = useLiveQuery(() => db.sleep.toArray(), [], []);
  const allSetLogs = useLiveQuery(() => db.setLogs.toArray(), [], []);
  const eventsToday = useLiveQuery(
    () => db.events.where('date').equals(today).sortBy('time'),
    [today],
    [],
  );

  const checkInToday = useMemo(() => allCheckIns.find((checkIn) => checkIn.date === today), [allCheckIns, today]);
  const hydrationToday = useMemo(() => allHydration.filter((log) => log.date === today), [allHydration, today]);
  const sleepToday = useMemo(() => allSleep.find((night) => night.date === today), [allSleep, today]);
  const lastSleep = useMemo(
    () => [...allSleep].sort((a, b) => a.date.localeCompare(b.date)).at(-1),
    [allSleep],
  );
  const recentCheckIns = useMemo(
    () => [...allCheckIns].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 14),
    [allCheckIns],
  );
  const last7Hydration = useMemo(
    () => allHydration.filter((log) => log.date >= addDays(today, -6) && log.date <= today),
    [allHydration, today],
  );

  const [sleepOpen, setSleepOpen] = useState(false);
  const [eventOpen, setEventOpen] = useState(false);
  const [checkInOpen, setCheckInOpen] = useState(false);
  const [progressPeriod, setProgressPeriod] = useState<ProgressPeriod>(30);

  const hydrationMl = hydrationToday.reduce((sum, log) => sum + log.ml, 0);
  const weekSessions = useMemo(
    () => allSessions.filter((s) => s.date >= weekStart && s.date <= addDays(weekStart, 6)),
    [allSessions, weekStart],
  );
  const completedToday = sessionsToday.filter((s) => s.status === 'completed').length;
  const plannedToday = sessionsToday.length;

  const dayTasks = useMemo(() => {
    const tasks = [
      { key: 'checkin', label: 'Check-in', done: Boolean(checkInToday) },
      { key: 'water', label: 'Hidratação', done: hydrationMl >= HYDRATION_REFERENCE },
      { key: 'sleep', label: 'Sono', done: Boolean(sleepToday) },
    ];
    if (plannedToday > 0) tasks.push({ key: 'training', label: 'Treino', done: completedToday === plannedToday });
    return tasks;
  }, [checkInToday, hydrationMl, sleepToday, plannedToday, completedToday]);

  const dayDone = dayTasks.filter((t) => t.done).length;
  const dayRatio = dayTasks.length === 0 ? 0 : dayDone / dayTasks.length;
  const hydrationRatio = HYDRATION_REFERENCE > 0 ? Math.min(1, hydrationMl / HYDRATION_REFERENCE) : 0;

  const weekConsistency = useMemo(() => {
    return Array.from({ length: 8 }, (_, index) => {
      const start = addDays(startOfWeek(today), -7 * (7 - index));
      const end = addDays(start, 6);
      const inWeek = allSessions.filter((s) => s.date >= start && s.date <= end);
      return {
        label: `${weekdayShort(start)} ${formatShort(start).split(' ')[0]}`,
        completed: inWeek.filter((s) => s.status === 'completed').length,
        planned: inWeek.length,
      };
    });
  }, [allSessions, today]);

  const progress = useMemo(() => {
    const currentStart = addDays(today, -(progressPeriod - 1));
    const previousEnd = addDays(currentStart, -1);
    const previousStart = addDays(previousEnd, -(progressPeriod - 1));
    const input = {
      sessions: allSessions,
      setLogs: allSetLogs,
      checkIns: allCheckIns,
      sleep: allSleep,
      hydration: allHydration,
    };
    return {
      current: periodStats(input, currentStart, today),
      previous: periodStats(input, previousStart, previousEnd),
    };
  }, [allSessions, allSetLogs, allCheckIns, allSleep, allHydration, today, progressPeriod]);

  const streak = useMemo(
    () =>
      currentStreak(
        [
          ...allSessions.map((s) => s.date),
          ...allCheckIns.map((c) => c.date),
          ...allSleep.map((s) => s.date),
          ...allHydration.map((h) => h.date),
        ],
        today,
      ),
    [allSessions, allCheckIns, allSleep, allHydration, today],
  );

  const weeklyGoal = profile?.weeklyDays ?? 0;
  const weekCompleted = weekSessions.filter((s) => s.status === 'completed').length;
  const weekDue = weekSessions.filter((s) => s.date <= today);
  const weekPlanned = weekDue.length;
  const weeklyGoalRatio = weeklyGoal > 0 ? Math.min(1, weekCompleted / weeklyGoal) : null;
  const weekAdherence = weekPlanned > 0 ? weekCompleted / weekPlanned : null;

  const painSeries = useMemo(() => {
    return [...recentCheckIns]
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((c) => ({ label: formatShort(c.date), pain: c.pain }));
  }, [recentCheckIns]);

  const painAverage = useMemo(() => average(painSeries.map((entry) => entry.pain)), [painSeries]);

  const hydrationSeries = useMemo(() => {
    return Array.from({ length: 7 }, (_, index) => {
      const date = addDays(today, index - 6);
      const total = last7Hydration.filter((h) => h.date === date).reduce((sum, h) => sum + h.ml, 0);
      return { label: weekdayShort(date), ml: total };
    });
  }, [last7Hydration, today]);

  const hydrationAverage = useMemo(() => {
    const days = hydrationSeries.filter((entry) => entry.ml > 0);
    return average(days.map((entry) => entry.ml));
  }, [hydrationSeries]);

  const addWater = async (ml: number) => {
    await db.hydration.add({ date: today, ml, createdAt: nowISO() });
    toast(`+${ml} ml de água registrados`);
  };

  const removeEvent = async (event: CalendarEvent) => {
    if (event.id == null) return;
    await db.events.delete(event.id);
    toast('Compromisso removido', 'info');
  };

  const firstName = profile?.name?.split(' ')[0] ?? 'você';
  const sleepLogged = lastSleep ? sleepHours(lastSleep.bedTime, lastSleep.wakeTime) : null;
  const recoveryShort = safety.frozen
    ? 'Pausa'
    : safety.status === 'cleared'
      ? 'Liberado'
      : safety.status === 'partial'
        ? 'Parcial'
        : safety.status === 'follow_up'
          ? 'Acompanhamento'
          : safety.status === 'unconfigured'
            ? 'Configurar'
            : 'A avaliar';

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader
        eyebrow={formatLong(today)}
        title={`${greeting()}, ${firstName}`}
        subtitle="Painel de hoje e progresso recente, a partir do que foi registrado."
        action={
          <Link to="/settings" className="hidden items-center gap-2 lg:flex">
            <Avatar name={profile?.name ?? 'Visitante'} size="lg" />
          </Link>
        }
      />

      {(safety.tone !== 'ok' || safety.frozen) && <SafetyBanner snapshot={safety} />}

      {/* Streak + Today Ring */}
      <div className="grid gap-4 lg:grid-cols-12">
        <Card className="overflow-hidden p-5 lg:col-span-8">
          <div className="relative flex items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <StreakDisplay streak={streak} />
                <Badge tone="primary"><Sparkles size={10} /> Hoje</Badge>
              </div>
              <h2 className="mt-2.5 text-lg font-semibold tracking-tight text-ink">
                {dayRatio >= 1 ? 'Registros essenciais completos' : 'Registros essenciais de hoje'}
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                {dayDone} de {dayTasks.length} concluídos ·{' '}
                {plannedToday === 0
                  ? 'nenhuma sessão planejada'
                  : `${completedToday}/${plannedToday} sessões concluídas`}
                .
              </p>
              <div className="mt-4 flex flex-wrap gap-2">
                <Button size="sm" variant="secondary" onClick={() => void addWater(250)}>
                  <Droplets size={13} /> +250 ml
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setCheckInOpen(true)}>
                  <HeartPulse size={13} /> Check-in
                </Button>
                <Button size="sm" variant="secondary" onClick={() => setSleepOpen(true)}>
                  <BedDouble size={13} /> Sono
                </Button>
              </div>
            </div>
            <ProgressRing value={dayRatio} size={92} stroke={6}>
              <div className="text-center">
                <span className="block text-xl font-semibold leading-none text-ink tnum">
                  {Math.round(dayRatio * 100)}%
                </span>
                <span className="mt-1 block text-[8.5px] uppercase tracking-[0.14em] text-muted">do dia</span>
              </div>
            </ProgressRing>
          </div>
          <div className="relative mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {dayTasks.map((task) => (
              <div
                key={task.key}
                className={cn(
                  'flex items-center gap-2 rounded-lg border px-2.5 py-2 text-[11px] transition',
                  task.done
                    ? 'border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-200'
                    : 'border-line bg-white/[0.02] text-muted',
                )}
              >
                {task.done ? <CheckCircle2 size={13} /> : <span className="h-3 w-3 rounded-full border border-line" />}
                {task.label}
              </div>
            ))}
          </div>
        </Card>

        {/* Today's commitments + Streak info */}
        <Card className="flex flex-col p-5 lg:col-span-4">
          <div className="flex items-center justify-between">
            <SectionHeader title="Compromissos" />
            <Button size="icon" variant="ghost" aria-label="Adicionar compromisso" onClick={() => setEventOpen(true)}>
              <Plus size={15} />
            </Button>
          </div>
          {eventsToday.length === 0 ? (
            <EmptyState
              compact
              icon={CalendarDays}
              title="Nada marcado hoje"
              description="Consultas, fisioterapia, descanso ou vida pessoal."
              action={
                <Button size="sm" variant="secondary" onClick={() => setEventOpen(true)}>
                  <CalendarPlus size={13} /> Adicionar
                </Button>
              }
            />
          ) : (
            <ul className="space-y-2 flex-1">
              {eventsToday.map((event) => (
                <li
                  key={event.id}
                  className="group flex items-center gap-2.5 rounded-xl border border-line/70 bg-white/[0.02] px-3 py-2.5"
                >
                  <span className="flex h-8 w-9 shrink-0 flex-col items-center justify-center rounded-lg bg-primary/10 text-[10px] font-medium text-primary-soft tnum">
                    {event.time ? formatTime(event.time) : EVENT_LABELS[event.kind].slice(0, 3)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-xs font-medium text-ink">{event.title}</span>
                    <span className="block text-[10px] text-muted">{EVENT_LABELS[event.kind]}</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => void removeEvent(event)}
                    aria-label={`Remover ${event.title}`}
                    className="rounded-md p-1 text-muted/50 opacity-0 transition hover:text-red-300 group-hover:opacity-100"
                  >
                    <Trash2 size={13} />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-4 rounded-xl border border-line/60 bg-white/[0.015] px-3 py-2.5 text-[11px] text-muted">
            <span className="inline-flex items-center gap-1.5 text-ink">
              <Flame size={13} className="text-primary-soft" />
              Sequência:
              <span className="font-medium tnum">{streak} {streak === 1 ? 'dia' : 'dias'}</span>
            </span>
          </div>
        </Card>
      </div>

      {/* Key Stats */}
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
        <Stat
          icon={Activity}
          label="Treinos"
          value={`${completedToday}/${plannedToday}`}
          sub={plannedToday === 0 ? 'Nada planejado hoje' : 'Concluídos / planejados'}
        />
        <Stat
          icon={Droplets}
          label="Hidratação"
          accent="blue"
          value={`${(hydrationMl / 1000).toFixed(1)} L`}
          sub={`Referência: 2 L`}
          onClick={() => void addWater(250)}
        />
        <Stat
          icon={MoonStar}
          label="Sono"
          accent="purple"
          value={sleepLogged ? `${sleepLogged} h` : '—'}
          sub={lastSleep ? `Qualidade ${lastSleep.quality}/5` : 'Sem registro'}
          onClick={() => setSleepOpen(true)}
        />
        <Stat
          icon={HeartPulse}
          label="Recuperação"
          accent={safety.frozen ? 'amber' : 'green'}
          value={recoveryShort}
          sub={safety.frozen ? 'Sintomas recentes' : safety.status === 'cleared' ? 'Conforme avaliação' : 'Ver Recovery Center'}
          onClick={() => setCheckInOpen(true)}
        />
        <Stat
          icon={Target}
          label="Meta semanal"
          accent="purple"
          value={weeklyGoal > 0 ? `${weekCompleted}/${weeklyGoal}` : `${weekCompleted}`}
          sub={
            weeklyGoal > 0
              ? `${percent(weeklyGoalRatio)} da meta de treinos`
              : 'Defina dias/semana no perfil'
          }
        />
        <Stat
          icon={CheckCircle2}
          label="Check-in"
          accent="green"
          value={checkInToday ? `${checkInToday.pain}/10` : 'Pendente'}
          sub={checkInToday ? 'Dor registrada' : 'Registrar agora'}
          onClick={() => setCheckInOpen(true)}
        />
      </section>

      {/* Progress Section */}
      <Card className="p-5">
        <SectionHeader
          title="Progresso"
          subtitle={`Últimos ${progressPeriod} dias comparados aos ${progressPeriod} anteriores.`}
          action={
            <Segmented
              options={PROGRESS_PERIODS}
              value={String(progressPeriod)}
              onChange={(value) => setProgressPeriod(Number(value) as ProgressPeriod)}
            />
          }
        />
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4">
          <ProgressTile
            icon={Target}
            label="Aderência ao plano"
            value={percent(progress.current.adherence)}
            current={progress.current.adherence}
            previous={progress.previous.adherence}
            currentSample={progress.current.plannedSessions}
            previousSample={progress.previous.plannedSessions}
            formatDelta={points}
            betterWhen="up"
            hint={`${progress.current.plannedSessions} sessões`}
          />
          <ProgressTile
            icon={CheckCircle2}
            label="Sessões concluídas"
            value={String(progress.current.completedSessions)}
            current={progress.current.completedSessions}
            previous={progress.previous.completedSessions}
            currentSample={progress.current.completedSessions}
            previousSample={progress.previous.completedSessions}
            minSample={1}
            hint={`de ${progress.current.plannedSessions}`}
          />
          <ProgressTile
            icon={Dumbbell}
            label="Volume de treino"
            value={volumeLabel(progress.current.volumeKg)}
            current={progress.current.volumeKg}
            previous={progress.previous.volumeKg}
            currentSample={progress.current.loggedSets}
            previousSample={progress.previous.loggedSets}
            formatDelta={(delta) => volumeLabel(Math.abs(delta))}
            hint={`${progress.current.loggedSets} séries`}
          />
          <ProgressTile
            icon={Timer}
            label="Carga de treino"
            value={`${Math.round(progress.current.trainingLoad)} UA`}
            current={progress.current.trainingLoad}
            previous={progress.previous.trainingLoad}
            currentSample={progress.current.completedSessions}
            previousSample={progress.previous.completedSessions}
            minSample={1}
            hint="duração × RPE — UA = unidades arbitrárias (soma de duração × RPE)"
          />
          <ProgressTile
            icon={HeartPulse}
            label="Check-ins"
            value={percent(progress.current.checkInCoverage)}
            current={progress.current.checkInCoverage}
            previous={progress.previous.checkInCoverage}
            currentSample={progress.current.checkInDays}
            previousSample={progress.previous.checkInDays}
            formatDelta={points}
            betterWhen="up"
            hint={`${progress.current.checkInDays}/${progress.current.days} dias`}
          />
          <ProgressTile
            icon={Activity}
            label="Dor média"
            value={progress.current.avgPain == null ? '—' : `${progress.current.avgPain.toFixed(1)}/10`}
            current={progress.current.avgPain}
            previous={progress.previous.avgPain}
            currentSample={progress.current.checkInDays}
            previousSample={progress.previous.checkInDays}
            formatDelta={(delta) => `${delta > 0 ? '+' : ''}${delta.toFixed(1)}/10`}
            betterWhen="down"
            hint={`${progress.current.checkInDays} check-ins`}
          />
          <ProgressTile
            icon={MoonStar}
            label="Sono médio"
            value={progress.current.avgSleep == null ? '—' : `${progress.current.avgSleep.toFixed(1)} h`}
            current={progress.current.avgSleep}
            previous={progress.previous.avgSleep}
            currentSample={progress.current.sleepNights}
            previousSample={progress.previous.sleepNights}
            formatDelta={(delta) => `${delta > 0 ? '+' : ''}${delta.toFixed(1)} h`}
            hint={`${progress.current.sleepNights} noites`}
          />
          <ProgressTile
            icon={Droplets}
            label="Hidratação média"
            value={
              progress.current.hydrationPerDay == null
                ? '—'
                : `${(progress.current.hydrationPerDay / 1000).toFixed(1)} L`
            }
            current={progress.current.hydrationPerDay}
            previous={progress.previous.hydrationPerDay}
            currentSample={progress.current.hydrationDays}
            previousSample={progress.previous.hydrationDays}
            formatDelta={(delta) => `${delta > 0 ? '+' : ''}${(delta / 1000).toFixed(1)} L`}
            hint={`em ${progress.current.hydrationDays} dias`}
          />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 rounded-xl border border-line/60 bg-white/[0.015] px-3 py-2.5 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1.5 text-ink">
            <Flame size={13} className="text-primary-soft" />
            Sequência:
            <span className="font-medium tnum">{streak} {streak === 1 ? 'dia' : 'dias'}</span>
          </span>
          <span>{progress.current.activeDays}/{progress.current.days} dias com registro ({percent(progress.current.activeCoverage)})</span>
          {weeklyGoal > 0 && (
            <span>Meta semanal: {weekCompleted}/{weeklyGoal} ({percent(weeklyGoalRatio)})</span>
          )}
        </div>
        <p className="mt-2 text-[10px] leading-relaxed text-muted/60">
          Variações só aparecem com pelo menos 2 registros em cada período. São descritivas, não conclusões sobre saúde.
          UA = Unidades Arbitrárias (soma de duração × RPE das sessões). Aumento de dor = atenção; aumento de treino = progresso.
        </p>
      </Card>

      {/* Today's Plan + Weekly Consistency */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <SectionHeader title="Plano de hoje" subtitle="O essencial, sem excesso de notificações." />
          <ul className="divide-y divide-line/60">
            <PlanRow
              icon={Activity}
              title="Treinamento"
              value={
                plannedToday === 0
                  ? 'Nenhuma sessão planejada'
                  : `${completedToday} de ${plannedToday} concluídas`
              }
              to="/training"
              actionLabel={plannedToday === 0 ? 'Criar sessão' : 'Abrir Training'}
            />
            <PlanRow
              icon={HeartPulse}
              title="Recuperação"
              value={
                checkInToday
                  ? `Check-in feito · dor ${checkInToday.pain}/10`
                  : safety.frozen
                    ? 'Sintomas recentes registrados'
                    : 'Check-in pendente'
              }
              onClick={() => setCheckInOpen(true)}
              actionLabel="Registrar"
            />
            <PlanRow
              icon={Droplets}
              title="Hidratação"
              value={`${hydrationMl} de ${HYDRATION_REFERENCE} ml · ${percent(hydrationRatio)}`}
              onClick={() => void addWater(250)}
              actionLabel="+250 ml"
            />
            <PlanRow
              icon={BedDouble}
              title="Sono"
              value={
                sleepToday
                  ? `${sleepHours(sleepToday.bedTime, sleepToday.wakeTime)} h · qualidade ${sleepToday.quality}/5`
                  : 'Sono da noite passada não registrado'
              }
              onClick={() => setSleepOpen(true)}
              actionLabel={sleepToday ? 'Atualizar' : 'Registrar'}
            />
          </ul>
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-line/70 bg-white/[0.02] px-3 py-2.5 text-[11px] text-muted">
            <ShieldAlert size={13} className="shrink-0 text-primary-soft" />
            Treinos de impacto, corrida, saltos e vôlei são recomendações condicionadas à liberação profissional.
          </div>
        </Card>

        <Card className="p-5">
          <SectionHeader
            title="Consistência semanal"
            subtitle="Sessões planejadas x concluídas nas últimas 8 semanas."
            action={
              <Badge
                tone={
                  weekAdherence == null ? 'neutral' : weekAdherence >= 0.8 ? 'green' : weekAdherence >= 0.5 ? 'amber' : 'red'
                }
              >
                {weekAdherence == null ? 'Sem plano nesta semana' : `${percent(weekAdherence)} nesta semana`}
              </Badge>
            }
          />
          {weekConsistency.every((w) => w.planned === 0) ? (
            <EmptyState
              compact
              icon={Activity}
              title="Sem histórico ainda"
              description="Planeje e conclua sessões de treino para acompanhar sua aderência semana a semana."
              action={
                <Link to="/training">
                  <Button size="sm" variant="secondary">
                    Ir para Training <ChevronRight size={13} />
                  </Button>
                </Link>
              }
            />
          ) : (
            <>
              <div className="h-40">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={weekConsistency} margin={{ top: 6, right: 4, left: -26, bottom: 0 }}>
                    <defs>
                      <linearGradient id="barConsistency" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={CHART.soft} />
                        <stop offset="100%" stopColor={CHART.purple} stopOpacity={0.35} />
                      </linearGradient>
                    </defs>
                    <CartesianGrid vertical={false} strokeDasharray="3 3" />
                    <XAxis dataKey="label" axisLine={false} tickLine={false} interval="preserveStartEnd" padding={{ left: 10, right: 10 }} />
                    <YAxis axisLine={false} tickLine={false} allowDecimals={false} width={30} />
                    <Tooltip content={<ChartTooltip />} cursor={{ fill: 'rgba(128,101,201,0.06)' }} />
                    <Bar dataKey="planned" name="Planejadas" fill="rgba(255,255,255,0.09)" radius={[4, 4, 0, 0]} maxBarSize={16} />
                    <Bar dataKey="completed" name="Concluídas" fill="url(#barConsistency)" radius={[4, 4, 0, 0]} maxBarSize={16} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
              <div className="mt-2 flex items-center gap-4 text-[10px] text-muted">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary-soft" /> Concluídas
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-white/15" /> Planejadas
                </span>
                <span className="ml-auto tnum">{weekCompleted}/{weekPlanned} até hoje</span>
              </div>
            </>
          )}
        </Card>
      </div>

      {/* Pain + Hydration Charts */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <SectionHeader
            title="Sintomas"
            subtitle="Dor nos últimos 14 check-ins (0–10)."
            action={painAverage == null ? undefined : <Badge tone="neutral">média {painAverage.toFixed(1)}/10</Badge>}
          />
          {painSeries.length < 2 ? (
            <EmptyState
              compact
              icon={HeartPulse}
              title="Poucos registros"
              description="Faça check-ins diários no Recovery Center para acompanhar sintomas ao longo do tempo."
              action={
                <Button size="sm" variant="secondary" onClick={() => setCheckInOpen(true)}>
                  Fazer check-in
                </Button>
              }
            />
          ) : (
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={painSeries} margin={{ top: 6, right: 6, left: -26, bottom: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} interval="preserveStartEnd" padding={{ left: 10, right: 10 }} />
                  <YAxis domain={[0, 10]} ticks={[0, 2, 4, 6, 8, 10]} axisLine={false} tickLine={false} width={30} />
                  <Tooltip content={<ChartTooltip unit="/10" />} />
                  <Line
                    type="monotone"
                    dataKey="pain"
                    name="Dor"
                    stroke={CHART.soft}
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: CHART.soft, strokeWidth: 0 }}
                    activeDot={{ r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card className="p-5">
          <SectionHeader
            title="Hidratação"
            subtitle="Últimos 7 dias, em ml. Linha tracejada: referência de 2 L."
            action={
              hydrationAverage == null ? undefined : (
                <Badge tone="blue">média {(hydrationAverage / 1000).toFixed(1)} L/dia</Badge>
              )
            }
          />
          {hydrationSeries.every((h) => h.ml === 0) ? (
            <EmptyState
              compact
              icon={Droplets}
              title="Nenhum registro de água"
              description="Use os atalhos do painel para registrar o que você realmente bebeu."
              action={
                <Button size="sm" variant="secondary" onClick={() => void addWater(250)}>
                  Registrar 250 ml
                </Button>
              }
            />
          ) : (
            <div className="h-40">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={hydrationSeries} margin={{ top: 6, right: 4, left: -18, bottom: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} />
                  <YAxis axisLine={false} tickLine={false} width={38} />
                  <Tooltip content={<ChartTooltip unit=" ml" />} cursor={{ fill: 'rgba(100,127,234,0.06)' }} />
                  <ReferenceLine y={HYDRATION_REFERENCE} stroke={CHART.muted} strokeDasharray="4 4" strokeOpacity={0.6} />
                  <Bar dataKey="ml" name="Água" fill={CHART.blue} radius={[4, 4, 0, 0]} maxBarSize={26} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Safety Notes */}
      <Card className="p-5">
        <SectionHeader title="Notas importantes" subtitle="Restrições e contexto clínico registrados." />
        {safety.restrictions.length === 0 ? (
          <p className="text-xs leading-relaxed text-muted">
            Nenhuma restrição específica registrada ainda. Isso não significa liberação: o VYORA só considera
            disponível o que um profissional autorizou no Recovery Center.
          </p>
        ) : (
          <ul className="space-y-2">
            {safety.restrictions.map((note, index) => (
              <li key={index} className="flex items-start gap-2 text-xs leading-relaxed text-muted">
                <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-primary-soft" />
                {note}
              </li>
            ))}
          </ul>
        )}
        <Link to="/recovery" className="mt-3 inline-flex items-center gap-1 text-[11.5px] font-medium text-primary-soft hover:text-ink">
          Abrir Recovery Center <ChevronRight size={13} />
        </Link>
      </Card>

      <CheckInModal open={checkInOpen} onClose={() => setCheckInOpen(false)} />
      <SleepModal open={sleepOpen} onClose={() => setSleepOpen(false)} existing={sleepToday} />
      <EventModal open={eventOpen} onClose={() => setEventOpen(false)} date={today} />
    </div>
  );
}

function PlanRow({
  icon: Icon,
  title,
  value,
  to,
  onClick,
  actionLabel,
}: {
  icon: typeof Activity;
  title: string;
  value: string;
  to?: string;
  onClick?: () => void;
  actionLabel: string;
}) {
  return (
    <li className="flex items-center gap-3 py-2.5">
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary-soft">
        <Icon size={15} />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-medium text-ink">{title}</span>
        <span className="block truncate text-[11px] text-muted">{value}</span>
      </span>
      {to ? (
        <Link to={to}>
          <Button size="sm" variant="ghost">
            {actionLabel}
            <ChevronRight size={13} />
          </Button>
        </Link>
      ) : (
        <Button size="sm" variant="ghost" onClick={onClick}>
          {actionLabel}
        </Button>
      )}
    </li>
  );
}

function ProgressTile({
  icon: Icon,
  label,
  value,
  current,
  previous,
  currentSample,
  previousSample,
  formatDelta,
  betterWhen = 'none',
  hint,
  minSample = 2,
}: {
  icon: typeof Activity;
  label: string;
  value: string;
  current: number | null;
  previous: number | null;
  currentSample: number;
  previousSample: number;
  formatDelta?: (delta: number) => string;
  betterWhen?: 'up' | 'down' | 'none';
  hint?: string;
  minSample?: number;
}) {
  const delta =
    current != null && previous != null && currentSample >= minSample && previousSample >= minSample
      ? current - previous
      : null;
  const tone =
    delta == null || delta === 0 || betterWhen === 'none'
      ? 'text-muted'
      : (delta > 0) === (betterWhen === 'up')
        ? 'text-emerald-300'
        : 'text-amber-300';

  return (
    <div className="rounded-xl border border-line/60 bg-white/[0.02] px-3 py-2.5">
      <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-[0.08em] text-muted">
        <Icon size={11} className="shrink-0" />
        <span className="truncate">{label}</span>
      </div>
      <div className="mt-1.5 flex items-baseline gap-1.5">
        <span className="text-[17px] font-semibold leading-none text-ink tnum">{value}</span>
        {hint && <span className="truncate text-[10px] text-muted/70">{hint}</span>}
      </div>
      <div className="mt-1.5 text-[10px]">
        {delta == null ? (
          <span className="text-muted/50">sem base comparável</span>
        ) : delta === 0 ? (
          <span className="inline-flex items-center gap-1 text-muted">
            <Minus size={10} /> estável
          </span>
        ) : (
          <span className={cn('inline-flex items-center gap-0.5 font-medium tnum', tone)}>
            {delta > 0 ? <ArrowUpRight size={11} /> : <ArrowDownRight size={11} />}
            {formatDelta ? formatDelta(delta) : `${delta > 0 ? '+' : ''}${Math.round(delta * 10) / 10}`}
          </span>
        )}
      </div>
    </div>
  );
}

function SleepModal({
  open,
  onClose,
  existing,
}: {
  open: boolean;
  onClose: () => void;
  existing?: { id?: number; bedTime: string; wakeTime: string; quality: number };
}) {
  const toast = useToast();
  const [bed, setBed] = useState(existing?.bedTime ?? '23:00');
  const [wake, setWake] = useState(existing?.wakeTime ?? '07:00');
  const [quality, setQuality] = useState(existing?.quality ?? 3);
  const hours = sleepHours(bed, wake);

  useEffect(() => {
    if (!open) return;
    setBed(existing?.bedTime ?? '23:00');
    setWake(existing?.wakeTime ?? '07:00');
    setQuality(existing?.quality ?? 3);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, existing?.id]);

  const save = async () => {
    if (!bed || !wake) {
      toast('Informe os horários de dormir e acordar.', 'error');
      return;
    }
    const record = { date: todayISO(), bedTime: bed, wakeTime: wake, quality, createdAt: nowISO() };
    if (existing?.id != null) await db.sleep.update(existing.id, record);
    else await db.sleep.add(record);
    toast('Sono registrado.');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Registro de sono" description="Duração e qualidade percebida da última noite.">
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Dormiu" htmlFor="sleep-bed">
            <Input id="sleep-bed" type="time" value={bed} onChange={(e) => setBed(e.target.value)} />
          </Field>
          <Field label="Acordou" htmlFor="sleep-wake">
            <Input id="sleep-wake" type="time" value={wake} onChange={(e) => setWake(e.target.value)} />
          </Field>
        </div>
        <div className="rounded-xl border border-line/70 bg-white/[0.02] px-3.5 py-3 text-xs text-muted">
          Duração estimada: <span className="font-medium text-ink">{hours} h</span>
        </div>
        <Field label="Qualidade percebida" hint={`${quality} de 5`}>
          <div className="flex gap-1.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                onClick={() => setQuality(n)}
                aria-label={`Qualidade ${n}`}
                className={cn(
                  'h-9 flex-1 rounded-lg border text-xs transition',
                  n <= quality
                    ? 'border-primary/50 bg-primary/15 text-primary-soft'
                    : 'border-line bg-white/[0.02] text-muted',
                )}
              >
                {n}
              </button>
            ))}
          </div>
        </Field>
        <Button className="w-full" onClick={() => void save()}>
          Salvar registro
        </Button>
      </div>
    </Modal>
  );
}

function EventModal({ open, onClose, date }: { open: boolean; onClose: () => void; date: string }) {
  const toast = useToast();
  const [title, setTitle] = useState('');
  const [time, setTime] = useState('');
  const [kind, setKind] = useState<EventKind>('pessoal');

  const save = async () => {
    if (title.trim().length < 2) {
      toast('Dê um nome ao compromisso.', 'error');
      return;
    }
    await db.events.add({
      date,
      time: time || undefined,
      title: title.trim(),
      kind,
      createdAt: nowISO(),
    });
    toast('Compromisso adicionado.');
    setTitle('');
    setTime('');
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Novo compromisso" description="Consultas, fisioterapia, descanso ou vida pessoal.">
      <div className="space-y-4">
        <Field label="Título" htmlFor="event-title">
          <Input
            id="event-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ex.: Fisioterapia"
            autoFocus
          />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Horário (opcional)" htmlFor="event-time">
            <Input id="event-time" type="time" value={time} onChange={(e) => setTime(e.target.value)} />
          </Field>
          <Field label="Categoria" htmlFor="event-kind">
            <Select id="event-kind" value={kind} onChange={(e) => setKind(e.target.value as EventKind)}>
              {Object.entries(EVENT_LABELS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </Select>
          </Field>
        </div>
        <Button className="w-full" onClick={() => void save()}>
          Adicionar compromisso
        </Button>
      </div>
    </Modal>
  );
}