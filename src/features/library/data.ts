import type { CustomExerciseRecord, Exercise, MovementCategory } from '../../db/types';
import {
  exerciseAccess,
  type AccessLevel,
  type ExerciseAccess,
  type SafetySnapshot,
} from '../../domain/safety';
import { EXERCISES, SOURCES } from './exercises.data';
import {
  DIFFICULTY_LABELS,
  EQUIPMENT_LABELS,
  MUSCLE_LABELS,
  MUSCLE_REGION,
  PATTERN_LABELS,
  type Difficulty,
  type EquipmentCategoryKey,
  type LibraryExercise,
  type MuscleKey,
  type MuscleRegion,
  type PatternKey,
} from './library.types';

export const LIBRARY_EXERCISES = EXERCISES;
export const LIBRARY_SOURCES = SOURCES;

export const LIBRARY_TOTAL = EXERCISES.length;
export const DOCUMENTED_TOTAL = EXERCISES.filter((exercise) => exercise.detailLevel === 'documentado').length;
export const VERIFIED_TOTAL = EXERCISES.filter((exercise) => exercise.verified).length;
export const EQUIPMENT_CATEGORY_TOTAL = new Set(EXERCISES.map((exercise) => exercise.equipmentCategory)).size;

export function findExercise(id: string): LibraryExercise | undefined {
  return EXERCISES.find((exercise) => exercise.id === id);
}

/**
 * Reaproveita o motor de segurança do app: a biblioteca é referência técnica,
 * mas a disponibilidade de cada registro segue as mesmas regras do treino.
 * Categorias que carregam o joelho continuam exigindo liberação profissional.
 */
export function libraryAccess(exercise: LibraryExercise, snapshot: SafetySnapshot): ExerciseAccess {
  const asTrainingExercise: Exercise = {
    name: exercise.namePt,
    category: exercise.movementCategory,
    capacity: '',
    description: exercise.summary,
    technique: exercise.execution ?? '',
    equipment: exercise.equipment,
    restrictions: exercise.cautions.join(' '),
    source: 'library',
    authorized: true,
    createdAt: '',
  };
  return exerciseAccess(asTrainingExercise, snapshot);
}

export function countByEquipment(): Array<{ key: string; total: number }> {
  const map = new Map<string, number>();
  for (const exercise of EXERCISES) {
    map.set(exercise.equipmentCategory, (map.get(exercise.equipmentCategory) ?? 0) + 1);
  }
  return [...map.entries()]
    .map(([key, total]) => ({ key, total }))
    .sort((a, b) => b.total - a.total);
}

function validMuscles(values: string[]): MuscleKey[] {
  return values.filter((value): value is MuscleKey => value in MUSCLE_LABELS);
}

function validPatterns(values: string[]): PatternKey[] {
  return values.filter((value): value is PatternKey => value in PATTERN_LABELS);
}

/**
 * Converte um exercício criado pelo usuário no mesmo formato do catálogo.
 * Valores desconhecidos (dados antigos ou corrompidos) são descartados em vez
 * de quebrar a interface. O registro nunca se declara verificado.
 */
export function customToLibrary(record: CustomExerciseRecord): LibraryExercise {
  const equipmentCategory: EquipmentCategoryKey =
    record.equipmentCategory in EQUIPMENT_LABELS
      ? (record.equipmentCategory as EquipmentCategoryKey)
      : 'acessorio';
  const difficulty: Difficulty = record.difficulty in DIFFICULTY_LABELS
    ? (record.difficulty as Difficulty)
    : 'iniciante';

  return {
    id: `USR-${record.id ?? 0}`,
    slug: `usuario-${record.id ?? 0}`,
    namePt: record.namePt,
    nameEn: record.nameEn,
    aliases: [],
    equipmentCategory,
    equipment: record.equipment,
    movementCategory: record.movementCategory,
    primaryMuscles: validMuscles(record.primaryMuscles),
    secondaryMuscles: validMuscles(record.secondaryMuscles),
    stabilizers: [],
    patterns: validPatterns(record.patterns),
    compound: false,
    unilateral: false,
    guided: false,
    bodyPosition: 'Definido por você',
    difficulty,
    detailLevel: 'catalogado',
    summary: record.notes || 'Exercício criado por você.',
    cautions: [],
    commonErrors: [],
    variations: [],
    safetyTags: [],
    sourceIds: [],
    verified: false,
    favorite: record.favorite ?? false,
    hidden: record.hidden ?? false,
  };
}

