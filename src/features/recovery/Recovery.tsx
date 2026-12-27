import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import {
  Activity,
  AlertTriangle,
  CalendarClock,
  ClipboardList,
  HeartPulse,
  Lock,
  Plus,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Stethoscope,
  Trash2,
} from "lucide-react";
import { db } from "../../db/db";
import type { Assessment, ClearanceState, Exercise, MovementCategory } from "../../db/types";
import { formatMedium, formatShort, nowISO, todayISO } from "../../lib/date";
import { cn } from "../../lib/cn";
import { useProfile, useSafety } from "../shared/queries";
import { PageHeader } from "../shared/PageHeader";
import { CheckInModal } from "./CheckInModal";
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
  Textarea,
} from "../../components/ui/primitives";
import { Modal } from "../../components/ui/Modal";
import { useToast } from "../../components/ui/Toast";
import { ChartTooltip, CHART } from "../../components/charts";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import {
  ALL_CATEGORIES,
  CATEGORY_LABELS,
  CLEARANCE_LABELS,
  HIGH_RISK_CATEGORIES,
  SPECIALTY_LABELS,
  SWELLING_LABELS,
} from "../../domain/labels";
import { RETURN_TO_SPORT_NOTE, type SafetySnapshot } from "../../domain/safety";

export function Recovery() {
  const profile = useProfile();
  const safety = useSafety();
  const toast = useToast();

  const assessments = useLiveQuery(() => db.assessments.orderBy("date").reverse().toArray(), [], []);
  const guidelines = useLiveQuery(() => db.guidelines.orderBy("date").reverse().toArray(), [], []);
  const conditions = useLiveQuery(() => db.conditions.toArray(), [], []);
  const prescribed = useLiveQuery(
    () => db.exercises.where("source").equals("physio").toArray(),
    [],
    [],
  );
  const checkIns = useLiveQuery(() => db.checkIns.orderBy("date").reverse().limit(30).toArray(), [], []);
  const today = todayISO();
  const todayCheckIn = checkIns.find((c) => c.date === today);

  const [checkInOpen, setCheckInOpen] = useState(false);
  const [assessmentOpen, setAssessmentOpen] = useState(false);
  const [guidelineOpen, setGuidelineOpen] = useState(false);
  const [prescriptionOpen, setPrescriptionOpen] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<{
    table: "assessments" | "guidelines" | "exercises";
    id: number;
    label: string;
  } | null>(null);

  const painSeries = useMemo(
    () =>
      [...checkIns]
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(-14)
        .map((c) => ({ label: formatShort(c.date), pain: c.pain })),
    [checkIns],
  );

  const confirmDelete = async () => {
    if (!pendingDelete) return;
    if (pendingDelete.table === "assessments") await db.assessments.delete(pendingDelete.id);
    if (pendingDelete.table === "guidelines") await db.guidelines.delete(pendingDelete.id);
    if (pendingDelete.table === "exercises") await db.exercises.delete(pendingDelete.id);
    toast("Registro removido.", "info");
    setPendingDelete(null);
  };

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader
        eyebrow="Módulo"
        title="Recovery"
        subtitle="Acompanhamento do joelho e do contexto clínico, sem substituir profissionais."
      />

      <SafetyHero snapshot={safety} />

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Check-in */}
        <Card className="p-5">
          <SectionHeader
            title="Check-in de hoje"
            subtitle="Uma entrada por dia. Sintomas recentes pausam progressões."
            action={
              <Button size="sm" variant={todayCheckIn ? "secondary" : "primary"} onClick={() => setCheckInOpen(true)}>
                {todayCheckIn ? "Atualizar" : "Fazer check-in"}
              </Button>
            }
          />
          {todayCheckIn ? (
            <div className="space-y-2">
              <div className="flex flex-wrap gap-1.5">
                <Badge tone={todayCheckIn.pain >= 4 ? "amber" : "green"}>Dor {todayCheckIn.pain}/10</Badge>
                <Badge tone="neutral">{SWELLING_LABELS[todayCheckIn.swelling]}</Badge>
                {todayCheckIn.instability && <Badge tone="red">Instabilidade</Badge>}
                {todayCheckIn.locking && <Badge tone="red">Travamento</Badge>}
              </div>
              {todayCheckIn.notes && (
                <p className="rounded-lg border border-line/60 bg-white/[0.02] px-3 py-2 text-[11.5px] leading-relaxed text-muted">
                  {todayCheckIn.notes}
                </p>
              )}
            </div>
          ) : (
            <p className="text-xs leading-relaxed text-muted">
              Nenhum registro hoje. Informe dor, inchaço, instabilidade ou travamento para que o app saiba quando
              pausar progressões.
            </p>
          )}
        </Card>

        {/* Symptoms chart */}
        <Card className="p-5">
          <SectionHeader title="Histórico de dor" subtitle="Check-ins recentes (0–10)." />
          {painSeries.length < 2 ? (
            <EmptyState
              compact
              icon={HeartPulse}
              title="Poucos registros"
              description="Com dois ou mais check-ins o histórico aparece aqui."
            />
          ) : (
            <div className="h-36">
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
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      {/* Assessments */}
      <Card className="p-5">
        <SectionHeader
          title="Avaliações profissionais"
          subtitle="O que libera categorias de treino é o que está registrado aqui."
          action={
            <Button size="sm" onClick={() => setAssessmentOpen(true)}>
              <Plus size={13} /> Registrar
            </Button>
          }
        />
        {assessments.length === 0 ? (
          <EmptyState
            icon={Stethoscope}
            title="Nenhuma avaliação registrada"
            description="Registre a avaliação do ortopedista ou fisioterapeuta com as categorias autorizadas. Sem isso, o VYORA mantém apenas recomendações gerais de baixo risco."
            action={
              <Button size="sm" variant="secondary" onClick={() => setAssessmentOpen(true)}>
                Adicionar avaliação
              </Button>
            }
          />
        ) : (
          <ol className="relative space-y-3 border-l border-line/70 pl-4">
            {assessments.map((assessment) => (
              <li key={assessment.id} className="relative">
                <span className="absolute -left-[21px] top-3 h-2 w-2 rounded-full bg-primary-soft ring-4 ring-[#1B1728]" />
                <div className="rounded-xl border border-line/70 bg-white/[0.02] p-3.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="text-[12.5px] font-medium text-ink">
                        {assessment.professional}
                        <span className="ml-1.5 text-[10.5px] font-normal text-muted">
                          · {SPECIALTY_LABELS[assessment.specialty]}
                        </span>
                      </p>
                      <p className="text-[10.5px] text-muted">{formatMedium(assessment.date)}</p>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <ClearanceBadge clearance={assessment.clearance} />
                      <button
                        type="button"
                        aria-label="Remover avaliação"
                        onClick={() =>
                          assessment.id != null &&
                          setPendingDelete({ table: "assessments", id: assessment.id, label: "esta avaliação" })
                        }
                        className="rounded p-1 text-muted/50 transition hover:text-red-300"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                  </div>
                  {assessment.summary && (
                    <p className="mt-2 text-[11.5px] leading-relaxed text-muted">{assessment.summary}</p>
                  )}
                  <div className="mt-2 flex flex-wrap gap-1">
                    {assessment.allowed.length === 0 ? (
                      <Badge tone="neutral">Nenhuma categoria liberada</Badge>
                    ) : (
                      assessment.allowed.map((cat) => (
                        <Badge key={cat} tone={HIGH_RISK_CATEGORIES.includes(cat) ? "amber" : "purple"}>
                          {CATEGORY_LABELS[cat]}
                        </Badge>
                      ))
                    )}
                  </div>
                  {assessment.restrictions && (
                    <p className="mt-2 flex items-start gap-1.5 text-[11px] leading-relaxed text-amber-200/80">
                      <AlertTriangle size={12} className="mt-0.5 shrink-0" />
                      {assessment.restrictions}
                    </p>
                  )}
                  {assessment.nextVisit && (
                    <p className="mt-1.5 flex items-center gap-1 text-[10.5px] text-muted">
                      <CalendarClock size={11} /> Próxima consulta: {formatMedium(assessment.nextVisit)}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        {/* Guidelines */}
        <Card className="p-5">
          <SectionHeader
            title="Orientações do fisioterapeuta"
            subtitle="Exclusivamente o que foi fornecido ou aprovado por ele."
            action={
              <Button size="sm" variant="secondary" onClick={() => setGuidelineOpen(true)}>
                <Plus size={13} /> Adicionar
              </Button>
            }
          />
          {guidelines.length === 0 ? (
            <EmptyState
              compact
              icon={ClipboardList}
              title="Nenhuma orientação registrada"
              description="Anote as orientações recebidas para consultá-las e resumi-las depois."
            />
          ) : (
            <ul className="space-y-2">
              {guidelines.map((guideline) => (
                <li key={guideline.id} className="rounded-xl border border-line/70 bg-white/[0.02] px-3.5 py-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-[11.5px] font-medium text-ink">{guideline.professional}</p>
                      <p className="text-[10px] text-muted">{formatMedium(guideline.date)}</p>
                    </div>
                    <button
                      type="button"
                      aria-label="Remover orientação"
                      onClick={() =>
                        guideline.id != null &&
                        setPendingDelete({ table: "guidelines", id: guideline.id, label: "esta orientação" })
                      }
                      className="rounded p-1 text-muted/50 transition hover:text-red-300"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">{guideline.text}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Prescribed exercises */}
        <Card className="p-5">
          <SectionHeader
            title="Exercícios prescritos"
            subtitle="Só entram aqui exercícios dados pelo fisioterapeuta."
            action={
              <Button size="sm" variant="secondary" onClick={() => setPrescriptionOpen(true)}>
                <Plus size={13} /> Adicionar
              </Button>
            }
          />
          {prescribed.length === 0 ? (
            <EmptyState
              compact
              icon={Activity}
              title="Nenhum exercício prescrito"
              description="Adicione o que foi prescrito para que apareça no Training como reabilitação autorizada."
            />
          ) : (
            <ul className="space-y-2">
              {[...prescribed]
                .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
                .map((exercise) => (
                  <li
                    key={exercise.id}
                    className="flex items-start gap-2.5 rounded-xl border border-line/70 bg-white/[0.02] px-3.5 py-2.5"
                  >
                    <ShieldCheck size={15} className="mt-0.5 shrink-0 text-emerald-300" />
                    <div className="min-w-0 flex-1">
                      <p className="text-[12px] font-medium text-ink">{exercise.name}</p>
                      <p className="text-[10px] text-muted">
                        {CATEGORY_LABELS[exercise.category]}
                        {exercise.prescribedBy ? ` · ${exercise.prescribedBy}` : ""}
                      </p>
                      {exercise.technique && (
                        <p className="mt-1 text-[10.5px] leading-relaxed text-muted/80">{exercise.technique}</p>
                      )}
                    </div>
                    <button
                      type="button"
                      aria-label="Remover exercício prescrito"
                      onClick={() =>
                        exercise.id != null &&
                        setPendingDelete({ table: "exercises", id: exercise.id, label: "este exercício" })
                      }
                      className="rounded p-1 text-muted/50 transition hover:text-red-300"
                    >
                      <Trash2 size={13} />
                    </button>
                  </li>
                ))}
            </ul>
          )}
        </Card>
      </div>

      {/* Conditions & context */}
      <Card className="p-5">
        <SectionHeader title="Condições e contexto clínico" subtitle="O que foi informado por você ou por um profissional." />
        <div className="grid gap-3 sm:grid-cols-2">
          {conditions.map((condition) => (
            <div key={condition.id} className="rounded-xl border border-line/70 bg-white/[0.02] px-3.5 py-3">
              <p className="text-[12px] font-medium text-ink">{condition.label}</p>
              <div className="mt-1 space-y-0.5 text-[10.5px] leading-relaxed text-muted">
                {condition.surgery && <p>Cirurgia: {condition.surgery}</p>}
                {condition.treatment && <p>Tratamento: {condition.treatment}</p>}
                {condition.notes && <p>{condition.notes}</p>}
              </div>
            </div>
          ))}
          <div className="rounded-xl border border-line/70 bg-white/[0.02] px-3.5 py-3">
            <p className="text-[12px] font-medium text-ink">
              Acompanhamento profissional:{" "}
              <span className="font-normal text-muted">
                {profile?.clinicalFollowUp === "sim"
                  ? "sim"
                  : profile?.clinicalFollowUp === "nao"
                    ? "não"
                    : profile?.clinicalFollowUp === "nao_sei"
                      ? "não sei"
                      : "não informado"}
              </span>
            </p>
            {profile?.clinicalNotes && (
              <p className="mt-1 text-[10.5px] leading-relaxed text-muted">{profile.clinicalNotes}</p>
            )}
            <Link
              to="/settings"
              className="mt-1.5 inline-block text-[10.5px] font-medium text-primary-soft hover:text-ink"
            >
              Editar no perfil
            </Link>
          </div>
        </div>
      </Card>

      <div className="flex items-start gap-2.5 rounded-2xl border border-line/70 bg-white/[0.015] px-4 py-3.5 text-[11px] leading-relaxed text-muted">
        <ShieldAlert size={15} className="mt-0.5 shrink-0 text-primary-soft" />
        <span>{RETURN_TO_SPORT_NOTE}</span>
      </div>

      <CheckInModal open={checkInOpen} onClose={() => setCheckInOpen(false)} />
      <AssessmentModal open={assessmentOpen} onClose={() => setAssessmentOpen(false)} />
      <GuidelineModal open={guidelineOpen} onClose={() => setGuidelineOpen(false)} />
      <PrescriptionModal open={prescriptionOpen} onClose={() => setPrescriptionOpen(false)} />

      <Modal
        open={Boolean(pendingDelete)}
        onClose={() => setPendingDelete(null)}
        title="Remover registro?"
        description={`Você está prestes a remover ${pendingDelete?.label ?? "este registro"}. Isso não pode ser desfeito.`}
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setPendingDelete(null)}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={() => void confirmDelete()}>
            Remover
          </Button>
        </div>
      </Modal>
    </div>
  );
}

function ClearanceBadge({ clearance }: { clearance: ClearanceState }) {
  const tone = clearance === "cleared" ? "green" : clearance === "partial" ? "purple" : clearance === "follow_up" ? "blue" : "neutral";
  return <Badge tone={tone}>{CLEARANCE_LABELS[clearance]}</Badge>;
}

function SafetyHero({ snapshot }: { snapshot: SafetySnapshot }) {
  const tone = snapshot.frozen ? "amber" : snapshot.tone;
  const Icon = tone === "ok" ? ShieldCheck : tone === "caution" ? ShieldAlert : ShieldQuestion;
  const volleyballAllowed = snapshot.allowed.includes("volleyball");
  return (
    <Card className="overflow-hidden">
      <div
        className={cn(
          "relative border-b px-5 py-5 sm:px-6",
          tone === "ok" && "border-emerald-400/20 bg-emerald-400/[0.04]",
          tone === "caution" && "border-primary/25 bg-primary/[0.06]",
          tone === "amber" && "border-amber-400/20 bg-amber-400/[0.04]",
          tone === "blocked" && "border-amber-400/20 bg-amber-400/[0.04]",
        )}
      >
        <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-56 w-56 rounded-full bg-primary/15 blur-3xl" />
        <div className="relative flex items-start gap-3.5">
          <div
            className={cn(
              "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1 ring-inset",
              tone === "ok" && "bg-emerald-400/10 text-emerald-300 ring-emerald-400/20",
              tone === "caution" && "bg-primary/15 text-primary-soft ring-primary/20",
              (tone === "amber" || tone === "blocked") && "bg-amber-400/10 text-amber-300 ring-amber-400/20",
            )}
          >
            <Icon size={20} />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[15px] font-semibold text-ink">
                {snapshot.frozen ? "Progressões pausadas" : snapshot.label}
              </h2>
              <Badge tone={tone === "ok" ? "green" : tone === "caution" ? "purple" : "amber"}>
                {snapshot.frozen ? "Sintomas recentes" : "Estado atual"}
              </Badge>
            </div>
            <p className="mt-1 max-w-2xl text-[12px] leading-relaxed text-muted">
              {snapshot.frozen ? snapshot.freezeReason : snapshot.explanation}
            </p>
          </div>
        </div>
      </div>
      <div className="grid gap-4 px-5 py-4 sm:grid-cols-2 sm:px-6">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-muted/70">Categorias autorizadas</p>
          {snapshot.allowed.length === 0 ? (
            <p className="mt-1.5 flex items-center gap-1.5 text-[11.5px] text-muted">
              <Lock size={12} /> Nenhuma. Só conteúdo educativo.
            </p>
          ) : (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {snapshot.allowed.map((cat) => (
                <Badge key={cat} tone={HIGH_RISK_CATEGORIES.includes(cat) ? "amber" : "purple"}>
                  {CATEGORY_LABELS[cat]}
                </Badge>
              ))}
            </div>
          )}
        </div>
        <div className="space-y-1.5 text-[11.5px] leading-relaxed text-muted">
          <p className="flex items-center gap-1.5">
            <span className={cn("h-1.5 w-1.5 rounded-full", volleyballAllowed ? "bg-emerald-400" : "bg-amber-400")} />
            Vôlei e gestos específicos: {volleyballAllowed ? "autorizado registrado" : "requer avaliação"}
          </p>
          <p className="flex items-center gap-1.5">
            <span className={cn("h-1.5 w-1.5 rounded-full", snapshot.frozen ? "bg-amber-400" : "bg-emerald-400")} />
            Progressões: {snapshot.frozen ? "pausadas" : "permitidas dentro do autorizado"}
          </p>
          <p className="text-[10.5px] text-muted/70">
            Última avaliação: {snapshot.latestAssessment ? formatMedium(snapshot.latestAssessment.date) : "nenhuma"}
          </p>
        </div>
      </div>
    </Card>
  );
}

function AssessmentModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [date, setDate] = useState(todayISO());
  const [professional, setProfessional] = useState("");
  const [specialty, setSpecialty] = useState<Assessment["specialty"]>("fisioterapeuta");
  const [clearance, setClearance] = useState<ClearanceState>("follow_up");
  const [allowed, setAllowed] = useState<MovementCategory[]>([]);
  const [summary, setSummary] = useState("");
  const [restrictions, setRestrictions] = useState("");
  const [nextVisit, setNextVisit] = useState("");

  const reset = () => {
    setDate(todayISO());
    setProfessional("");
    setSpecialty("fisioterapeuta");
    setClearance("follow_up");
    setAllowed([]);
    setSummary("");
    setRestrictions("");
    setNextVisit("");
  };

  const save = async () => {
    if (!professional.trim()) {
      toast("Informe o profissional responsável.", "error");
      return;
    }
    if (!date) {
      toast("Informe a data da avaliação.", "error");
      return;
    }
    await db.assessments.add({
      date,
      professional: professional.trim(),
      specialty,
      summary: summary.trim(),
      clearance,
      allowed,
      restrictions: restrictions.trim(),
      nextVisit: nextVisit || undefined,
      createdAt: nowISO(),
    });
    toast("Avaliação registrada.");
    reset();
    onClose();
  };

  const toggle = (cat: MovementCategory) =>
    setAllowed((current) => (current.includes(cat) ? current.filter((c) => c !== cat) : [...current, cat]));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Registrar avaliação profissional"
      description="Transcreva exatamente o que foi indicado. O VYORA não interpreta nem amplia a liberação."
      size="lg"
      footer={<Button onClick={() => void save()}>Salvar avaliação</Button>}
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Profissional" htmlFor="assess-pro">
            <Input
              id="assess-pro"
              value={professional}
              onChange={(e) => setProfessional(e.target.value)}
              placeholder="Nome do ortopedista ou fisioterapeuta"
            />
          </Field>
          <Field label="Especialidade" htmlFor="assess-spec">
            <Select id="assess-spec" value={specialty} onChange={(e) => setSpecialty(e.target.value as Assessment["specialty"])}>
              {Object.entries(SPECIALTY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Data da avaliação" htmlFor="assess-date">
            <Input id="assess-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Próxima consulta (opcional)" htmlFor="assess-next">
            <Input id="assess-next" type="date" value={nextVisit} onChange={(e) => setNextVisit(e.target.value)} />
          </Field>
        </div>

        <Field
          label="Estado informado pelo profissional"
          htmlFor="assess-clearance"
          hint="Isso não é uma decisão do app: é o que foi dito a você."
        >
          <Select id="assess-clearance" value={clearance} onChange={(e) => setClearance(e.target.value as ClearanceState)}>
            <option value="not_assessed">Não avaliado</option>
            <option value="follow_up">Em acompanhamento profissional</option>
            <option value="partial">Liberação parcial</option>
            <option value="cleared">Liberado pelo profissional</option>
          </Select>
        </Field>

        <div>
          <p className="mb-1.5 text-xs font-medium text-muted">Categorias autorizadas pelo profissional</p>
          <div className="flex flex-wrap gap-1.5">
            {ALL_CATEGORIES.filter((cat) => cat !== "education").map((cat) => (
              <Chip
                key={cat}
                selected={allowed.includes(cat)}
                onClick={() => toggle(cat)}
                className={cn(HIGH_RISK_CATEGORIES.includes(cat) && "border-amber-400/25")}
              >
                {CATEGORY_LABELS[cat]}
                {HIGH_RISK_CATEGORIES.includes(cat) && <span className="ml-1 text-amber-300">•</span>}
              </Chip>
            ))}
          </div>
          <p className="mt-1.5 text-[10.5px] leading-relaxed text-muted/70">
            Se nenhuma categoria for marcada, apenas as recomendações gerais de baixo risco permanecem. Categorias com{" "}
            <span className="text-amber-300">•</span> exigem autorização explícita (impacto, saltos, corrida, vôlei,
            membros inferiores).
          </p>
        </div>

        <Field label="Resumo da avaliação (opcional)" htmlFor="assess-summary">
          <Textarea
            id="assess-summary"
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
            placeholder="O que foi avaliado e concluído, em suas palavras"
          />
        </Field>

        <Field label="Restrições indicadas" htmlFor="assess-restrictions">
          <Textarea
            id="assess-restrictions"
            value={restrictions}
            onChange={(e) => setRestrictions(e.target.value)}
            placeholder="Ex.: evitar impacto e mudanças de direção por 8 semanas"
          />
        </Field>
      </div>
    </Modal>
  );
}

function GuidelineModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [date, setDate] = useState(todayISO());
  const [professional, setProfessional] = useState("");
  const [text, setText] = useState("");

  const save = async () => {
    if (!professional.trim() || text.trim().length < 3) {
      toast("Informe o profissional e a orientação.", "error");
      return;
    }
    await db.guidelines.add({ date, professional: professional.trim(), text: text.trim(), createdAt: nowISO() });
    toast("Orientação registrada.");
    setProfessional("");
    setText("");
    onClose();
  };

  return (
    <Modal open={open} onClose={onClose} title="Nova orientação" description="Somente orientações realmente fornecidas pelo profissional.">
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Profissional" htmlFor="guide-pro">
            <Input id="guide-pro" value={professional} onChange={(e) => setProfessional(e.target.value)} />
          </Field>
          <Field label="Data" htmlFor="guide-date">
            <Input id="guide-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
        </div>
        <Field label="Orientação" htmlFor="guide-text">
          <Textarea
            id="guide-text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Ex.: manter gelo 15 min após atividade; não fazer extensão contra resistência…"
          />
        </Field>
        <Button className="w-full" onClick={() => void save()}>
          Salvar orientação
        </Button>
      </div>
    </Modal>
  );
}

function PrescriptionModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const [name, setName] = useState("");
  const [category, setCategory] = useState<MovementCategory>("mobility_lower");
  const [technique, setTechnique] = useState("");
  const [professional, setProfessional] = useState("");

  const save = async () => {
    if (name.trim().length < 2) {
      toast("Informe o nome do exercício prescrito.", "error");
      return;
    }
    const record: Exercise = {
      name: name.trim(),
      category,
      capacity: "Reabilitação prescrita",
      description: "Exercício prescrito por fisioterapeuta.",
      technique: technique.trim(),
      equipment: [],
      restrictions: "Siga exclusivamente a orientação do profissional responsável.",
      source: "physio",
      authorized: true,
      prescribedBy: professional.trim() || undefined,
      createdAt: nowISO(),
    };
    await db.exercises.add(record);
    toast("Exercício prescrito adicionado.");
    setName("");
    setTechnique("");
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Exercício prescrito"
      description="O VYORA não prescreve reabilitação. Registre apenas o que foi indicado."
    >
      <div className="space-y-3">
        <Field label="Nome do exercício" htmlFor="pres-name">
          <Input id="pres-name" value={name} onChange={(e) => setName(e.target.value)} />
        </Field>
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Categoria" htmlFor="pres-cat">
            <Select id="pres-cat" value={category} onChange={(e) => setCategory(e.target.value as MovementCategory)}>
              {ALL_CATEGORIES.filter((cat) => cat !== "education").map((cat) => (
                <option key={cat} value={cat}>
                  {CATEGORY_LABELS[cat]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Prescrito por" htmlFor="pres-pro">
            <Input id="pres-pro" value={professional} onChange={(e) => setProfessional(e.target.value)} />
          </Field>
        </div>
        <Field label="Execução e orientações" htmlFor="pres-tech">
          <Textarea
            id="pres-tech"
            value={technique}
            onChange={(e) => setTechnique(e.target.value)}
            placeholder="Séries, repetições, amplitude, cuidados…"
          />
        </Field>
        <Button className="w-full" onClick={() => void save()}>
          Adicionar exercício
        </Button>
      </div>
    </Modal>
  );
}
