/**
 * VYORA domain model.
 *
 * All health records are personal and sensitive: they live on-device in
 * IndexedDB and are never sent anywhere without an explicit, configured sync.
 */

export type MovementCategory =
  | 'education'
  | 'strength_upper'
  | 'mobility_upper'
  | 'core'
  | 'cardio_low_impact'
  | 'mobility_lower'
  | 'strength_lower'
  | 'cardio_moderate'
  | 'impact'
  | 'running'
  | 'plyometrics'
  | 'cutting'
  | 'volleyball';

export type ClearanceState = 'not_assessed' | 'follow_up' | 'partial' | 'cleared';

export type SwellingLevel = 'none' | 'mild' | 'moderate' | 'severe';

export type Experience = 'iniciante' | 'intermediario' | 'avancado';

export interface Profile {
  id: number;
  name: string;
  age: number | null;
  heightCm: number | null;
  weightKg: number | null;
  experience: Experience;
  sports: string[];
  weeklyDays: number;
  equipment: string[];
  foodPreferences: string[];
  sleepFrom: string;
  sleepTo: string;
  goal: string;
  focus: string[];
  clinicalFollowUp: 'sim' | 'nao' | 'nao_sei' | null;
  clinicalNotes: string;
  volleyballPosition?: string;
  volleyballExperience?: string;
  volleyballGoals?: string;
  updatedAt: string;
}

export type ConditionKind = 'acl' | 'meniscus' | 'other';

export interface Condition {
  id?: number;
  kind: ConditionKind;
  label: string;
  notes?: string;
  surgery?: string;
  treatment?: string;
  createdAt: string;
}

export interface Assessment {
  id?: number;
  date: string;
  professional: string;
  specialty: 'ortopedista' | 'fisioterapeuta' | 'outro';
  summary: string;
  clearance: ClearanceState;
  allowed: MovementCategory[];
  restrictions: string;
  nextVisit?: string;
  createdAt: string;
}

export interface PhysioGuideline {
  id?: number;
  date: string;
  professional: string;
  text: string;
  createdAt: string;
}

export interface Exercise {
  id?: number;
  name: string;
  category: MovementCategory;
  capacity: string;
  description: string;
  technique: string;
  equipment: string[];
  restrictions: string;
  source: 'library' | 'physio';
  authorized: boolean;
  prescribedBy?: string;
  createdAt: string;
}

export interface Session {
  id?: number;
  date: string;
  title: string;
  template?: string;
  exerciseIds?: number[];
  status: 'planned' | 'in_progress' | 'completed';
  startedAt?: string;
  endedAt?: string;
  durationMin?: number;
  scheduledAt?: string;
  rpe?: number;
  notes?: string;
  createdAt: string;
  completedAt?: string;
}

export interface SetLog {
  id?: number;
  sessionId: number;
  exerciseId: number;
  exerciseName: string;
  setIndex: number;
  reps: number;
  loadKg: number;
  restSec: number;
  completed?: boolean;
  rpe: number;
  notes?: string;
  createdAt: string;
}

export interface CheckIn {
  id?: number;
  date: string;
  pain: number;
  swelling: SwellingLevel;
  instability: boolean;
  locking: boolean;
  notes?: string;
  createdAt: string;
}

export interface HydrationLog {
  id?: number;
  date: string;
  ml: number;
  createdAt: string;
}

export interface SleepLog {
  id?: number;
  date: string;
  bedTime: string;
  wakeTime: string;
  quality: number;
  notes?: string;
  createdAt: string;
}

export type MealPeriod = 'cafe' | 'almoco' | 'lanche' | 'jantar';

export interface MealLog {
  id?: number;
  date: string;
  period: MealPeriod;
  description: string;
  notes?: string;
  createdAt: string;
}

export interface Habit {
  id?: number;
  name: string;
  active: boolean;
  createdAt: string;
}

export interface HabitLog {
  id?: number;
  habitId: number;
  date: string;
  done: boolean;
  createdAt: string;
}

export type EventKind = 'treino' | 'consulta' | 'fisio' | 'pessoal' | 'descanso';

export interface CalendarEvent {
  id?: number;
  date: string;
  time?: string;
  title: string;
  kind: EventKind;
  notes?: string;
  createdAt: string;
}

export interface AppSettings {
  id: number;
  onboardingDone: boolean;
  notifications: boolean;
  reminders: {
    hydration: boolean;
    appointments: boolean;
    physio: boolean;
    sleep: boolean;
    training: boolean;
    weekly: boolean;
  };
  /** Conta Google usada apenas para backup (e-mail exibido e guardado localmente). */
  googleEmail?: string;
  /** OAuth Client ID público criado pelo usuário no Google Cloud Console. */
  googleClientId?: string;
  updatedAt: string;
}

export interface AiMessage {
  id?: number;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
}

/* ---------------------------------------------------------------- Phase 4 */

export type Capacity =
  | 'forca'
  | 'resistencia'
  | 'mobilidade'
  | 'coordenacao'
  | 'equilibrio'
  | 'cardio'
  | 'recuperacao'
  | 'esportivo';

export interface PerformanceMetric {
  id?: number;
  date: string;
  capacity: Capacity;
  value: number;
  unit: string;
  notes?: string;
  createdAt: string;
}

export type VolleyballActivity = 'treino' | 'jogo' | 'tecnica' | 'retorno';

export interface VolleyballLog {
  id?: number;
  date: string;
  activity: VolleyballActivity;
  minutes?: number;
  intensity: 'leve' | 'moderada' | 'forte';
  position?: string;
  notes?: string;
  authorized: boolean;
  createdAt: string;
}

export interface FavoriteFood {
  id?: number;
  name: string;
  createdAt: string;
}

export interface Recipe {
  id?: number;
  name: string;
  ingredients: string;
  steps: string;
  tags: string[];
  createdAt: string;
}

export interface ShoppingItem {
  id?: number;
  label: string;
  done: boolean;
  createdAt: string;
}

/* ---------------------------------------------------------------- Library */

/**
 * Exercício criado pelo próprio usuário na Biblioteca.
 * Fica separado da base estática (src/features/library) para sobreviver a
 * atualizações do app e nunca ser confundido com um registro verificado.
 */
export interface CustomExerciseRecord {
  id?: number;
  namePt: string;
  nameEn: string;
  equipmentCategory: string;
  equipment: string[];
  primaryMuscles: string[];
  secondaryMuscles: string[];
  patterns: string[];
  difficulty: string;
  movementCategory: MovementCategory;
  notes: string;
  createdAt: string;
  favorite?: boolean;
  hidden?: boolean;
}
