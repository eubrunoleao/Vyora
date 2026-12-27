import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLiveQuery } from 'dexie-react-hooks';
import {
  AlertTriangle,
  BookOpen,
  Dumbbell,
  ExternalLink,
  EyeOff,
  Filter,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
} from 'lucide-react';
import { PageHeader } from '../shared/PageHeader';
import { SafetyBanner } from '../shared/SafetyBanner';
import { useSafety } from '../shared/queries';
import { db } from '../../db/db';
import type { CustomExerciseRecord, MovementCategory } from '../../db/types';
import { nowISO } from '../../lib/date';
import { ALL_CATEGORIES, CATEGORY_LABELS } from '../../domain/labels';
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
} from '../../components/ui/primitives';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import type { AccessLevel } from '../../domain/safety';
import {
  CHARACTERISTIC_LABELS,
  EXERCISE_TYPE_LABELS,
  customToLibrary,
  exerciseTypeGroup,
  findExercise,
  hasCharacteristic,
  libraryAccess,
  matchesLibraryFilters,
  LIBRARY_EXERCISES,
  LIBRARY_SOURCES,
  type ExerciseCharacteristic,
  type ExerciseTypeGroup,
} from './data';
import {
  DIFFICULTY_LABELS,
  EQUIPMENT_LABELS,
  MUSCLE_LABELS,
  PATTERN_LABELS,
  type Difficulty,
  type EquipmentCategoryKey,
  type LibraryExercise,
  type MuscleKey,
  type MuscleRegion,
  type PatternKey,
} from './library.types';

type FilterValue<T extends string> = T | 'all';

const REGIONS: MuscleRegion[] = [
  'Peito',
  'Costas',
  'Ombros',
  'Braços',
  'Core',
  'Quadril e pernas',
  'Panturrilhas',
];

const DIFFICULTY_TONE = {
  iniciante: 'green',
  intermediario: 'purple',
  avancado: 'amber',
} as const;

const ACCESS_LABELS: Record<AccessLevel, string> = {
  recommended: 'Recomendado',
  caution: 'Atenção',
  restricted: 'Restrito',
};

function AccessBadge({ exercise }: { exercise: LibraryExercise }) {
  const safety = useSafety();
  const access = libraryAccess(exercise, safety);
  if (access.level === 'recommended') {
    return (
      <Badge tone="green">
        <ShieldCheck size={10} /> Recomendado
      </Badge>
    );
  }
  if (access.level === 'caution') {
    return (
      <Badge tone="amber">
        <AlertTriangle size={10} /> Baixo risco, com cautela
      </Badge>
    );
  }
  return (
    <Badge tone="red">
      <Lock size={10} /> Exige liberação
    </Badge>
  );
}

function MuscleChips({ title, muscles }: { title: string; muscles: LibraryExercise['primaryMuscles'] }) {
  if (muscles.length === 0) return null;
  return (
    <div>
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">{title}</p>
      <div className="mt-1 flex flex-wrap gap-1.5">
        {muscles.map((muscle) => (
          <Badge key={muscle} tone="neutral">
            {MUSCLE_LABELS[muscle]}
          </Badge>
        ))}
      </div>
    </div>
  );
}

function DetailBlock({ title, text }: { title: string; text?: string }) {
  if (!text) return null;
  return (
    <div>
      <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">{title}</p>
      <p className="mt-1 text-[12.5px] leading-relaxed text-ink/90">{text}</p>
    </div>
  );
}

