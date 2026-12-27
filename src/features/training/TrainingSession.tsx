import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useLiveQuery } from "dexie-react-hooks";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  ChevronDown,
  ChevronUp,
  Clock,
  Dumbbell,
  Flame,
  Layers,
  Lock,
  Pencil,
  Play,
  Plus,
  RotateCcw,
  Search,
  Square,
  Timer,
  Trash2,
} from "lucide-react";
import { db } from "../../db/db";
import type { Exercise, Session, SetLog } from "../../db/types";
import { cn } from "../../lib/cn";
import { durationLabel, formatShort, nowISO } from "../../lib/date";
import {
  elapsedSeconds,
  formatDuration,
  fromDateTimeLocal,
  minutesBetween,
  timeOfDay,
  toDateTimeLocal,
} from "../../lib/time";
import { exerciseAccess } from "../../domain/safety";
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
  PageLoader,
  SectionHeader,
  Select,
  Textarea,
} from "../../components/ui/primitives";
import { Modal } from "../../components/ui/Modal";
import { useToast } from "../../components/ui/Toast";
import { customToLibrary, libraryAccess, LIBRARY_EXERCISES } from "../library/data";
import {
  EQUIPMENT_LABELS,
  MUSCLE_LABELS,
  PATTERN_LABELS,
  type LibraryExercise,
} from "../library/library.types";

const STATUS_META: Record<Session["status"], { label: string; tone: "green" | "purple" | "amber" }> = {
  planned: { label: "Planejada", tone: "purple" },
  in_progress: { label: "Em andamento", tone: "amber" },
  completed: { label: "Concluída", tone: "green" },
};

const STOP_NOTE = "Interrompa em caso de dor, inchaço, instabilidade ou travamento.";

function useTicker(active: boolean): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [active]);
  return now;
}

function ensureExerciseFromLibrary(exercise: LibraryExercise): Promise<number> {
  return db.transaction("rw", db.exercises, async () => {
    const existing = await db.exercises
      .filter((candidate) => candidate.name.toLowerCase() === exercise.namePt.toLowerCase())
      .first();
    if (existing?.id != null) return existing.id;
    const id = await db.exercises.add({
      name: exercise.namePt,
      category: exercise.movementCategory,
      capacity: exercise.patterns.map((pattern) => PATTERN_LABELS[pattern]).join(" · ") || "Força",
      description: exercise.summary,
      technique: exercise.execution ?? exercise.summary,
      equipment: exercise.equipment,
      restrictions: exercise.cautions.join(" ") || STOP_NOTE,
      source: "library",
      authorized: true,
      createdAt: nowISO(),
    });
    return id as number;
  });
}

