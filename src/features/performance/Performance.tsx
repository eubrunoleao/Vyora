import { useMemo, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Dumbbell,
  Gauge,
  HeartPulse,
  Moon,
  Move,
  Plus,
  Repeat,
  Scale,
  Target,
  Trash2,
  Trophy,
  Volleyball,
} from "lucide-react";
import { db } from "../../db/db";
import type { Capacity, VolleyballActivity } from "../../db/types";
import { formatShort, nowISO, todayISO } from "../../lib/date";
import { cn } from "../../lib/cn";
import { useProfile, useSafety } from "../shared/queries";
import { SafetyBanner } from "../shared/SafetyBanner";
import { PageHeader } from "../shared/PageHeader";
import {
  Badge,
  Button,
  Card,
  Field,
  Input,
  SectionHeader,
  Select,
  Textarea,
} from "../../components/ui/primitives";
import { useToast } from "../../components/ui/Toast";
import { ChartTooltip, CHART, Sparkline } from "../../components/charts";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { RETURN_TO_SPORT_NOTE } from "../../domain/safety";

const CAPACITIES: Array<{ value: Capacity; label: string; unit: string; icon: typeof Gauge }> = [
  { value: 'forca', label: 'Força', unit: 'kg', icon: Dumbbell },
  { value: 'resistencia', label: 'Resistência', unit: 'reps', icon: Repeat },
  { value: 'mobilidade', label: 'Mobilidade', unit: 'cm', icon: Move },
  { value: 'coordenacao', label: 'Coordenação', unit: 'pts', icon: Target },
  { value: 'equilibrio', label: 'Equilíbrio', unit: 's', icon: Scale },
  { value: 'cardio', label: 'Cardio', unit: 'bpm', icon: HeartPulse },
  { value: 'recuperacao', label: 'Recuperação', unit: 'pts', icon: Moon },
  { value: 'esportivo', label: 'Esportivo', unit: 'pts', icon: Trophy },
];

const ACTIVITY_LABELS: Record<VolleyballActivity, string> = {
  treino: 'Treino',
  jogo: 'Jogo',
  tecnica: 'Técnica',
  retorno: 'Retorno gradual',
};

