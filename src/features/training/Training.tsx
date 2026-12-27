import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Check,
  Dumbbell,
  Plus,
  Search,
  TrendingUp,
  RotateCcw,
} from "lucide-react";
import { db } from "../../db/db";
import type { Exercise, MovementCategory, Session } from "../../db/types";
import {
  addDays,
  dayNumber,
  durationLabel,
  formatShort,
  nowISO,
  startOfWeek,
  todayISO,
  weekdayShort,
} from "../../lib/date";
import { cn } from "../../lib/cn";
import { exerciseAccess, type SafetySnapshot } from "../../domain/safety";
import { CATEGORY_LABELS } from "../../domain/labels";
import { useSafety } from "../shared/queries";
import { SafetyBanner } from "../shared/SafetyBanner";
import { PageHeader } from "../shared/PageHeader";
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  Field,
  Input,
  SectionHeader,
  Select,
} from "../../components/ui/primitives";
import { Modal } from "../../components/ui/Modal";
import { useToast } from "../../components/ui/Toast";
import { ChartTooltip, CHART } from "../../components/charts";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function Training() {
  const safety = useSafety();
  const navigate = useNavigate();
  const toast = useToast();
  const today = todayISO();

  const exercises = useLiveQuery(() => db.exercises.orderBy("name").toArray(), [], []);
  const sessions = useLiveQuery(() => db.sessions.orderBy("date").reverse().toArray(), [], []);
  const setLogs = useLiveQuery(() => db.setLogs.toArray(), [], []);

  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedDay, setSelectedDay] = useState(today);
  const [createOpen, setCreateOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<MovementCategory | "all">("all");
  const [progressExerciseId, setProgressExerciseId] = useState<number | null>(null);

  const weekStart = addDays(startOfWeek(today), weekOffset * 7);
  const week = useMemo(() => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)), [weekStart]);

  const accessible = useMemo(
    () => exercises.filter((ex) => exerciseAccess(ex, safety).allowed),
    [exercises, safety],
  );

  const daySessions = sessions.filter((s) => s.date === selectedDay);
  const categoriesPresent = useMemo(
    () => Array.from(new Set(exercises.map((ex) => ex.category))),
    [exercises],
  );

  const filtered = exercises.filter((ex) => {
    const matchesQuery = ex.name.toLowerCase().includes(query.trim().toLowerCase());
    const matchesCategory = category === "all" || ex.category === category;
    return matchesQuery && matchesCategory;
  });

  const progressionOptions = useMemo(() => {
    const ids = new Set(setLogs.map((log) => log.exerciseId));
    return exercises.filter((ex) => ex.id != null && ids.has(ex.id));
  }, [exercises, setLogs]);

  const activeProgressId = progressExerciseId ?? progressionOptions[0]?.id ?? 0;

  const progression = useMemo(() => {
    if (!activeProgressId) return [];
    const byDate = new Map<string, number>();
    for (const log of setLogs) {
      if (log.exerciseId !== activeProgressId) continue;
      const session = sessions.find((s) => s.id === log.sessionId);
      const date = session?.date ?? log.createdAt.slice(0, 10);
      byDate.set(date, Math.max(byDate.get(date) ?? 0, log.loadKg));
    }
    return [...byDate.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, load]) => ({ label: formatShort(date), load }));
  }, [activeProgressId, setLogs, sessions]);

  const setsBySession = useMemo(() => {
    const map = new Map<number, number>();
    for (const log of setLogs) map.set(log.sessionId, (map.get(log.sessionId) ?? 0) + 1);
    return map;
  }, [setLogs]);

  const goWeek = (delta: number) => {
    setWeekOffset((v) => v + delta);
    setSelectedDay((day) => addDays(day, delta * 7));
  };

  const createFromTemplate = async (templateId: number) => {
    const template = sessions.find((s) => s.id === templateId);
    if (!template) return;
    const id = await db.sessions.add({
      date: today,
      title: template.title,
      exerciseIds: template.exerciseIds,
      status: "planned",
      createdAt: nowISO(),
    });
    toast("Sessão criada a partir do histórico.");
    navigate(`/training/${id}`);
  };

  const addExerciseToDay = async (exerciseId: number) => {
    const daySessionsList = sessions.filter((s) => s.date === selectedDay);
    const session = daySessionsList[0];
    if (!session) {
      toast("Crie uma sessão primeiro para este dia.", "info");
      return;
    }
    const current = session.exerciseIds ?? [];
    if (current.includes(exerciseId)) {
      toast("Já adicionado.", "info");
      return;
    }
    await db.sessions.update(session.id ?? 0, { exerciseIds: [...current, exerciseId] });
    toast("Exercício adicionado à sessão do dia.");
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader
        eyebrow="Módulo"
        title="Training"
        subtitle="Crie e registre treinos no estilo Hevy: simples, rápido, direto."
        action={
          <Button onClick={() => setCreateOpen(true)}>
            <Plus size={15} />
            <span className="hidden sm:inline">Nova sessão</span>
          </Button>
        }
      />

      <SafetyBanner snapshot={safety} />

      {/* Week navigator + quick stats */}
      <Card className="p-4 sm:p-5">
        <div className="flex items-center justify-between gap-2">
          <Button variant="ghost" size="icon" aria-label="Semana anterior" onClick={() => goWeek(-1)}>
            <ChevronLeft size={16} />
          </Button>
          <div className="text-center">
            <p className="text-[12.5px] font-medium text-ink">
              {formatShort(weekStart)} – {formatShort(addDays(weekStart, 6))}
            </p>
            <p className="text-[10px] uppercase tracking-wider text-muted">
              {weekOffset === 0 ? "Esta semana" : weekOffset === -1 ? "Semana passada" : weekOffset === 1 ? "Próxima semana" : "Semana"}
            </p>
          </div>
          <div className="flex items-center gap-1">
            {weekOffset !== 0 && (
              <Button variant="ghost" size="sm" onClick={() => { setWeekOffset(0); setSelectedDay(today); }}>
                Hoje
              </Button>
            )}
            <Button variant="ghost" size="icon" aria-label="Próxima semana" onClick={() => goWeek(1)}>
              <ChevronRight size={16} />
            </Button>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1.5">
          {week.map((day) => {
            const dayList = sessions.filter((s) => s.date === day);
            const selected = day === selectedDay;
            const isToday = day === today;
            return (
              <button
                key={day}
                type="button"
                onClick={() => setSelectedDay(day)}
                className={cn(
                  "relative rounded-xl border px-0.5 py-2 text-center transition-all",
                  selected
                    ? "border-primary/55 bg-primary/[0.12]"
                    : "border-line/60 bg-white/[0.015] hover:bg-white/[0.04]",
                )}
              >
                <span className={cn("block text-[9px] uppercase tracking-wide", isToday ? "text-primary-soft" : "text-muted")}>
                  {weekdayShort(day)}
                </span>
                <span className={cn("mt-0.5 block text-[13px] font-semibold tnum", selected ? "text-ink" : "text-muted")}>
                  {dayNumber(day)}
                </span>
                <span className="mt-1 flex h-1 justify-center gap-0.5">
                  {dayList.slice(0, 3).map((s) => (
                    <span
                      key={s.id}
                      className={cn(
                        "h-1 w-1 rounded-full",
                        s.status === "completed" ? "bg-emerald-400" :
                        s.status === "in_progress" ? "bg-amber-300" :
                        "bg-primary-soft",
                      )}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>

        <div className="mt-4 space-y-2">
          {daySessions.length === 0 ? (
            <EmptyState
              compact
              icon={Dumbbell}
              title="Nenhuma sessão neste dia"
              description="Crie uma sessão ou use um treino anterior como modelo."
              action={
                <Button size="sm" variant="secondary" onClick={() => setCreateOpen(true)}>
                  <Plus size={13} /> Nova sessão
                </Button>
              }
            />
          ) : (
            daySessions.map((session) => (
              <Link
                key={session.id}
                to={`/training/${session.id}`}
                className="flex items-center gap-3 rounded-xl border border-line/70 bg-white/[0.02] px-3 py-2.5 transition hover:border-primary/30 hover:bg-white/[0.04]"
              >
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary-soft">
                  <Dumbbell size={16} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-medium text-ink">{session.title}</span>
                  <span className="block text-[10.5px] text-muted">
                    {formatShort(session.date)} · {setsBySession.get(session.id ?? -1) ?? 0} séries
                    {session.durationMin != null ? ` · ${durationLabel(session.durationMin)}` : ""}
                  </span>
                </span>
                <Badge tone={
                  session.status === "completed" ? "green" :
                  session.status === "in_progress" ? "amber" : "purple"
                }>
                  {session.status === "completed" ? "Concluída" :
                   session.status === "in_progress" ? "Em andamento" : "Planejada"}
                </Badge>
                <ChevronRight size={14} className="shrink-0 text-muted" />
              </Link>
            ))
          )}
        </div>
      </Card>

      {/* Library + Progress */}
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Exercise Picker (inline library) */}
        <Card className="p-5">
          <SectionHeader
            title="Exercícios"
            subtitle={`${accessible.length} disponíveis · Busque, filtre, adicione à sessão do dia.`}
            action={
              <Button size="sm" variant="secondary" onClick={() => setCreateOpen(true)}>
                <Plus size={13} /> Nova sessão
              </Button>
            }
          />
          <div className="mb-3 flex flex-col gap-2">
            <div className="relative">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Buscar exercício (nome, sinônimo, ID)..."
                className="pl-9"
                aria-label="Buscar exercício"
              />
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1 scrollbar-none">
              <Chip selected={category === "all"} onClick={() => setCategory("all")}>Todos</Chip>
              {categoriesPresent.map((cat) => (
                <Chip key={cat} selected={category === cat} onClick={() => setCategory(cat)}>
                  {CATEGORY_LABELS[cat]}
                </Chip>
              ))}
            </div>
          </div>

          {filtered.length === 0 ? (
            <EmptyState compact icon={Search} title="Nada encontrado" description="Tente outro termo ou categoria." />
          ) : (
            <div className="grid max-h-[420px] gap-2 overflow-y-auto pr-1 sm:grid-cols-2">
              {filtered.filter((ex) => ex.id != null).map((ex) => {
                const access = exerciseAccess(ex, safety);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    disabled={access.level === "restricted"}
                    onClick={() => addExerciseToDay(ex.id!)}
                    className="rounded-xl border border-line/70 bg-white/[0.02] p-3 text-left transition disabled:opacity-50 hover:border-primary/30 hover:bg-white/[0.04]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <p className="text-[12.5px] font-medium leading-snug text-ink">{ex.name}</p>
                      {access.level === 'recommended' ? (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-emerald-400/15 text-emerald-300"><Check size={10} /></span>
                      ) : access.level === 'caution' ? (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-amber-400/15 text-amber-300"><AlertTriangle size={10} /></span>
                      ) : (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-muted/15 text-muted">
                          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                          </svg>
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-[10px] text-muted">{CATEGORY_LABELS[ex.category]}</p>
                    <p className="mt-1.5 line-clamp-2 text-[10.5px] leading-relaxed text-muted/75">{ex.description}</p>
                  </button>
                );
              })}
            </div>
          )}
        </Card>

        {/* History + Progress */}
        <Card className="p-5">
          <SectionHeader
            title="Histórico & Progresso"
            subtitle="Use treinos anteriores como modelo. Acompanhe cargas por exercício."
          />
          <div className="space-y-4">
            {/* Recent sessions as templates */}
            <div>
              <p className="mb-2 text-xs font-medium text-muted">Treinos recentes (use como modelo)</p>
              {sessions.slice(0, 5).filter(s => s.id != null).length === 0 ? (
                <p className="text-xs text-muted">Nenhum treino ainda. Crie sua primeira sessão.</p>
              ) : (
                <div className="grid gap-2 sm:grid-cols-2">
                  {sessions.slice(0, 5).filter(s => s.id != null).map((session) => (
                    <button
                      key={session.id!}
                      type="button"
                      onClick={() => createFromTemplate(session.id!)}
                      className="rounded-xl border border-line/70 bg-white/[0.02] p-3 text-left transition hover:border-primary/30 hover:bg-white/[0.04]"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-[12.5px] font-medium leading-snug text-ink">{session.title}</p>
                        <RotateCcw size={14} className="mt-0.5 shrink-0 text-primary-soft" />
                      </div>
                      <p className="mt-1 text-[10px] text-muted">{formatShort(session.date)} · {setsBySession.get(session.id!) ?? 0} séries</p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Progression chart */}
            <div>
              <SectionHeader title="Progressão de carga" subtitle="Maior carga por data, apenas com dados seus." />
              {progressionOptions.length === 0 ? (
                <EmptyState compact icon={TrendingUp} title="Sem dados de progressão" description="Registre séries com carga em uma sessão para acompanhar sua evolução aqui." />
              ) : (
                <div>
                  <Select
                    aria-label="Exercício"
                    className="h-8 w-[150px] py-1 text-[11px] mb-3"
                    value={String(activeProgressId)}
                    onChange={(e) => setProgressExerciseId(Number(e.target.value))}
                  >
                    {progressionOptions.map((ex) => (
                      <option key={ex.id} value={ex.id}>{ex.name}</option>
                    ))}
                  </Select>
                  {progression.length === 0 ? (
                    <EmptyState compact icon={TrendingUp} title="Sem dados para este exercício" description="Registre séries com carga para ver a progressão." />
                  ) : (
                    <div className="h-48">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={progression} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
                          <CartesianGrid vertical={false} strokeDasharray="3 3" />
                          <XAxis dataKey="label" axisLine={false} tickLine={false} interval="preserveStartEnd" padding={{ left: 10, right: 10 }} />
                          <YAxis axisLine={false} tickLine={false} width={34} />
                          <Tooltip content={<ChartTooltip unit=" kg" />} />
                          <Line
                            type="monotone"
                            dataKey="load"
                            name="Carga máxima"
                            stroke={CHART.soft}
                            strokeWidth={2}
                            dot={{ r: 2.5, fill: CHART.soft, strokeWidth: 0 }}
                            activeDot={{ r: 4 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </Card>
      </div>

      <CreateSessionModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        date={selectedDay}
        exercises={exercises}
        safety={safety}
        sessions={sessions}
        selectedDay={selectedDay}
        onCreated={(id) => {
          setCreateOpen(false);
          toast("Sessão criada.");
          navigate(`/training/${id}`);
        }}
      />
    </div>
  );
}

/* --------------------------------------------------------------------- Session Creation Modal */

function CreateSessionModal({
  open,
  onClose,
  date,
  exercises,
  safety,
  onCreated,
  sessions,
  selectedDay,
}: {
  open: boolean;
  onClose: () => void;
  date: string;
  exercises: Exercise[];
  safety: SafetySnapshot;
  onCreated: (id: number) => void;
  sessions: Session[];
  selectedDay: string;
}) {
  const toast = useToast();
  const [title, setTitle] = useState("Sessão de treino");
  const [dateValue, setDateValue] = useState(date);
  const [selected, setSelected] = useState<number[]>([]);
  const [template, setTemplate] = useState<string | undefined>(undefined);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<MovementCategory | "all">("all");

  const accessible = useMemo(
    () => exercises.filter((ex) => exerciseAccess(ex, safety).allowed),
    [exercises, safety],
  );

  const categoriesPresent = useMemo(
    () => Array.from(new Set(accessible.map((ex) => ex.category))),
    [accessible],
  );

  const filtered = accessible.filter((ex) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery = q === "" || ex.name.toLowerCase().includes(q);
    const matchesCategory = selectedCategory === "all" || ex.category === selectedCategory;
    return matchesQuery && matchesCategory;
  });

  useEffect(() => {
    if (!open) return;
    setTitle("Sessão de treino");
    setDateValue(date);
    setSelected([]);
    setTemplate(undefined);
    setSearchQuery("");
    setSelectedCategory("all");
  }, [open, date]);

  const templates = [
    { id: "upper", name: "Força superior", match: (ex: Exercise) => ex.category === "strength_upper" },
    { id: "core", name: "Core", match: (ex: Exercise) => ex.category === "core" },
    { id: "mobility", name: "Mobilidade", match: (ex: Exercise) => ex.category === "mobility_upper" },
    { id: "cardio", name: "Cardio leve", match: (ex: Exercise) => ex.category === "cardio_low_impact" },
  ];

  const applyTemplate = (id: string, name: string, match: (ex: Exercise) => boolean) => {
    const ids = accessible.filter(match).slice(0, 6).map((ex) => ex.id).filter((id): id is number => id != null);
    if (ids.length === 0) {
      toast("Nenhum exercício disponível nessa categoria.", "error");
      return;
    }
    setSelected(ids);
    setTemplate(id);
    setTitle(name);
  };

  const addExerciseToDay = async (exerciseId: number) => {
    const daySessionsList = sessions.filter((s) => s.date === selectedDay);
    const session = daySessionsList[0];
    if (!session) {
      toast("Crie uma sessão primeiro para este dia.", "info");
      return;
    }
    const current = session.exerciseIds ?? [];
    if (current.includes(exerciseId)) {
      toast("Já adicionado.", "info");
      return;
    }
    await db.sessions.update(session.id ?? 0, { exerciseIds: [...current, exerciseId] });
    toast("Exercício adicionado à sessão do dia.");
  };

  const save = async () => {
    if (title.trim().length < 2) {
      toast("Dê um nome à sessão.", "error");
      return;
    }
    if (selected.length === 0) {
      toast("Selecione pelo menos um exercício.", "error");
      return;
    }
    const id = await db.sessions.add({
      date: dateValue,
      title: title.trim(),
      template,
      exerciseIds: selected,
      status: "planned",
      createdAt: nowISO(),
    });
    onCreated(id as number);
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Nova sessão"
      description="Selecione exercícios, defina nome e data. Pronto para treinar."
      size="lg"
      footer={
        <div className="flex items-center justify-between gap-3">
          <span className="text-[11px] text-muted">{selected.length} exercício(s)</span>
          <Button onClick={() => void save()}>Criar sessão</Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Título" htmlFor="session-title">
            <Input id="session-title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </Field>
          <Field label="Data" htmlFor="session-date">
            <Input id="session-date" type="date" value={dateValue} onChange={(e) => setDateValue(e.target.value)} />
          </Field>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-medium text-muted">Modelos rápidos</p>
          <div className="flex flex-wrap gap-1.5">
            {templates.map((t) => (
              <Chip key={t.id} selected={template === t.id} onClick={() => applyTemplate(t.id, t.name, t.match)}>
                {t.name}
              </Chip>
            ))}
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar exercício..."
                className="pl-9"
                aria-label="Buscar exercício"
              />
            </div>
            <Select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value as MovementCategory | "all")}
              className="w-[140px]"
            >
              <option value="all">Todas</option>
              {categoriesPresent.map((cat) => (
                <option key={cat} value={cat}>{CATEGORY_LABELS[cat]}</option>
              ))}
            </Select>
          </div>

          {filtered.length === 0 ? (
            <div className="rounded-xl border border-amber-400/25 bg-amber-400/[0.06] px-3.5 py-3 text-[11.5px] leading-relaxed text-amber-100/90">
              Nenhum exercício encontrado. Ajuste a busca ou o filtro.
            </div>
          ) : (
            <div className="grid max-h-[380px] gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
              {filtered.map((ex) => {
                const access = exerciseAccess(ex, safety);
                const alreadySelected = ex.id != null && selected.includes(ex.id);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    disabled={alreadySelected || access.level === "restricted"}
                    onClick={() => ex.id != null && addExerciseToDay(ex.id)}
                    className={cn(
                      "rounded-xl border px-3 py-2.5 text-left transition",
                      alreadySelected
                        ? "border-primary/50 bg-primary/10"
                        : access.level === "restricted"
                          ? "border-line/50 bg-white/[0.015] opacity-50"
                          : "border-line bg-white/[0.02] hover:border-primary/30 hover:bg-white/[0.04]",
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="min-w-0">
                        <span className="block truncate text-[12px] text-ink">{ex.name}</span>
                        <span className="block text-[10px] text-muted">{CATEGORY_LABELS[ex.category]}</span>
                      </span>
                      {alreadySelected ? (
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-primary/15 text-primary-soft"><Check size={10} /></span>
                      ) : access.level === "restricted" ? (
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="mt-0.5 shrink-0 text-muted">
                          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                        </svg>
                      ) : (
                        <Plus size={12} className="mt-0.5 shrink-0 text-primary-soft" />
                      )}
                    </div>
                    {access.level === "restricted" && (
                      <span className="mt-1 block text-[9.5px] leading-relaxed text-amber-200/80">
                        Exige liberação profissional
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}