export function TrainingSession() {
  const { sessionId } = useParams();
  const id = Number(sessionId ?? "");
  const navigate = useNavigate();
  const toast = useToast();
  const safety = useSafety();

  const session = useLiveQuery(() => (Number.isFinite(id) ? db.sessions.get(id) : undefined), [id]);
  const sessionExists = useLiveQuery(
    () => (Number.isFinite(id) ? db.sessions.where("id").equals(id).count() : 0),
    [id],
  );
  const logs = useLiveQuery(
    () => (Number.isFinite(id) ? db.setLogs.where("sessionId").equals(id).toArray() : []),
    [id],
    [],
  );
  const allExercises = useLiveQuery(() => db.exercises.toArray(), [], []);
  const customExercises = useLiveQuery(() => db.customExercises.toArray(), [], []);

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [addOpen, setAddOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [finishStart, setFinishStart] = useState("");
  const [finishEnd, setFinishEnd] = useState("");
  const [finishRpe, setFinishRpe] = useState("");
  const [finishNotes, setFinishNotes] = useState("");
  const [removeTarget, setRemoveTarget] = useState<Exercise | null>(null);
  const [editingLog, setEditingLog] = useState<SetLog | null>(null);
  const [activeExerciseId, setActiveExerciseId] = useState<number | null>(null);
  const [restTimers, setRestTimers] = useState<Record<number, number>>({});

  const inProgress = session?.status === "in_progress";
  const now = useTicker(inProgress);

  const catalog = useMemo<LibraryExercise[]>(
    () => [...LIBRARY_EXERCISES, ...customExercises.map(customToLibrary)],
    [customExercises],
  );

  if (sessionExists === undefined) {
    return (
      <div className="mx-auto max-w-3xl">
        <PageLoader />
      </div>
    );
  }

  if (!Number.isFinite(id) || sessionExists === 0 || !session) {
    return (
      <div className="mx-auto max-w-2xl">
        <PageHeader title="Sessão" onBack={() => navigate("/training")} />
        <EmptyState
          icon={Dumbbell}
          title="Sessão não encontrada"
          description="Ela pode ter sido removida. Volte para o Training e escolha outra sessão."
          action={<Button variant="secondary" onClick={() => navigate("/training")}>Voltar ao Training</Button>}
        />
      </div>
    );
  }

  const exerciseList: Exercise[] = (session.exerciseIds ?? [])
    .map((exId) => allExercises.find((ex) => ex.id === exId))
    .filter((ex): ex is Exercise => Boolean(ex));
  for (const log of logs) {
    if (!exerciseList.some((ex) => ex.id === log.exerciseId)) {
      const ex = allExercises.find((candidate) => candidate.id === log.exerciseId);
      if (ex) exerciseList.push(ex);
    }
  }

  const totalSets = logs.length;
  const totalReps = logs.reduce((sum, log) => sum + log.reps, 0);
  const volume = logs.reduce((sum, log) => sum + log.reps * log.loadKg, 0);
  const elapsed = elapsedSeconds(session.startedAt, session.endedAt, now);
  const status = STATUS_META[session.status];

  const start = async () => {
    await db.sessions.update(id, {
      status: "in_progress",
      startedAt: session.startedAt ?? nowISO(),
      endedAt: undefined,
      completedAt: undefined,
    });
    toast("Treino iniciado. O cronômetro está rodando.");
  };

  const reopen = async () => {
    const resumedStart = session.durationMin
      ? new Date(Date.now() - session.durationMin * 60_000).toISOString()
      : session.startedAt ?? nowISO();
    await db.sessions.update(id, {
      status: "in_progress",
      startedAt: resumedStart,
      endedAt: undefined,
      completedAt: undefined,
    });
    toast("Sessão reaberta. O cronômetro continua de onde parou.", "info");
  };

  const openFinish = () => {
    setFinishStart(toDateTimeLocal(session.startedAt ?? ""));
    setFinishEnd(toDateTimeLocal(new Date().toISOString()));
    setFinishRpe(session.rpe != null ? String(session.rpe) : "");
    setFinishNotes(session.notes ?? "");
    setFinishOpen(true);
  };

  const finish = async () => {
    const startedAt = fromDateTimeLocal(finishStart) ?? session.startedAt;
    const endedAt = fromDateTimeLocal(finishEnd);
    if (!endedAt) {
      toast("Informe o horário de fim.", "error");
      return;
    }
    if (startedAt && new Date(endedAt).getTime() < new Date(startedAt).getTime()) {
      toast("O fim não pode ser antes do início.", "error");
      return;
    }
    const rpeValue = finishRpe === "" ? undefined : Number(finishRpe);
    if (rpeValue != null && (rpeValue < 1 || rpeValue > 10)) {
      toast("O esforço percebido vai de 1 a 10.", "error");
      return;
    }
    await db.sessions.update(id, {
      status: "completed",
      startedAt,
      endedAt,
      durationMin: minutesBetween(startedAt, endedAt),
      rpe: rpeValue,
      notes: finishNotes.trim() || undefined,
      completedAt: nowISO(),
    });
    setFinishOpen(false);
    toast("Sessão concluída.");
  };

  const remove = async () => {
    await db.transaction("rw", [db.sessions, db.setLogs], async () => {
      await db.setLogs.where("sessionId").equals(id).delete();
      await db.sessions.delete(id);
    });
    setDeleteOpen(false);
    toast("Sessão removida.", "info");
    navigate("/training");
  };

  const addExerciseToSession = async (exerciseId: number) => {
    if (!session) return;
    const current = session.exerciseIds ?? [];
    if (current.includes(exerciseId)) {
      toast("Esse exercício já está na sessão.", "info");
      return;
    }
    await db.sessions.update(id, { exerciseIds: [...current, exerciseId] });
    setAddOpen(false);
    toast("Exercício adicionado à sessão.");
  };

  const moveExercise = async (exerciseId: number, delta: number) => {
    if (!session) return;
    const list = [...(session.exerciseIds ?? [])];
    const from = list.indexOf(exerciseId);
    const to = from + delta;
    const a = list[from];
    const b = list[to];
    if (from < 0 || to < 0 || a == null || b == null) return;
    list[from] = b;
    list[to] = a;
    await db.sessions.update(id, { exerciseIds: list });
  };

  const confirmRemoveExercise = async () => {
    const targetId = removeTarget?.id;
    if (targetId == null || !session) return;
    await db.transaction("rw", [db.sessions, db.setLogs], async () => {
      await db.setLogs
        .where("sessionId")
        .equals(id)
        .filter((log) => log.exerciseId === targetId)
        .delete();
      await db.sessions.update(id, {
        exerciseIds: (session.exerciseIds ?? []).filter((exId) => exId !== targetId),
      });
    });
    setRemoveTarget(null);
    toast("Exercício e séries removidos da sessão.", "info");
  };

  const addSetToExercise = async (exerciseId: number, setData: {reps: number; load: number; rest: number; rpe: number; notes: string}) => {
    const exercise = allExercises.find(e => e.id === exerciseId);
    const exerciseName = exercise?.name ?? "Exercício";
    await db.setLogs.add({
      sessionId: id,
      exerciseId,
      exerciseName,
      setIndex: getNextSetIndex(exerciseId),
      reps: setData.reps,
      loadKg: setData.load,
      restSec: setData.rest,
      rpe: setData.rpe,
      notes: setData.notes?.trim(),
      createdAt: nowISO(),
    });
    toast("Série registrada. Iniciando descanso...");
  };

  // Rest timer helpers
  const startRestTimer = (setLogId: number) => {
    setRestTimers(prev => ({ ...prev, [setLogId]: 0 }));
    const interval = setInterval(() => {
      setRestTimers(prev => ({ ...prev, [setLogId]: (prev[setLogId] || 0) + 1 }));
    }, 1000);
    (window as any)[`restTimer_${setLogId}`] = interval;
  };

  const stopRestTimer = (setLogId: number) => {
    const interval = (window as any)[`restTimer_${setLogId}`];
    if (interval) clearInterval(interval);
    delete (window as any)[`restTimer_${setLogId}`];
    setRestTimers(prev => {
      const next = { ...prev };
      delete next[setLogId];
      return next;
    });
  };

  // Format rest time
  const formatRest = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // Calculate next set index
  const getNextSetIndex = (exerciseId: number) => {
    const exerciseLogs = logs.filter(l => l.exerciseId === exerciseId);
    return exerciseLogs.reduce((max, log) => Math.max(max, log.setIndex), 0) + 1;
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <PageHeader
        eyebrow={formatShort(session.date)}
        title={session.title}
        subtitle="Modo Hevy: inicie, registre séries, descanse, prossiga. Auto-save a cada ação."
        onBack={() => navigate("/training")}
        action={<Badge tone={status.tone}>{status.label}</Badge>}
      />

      <SafetyBanner snapshot={safety} />

      {/* Timer & Session Controls */}
      <Card className="p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span
              className={
                inProgress
                  ? "flex h-10 w-10 items-center justify-center rounded-xl bg-amber-400/10 text-amber-300"
                  : "flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary-soft"
              }
            >
              <Timer size={18} />
            </span>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted">
                {inProgress ? "Tempo decorrido" : session.status === "completed" ? "Duração registrada" : "Cronômetro"}
              </p>
              <p className="text-[22px] font-semibold leading-tight text-ink tnum">
                {inProgress
                  ? formatDuration(elapsed)
                  : session.status === "completed"
                    ? formatDuration((session.durationMin ?? 0) * 60)
                    : "00:00"}
              </p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {session.status === "planned" && (
              <Button size="sm" onClick={() => void start()}>
                <Play size={13} /> Iniciar
              </Button>
            )}
            {inProgress && (
              <Button size="sm" onClick={openFinish} variant="secondary">
                <Square size={13} /> Encerrar
              </Button>
            )}
            {session.status === "completed" && (
              <Button size="sm" variant="secondary" onClick={() => void reopen()}>
                <RotateCcw size={13} /> Reabrir
              </Button>
            )}
            <Button size="sm" variant="ghost" onClick={() => setEditOpen(true)}>
              <Pencil size={13} /> Editar
            </Button>
          </div>
        </div>
        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 border-t border-line/60 pt-2.5 text-[11px] text-muted">
          <span>Início: {timeOfDay(session.startedAt) || "—"}</span>
          <span>Fim: {timeOfDay(session.endedAt) || "—"}</span>
          {session.durationMin != null && <span>Duração: {durationLabel(session.durationMin)}</span>}
          {session.rpe != null && <span>Esforço: {session.rpe}/10</span>}
        </div>
      </Card>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-3">
        <Card className="p-3.5">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted">
            <Layers size={12} /> Séries
          </div>
          <p className="mt-1.5 text-lg font-semibold text-ink tnum">{totalSets}</p>
        </Card>
        <Card className="p-3.5">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted">
            <Flame size={12} /> Repetições
          </div>
          <p className="mt-1.5 text-lg font-semibold text-ink tnum">{totalReps}</p>
        </Card>
        <Card className="p-3.5">
          <div className="flex items-center gap-1.5 text-[10px] uppercase tracking-wider text-muted">
            <Dumbbell size={12} /> Volume
          </div>
          <p className="mt-1.5 text-lg font-semibold text-ink tnum">
            {Math.round(volume)}
            <span className="ml-1 text-[10px] font-normal text-muted">kg</span>
          </p>
        </Card>
      </div>

      {/* Exercises List - Hevy Style */}
      <div className="space-y-3">
        <SectionHeader
          title="Exercícios da sessão"
          subtitle="Toque no exercício para expandir. + Série para adicionar. Toque no ▶ para concluir."
          action={
            <Button size="sm" variant="secondary" onClick={() => setAddOpen(true)}>
              <Plus size={13} /> Exercício
            </Button>
          }
        />
        {exerciseList.length === 0 ? (
          <EmptyState
            icon={Dumbbell}
            title="Nenhum exercício nesta sessão"
            description="Adicione exercícios do catálogo ou volte ao Training para criar uma nova sessão."
            action={
              <Button variant="secondary" onClick={() => setAddOpen(true)}>
                <Plus size={14} /> Adicionar exercício
              </Button>
            }
          />
        ) : (
          exerciseList.map((exercise, index) => (
            <ExerciseBlock
              key={exercise.id}
              exercise={exercise}
              position={index + 1}
              total={exerciseList.length}
              logs={logs.filter((log) => log.exerciseId === exercise.id)}
              onMove={(delta) => exercise.id != null && void moveExercise(exercise.id, delta)}
              onRemove={() => setRemoveTarget(exercise)}
              onEditLog={(log) => setEditingLog(log)}
              activeExerciseId={activeExerciseId}
              setActiveExerciseId={setActiveExerciseId}
              restTimers={restTimers}
              startRestTimer={startRestTimer}
              stopRestTimer={stopRestTimer}
              formatRest={formatRest}
              onAddSet={(exerciseId: number, setData: {reps: number; load: number; rest: number; rpe: number; notes: string}) => addSetToExercise(exerciseId, setData)}
            />
          ))
        )}
      </div>

      {/* Session Notes */}
      {session.notes && (
        <Card className="p-4">
          <SectionHeader title="Observações da sessão" />
          <p className="text-xs leading-relaxed text-muted">{session.notes}</p>
        </Card>
      )}

      {/* Finish/Reopen/Delete Actions */}
      <Card className="p-5">
        <SectionHeader
          title={session.status === "completed" ? "Sessão concluída" : "Concluir sessão"}
          subtitle="O tempo é calculado pelo início e fim; ajuste manualmente se esqueceu de encerrar."
        />
        <div className="flex flex-wrap items-center gap-2">
          {session.status !== "completed" ? (
            <Button onClick={openFinish}>
              <Check size={15} /> Concluir sessão
            </Button>
          ) : (
            <Button variant="secondary" onClick={() => void reopen()}>
              <RotateCcw size={14} /> Reabrir sessão
            </Button>
          )}
          <Button variant="ghost" size="sm" onClick={() => setEditOpen(true)}>
            <Pencil size={13} /> Editar dados e horários
          </Button>
          <Button variant="danger" size="sm" onClick={() => setDeleteOpen(true)}>
            <Trash2 size={13} /> Remover
          </Button>
        </div>
        <p className="mt-3 text-[10.5px] leading-relaxed text-muted/70">
          O VYORA não aumenta carga, volume ou complexidade por conta própria. Ajustes são decisão sua e do seu
          profissional.
        </p>
      </Card>

      {/* Modals */}
      <SessionEditor
        open={editOpen}
        onClose={() => setEditOpen(false)}
        session={session}
        onSaved={() => {
          setEditOpen(false);
          toast("Sessão atualizada.");
        }}
      />

      <AddExerciseModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        catalog={catalog}
        trainingExercises={allExercises}
        safety={safety}
        onPickTraining={(exerciseId) => void addExerciseToSession(exerciseId)}
        onPickCatalog={async (exercise) => {
          const access = libraryAccess(exercise, safety);
          if (access.level === "restricted") {
            toast(access.reason ?? "Exercício restrito no seu estado atual.", "error");
            return;
          }
          const exerciseId = await ensureExerciseFromLibrary(exercise);
          await addExerciseToSession(exerciseId);
        }}
      />

      <FinishModal
        open={finishOpen}
        onClose={() => setFinishOpen(false)}
        startedAt={finishStart}
        endedAt={finishEnd}
        onStartedAt={setFinishStart}
        onEndedAt={setFinishEnd}
        rpe={finishRpe}
        onRpe={setFinishRpe}
        notes={finishNotes}
        onNotes={setFinishNotes}
        onFinish={() => void finish()}
      />

      <SetEditor log={editingLog} onClose={() => setEditingLog(null)} />

      <Modal
        open={removeTarget !== null}
        onClose={() => setRemoveTarget(null)}
        title="Remover exercício da sessão?"
        description="As séries registradas desse exercício nesta sessão também serão apagadas."
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setRemoveTarget(null)}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={() => void confirmRemoveExercise()}>
            Remover
          </Button>
        </div>
      </Modal>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Remover sessão?"
        description="As séries registradas nessa sessão também serão apagadas."
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleteOpen(false)}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={() => void remove()}>
            Remover definitivamente
          </Button>
        </div>
      </Modal>
    </div>
  );
}