/* ------------------------------------------------------------------ Filtros */

export type ExerciseTypeGroup = 'forca' | 'core' | 'mobilidade' | 'cardio' | 'funcional' | 'educativo';

export const EXERCISE_TYPE_LABELS: Record<ExerciseTypeGroup, string> = {
  forca: 'Força',
  core: 'Core',
  mobilidade: 'Mobilidade',
  cardio: 'Cardio',
  funcional: 'Pliometria / funcional',
  educativo: 'Educativo',
};

const MOVEMENT_TYPE_GROUP: Record<MovementCategory, ExerciseTypeGroup> = {
  education: 'educativo',
  strength_upper: 'forca',
  strength_lower: 'forca',
  core: 'core',
  mobility_upper: 'mobilidade',
  mobility_lower: 'mobilidade',
  cardio_low_impact: 'cardio',
  cardio_moderate: 'cardio',
  running: 'cardio',
  impact: 'funcional',
  plyometrics: 'funcional',
  cutting: 'funcional',
  volleyball: 'funcional',
};

export function exerciseTypeGroup(exercise: LibraryExercise): ExerciseTypeGroup {
  return MOVEMENT_TYPE_GROUP[exercise.movementCategory];
}

export type ExerciseCharacteristic = 'composto' | 'isolado' | 'unilateral' | 'guiado';

export const CHARACTERISTIC_LABELS: Record<ExerciseCharacteristic, string> = {
  composto: 'Composto',
  isolado: 'Isolado',
  unilateral: 'Unilateral',
  guiado: 'Guiado',
};

export function hasCharacteristic(exercise: LibraryExercise, characteristic: ExerciseCharacteristic): boolean {
  switch (characteristic) {
    case 'composto':
      return exercise.compound;
    case 'isolado':
      return !exercise.compound;
    case 'unilateral':
      return exercise.unilateral;
    case 'guiado':
      return exercise.guided;
  }
}

export interface LibraryFilters {
  query: string;
  equipment: EquipmentCategoryKey | 'all';
  region: MuscleRegion | 'all';
  pattern: PatternKey | 'all';
  difficulty: Difficulty | 'all';
  type: ExerciseTypeGroup | 'all';
  characteristic: ExerciseCharacteristic | 'all';
  access: AccessLevel | 'all';
  favorite: boolean | 'all';
  hidden: boolean | 'all';
}

export const EMPTY_LIBRARY_FILTERS: LibraryFilters = {
  query: '',
  equipment: 'all',
  region: 'all',
  pattern: 'all',
  difficulty: 'all',
  type: 'all',
  characteristic: 'all',
  access: 'all',
  favorite: 'all',
  hidden: 'all',
};

export function libraryHaystack(exercise: LibraryExercise): string {
  return [exercise.namePt, exercise.nameEn, exercise.id, ...exercise.aliases].join(' ').toLowerCase();
}

/**
 * Filtro puro compartilhado pela tela e pelos testes. O nível de acesso vem do
 * motor de segurança (`libraryAccess`), nunca de uma decisão local da tela.
 */
export function matchesLibraryFilters(
  exercise: LibraryExercise,
  filters: LibraryFilters,
  accessLevel: AccessLevel = 'recommended',
): boolean {
  if (filters.equipment !== 'all' && exercise.equipmentCategory !== filters.equipment) return false;
  if (filters.region !== 'all' && !exercise.primaryMuscles.some((muscle) => MUSCLE_REGION[muscle] === filters.region)) {
    return false;
  }
  if (filters.pattern !== 'all' && !exercise.patterns.includes(filters.pattern)) return false;
  if (filters.difficulty !== 'all' && exercise.difficulty !== filters.difficulty) return false;
  if (filters.type !== 'all' && exerciseTypeGroup(exercise) !== filters.type) return false;
  if (filters.characteristic !== 'all' && !hasCharacteristic(exercise, filters.characteristic)) return false;
  if (filters.access !== 'all' && accessLevel !== filters.access) return false;
  if (filters.favorite !== 'all' && exercise.favorite !== filters.favorite) return false;
  if (filters.hidden !== 'all' && exercise.hidden !== filters.hidden) return false;
  const query = filters.query.trim().toLowerCase();
  if (query && !libraryHaystack(exercise).includes(query)) return false;
  return true;
}
