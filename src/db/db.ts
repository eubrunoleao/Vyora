import Dexie, { type Table } from 'dexie';
import type {
  AiMessage,
  AppSettings,
  Assessment,
  CalendarEvent,
  CheckIn,
  Condition,
  Exercise,
  FavoriteFood,
  Habit,
  HabitLog,
  HydrationLog,
  MealLog,
  PerformanceMetric,
  PhysioGuideline,
  Profile,
  Recipe,
  Session,
  SetLog,
  ShoppingItem,
  SleepLog,
  VolleyballLog,
  CustomExerciseRecord,
} from './types';

export class VyoraDB extends Dexie {
  profile!: Table<Profile, number>;
  conditions!: Table<Condition, number>;
  assessments!: Table<Assessment, number>;
  guidelines!: Table<PhysioGuideline, number>;
  exercises!: Table<Exercise, number>;
  sessions!: Table<Session, number>;
  setLogs!: Table<SetLog, number>;
  checkIns!: Table<CheckIn, number>;
  hydration!: Table<HydrationLog, number>;
  sleep!: Table<SleepLog, number>;
  meals!: Table<MealLog, number>;
  habits!: Table<Habit, number>;
  habitLogs!: Table<HabitLog, number>;
  events!: Table<CalendarEvent, number>;
  settings!: Table<AppSettings, number>;
  aiMessages!: Table<AiMessage, number>;
  favoriteFoods!: Table<FavoriteFood, number>;
  recipes!: Table<Recipe, number>;
  shoppingItems!: Table<ShoppingItem, number>;
  performanceMetrics!: Table<PerformanceMetric, number>;
  volleyballLogs!: Table<VolleyballLog, number>;
  customExercises!: Table<CustomExerciseRecord, number>;

  constructor(name = 'vyora') {
    super(name);
    this.version(1).stores({
      profile: 'id',
      conditions: '++id, kind, createdAt',
      assessments: '++id, date, clearance',
      guidelines: '++id, date',
      exercises: '++id, category, source, authorized, name',
      sessions: '++id, date, status',
      setLogs: '++id, sessionId, exerciseId, createdAt',
      checkIns: '++id, date, createdAt',
      hydration: '++id, date',
      sleep: '++id, date',
      meals: '++id, date, period',
      habits: '++id, active',
      habitLogs: '++id, habitId, date',
      events: '++id, date, kind',
      settings: 'id',
      aiMessages: '++id, createdAt',
    });
    this.version(2).stores({
      favoriteFoods: '++id, name',
      recipes: '++id, name',
      shoppingItems: '++id, done',
      performanceMetrics: '++id, date, capacity',
      volleyballLogs: '++id, date',
    });
    this.version(3).stores({
      customExercises: '++id, namePt, createdAt',
    });
    this.version(4).stores({
      sessions: '++id, date, status, scheduledAt',
      setLogs: '++id, sessionId, exerciseId, createdAt, completed',
      customExercises: '++id, namePt, createdAt, favorite, hidden',
    });
  }
}

export const db = new VyoraDB();

export const DEFAULT_SETTINGS: AppSettings = {
  id: 1,
  onboardingDone: false,
  notifications: false,
  reminders: {
    hydration: false,
    appointments: true,
    physio: true,
    sleep: false,
    training: true,
    weekly: false,
  },
  updatedAt: new Date().toISOString(),
};

export async function ensureSettings(): Promise<void> {
  const existing = await db.settings.get(1);
  if (!existing) await db.settings.put(DEFAULT_SETTINGS);
}

/** Atualiza o registro único de configurações preservando os demais campos. */
export async function updateSettings(patch: Partial<AppSettings>): Promise<void> {
  const current = await db.settings.get(1);
  if (!current) return;
  await db.settings.put({ ...current, ...patch, updatedAt: new Date().toISOString() });
}