function ExerciseDetail({
  exercise,
  onSelect,
  custom,
  inTraining,
  onEdit,
  onDelete,
  onAddToTraining,
  onToggleFavorite,
  onToggleHidden,
  onRestoreDefault,
}: {
  exercise: LibraryExercise;
  onSelect: (id: string) => void;
  custom: boolean;
  inTraining: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  onAddToTraining: () => void;
  onToggleFavorite?: () => void;
  onToggleHidden?: () => void;
  onRestoreDefault?: () => void;
}) {
  const safety = useSafety();
  const access = libraryAccess(exercise, safety);
  const sources = exercise.sourceIds.flatMap((id) => {
    const source = LIBRARY_SOURCES[id];
    return source ? [source] : [];
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone="purple">{exercise.id}</Badge>
        <Badge tone="neutral">{EQUIPMENT_LABELS[exercise.equipmentCategory]}</Badge>
        <Badge tone={DIFFICULTY_TONE[exercise.difficulty]}>{DIFFICULTY_LABELS[exercise.difficulty]}</Badge>
        <Badge tone={exercise.detailLevel === 'documentado' ? 'blue' : 'neutral'}>
          {exercise.detailLevel === 'documentado' ? 'Documentação técnica' : 'Catalogado'}
        </Badge>
        {exercise.unilateral && <Badge tone="neutral">Unilateral</Badge>}
        {exercise.compound ? <Badge tone="neutral">Composto</Badge> : <Badge tone="neutral">Isolado</Badge>}
        {custom && <Badge tone="blue">Criado por você</Badge>}
        <AccessBadge exercise={exercise} />
      </div>

      <p className="text-[13px] leading-relaxed text-ink/90">{exercise.summary}</p>

      {(access.warning || access.reason) && (
        <div className="flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-3 text-[11.5px] leading-relaxed text-amber-100/90">
          <AlertTriangle size={14} className="mt-0.5 shrink-0" />
          <span>{access.warning ?? access.reason}</span>
        </div>
      )}

      <div className="grid gap-3 rounded-xl border border-line/60 bg-white/[0.015] p-3 sm:grid-cols-2">
        <MuscleChips title="Músculo principal" muscles={exercise.primaryMuscles} />
        <MuscleChips title="Músculos secundários" muscles={exercise.secondaryMuscles} />
        <MuscleChips title="Estabilizadores" muscles={exercise.stabilizers} />
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">Padrão de movimento</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {exercise.patterns.map((pattern) => (
              <Badge key={pattern} tone="blue">
                {PATTERN_LABELS[pattern]}
              </Badge>
            ))}
          </div>
        </div>
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        <DetailBlock title="Equipamento" text={exercise.equipment.join(' · ')} />
        <DetailBlock title="Posição corporal" text={exercise.bodyPosition} />
        <DetailBlock title="Pegada" text={exercise.grip} />
        <DetailBlock title="Nome internacional" text={exercise.nameEn} />
        {exercise.aliases.length > 0 && <DetailBlock title="Sinônimos" text={exercise.aliases.join(' · ')} />}
      </div>

      {exercise.detailLevel === 'documentado' && (
        <div className="space-y-3">
          <DetailBlock title="Posição inicial" text={exercise.startPosition} />
          <DetailBlock title="Movimento" text={exercise.execution} />
          <div className="grid gap-3 sm:grid-cols-2">
            <DetailBlock title="Fase concêntrica" text={exercise.concentric} />
            <DetailBlock title="Fase excêntrica" text={exercise.eccentric} />
          </div>
        </div>
      )}

      {exercise.cautions.length > 0 && (
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">Cuidados técnicos</p>
          <ul className="mt-1.5 space-y-1.5">
            {exercise.cautions.map((caution) => (
              <li key={caution} className="flex items-start gap-2 text-[12px] leading-relaxed text-amber-100/90">
                <AlertTriangle size={12} className="mt-0.5 shrink-0 text-amber-300" />
                {caution}
              </li>
            ))}
          </ul>
        </div>
      )}

      {exercise.commonErrors.length > 0 && (
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">Erros comuns</p>
          <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[12px] leading-relaxed text-muted">
            {exercise.commonErrors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      )}

      {exercise.variations.length > 0 && (
        <div>
          <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">Variações na biblioteca</p>
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {exercise.variations.map((id) => {
              const variation = findExercise(id);
              if (!variation) return null;
              return (
                <Chip key={id} onClick={() => onSelect(id)}>
                  {variation.namePt}
                </Chip>
              );
            })}
          </div>
        </div>
      )}

      <div>
        <p className="text-[10.5px] font-semibold uppercase tracking-[0.1em] text-muted">Fontes</p>
        {sources.length === 0 ? (
          <p className="mt-1 text-[11.5px] leading-relaxed text-muted">
            Criado por você. Sem fonte externa registrada - trate como anotação pessoal, não como registro
            verificado.
          </p>
        ) : (
          <ul className="mt-1.5 space-y-1">
            {sources.map((source) => (
              <li key={source.url}>
                <a
                  href={source.url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-[11.5px] text-primary-soft underline decoration-line underline-offset-2 hover:text-ink"
                >
                  {source.label}
                  <ExternalLink size={10} />
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2 border-t border-line/70 pt-3">
        <Button
          size="sm"
          variant={inTraining ? "secondary" : "primary"}
          disabled={inTraining || access.level === "restricted"}
          onClick={onAddToTraining}
        >
          {inTraining ? (
            <>
              <ShieldCheck size={13} /> Já está na biblioteca de treino
            </>
          ) : (
            <>
              <Plus size={13} /> Adicionar à biblioteca de treino
            </>
          )}
        </Button>
        {custom && onEdit && (
          <Button size="sm" variant="ghost" onClick={onEdit}>
            <Pencil size={13} /> Editar
          </Button>
        )}
        {custom && onDelete && (
          <Button size="sm" variant="danger" onClick={onDelete}>
            <Trash2 size={13} /> Excluir
          </Button>
        )}
        {custom && (
          <>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                if (onToggleFavorite) onToggleFavorite();
              }}
            >
              <Star size={13} /> {exercise.favorite ? 'Remover dos favoritos' : 'Favoritar'}
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                if (onToggleHidden) onToggleHidden();
              }}
            >
              <EyeOff size={13} /> {exercise.hidden ? 'Mostrar na biblioteca' : 'Ocultar da biblioteca'}
            </Button>
            {exercise.id.startsWith('USR-') && (
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  if (onRestoreDefault) onRestoreDefault();
                }}
              >
                <RotateCcw size={13} /> Restaurar padrão
              </Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

export function ExerciseLibrary() {
  const safety = useSafety();
  const toast = useToast();
  const [query, setQuery] = useState('');
  const [equipment, setEquipment] = useState<FilterValue<EquipmentCategoryKey>>('all');
  const [region, setRegion] = useState<FilterValue<MuscleRegion>>('all');
  const [pattern, setPattern] = useState<FilterValue<PatternKey>>('all');
  const [difficulty, setDifficulty] = useState<FilterValue<Difficulty>>('all');
  const [type, setType] = useState<FilterValue<ExerciseTypeGroup>>('all');
  const [characteristic, setCharacteristic] = useState<FilterValue<ExerciseCharacteristic>>('all');
  const [access, setAccess] = useState<FilterValue<AccessLevel>>('all');
  const [favorite, setFavorite] = useState<'all' | boolean>('all');
  const [hidden, setHidden] = useState<'all' | boolean>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [editRecord, setEditRecord] = useState<CustomExerciseRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CustomExerciseRecord | null>(null);

  const customRecords = useLiveQuery(() => db.customExercises.orderBy('createdAt').reverse().toArray(), [], []);
  const trainingExercises = useLiveQuery(() => db.exercises.toArray(), [], []);

  const merged = useMemo<LibraryExercise[]>(
    () => [...LIBRARY_EXERCISES, ...customRecords.map(customToLibrary)],
    [customRecords],
  );

  const selected = selectedId ? merged.find((exercise) => exercise.id === selectedId) ?? null : null;
  const selectedRecord =
    selected && selected.id.startsWith('USR-')
      ? customRecords.find((record) => `USR-${record.id}` === selected.id)
      : undefined;
  const selectedInTraining = selected
    ? trainingExercises.some((exercise) => exercise.name.toLowerCase() === selected.namePt.toLowerCase())
    : false;

  const addToTraining = async (exercise: LibraryExercise) => {
    const access = libraryAccess(exercise, safety);
    if (access.level === 'restricted') {
      toast(access.reason ?? 'Exercício restrito no seu estado atual.', 'error');
      return;
    }
    const existing = trainingExercises.find(
      (candidate) => candidate.name.toLowerCase() === exercise.namePt.toLowerCase(),
    );
    if (existing) {
      toast('Já está na sua biblioteca de treino.', 'info');
      return;
    }
    await db.exercises.add({
      name: exercise.namePt,
      category: exercise.movementCategory,
      capacity: exercise.patterns.map((item) => PATTERN_LABELS[item]).join(' · ') || 'Força',
      description: exercise.summary,
      technique: exercise.execution ?? exercise.summary,
      equipment: exercise.equipment,
      restrictions: exercise.cautions.join(' ') || 'Interrompa em caso de dor no joelho, inchaço, instabilidade ou travamento.',
      source: 'library',
      authorized: true,
      createdAt: nowISO(),
    });
    toast('Adicionado à biblioteca de treino.');
  };

  const deleteCustom = async () => {
    if (!deleteTarget?.id) return;
    await db.customExercises.delete(deleteTarget.id);
    setDeleteTarget(null);
    setSelectedId(null);
    toast('Exercício criado por você foi removido.', 'info');
  };

  const equipmentOptions = useMemo(() => {
    const map = new Map<string, number>();
    for (const exercise of merged) {
      map.set(exercise.equipmentCategory, (map.get(exercise.equipmentCategory) ?? 0) + 1);
    }
    return [...map.entries()]
      .map(([key, total]) => ({ key, total }))
      .sort((a, b) => b.total - a.total);
  }, [merged]);

  const patternOptions = useMemo(() => {
    const present = new Set<PatternKey>();
    for (const exercise of merged) for (const p of exercise.patterns) present.add(p);
    return [...present];
  }, [merged]);

  const accessByExercise = useMemo(() => {
    const map = new Map<string, AccessLevel>();
    for (const exercise of merged) map.set(exercise.id, libraryAccess(exercise, safety).level);
    return map;
  }, [merged, safety]);

  const typeOptions = useMemo(() => {
    const map = new Map<ExerciseTypeGroup, number>();
    for (const exercise of merged) {
      const group = exerciseTypeGroup(exercise);
      map.set(group, (map.get(group) ?? 0) + 1);
    }
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [merged]);

  const characteristicOptions = useMemo(() => {
    return (Object.keys(CHARACTERISTIC_LABELS) as ExerciseCharacteristic[]).map((key) => ({
      key,
      total: merged.filter((exercise) => hasCharacteristic(exercise, key)).length,
    }));
  }, [merged]);

  const accessOptions = useMemo(() => {
    const levels: AccessLevel[] = ['recommended', 'caution', 'restricted'];
    return levels.map((level) => ({
      key: level,
      total: merged.filter((exercise) => accessByExercise.get(exercise.id) === level).length,
    }));
  }, [merged, accessByExercise]);

  const filtered = useMemo(
    () =>
      merged.filter((exercise) =>
        matchesLibraryFilters(
          exercise,
          { query, equipment, region, pattern, difficulty, type, characteristic, access, favorite, hidden },
          accessByExercise.get(exercise.id) ?? 'recommended',
        ),
      ),
    [merged, query, equipment, region, pattern, difficulty, type, characteristic, access, favorite, hidden, accessByExercise],
  );

  const hasFilters =
    query !== '' ||
    equipment !== 'all' ||
    region !== 'all' ||
    pattern !== 'all' ||
    difficulty !== 'all' ||
    type !== 'all' ||
    characteristic !== 'all' ||
    access !== 'all' ||
    favorite !== 'all' ||
    hidden !== 'all';

  function clearFilters() {
    setQuery('');
    setEquipment('all');
    setRegion('all');
    setPattern('all');
    setDifficulty('all');
    setType('all');
    setCharacteristic('all');
    setAccess('all');
    setFavorite('all');
    setHidden('all');
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <PageHeader
        eyebrow="Base de conhecimento"
        title="Biblioteca de exercícios"
        subtitle="Catálogo técnico de exercícios de academia, pesquisa e referência. Não é prescrição."
        action={
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              onClick={() => {
                setEditRecord(null);
                setCreateOpen(true);
              }}
            >
              <Plus size={14} /> Criar exercício
            </Button>
            <Link to="/recovery" className="hidden sm:inline-flex">
              <Badge tone="purple">Recovery Center</Badge>
            </Link>
          </div>
        }
      />

      <SafetyBanner snapshot={safety} />

      <Card className="p-4">
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div className="rounded-xl border border-line/60 bg-white/[0.015] p-3">
            <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted">Exercícios</p>
            <p className="mt-1.5 text-lg font-semibold leading-none text-ink tnum">{merged.length}</p>
          </div>
          <div className="rounded-xl border border-line/60 bg-white/[0.015] p-3">
            <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted">Documentados</p>
            <p className="mt-1.5 text-lg font-semibold leading-none text-ink tnum">
              {merged.filter((exercise) => exercise.detailLevel === 'documentado').length}
            </p>
          </div>
          <div className="rounded-xl border border-line/60 bg-white/[0.015] p-3">
            <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted">Categorias de equipamento</p>
            <p className="mt-1.5 text-lg font-semibold leading-none text-ink tnum">
              {new Set(merged.map((exercise) => exercise.equipmentCategory)).size}
            </p>
          </div>
          <div className="rounded-xl border border-line/60 bg-white/[0.015] p-3">
            <p className="text-[10px] font-medium uppercase tracking-[0.08em] text-muted">Criados por você</p>
            <p className="mt-1.5 text-lg font-semibold leading-none text-ink tnum">{customRecords.length}</p>
          </div>
        </div>
        <p className="mt-3 flex items-start gap-2 text-[11px] leading-relaxed text-muted/85">
          <BookOpen size={13} className="mt-0.5 shrink-0" />
          Cada registro tem identificador único, nomes em português e inglês, sinônimos, músculos, padrão de
          movimento e fonte. Equipamento não é exercício: a mesma máquina pode habilitar vários movimentos
          distintos.
        </p>
      </Card>

      <Card className="p-4">
        <div className="grid gap-3 md:grid-cols-[1.4fr_1fr_1fr]">
          <div className="relative">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Buscar por nome, sinônimo ou ID…"
              className="pl-9"
              aria-label="Buscar exercício"
            />
          </div>
          <Select value={equipment} onChange={(event) => setEquipment(event.target.value as FilterValue<EquipmentCategoryKey>)} aria-label="Equipamento">
            <option value="all">Equipamento: todos</option>
            {equipmentOptions.map((option) => (
              <option key={option.key} value={option.key}>
                {EQUIPMENT_LABELS[option.key as EquipmentCategoryKey]} ({option.total})
              </option>
            ))}
          </Select>
          <Select value={region} onChange={(event) => setRegion(event.target.value as FilterValue<MuscleRegion>)} aria-label="Região muscular">
            <option value="all">Região: todas</option>
            {REGIONS.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </Select>
          <Select value={pattern} onChange={(event) => setPattern(event.target.value as FilterValue<PatternKey>)} aria-label="Padrão de movimento">
            <option value="all">Padrão: todos</option>
            {patternOptions.map((item) => (
              <option key={item} value={item}>
                {PATTERN_LABELS[item]}
              </option>
            ))}
          </Select>
          <Select value={difficulty} onChange={(event) => setDifficulty(event.target.value as FilterValue<Difficulty>)} aria-label="Dificuldade">
            <option value="all">Dificuldade: todas</option>
            {(Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((item) => (
              <option key={item} value={item}>
                {DIFFICULTY_LABELS[item]}
              </option>
            ))}
          </Select>
          <Select value={type} onChange={(event) => setType(event.target.value as FilterValue<ExerciseTypeGroup>)} aria-label="Tipo de exercício">
            <option value="all">Tipo: todos</option>
            {typeOptions.map(([key, total]) => (
              <option key={key} value={key}>
                {EXERCISE_TYPE_LABELS[key]} ({total})
              </option>
            ))}
          </Select>
          <Select
            value={characteristic}
            onChange={(event) => setCharacteristic(event.target.value as FilterValue<ExerciseCharacteristic>)}
            aria-label="Característica do exercício"
          >
            <option value="all">Característica: todas</option>
            {characteristicOptions.map((option) => (
              <option key={option.key} value={option.key}>
                {CHARACTERISTIC_LABELS[option.key]} ({option.total})
              </option>
            ))}
          </Select>
          <Select value={access} onChange={(event) => setAccess(event.target.value as FilterValue<AccessLevel>)} aria-label="Acesso de segurança">
            <option value="all">Acesso: todos</option>
            {accessOptions.map((option) => (
              <option key={option.key} value={option.key}>
                {ACCESS_LABELS[option.key]} ({option.total})
              </option>
            ))}
          </Select>
          <Select value={String(favorite)} onChange={(event) => setFavorite(event.target.value === 'true' ? true : event.target.value === 'false' ? false : 'all')} aria-label="Favorito">
            <option value="all">Favorito: todos</option>
            <option value="true">Favoritos</option>
            <option value="false">Não favoritos</option>
          </Select>
          <Select value={String(hidden)} onChange={(event) => setHidden(event.target.value === 'true' ? true : event.target.value === 'false' ? false : 'all')} aria-label="Oculto">
            <option value="all">Oculto: todos</option>
            <option value="true">Ocultos</option>
            <option value="false">Visíveis</option>
          </Select>
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-muted">
              <Filter size={11} className="mr-1 inline" />
              {filtered.length} de {merged.length}
            </span>
            {hasFilters && (
              <button type="button" onClick={clearFilters} className="text-[11px] text-primary-soft hover:text-ink">
                Limpar filtros
              </button>
            )}
          </div>
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Search}
          title="Nenhum exercício encontrado"
          description="Ajuste a busca ou limpe os filtros para ver a biblioteca completa."
        />
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((exercise) => (
            <button
              key={exercise.id}
              type="button"
              onClick={() => setSelectedId(exercise.id)}
              className="group rounded-2xl border border-line/80 bg-card/80 p-3.5 text-left shadow-card transition hover:border-primary/40 hover:bg-card active:scale-[0.995]"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-semibold text-ink">{exercise.namePt}</p>
                  <p className="truncate text-[11px] text-muted">{exercise.nameEn}</p>
                </div>
                <Dumbbell size={14} className="mt-0.5 shrink-0 text-muted transition group-hover:text-primary-soft" />
              </div>
              <div className="mt-2 flex flex-wrap gap-1">
                <Badge tone="neutral">{EQUIPMENT_LABELS[exercise.equipmentCategory]}</Badge>
                <Badge tone={DIFFICULTY_TONE[exercise.difficulty]}>{DIFFICULTY_LABELS[exercise.difficulty]}</Badge>
              </div>
              <p className="mt-2 truncate text-[11px] text-muted">
                {exercise.primaryMuscles.map((muscle) => MUSCLE_LABELS[muscle]).join(' · ')}
              </p>
              <div className="mt-1 flex items-center justify-between gap-2">
                <p className="text-[10px] text-muted/60">{exercise.id}</p>
                {libraryAccess(exercise, safety).level === 'restricted' && (
                  <span className="inline-flex items-center gap-1 text-[10px] text-red-300/80">
                    <Lock size={9} /> Exige liberação
                  </span>
                )}
              </div>
            </button>
          ))}
        </div>
      )}

      <Card className="p-4">
        <SectionHeader
          title="O que esta biblioteca é e não é"
          subtitle="Regras de uso dos dados no VYORA."
        />
        <div className="grid gap-2 sm:grid-cols-2">
          <div className="flex items-start gap-2 rounded-xl border border-emerald-400/20 bg-emerald-400/[0.04] p-3 text-[11.5px] leading-relaxed text-emerald-100/90">
            <ShieldCheck size={14} className="mt-0.5 shrink-0" />
            Referência técnica e científica para consultar, comparar e preparar perguntas para a consulta.
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-amber-400/20 bg-amber-400/[0.04] p-3 text-[11.5px] leading-relaxed text-amber-100/90">
            <AlertTriangle size={14} className="mt-0.5 shrink-0" />
            Não gera plano individual, carga, amplitude, progressão ou liberação. Categorias com carga no
            joelho dependem de avaliação profissional registrada.
          </div>
          <div className="flex items-start gap-2 rounded-xl border border-line/70 bg-white/[0.02] p-3 text-[11.5px] leading-relaxed text-muted sm:col-span-2">
            <Sparkles size={14} className="mt-0.5 shrink-0" />
            Fontes: {Object.values(LIBRARY_SOURCES).map((source) => source.label).join(' · ')}. Campos não
            confirmados ficam de fora do registro em vez de serem inventados.
          </div>
        </div>
      </Card>

      <Modal
        open={selected !== null}
        onClose={() => setSelectedId(null)}
        title={selected?.namePt ?? ''}
        description={selected ? `${selected.nameEn} · ${selected.id}` : undefined}
        size="lg"
      >
        {selected && (
          <ExerciseDetail
            exercise={selected}
            onSelect={setSelectedId}
            custom={Boolean(selectedRecord)}
            inTraining={selectedInTraining}
            onEdit={
              selectedRecord
                ? () => {
                    setEditRecord(selectedRecord);
                    setCreateOpen(true);
                  }
                : undefined
            }
            onDelete={selectedRecord ? () => setDeleteTarget(selectedRecord) : undefined}
            onAddToTraining={() => void addToTraining(selected)}
            onToggleFavorite={() => {
              if (selectedRecord) {
                setEditRecord({ ...selectedRecord, favorite: !selectedRecord.favorite });
                setCreateOpen(true);
              }
            }}
            onToggleHidden={() => {
              if (selectedRecord) {
                setEditRecord({ ...selectedRecord, hidden: !selectedRecord.hidden });
                setCreateOpen(true);
              }
            }}
            onRestoreDefault={() => {
              if (selectedRecord) {
                setEditRecord({ ...selectedRecord, favorite: false, hidden: false });
                setCreateOpen(true);
              }
            }}
          />
        )}
      </Modal>

      <CustomExerciseModal
        open={createOpen}
        record={editRecord}
        onClose={() => {
          setCreateOpen(false);
          setEditRecord(null);
        }}
        onSaved={(message) => {
          setCreateOpen(false);
          setEditRecord(null);
          toast(message);
        }}
      />

      <Modal
        open={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        title="Excluir exercício criado por você?"
        description="Ele sai da biblioteca e das buscas. A base estática do VYORA não é afetada."
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={() => void deleteCustom()}>
            Excluir
          </Button>
        </div>
      </Modal>
    </div>
  );
}

/* ------------------------------------------------------------ Criação */

function CustomExerciseModal({
  open,
  record,
  onClose,
  onSaved,
}: {
  open: boolean;
  record: CustomExerciseRecord | null;
  onClose: () => void;
  onSaved: (message: string) => void;
}) {
  const toast = useToast();
  const [namePt, setNamePt] = useState('');
  const [nameEn, setNameEn] = useState('');
  const [equipmentCategory, setEquipmentCategory] = useState<EquipmentCategoryKey>('halter');
  const [equipment, setEquipment] = useState('');
  const [primary, setPrimary] = useState<MuscleKey>('peitoral_maior');
  const [secondary, setSecondary] = useState<MuscleKey[]>([]);
  const [patterns, setPatterns] = useState<PatternKey[]>(['empurrar_horizontal']);
  const [difficulty, setDifficulty] = useState<Difficulty>('iniciante');
  const [movementCategory, setMovementCategory] = useState<MovementCategory>('strength_upper');
  const [notes, setNotes] = useState('');
  const [favorite, setFavorite] = useState(false);
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (record) {
      setNamePt(record.namePt);
      setNameEn(record.nameEn);
      setEquipmentCategory(record.equipmentCategory as EquipmentCategoryKey);
      setEquipment(record.equipment.join(', '));
      setPrimary((record.primaryMuscles[0] as MuscleKey) ?? 'peitoral_maior');
      setSecondary(record.secondaryMuscles as MuscleKey[]);
      setPatterns(record.patterns as PatternKey[]);
      setDifficulty(record.difficulty as Difficulty);
      setMovementCategory(record.movementCategory);
      setNotes(record.notes);
      setFavorite(record.favorite ?? false);
      setHidden(record.hidden ?? false);
    } else {
      setNamePt('');
      setNameEn('');
      setEquipmentCategory('halter');
      setEquipment('');
      setPrimary('peitoral_maior');
      setSecondary([]);
      setPatterns(['empurrar_horizontal']);
      setDifficulty('iniciante');
      setMovementCategory('strength_upper');
      setNotes('');
      setFavorite(false);
      setHidden(false);
    }
  }, [open, record]);

  const toggle = <T,>(list: T[], value: T): T[] =>
    list.includes(value) ? list.filter((item) => item !== value) : [...list, value];

  const save = async () => {
    if (namePt.trim().length < 2) {
      toast('Dê um nome ao exercício.', 'error');
      return;
    }
    if (patterns.length === 0) {
      toast('Escolha ao menos um padrão de movimento.', 'error');
      return;
    }
    const payload: CustomExerciseRecord = {
      namePt: namePt.trim(),
      nameEn: nameEn.trim() || namePt.trim(),
      equipmentCategory,
      equipment: equipment
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean),
      primaryMuscles: [primary],
      secondaryMuscles: secondary,
      patterns,
      difficulty,
      movementCategory,
      notes: notes.trim(),
      favorite,
      hidden,
      createdAt: record?.createdAt ?? nowISO(),
    };
    if (record?.id) {
      await db.customExercises.put({ ...payload, id: record.id });
      onSaved('Exercício atualizado.');
    } else {
      await db.customExercises.add(payload);
      onSaved('Exercício criado e disponível na biblioteca.');
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={record ? 'Editar exercício' : 'Criar exercício'}
      description="Registro pessoal: não substitui a base verificada nem vira recomendação clínica."
      size="lg"
      footer={
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>
            Cancelar
          </Button>
          <Button onClick={() => void save()}>{record ? 'Salvar alterações' : 'Criar exercício'}</Button>
        </div>
      }
    >
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nome (português)" htmlFor="custom-name-pt">
            <Input id="custom-name-pt" value={namePt} onChange={(event) => setNamePt(event.target.value)} placeholder="Ex.: Remada na máquina X" />
          </Field>
          <Field label="Nome internacional (inglês)" htmlFor="custom-name-en">
            <Input id="custom-name-en" value={nameEn} onChange={(event) => setNameEn(event.target.value)} placeholder="Ex.: Machine X Row" />
          </Field>
          <Field label="Categoria de equipamento" htmlFor="custom-equipment-category">
            <Select
              id="custom-equipment-category"
              value={equipmentCategory}
              onChange={(event) => setEquipmentCategory(event.target.value as EquipmentCategoryKey)}
            >
              {(Object.keys(EQUIPMENT_LABELS) as EquipmentCategoryKey[]).map((key) => (
                <option key={key} value={key}>
                  {EQUIPMENT_LABELS[key]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Equipamentos" htmlFor="custom-equipment" hint="Separe por vírgula.">
            <Input id="custom-equipment" value={equipment} onChange={(event) => setEquipment(event.target.value)} placeholder="Halteres, banco" />
          </Field>
          <Field label="Músculo principal" htmlFor="custom-primary">
            <Select id="custom-primary" value={primary} onChange={(event) => setPrimary(event.target.value as MuscleKey)}>
              {(Object.keys(MUSCLE_LABELS) as MuscleKey[]).map((key) => (
                <option key={key} value={key}>
                  {MUSCLE_LABELS[key]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Dificuldade técnica" htmlFor="custom-difficulty">
            <Select id="custom-difficulty" value={difficulty} onChange={(event) => setDifficulty(event.target.value as Difficulty)}>
              {(Object.keys(DIFFICULTY_LABELS) as Difficulty[]).map((key) => (
                <option key={key} value={key}>
                  {DIFFICULTY_LABELS[key]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Categoria de treino / segurança" htmlFor="custom-movement" hint="Define como o motor de segurança trata o exercício.">
            <Select
              id="custom-movement"
              value={movementCategory}
              onChange={(event) => setMovementCategory(event.target.value as MovementCategory)}
            >
              {ALL_CATEGORIES.map((key) => (
                <option key={key} value={key}>
                  {CATEGORY_LABELS[key]}
                </option>
              ))}
            </Select>
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Favorito" htmlFor="custom-favorite">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                id="custom-favorite"
                type="checkbox"
                checked={favorite}
                onChange={(event) => setFavorite(event.target.checked)}
                className="h-4 w-4 rounded border-line bg-surface text-primary focus:ring-2 focus:ring-primary/20"
              />
              <span className="text-sm text-ink">Marcar como favorito</span>
            </label>
          </Field>
          <Field label="Ocultar da biblioteca" htmlFor="custom-hidden">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                id="custom-hidden"
                type="checkbox"
                checked={hidden}
                onChange={(event) => setHidden(event.target.checked)}
                className="h-4 w-4 rounded border-line bg-surface text-primary focus:ring-2 focus:ring-primary/20"
              />
              <span className="text-sm text-ink">Ocultar nas buscas e listagens</span>
            </label>
          </Field>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-medium text-muted">Músculos secundários</p>
          <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-line/70 p-2">
            {(Object.keys(MUSCLE_LABELS) as MuscleKey[]).map((key) => (
              <Chip key={key} selected={secondary.includes(key)} onClick={() => setSecondary((current) => toggle(current, key))}>
                {MUSCLE_LABELS[key]}
              </Chip>
            ))}
          </div>
        </div>

        <div>
          <p className="mb-1.5 text-xs font-medium text-muted">Padrões de movimento</p>
          <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-line/70 p-2">
            {(Object.keys(PATTERN_LABELS) as PatternKey[]).map((key) => (
              <Chip key={key} selected={patterns.includes(key)} onClick={() => setPatterns((current) => toggle(current, key))}>
                {PATTERN_LABELS[key]}
              </Chip>
            ))}
          </div>
        </div>

        <Field label="Observações" htmlFor="custom-notes" hint="Técnica, ajuste da máquina, cuidados. Fica visível no detalhe.">
          <Textarea id="custom-notes" value={notes} onChange={(event) => setNotes(event.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}