/* --------------------------------------------------------------------- Session Editor Modal */

function SessionEditor({
  open,
  onClose,
  session,
  onSaved,
}: {
  open: boolean;
  onClose: () => void;
  session: Session;
  onSaved: () => void;
}) {
  const toast = useToast();
  const [title, setTitle] = useState(session.title);
  const [date, setDate] = useState(session.date);
  const [status, setStatus] = useState<Session["status"]>(session.status);
  const [startedAt, setStartedAt] = useState(toDateTimeLocal(session.startedAt));
  const [endedAt, setEndedAt] = useState(toDateTimeLocal(session.endedAt));
  const [duration, setDuration] = useState(session.durationMin != null ? String(session.durationMin) : "");
  const [notes, setNotes] = useState(session.notes ?? "");

  useEffect(() => {
    if (!open) return;
    setTitle(session.title);
    setDate(session.date);
    setStatus(session.status);
    setStartedAt(toDateTimeLocal(session.startedAt));
    setEndedAt(toDateTimeLocal(session.endedAt));
    setDuration(session.durationMin != null ? String(session.durationMin) : "");
    setNotes(session.notes ?? "");
  }, [open, session]);

  const save = async () => {
    if (title.trim().length < 2) {
      toast("Dê um nome à sessão.", "error");
      return;
    }
    if (!date) {
      toast("Informe a data.", "error");
      return;
    }
    const startIso = fromDateTimeLocal(startedAt);
    const endIso = fromDateTimeLocal(endedAt);
    if (startIso && endIso && new Date(endIso).getTime() < new Date(startIso).getTime()) {
      toast("O fim não pode ser antes do início.", "error");
      return;
    }
    const manualDuration = duration === "" ? undefined : Number(duration);
    if (manualDuration != null && (!Number.isFinite(manualDuration) || manualDuration < 0 || manualDuration > 600)) {
      toast("Duração inválida (0 a 600 min).", "error");
      return;
    }
    const computed = minutesBetween(startIso, endIso);
    await db.sessions.update(session.id ?? 0, {
      title: title.trim(),
      date,
      status,
      startedAt: startIso,
      endedAt: status === "in_progress" ? undefined : endIso,
      durationMin: computed ?? manualDuration,
      notes: notes.trim() || undefined,
      completedAt: status === "completed" ? session.completedAt ?? nowISO() : undefined,
    });
    onSaved();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Editar sessão"
      description="Serve para treinos planejados ou para corrigir um treino que já aconteceu."
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={() => void save()}>Salvar alterações</Button>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Título" htmlFor="edit-title">
            <Input id="edit-title" value={title} onChange={(event) => setTitle(event.target.value)} />
          </Field>
          <Field label="Data" htmlFor="edit-date">
            <Input id="edit-date" type="date" value={date} onChange={(event) => setDate(event.target.value)} />
          </Field>
          <Field label="Status" htmlFor="edit-status">
            <Select
              id="edit-status"
              value={status}
              onChange={(event) => setStatus(event.target.value as Session["status"])}
            >
              <option value="planned">Planejada</option>
              <option value="in_progress">Em andamento</option>
              <option value="completed">Concluída</option>
            </Select>
          </Field>
          <Field label="Duração manual (min)" htmlFor="edit-duration" hint="Usada quando início e fim não estão preenchidos.">
            <Input
              id="edit-duration"
              inputMode="numeric"
              value={duration}
              onChange={(event) => setDuration(event.target.value.replace(/\D/g, "").slice(0, 3))}
            />
          </Field>
          <Field label="Início" htmlFor="edit-start">
            <Input
              id="edit-start"
              type="datetime-local"
              value={startedAt}
              onChange={(event) => setStartedAt(event.target.value)}
            />
          </Field>
          <Field label="Fim" htmlFor="edit-end">
            <Input
              id="edit-end"
              type="datetime-local"
              value={endedAt}
              onChange={(event) => setEndedAt(event.target.value)}
            />
          </Field>
        </div>
        <Field label="Observações" htmlFor="edit-notes">
          <Textarea id="edit-notes" value={notes} onChange={(event) => setNotes(event.target.value)} />
        </Field>
        <p className="text-[10.5px] leading-relaxed text-muted/70">
          Quando início e fim estão preenchidos, a duração é recalculada automaticamente e o valor manual é
          ignorado.
        </p>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------ Finish Modal */

function FinishModal({
  open,
  onClose,
  startedAt,
  endedAt,
  onStartedAt,
  onEndedAt,
  rpe,
  onRpe,
  notes,
  onNotes,
  onFinish,
}: {
  open: boolean;
  onClose: () => void;
  startedAt: string;
  endedAt: string;
  onStartedAt: (value: string) => void;
  onEndedAt: (value: string) => void;
  rpe: string;
  onRpe: (value: string) => void;
  notes: string;
  onNotes: (value: string) => void;
  onFinish: () => void;
}) {
  const endIso = fromDateTimeLocal(endedAt);
  const startIso = fromDateTimeLocal(startedAt);
  const computed = minutesBetween(startIso, endIso);
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Concluir sessão"
      description="Confirme início e fim e registre como foi."
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={onFinish}>
            <Check size={14} /> Concluir
          </Button>
        </div>
      }
    >
      <div className="space-y-3">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Início" htmlFor="finish-start" hint="Preencha se o cronômetro não foi iniciado.">
            <Input
              id="finish-start"
              type="datetime-local"
              value={startedAt}
              onChange={(event) => onStartedAt(event.target.value)}
            />
          </Field>
          <Field label="Fim" htmlFor="finish-end">
            <Input
              id="finish-end"
              type="datetime-local"
              value={endedAt}
              onChange={(event) => onEndedAt(event.target.value)}
            />
          </Field>
          <Field label="Esforço percebido (1–10)" htmlFor="finish-rpe">
            <Select id="finish-rpe" value={rpe} onChange={(event) => onRpe(event.target.value)}>
              <option value="">Selecionar</option>
              {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                <option key={n} value={n}>
                  {n} {n <= 3 ? "· leve" : n <= 6 ? "· moderado" : n <= 8 ? "· forte" : "· máximo"}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <p className="rounded-xl border border-line/70 bg-white/[0.02] px-3.5 py-2.5 text-[11px] text-muted">
          Início {startedAt ? startedAt.slice(11, 16) : "—"} · Fim {endedAt ? endedAt.slice(11, 16) : "—"} · Duração calculada:{" "}
          <span className="text-ink">{computed != null ? durationLabel(computed) : "—"}</span>
        </p>
        <Field label="Observações da sessão (opcional)" htmlFor="finish-notes">
          <Textarea
            id="finish-notes"
            value={notes}
            onChange={(event) => onNotes(event.target.value)}
            placeholder="Como o corpo respondeu? Alguma dor ou limitação?"
          />
        </Field>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------- Add Exercise Modal */

function AddExerciseModal({
  open,
  onClose,
  catalog,
  trainingExercises,
  safety,
  onPickTraining,
  onPickCatalog,
}: {
  open: boolean;
  onClose: () => void;
  catalog: LibraryExercise[];
  trainingExercises: Exercise[];
  safety: ReturnType<typeof useSafety>;
  onPickTraining: (id: number) => void;
  onPickCatalog: (exercise: LibraryExercise) => Promise<void>;
}) {
  const [tab, setTab] = useState<"catalogo" | "treino">("catalogo");
  const [query, setQuery] = useState("");

  useEffect(() => {
    if (open) setQuery("");
  }, [open]);

  const q = query.trim().toLowerCase();
  const catalogFiltered = catalog.filter(
    (exercise) =>
      !q ||
      exercise.namePt.toLowerCase().includes(q) ||
      exercise.nameEn.toLowerCase().includes(q) ||
      exercise.id.toLowerCase().includes(q),
  );
  const trainingFiltered = trainingExercises.filter(
    (exercise) => !q || exercise.name.toLowerCase().includes(q),
  );

  return (
    <Modal open={open} onClose={onClose} title="Adicionar exercício" size="lg">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Chip selected={tab === "catalogo"} onClick={() => setTab("catalogo")}>
            Catálogo ({catalog.length})
          </Chip>
          <Chip selected={tab === "treino"} onClick={() => setTab("treino")}>
            Sua biblioteca ({trainingExercises.length})
          </Chip>
        </div>
        <div className="relative">
          <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar por nome, ID ou sinônimo"
            className="pl-9"
            aria-label="Buscar exercício para adicionar"
          />
        </div>

        {tab === "catalogo" ? (
          <div className="grid max-h-[380px] gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
            {catalogFiltered.length === 0 ? (
              <p className="col-span-full py-6 text-center text-xs text-muted">Nada encontrado.</p>
            ) : (
              catalogFiltered.map((exercise) => {
                const access = libraryAccess(exercise, safety);
                const locked = access.level === "restricted";
                return (
                  <button
                    key={exercise.id}
                    type="button"
                    disabled={locked}
                    onClick={() => void onPickCatalog(exercise)}
                    className="rounded-xl border border-line bg-white/[0.02] px-3 py-2.5 text-left transition enabled:hover:border-primary/40 enabled:hover:bg-white/[0.04] disabled:opacity-55"
                  >
                    <span className="flex items-start justify-between gap-2">
                      <span className="min-w-0">
                        <span className="block truncate text-[12px] text-ink">{exercise.namePt}</span>
                        <span className="block text-[10px] text-muted">
                          {EQUIPMENT_LABELS[exercise.equipmentCategory]} ·{" "}
                          {exercise.primaryMuscles.map((muscle) => MUSCLE_LABELS[muscle]).join(", ")}
                        </span>
                      </span>
                      {locked ? (
                        <Lock size={12} className="mt-0.5 shrink-0 text-muted" />
                      ) : (
                        <Plus size={12} className="mt-0.5 shrink-0 text-primary-soft" />
                      )}
                    </span>
                    {locked && (
                      <span className="mt-1 block text-[9.5px] leading-relaxed text-amber-200/80">
                        Exige liberação profissional
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>
        ) : (
          <div className="grid max-h-[380px] gap-1.5 overflow-y-auto pr-1 sm:grid-cols-2">
            {trainingFiltered.length === 0 ? (
              <p className="col-span-full py-6 text-center text-xs text-muted">Nada encontrado.</p>
            ) : (
              trainingFiltered.map((exercise) => {
                const access = exerciseAccess(exercise, safety);
                return (
                  <button
                    key={exercise.id}
                    type="button"
                    disabled={access.level === "restricted"}
                    onClick={() => exercise.id != null && onPickTraining(exercise.id)}
                    className="rounded-xl border border-line bg-white/[0.02] px-3 py-2.5 text-left transition enabled:hover:border-primary/40 enabled:hover:bg-white/[0.04] disabled:opacity-55"
                  >
                    <span className="block truncate text-[12px] text-ink">{exercise.name}</span>
                    <span className="block text-[10px] text-muted">{CATEGORY_LABELS[exercise.category]}</span>
                    <span className="mt-1 block text-[9.5px] text-muted/70">
                      {access.level === "recommended"
                        ? "Recomendado"
                        : access.level === "caution"
                          ? "Atenção"
                          : "Restrito no seu estado atual"}
                    </span>
                  </button>
                );
              })
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}

/* -------------------------------------------------------------------- Set Editor Modal */

function SetEditor({ log, onClose }: { log: SetLog | null; onClose: () => void }) {
  const toast = useToast();
  const [reps, setReps] = useState("");
  const [load, setLoad] = useState("");
  const [rest, setRest] = useState("");
  const [rpe, setRpe] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    if (!log) return;
    setReps(String(log.reps));
    setLoad(String(log.loadKg));
    setRest(String(log.restSec));
    setRpe(String(log.rpe));
    setNotes(log.notes ?? "");
  }, [log]);

  const save = async () => {
    if (!log?.id) return;
    const repsValue = Number(reps);
    const loadValue = Number(load || 0);
    const restValue = Number(rest || 0);
    const rpeValue = Number(rpe);
    if (!Number.isInteger(repsValue) || repsValue < 1 || repsValue > 200) {
      toast("Repetições entre 1 e 200.", "error");
      return;
    }
    if (!Number.isFinite(loadValue) || loadValue < 0 || loadValue > 500) {
      toast("Carga entre 0 e 500 kg.", "error");
      return;
    }
    if (!Number.isFinite(restValue) || restValue < 0 || restValue > 900) {
      toast("Descanso entre 0 e 900 segundos.", "error");
      return;
    }
    if (!Number.isFinite(rpeValue) || rpeValue < 1 || rpeValue > 10) {
      toast("Esforço percebido entre 1 e 10.", "error");
      return;
    }
    await db.setLogs.update(log.id, {
      reps: repsValue,
      loadKg: loadValue,
      restSec: restValue,
      rpe: rpeValue,
      notes: notes.trim() || undefined,
    });
    toast("Série atualizada.");
    onClose();
  };

  return (
    <Modal
      open={log !== null}
      onClose={onClose}
      title={`Editar série ${log?.setIndex ?? ""}`}
      description={log?.exerciseName}
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={() => void save()}>Salvar</Button>
        </div>
      }
    >
      <div className="grid grid-cols-2 gap-3">
        <Field label="Reps" htmlFor="set-reps">
          <Input id="set-reps" inputMode="numeric" value={reps} onChange={(event) => setReps(event.target.value.replace(/\D/g, "").slice(0, 3))} />
        </Field>
        <Field label="Carga (kg)" htmlFor="set-load">
          <Input
            id="set-load"
            inputMode="decimal"
            value={load}
            onChange={(event) => setLoad(event.target.value.replace(/[^\d.,]/g, "").replace(",", "."))}
          />
        </Field>
        <Field label="Descanso (s)" htmlFor="set-rest">
          <Input id="set-rest" inputMode="numeric" value={rest} onChange={(event) => setRest(event.target.value.replace(/\D/g, "").slice(0, 3))} />
        </Field>
        <Field label="RPE (1–10)" htmlFor="set-rpe">
          <Input id="set-rpe" inputMode="numeric" value={rpe} onChange={(event) => setRpe(event.target.value.replace(/\D/g, "").slice(0, 2))} />
        </Field>
        <div className="col-span-2">
          <Field label="Observação (opcional)" htmlFor="set-notes">
            <Input id="set-notes" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Dor, técnica, ajuste…" />
          </Field>
        </div>
      </div>
    </Modal>
  );
}

/* ------------------------------------------------------------------- Exercise Block (Hevy Style) */

function ExerciseBlock({
  exercise,
  position,
  total,
  logs,
  onMove,
  onRemove,
  onEditLog,
  activeExerciseId,
  setActiveExerciseId,
  restTimers,
  startRestTimer,
  stopRestTimer,
  formatRest,
  onAddSet,
}: {
  exercise: Exercise;
  position: number;
  total: number;
  logs: SetLog[];
  onMove: (delta: number) => void;
  onRemove: () => void;
  onEditLog: (log: SetLog) => void;
  activeExerciseId: number | null;
  setActiveExerciseId: (id: number | null) => void;
  restTimers: Record<number, number>;
  startRestTimer: (setLogId: number) => void;
  stopRestTimer: (setLogId: number) => void;
  formatRest: (seconds: number) => string;
  onAddSet: (exerciseId: number, setData: {reps: number; load: number; rest: number; rpe: number; notes: string}) => void;
}) {
  const toast = useToast();
  const safety = useSafety();
  const access = exerciseAccess(exercise, safety);
  const [open, setOpen] = useState(false);
  const [reps, setReps] = useState("10");
  const [load, setLoad] = useState("0");
  const [rest, setRest] = useState("60");
  const [rpe, setRpe] = useState("6");
  const [notes, setNotes] = useState("");

  const addSet = async () => {
    const repsValue = Number(reps);
    const loadValue = Number(load || 0);
    const restValue = Number(rest || 0);
    const rpeValue = Number(rpe);
    if (!Number.isInteger(repsValue) || repsValue < 1 || repsValue > 200) {
      toast("Repetições entre 1 e 200.", "error");
      return;
    }
    if (Number.isNaN(loadValue) || loadValue < 0 || loadValue > 500) {
      toast("Carga entre 0 e 500 kg.", "error");
      return;
    }
    if (Number.isNaN(restValue) || restValue < 0 || restValue > 900) {
      toast("Descanso entre 0 e 900 segundos.", "error");
      return;
    }
    if (!Number.isFinite(rpeValue) || rpeValue < 1 || rpeValue > 10) {
      toast("Esforço percebido entre 1 e 10.", "error");
      return;
    }
    await onAddSet(exercise.id ?? 0, {
      reps: repsValue,
      load: loadValue,
      rest: restValue,
      rpe: rpeValue,
      notes: notes.trim(),
    });
    setNotes("");
    setOpen(false);
  };

  return (
    <Card className="overflow-hidden">
      {/* Exercise Header */}
      <div
        className={cn(
          "flex items-start gap-3 px-4 py-3.5 cursor-pointer transition-colors",
          activeExerciseId === exercise.id && "bg-primary/[0.03]"
        )}
        onClick={() => setActiveExerciseId(activeExerciseId === exercise.id ? null : exercise.id ?? null)}
      >
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-[11px] font-semibold text-primary-soft tnum">
          {position}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-medium text-ink">{exercise.name}</p>
          <p className="text-[10.5px] text-muted">
            {CATEGORY_LABELS[exercise.category]} · {logs.length} série(s)
          </p>
        </div>
        <div className="flex items-center gap-1">
          {access.level === "recommended" ? (
            <Badge tone="green">Recomendado</Badge>
          ) : access.level === "caution" ? (
            <Badge tone="amber">Atenção</Badge>
          ) : (
            <Badge tone="neutral">
              <Lock size={9} /> Restrito
            </Badge>
          )}
          <button
            type="button"
            aria-label="Mover para cima"
            disabled={position <= 1}
            onClick={(e) => { e.stopPropagation(); onMove(-1); }}
            className="rounded p-1 text-muted transition hover:text-ink disabled:opacity-30"
          >
            <ArrowUp size={13} />
          </button>
          <button
            type="button"
            aria-label="Mover para baixo"
            disabled={position >= total}
            onClick={(e) => { e.stopPropagation(); onMove(1); }}
            className="rounded p-1 text-muted transition hover:text-ink disabled:opacity-30"
          >
            <ArrowDown size={13} />
          </button>
          <button
            type="button"
            aria-label="Remover exercício da sessão"
            onClick={(e) => { e.stopPropagation(); onRemove(); }}
            className="rounded p-1 text-muted/50 transition hover:text-red-300"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {(access.warning || access.reason) && (
        <div className="mx-4 mb-3 flex items-start gap-2 rounded-lg border border-amber-400/20 bg-amber-400/[0.05] px-3 py-2 text-[10.5px] leading-relaxed text-amber-100/90">
          <AlertTriangle size={12} className="mt-0.5 shrink-0 text-amber-300" />
          {access.warning ?? access.reason}
        </div>
      )}

      {/* Sets Table */}
      <div className="border-t border-line/60">
        {logs.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[11px]">
              <thead className="text-[9.5px] uppercase tracking-wider text-muted/70">
                <tr className="border-b border-line/50">
                  <th className="px-4 py-2 font-medium w-10">#</th>
                  <th className="py-2 font-medium">Reps</th>
                  <th className="py-2 font-medium">Carga (kg)</th>
                  <th className="py-2 font-medium">Descanso</th>
                  <th className="py-2 font-medium">RPE</th>
                  <th className="w-24 py-2 font-medium">Ações</th>
                </tr>
              </thead>
              <tbody className="text-muted">
                {logs.map((log) => {
                  const logId = log.id ?? 0;
                  const restSeconds = restTimers[logId] ?? 0;
                  const isResting = restSeconds > 0;
                  return (
                    <tr key={logId} className="border-b border-line/40 last:border-0">
                      <td className="px-4 py-2 text-ink tnum">{log.setIndex}</td>
                      <td className="py-2 tnum">{log.reps}</td>
                      <td className="py-2 tnum">{log.loadKg} kg</td>
                      <td className="py-2 tnum">
                        {isResting ? (
                          <span className="text-primary-soft font-mono">{formatRest(restSeconds)}</span>
                        ) : (
                          <span>{log.restSec}s</span>
                        )}
                      </td>
                      <td className="py-2 tnum">{log.rpe}</td>
                      <td className="py-2 pr-2">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            aria-label="Editar série"
                            onClick={() => onEditLog(log)}
                            className="rounded p-1 text-muted/50 transition hover:text-primary-soft"
                          >
                            <Pencil size={12} />
                          </button>
                          <button
                            type="button"
                            aria-label="Iniciar/Parar descanso"
                            onClick={() => {
                              if (restTimers[logId]) {
                                stopRestTimer(logId);
                              } else {
                                startRestTimer(logId);
                              }
                            }}
                            className={cn(
                              "rounded p-1 transition",
                              (restTimers[logId] ?? 0) > 0 ? "bg-amber-400/20 text-amber-300" : "text-muted/50 hover:text-primary-soft"
                            )}
                          >
                            {(restTimers[logId] ?? 0) > 0 ? <Square size={12} /> : <Timer size={12} />}
                          </button>
                          <button
                            type="button"
                            aria-label="Remover série"
                            onClick={() => log.id != null && void db.setLogs.delete(log.id)}
                            className="rounded p-1 text-muted/50 transition hover:text-red-300"
                          >
                            <Trash2 size={12} />
                          </button>
                          <button
                            type="button"
                            aria-label="Editar série"
                            onClick={() => onEditLog(log)}
                            className="rounded p-1 text-muted/50 transition hover:text-primary-soft"
                          >
                            <Pencil size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-4 py-3 text-center text-xs text-muted">
            Nenhuma série registrada. Abaixo, adicione a primeira.
          </div>
        )}
      </div>

      {/* Add Set Form */}
      <div className="border-t border-line/60 px-4 py-2.5">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex w-full items-center justify-between text-[11.5px] font-medium text-primary-soft hover:text-ink"
        >
          <span className="flex items-center gap-1.5">
            <Plus size={13} /> {open ? "Ocultar" : "Registrar série"} #{logs.length + 1}
          </span>
          {open ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
        </button>

        {open && (
          <div className="mt-3 grid grid-cols-2 gap-2.5 pb-1 sm:grid-cols-4">
            <Field label="Reps" htmlFor={`reps-${exercise.id}`}>
              <Input
                id={`reps-${exercise.id}`}
                inputMode="numeric"
                value={reps}
                onChange={(event) => setReps(event.target.value.replace(/\D/g, "").slice(0, 3))}
              />
            </Field>
            <Field label="Carga (kg)" htmlFor={`load-${exercise.id}`}>
              <Input
                id={`load-${exercise.id}`}
                inputMode="decimal"
                value={load}
                onChange={(event) => setLoad(event.target.value.replace(/[^\d.,]/g, "").replace(",", "."))}
              />
            </Field>
            <Field label="Descanso (s)" htmlFor={`rest-${exercise.id}`}>
              <Input
                id={`rest-${exercise.id}`}
                inputMode="numeric"
                value={rest}
                onChange={(event) => setRest(event.target.value.replace(/\D/g, "").slice(0, 3))}
              />
            </Field>
            <Field label="RPE (1–10)" htmlFor={`rpe-${exercise.id}`}>
              <Input
                id={`rpe-${exercise.id}`}
                inputMode="numeric"
                value={rpe}
                onChange={(event) => setRpe(event.target.value.replace(/\D/g, "").slice(0, 2))}
              />
            </Field>
            <div className="col-span-2 sm:col-span-4">
              <Field label="Observação da série (opcional)" htmlFor={`set-notes-${exercise.id}`}>
                <Input
                  id={`set-notes-${exercise.id}`}
                  value={notes}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Dor, técnica, ajuste…"
                />
              </Field>
            </div>
            <div className="col-span-2 flex items-center justify-between sm:col-span-4">
              <span className="flex items-center gap-1 text-[10px] text-muted">
                <Clock size={11} /> Série {logs.length + 1}
              </span>
              <Button size="sm" onClick={() => void addSet()}>
                Salvar série
              </Button>
            </div>
          </div>
        )}
      </div>
    </Card>
  );
}