export function Performance() {
  const safety = useSafety();
  const profile = useProfile();
  const toast = useToast();
  const today = todayISO();

  const metrics = useLiveQuery(() => db.performanceMetrics.orderBy('date').reverse().toArray(), [], []);
  const volleyballLogs = useLiveQuery(() => db.volleyballLogs.orderBy('date').reverse().toArray(), [], []);

  const [capacity, setCapacity] = useState<Capacity>('forca');
  const capacityMeta = CAPACITIES.find((item) => item.value === capacity) ?? CAPACITIES[0];
  const [value, setValue] = useState('');
  const [unit, setUnit] = useState(capacityMeta?.unit ?? '');
  const [date, setDate] = useState(today);
  const [notes, setNotes] = useState('');

  const [vbOpen, setVbOpen] = useState(false);
  const [vbDate, setVbDate] = useState(today);
  const [vbActivity, setVbActivity] = useState<VolleyballActivity>('treino');
  const [vbMinutes, setVbMinutes] = useState('');
  const [vbIntensity, setVbIntensity] = useState<'leve' | 'moderada' | 'forte'>('leve');
  const [vbNotes, setVbNotes] = useState('');
  const [vbAuthorized, setVbAuthorized] = useState(false);

  const [position, setPosition] = useState(profile?.volleyballPosition ?? '');
  const [experience, setExperience] = useState(profile?.volleyballExperience ?? '');
  const [goals, setGoals] = useState(profile?.volleyballGoals ?? '');

  const volleyballAllowed = safety.allowed.includes('volleyball');

  const byCapacity = useMemo(() => {
    const map = new Map<Capacity, typeof metrics>();
    for (const metric of metrics) {
      const list = map.get(metric.capacity) ?? [];
      list.push(metric);
      map.set(metric.capacity, list);
    }
    return map;
  }, [metrics]);

  const selectedSeries = useMemo(
    () =>
      [...(byCapacity.get(capacity) ?? [])]
        .sort((a, b) => a.date.localeCompare(b.date))
        .map((metric) => ({ label: formatShort(metric.date), value: metric.value })),
    [byCapacity, capacity],
  );

  const addMetric = async () => {
    const numeric = Number(value.replace(',', '.'));
    if (value === '' || Number.isNaN(numeric)) {
      toast('Informe um valor numérico.', 'error');
      return;
    }
    if (!date) {
      toast('Informe a data.', 'error');
      return;
    }
    await db.performanceMetrics.add({
      date,
      capacity,
      value: numeric,
      unit: unit.trim() || capacityMeta?.unit || 'pts',
      notes: notes.trim() || undefined,
      createdAt: nowISO(),
    });
    setValue('');
    setNotes('');
    toast('Indicador registrado.');
  };

  const saveVolleyballProfile = async () => {
    if (!profile) return;
    await db.profile.update(1, {
      volleyballPosition: position.trim() || undefined,
      volleyballExperience: experience.trim() || undefined,
      volleyballGoals: goals.trim() || undefined,
      updatedAt: nowISO(),
    });
    toast('Perfil de vôlei atualizado.');
  };

  const addVolleyballLog = async () => {
    if (!vbDate) {
      toast('Informe a data.', 'error');
      return;
    }
    await db.volleyballLogs.add({
      date: vbDate,
      activity: vbActivity,
      minutes: vbMinutes ? Number(vbMinutes) : undefined,
      intensity: vbIntensity,
      position: position.trim() || undefined,
      notes: vbNotes.trim() || undefined,
      authorized: vbAuthorized,
      createdAt: nowISO(),
    });
    setVbNotes('');
    setVbMinutes('');
    setVbOpen(false);
    toast('Registro de vôlei salvo.');
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader
        eyebrow="Módulo"
        title="Performance"
        subtitle="Sua evolução por capacidade, comparada apenas com você mesmo."
      />

      <SafetyBanner snapshot={safety} />

      {/* Capacities */}
      <section>
        <SectionHeader
          title="Capacidades"
          subtitle="Toque em uma capacidade para registrar um indicador e ver o histórico."
          action={<Badge tone="purple"><Gauge size={9} /> {metrics.length} indicadores</Badge>}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {CAPACITIES.map((item) => {
            const Icon = item.icon;
            const list = [...(byCapacity.get(item.value) ?? [])].sort((a, b) => a.date.localeCompare(b.date));
            const latest = list[list.length - 1];
            const active = capacity === item.value;
            return (
              <button
                key={item.value}
                type="button"
                onClick={() => {
                  setCapacity(item.value);
                  setUnit(item.unit);
                }}
                className={cn(
                  "rounded-2xl border p-3 text-left transition",
                  active
                    ? "border-primary/50 bg-primary/[0.09] shadow-glow"
                    : "border-line/80 bg-card/80 hover:border-primary/30 hover:bg-card",
                )}
              >
                <div className="flex items-center justify-between">
                  <span className={cn("flex h-6 w-6 items-center justify-center rounded-lg", active ? "bg-primary/20 text-primary-soft" : "bg-white/[0.04] text-muted")}>
                    <Icon size={12} />
                  </span>
                  {list.length > 1 && <Sparkline values={list.slice(-6).map((m) => m.value)} width={54} height={18} />}
                </div>
                <p className="mt-2 text-[10px] uppercase tracking-wider text-muted">{item.label}</p>
                <p className="mt-0.5 text-sm font-semibold text-ink tnum">
                  {latest ? `${latest.value}` : '—'}
                  {latest && <span className="ml-1 text-[10px] font-normal text-muted">{latest.unit}</span>}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Metric history + form */}
        <Card className="p-5">
          <SectionHeader
            title={`Histórico · ${capacityMeta?.label}`}
            subtitle={selectedSeries.length > 0 ? `${selectedSeries.length} registro(s)` : 'Ainda sem registros.'}
          />
          {selectedSeries.length < 2 ? (
            <p className="mb-4 rounded-xl border border-line/70 bg-white/[0.02] px-3.5 py-3 text-[11px] leading-relaxed text-muted">
              {selectedSeries.length === 0
                ? 'Nenhum valor registrado para esta capacidade.'
                : 'Um único registro. Registre outro valor para desenhar a evolução.'}
            </p>
          ) : (
            <div className="mb-4 h-40">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={selectedSeries} margin={{ top: 6, right: 6, left: -24, bottom: 0 }}>
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis dataKey="label" axisLine={false} tickLine={false} interval="preserveStartEnd" padding={{ left: 10, right: 10 }} />
                  <YAxis axisLine={false} tickLine={false} width={32} />
                  <Tooltip content={<ChartTooltip unit={` ${capacityMeta?.unit ?? ''}`} />} />
                  <Line
                    type="monotone"
                    dataKey="value"
                    name={capacityMeta?.label}
                    stroke={CHART.soft}
                    strokeWidth={2}
                    dot={{ r: 2.5, fill: CHART.soft, strokeWidth: 0 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}

          <div className="grid gap-2.5 sm:grid-cols-2">
            <Field label="Valor" htmlFor="perf-value">
              <Input id="perf-value" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value.replace(/[^\d.,-]/g, ''))} placeholder="Ex.: 12" />
            </Field>
            <Field label="Unidade" htmlFor="perf-unit">
              <Input id="perf-unit" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="kg, cm, s…" />
            </Field>
            <Field label="Data" htmlFor="perf-date">
              <Input id="perf-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </Field>
            <Field label="Observação (opcional)" htmlFor="perf-notes">
              <Input id="perf-notes" value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Contexto da medição" />
            </Field>
          </div>
          <Button size="sm" className="mt-2.5" onClick={() => void addMetric()}>
            <Plus size={13} /> Registrar {capacityMeta?.label.toLowerCase()}
          </Button>

          {metrics.length > 0 && (
            <ul className="mt-4 max-h-36 space-y-1 overflow-y-auto border-t border-line/60 pt-2">
              {metrics.slice(0, 12).map((metric) => (
                <li key={metric.id} className="flex items-center gap-2 text-[11px] text-muted">
                  <span className="w-12 shrink-0 text-[10px]">{formatShort(metric.date)}</span>
                  <span className="flex-1 capitalize">{metric.capacity}</span>
                  <span className="tnum text-ink">{metric.value} {metric.unit}</span>
                  <button
                    type="button"
                    aria-label="Remover indicador"
                    onClick={async () => {
                      if (metric.id != null) await db.performanceMetrics.delete(metric.id);
                    }}
                    className="rounded p-0.5 text-muted/40 hover:text-red-300"
                  >
                    <Trash2 size={10} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Volleyball */}
        <Card className="p-5">
          <SectionHeader
            title="Volleyball Performance"
            subtitle="Registro de prática, técnica e retorno progressivo."
            action={
              <Badge tone={volleyballAllowed ? 'green' : 'amber'}>
                {volleyballAllowed ? 'Categoria autorizada' : 'Requer avaliação'}
              </Badge>
            }
          />

          <div className="grid gap-2.5 sm:grid-cols-2">
            <Field label="Posição preferida" htmlFor="vb-position">
              <Input id="vb-position" value={position} onChange={(e) => setPosition(e.target.value)} placeholder="Ex.: líbero, ponteiro" />
            </Field>
            <Field label="Experiência" htmlFor="vb-exp">
              <Input id="vb-exp" value={experience} onChange={(e) => setExperience(e.target.value)} placeholder="Ex.: 3 anos recreativo" />
            </Field>
            <Field label="Objetivos técnicos" htmlFor="vb-goals" className="sm:col-span-2">
              <Textarea id="vb-goals" value={goals} onChange={(e) => setGoals(e.target.value)} placeholder="Ex.: recepção mais estável, deslocamento controlado" className="min-h-16" />
            </Field>
          </div>
          <Button size="sm" variant="secondary" className="mt-2" onClick={() => void saveVolleyballProfile()}>
            Salvar perfil de vôlei
          </Button>

          <div className="mt-4 flex items-center justify-between border-t border-line/60 pt-3">
            <p className="text-[11px] font-medium text-ink">Registros</p>
            <Button size="sm" variant="ghost" onClick={() => setVbOpen((v) => !v)}>
              <Plus size={13} /> {vbOpen ? 'Fechar' : 'Registrar'}
            </Button>
          </div>

          {vbOpen && (
            <div className="mt-2 space-y-2 rounded-xl border border-line/70 bg-white/[0.02] p-3">
              {!volleyballAllowed && (
                <p className="rounded-lg border border-amber-400/20 bg-amber-400/[0.05] px-2.5 py-2 text-[10.5px] leading-relaxed text-amber-100/90">
                  O vôlei ainda não tem autorização registrada. Recomendação: registre apenas o que você fez e como o
                  joelho respondeu; treino de salto, ataque explosivo ou deslocamento intenso dependem de liberação
                  profissional.
                </p>
              )}
              <div className="grid grid-cols-2 gap-2">
                <Field label="Data" htmlFor="vb-date">
                  <Input id="vb-date" type="date" value={vbDate} onChange={(e) => setVbDate(e.target.value)} />
                </Field>
                <Field label="Atividade" htmlFor="vb-activity">
                  <Select id="vb-activity" value={vbActivity} onChange={(e) => setVbActivity(e.target.value as VolleyballActivity)}>
                    {Object.entries(ACTIVITY_LABELS).map(([key, label]) => (
                      <option key={key} value={key}>{label}</option>
                    ))}
                  </Select>
                </Field>
                <Field label="Minutos" htmlFor="vb-minutes">
                  <Input id="vb-minutes" inputMode="numeric" value={vbMinutes} onChange={(e) => setVbMinutes(e.target.value.replace(/\D/g, '').slice(0, 3))} placeholder="60" />
                </Field>
                <Field label="Intensidade" htmlFor="vb-intensity">
                  <Select id="vb-intensity" value={vbIntensity} onChange={(e) => setVbIntensity(e.target.value as typeof vbIntensity)}>
                    <option value="leve">Leve</option>
                    <option value="moderada">Moderada</option>
                    <option value="forte">Forte</option>
                  </Select>
                </Field>
              </div>
              <Field label="Observações" htmlFor="vb-notes">
                <Input id="vb-notes" value={vbNotes} onChange={(e) => setVbNotes(e.target.value)} placeholder="Como o joelho respondeu?" />
              </Field>
              <label className="flex items-start gap-2 text-[10.5px] leading-relaxed text-muted">
                <input
                  type="checkbox"
                  checked={vbAuthorized}
                  onChange={(e) => setVbAuthorized(e.target.checked)}
                  className="mt-0.5 h-3.5 w-3.5 accent-[#8065C9]"
                />
                Esta atividade foi autorizada por um profissional responsável.
              </label>
              <Button size="sm" className="w-full" onClick={() => void addVolleyballLog()}>
                Salvar registro
              </Button>
            </div>
          )}

          {volleyballLogs.length === 0 ? (
            <p className="mt-3 text-[11px] text-muted">Nenhuma prática registrada.</p>
          ) : (
            <ul className="mt-2 max-h-48 space-y-1.5 overflow-y-auto">
              {volleyballLogs.map((log) => (
                <li key={log.id} className="flex items-center gap-2 rounded-lg border border-line/60 bg-white/[0.02] px-2.5 py-2 text-[11px]">
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-primary/10 text-primary-soft">
                    <Volleyball size={11} />
                  </span>
                  <span className="w-11 shrink-0 text-[9.5px] text-muted">{formatShort(log.date)}</span>
                  <span className="min-w-0 flex-1 truncate">{ACTIVITY_LABELS[log.activity]} {log.minutes ? `· ${log.minutes} min` : ''}</span>
                  <Badge tone={log.authorized ? 'green' : 'neutral'}>{log.authorized ? 'Autorizado' : 'Sem liberação registrada'}</Badge>
                  <button
                    type="button"
                    aria-label="Remover registro"
                    onClick={async () => {
                      if (log.id != null) await db.volleyballLogs.delete(log.id);
                    }}
                    className="rounded p-0.5 text-muted/40 hover:text-red-300"
                  >
                    <Trash2 size={10} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <p className="mt-3 flex items-start gap-1.5 rounded-lg border border-line/70 bg-white/[0.015] px-2.5 py-2 text-[10px] leading-relaxed text-muted">
            <Trophy size={11} className="mt-0.5 shrink-0" />
            {RETURN_TO_SPORT_NOTE}
          </p>
        </Card>
      </div>

      <p className="text-[10.5px] leading-relaxed text-muted/70">
        Indicadores são registros seus, não diagnósticos. O VYORA não compara você com outros usuários nem com padrões
        corporais arbitrários.
      </p>
    </div>
  );
}
