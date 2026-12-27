import type { ClearanceState, EventKind, MealPeriod, MovementCategory, SwellingLevel } from '../db/types';

export const CATEGORY_LABELS: Record<MovementCategory, string> = {
  education: 'Educação e orientação',
  strength_upper: 'Força de membros superiores',
  mobility_upper: 'Mobilidade de membros superiores',
  core: 'Core e estabilidade',
  cardio_low_impact: 'Cardio de baixo impacto',
  mobility_lower: 'Mobilidade de membros inferiores',
  strength_lower: 'Força de membros inferiores',
  cardio_moderate: 'Cardio moderado',
  impact: 'Impacto',
  running: 'Corrida',
  plyometrics: 'Saltos e pliometria',
  cutting: 'Mudança de direção',
  volleyball: 'Vôlei e gestos específicos',
};

/** Categories that load the injured knee or require sport clearance. */
export const HIGH_RISK_CATEGORIES: MovementCategory[] = [
  'mobility_lower',
  'strength_lower',
  'cardio_moderate',
  'impact',
  'running',
  'plyometrics',
  'cutting',
  'volleyball',
];

export const ALL_CATEGORIES: MovementCategory[] = Object.keys(CATEGORY_LABELS) as MovementCategory[];

export const CLEARANCE_LABELS: Record<ClearanceState, string> = {
  not_assessed: 'Não avaliado',
  follow_up: 'Em acompanhamento profissional',
  partial: 'Liberação parcial',
  cleared: 'Liberado pelo profissional',
};

export const SWELLING_LABELS: Record<SwellingLevel, string> = {
  none: 'Sem inchaço',
  mild: 'Leve',
  moderate: 'Moderado',
  severe: 'Intenso',
};

export const EVENT_LABELS: Record<EventKind, string> = {
  treino: 'Treino',
  consulta: 'Consulta',
  fisio: 'Fisioterapia',
  pessoal: 'Pessoal',
  descanso: 'Descanso',
};

export const MEAL_LABELS: Record<MealPeriod, string> = {
  cafe: 'Café da manhã',
  almoco: 'Almoço',
  lanche: 'Lanche',
  jantar: 'Jantar',
};

export const EXPERIENCE_LABELS = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
} as const;

export const SPECIALTY_LABELS = {
  ortopedista: 'Ortopedista',
  fisioterapeuta: 'Fisioterapeuta',
  outro: 'Outro profissional',
} as const;
