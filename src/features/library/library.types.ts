import type { MovementCategory } from '../../db/types';

/* ------------------------------------------------------------------ Taxonomias */

export type MuscleKey =
  | 'peitoral_maior'
  | 'peitoral_menor'
  | 'latissimo'
  | 'trapezio'
  | 'romboides'
  | 'deltoide_anterior'
  | 'deltoide_lateral'
  | 'deltoide_posterior'
  | 'biceps'
  | 'braquial'
  | 'braquiorradial'
  | 'triceps'
  | 'flexores_antebraco'
  | 'extensores_antebraco'
  | 'reto_abdominal'
  | 'obliquos'
  | 'transverso_abdominal'
  | 'eretor_espinha'
  | 'gluteo_maximo'
  | 'gluteo_medio'
  | 'gluteo_minimo'
  | 'quadriceps'
  | 'isquiotibiais'
  | 'adutores'
  | 'abdutores'
  | 'gastrocnemio'
  | 'soleo'
  | 'tibial_anterior'
  | 'iliopsoas'
  | 'serratil_anterior'
  | 'manguito_rotador'
  | 'quadrado_lombar';

export type PatternKey =
  | 'empurrar_horizontal'
  | 'empurrar_vertical'
  | 'puxar_horizontal'
  | 'puxar_vertical'
  | 'agachar'
  | 'dobradica_quadril'
  | 'flexao_joelho'
  | 'extensao_joelho'
  | 'flexao_cotovelo'
  | 'extensao_cotovelo'
  | 'flexao_plantar'
  | 'dorsiflexao'
  | 'abducao_quadril'
  | 'aducao_quadril'
  | 'extensao_quadril'
  | 'flexao_quadril'
  | 'rotacao'
  | 'anti_rotacao'
  | 'estabilizacao'
  | 'transporte'
  | 'elevacao_escapular'
  | 'retracao_escapular'
  | 'salto'
  | 'arremesso'
  | 'corrida';

export type EquipmentCategoryKey =
  | 'maquina_guiada'
  | 'maquina_articulada'
  | 'polia'
  | 'halter'
  | 'barra'
  | 'kettlebell'
  | 'elastico'
  | 'peso_corporal'
  | 'banco'
  | 'funcional'
  | 'acessorio'
  | 'smith'
  | 'corda'
  | 'medicine_ball'
  | 'caixa'
  | 'treno'
  | 'cardio_machine';

export type Difficulty = 'iniciante' | 'intermediario' | 'avancado';
export type DetailLevel = 'catalogado' | 'documentado';
export type SourceKind = 'cientifica' | 'tecnica' | 'fabricante' | 'pratica';

/** Marcadores de atenção já usados pela biblioteca e pelo motor de segurança. */
export type SafetyTag =
  | 'shoulder_load'
  | 'shoulder_overhead'
  | 'spinal_load'
  | 'knee_load'
  | 'hip_load'
  | 'balance'
  | 'wrist_load';

export const SAFETY_TAGS: SafetyTag[] = [
  'shoulder_load',
  'shoulder_overhead',
  'spinal_load',
  'knee_load',
  'hip_load',
  'balance',
  'wrist_load',
];

export interface ExerciseSource {
  label: string;
  url: string;
  kind: SourceKind;
}

export interface LibraryExercise {
  id: string;
  slug: string;
  namePt: string;
  nameEn: string;
  aliases: string[];
  equipmentCategory: EquipmentCategoryKey;
  equipment: string[];
  movementCategory: MovementCategory;
  primaryMuscles: MuscleKey[];
  secondaryMuscles: MuscleKey[];
  stabilizers: MuscleKey[];
  patterns: PatternKey[];
  compound: boolean;
  unilateral: boolean;
  guided: boolean;
  bodyPosition: string;
  grip?: string;
  difficulty: Difficulty;
  detailLevel: DetailLevel;
  summary: string;
  startPosition?: string;
  execution?: string;
  concentric?: string;
  eccentric?: string;
  cautions: string[];
  commonErrors: string[];
  variations: string[];
  safetyTags: SafetyTag[];
  sourceIds: string[];
  verified: boolean;
  favorite?: boolean;
  hidden?: boolean;
}

/* --------------------------------------------------------------------- Rótulos */

export const MUSCLE_LABELS: Record<MuscleKey, string> = {
  peitoral_maior: 'Peitoral maior',
  peitoral_menor: 'Peitoral menor',
  latissimo: 'Latíssimo do dorso',
  trapezio: 'Trapézio',
  romboides: 'Romboides',
  deltoide_anterior: 'Deltoide anterior',
  deltoide_lateral: 'Deltoide lateral',
  deltoide_posterior: 'Deltoide posterior',
  biceps: 'Bíceps braquial',
  braquial: 'Braquial',
  braquiorradial: 'Braquiorradial',
  triceps: 'Tríceps braquial',
  flexores_antebraco: 'Flexores do antebraço',
  extensores_antebraco: 'Extensores do antebraço',
  reto_abdominal: 'Reto abdominal',
  obliquos: 'Oblíquos',
  transverso_abdominal: 'Transverso do abdômen',
  eretor_espinha: 'Eretores da espinha',
  gluteo_maximo: 'Glúteo máximo',
  gluteo_medio: 'Glúteo médio',
  gluteo_minimo: 'Glúteo mínimo',
  quadriceps: 'Quadríceps',
  isquiotibiais: 'Isquiotibiais',
  adutores: 'Adutores',
  abdutores: 'Abdutores',
  gastrocnemio: 'Gastrocnêmio',
  soleo: 'Sóleo',
  tibial_anterior: 'Tibial anterior',
  iliopsoas: 'Iliopsoas',
  serratil_anterior: 'Serrátil anterior',
  manguito_rotador: 'Manguito rotador',
  quadrado_lombar: 'Quadrado lombar',
};

export type MuscleRegion = 'Peito' | 'Costas' | 'Ombros' | 'Braços' | 'Core' | 'Quadril e pernas' | 'Panturrilhas';

export const MUSCLE_REGION: Record<MuscleKey, MuscleRegion> = {
  peitoral_maior: 'Peito',
  peitoral_menor: 'Peito',
  serratil_anterior: 'Peito',
  latissimo: 'Costas',
  trapezio: 'Costas',
  romboides: 'Costas',
  eretor_espinha: 'Costas',
  quadrado_lombar: 'Costas',
  deltoide_anterior: 'Ombros',
  deltoide_lateral: 'Ombros',
  deltoide_posterior: 'Ombros',
  manguito_rotador: 'Ombros',
  biceps: 'Braços',
  braquial: 'Braços',
  braquiorradial: 'Braços',
  triceps: 'Braços',
  flexores_antebraco: 'Braços',
  extensores_antebraco: 'Braços',
  reto_abdominal: 'Core',
  obliquos: 'Core',
  transverso_abdominal: 'Core',
  gluteo_maximo: 'Quadril e pernas',
  gluteo_medio: 'Quadril e pernas',
  gluteo_minimo: 'Quadril e pernas',
  quadriceps: 'Quadril e pernas',
  isquiotibiais: 'Quadril e pernas',
  adutores: 'Quadril e pernas',
  abdutores: 'Quadril e pernas',
  iliopsoas: 'Quadril e pernas',
  gastrocnemio: 'Panturrilhas',
  soleo: 'Panturrilhas',
  tibial_anterior: 'Panturrilhas',
};

export const PATTERN_LABELS: Record<PatternKey, string> = {
  empurrar_horizontal: 'Empurrar horizontal',
  empurrar_vertical: 'Empurrar vertical',
  puxar_horizontal: 'Puxar horizontal',
  puxar_vertical: 'Puxar vertical',
  agachar: 'Agachar',
  dobradica_quadril: 'Dobradiça de quadril',
  flexao_joelho: 'Flexão de joelho',
  extensao_joelho: 'Extensão de joelho',
  flexao_cotovelo: 'Flexão de cotovelo',
  extensao_cotovelo: 'Extensão de cotovelo',
  flexao_plantar: 'Flexão plantar',
  dorsiflexao: 'Dorsiflexão',
  abducao_quadril: 'Abdução de quadril',
  aducao_quadril: 'Adução de quadril',
  extensao_quadril: 'Extensão de quadril',
  flexao_quadril: 'Flexão de quadril',
  rotacao: 'Rotação',
  anti_rotacao: 'Anti-rotação',
  estabilizacao: 'Estabilização',
  transporte: 'Transporte de carga',
  elevacao_escapular: 'Elevação escapular',
  retracao_escapular: 'Retração escapular',
  salto: 'Salto',
  arremesso: 'Arremesso',
  corrida: 'Corrida',
};

export const EQUIPMENT_LABELS: Record<EquipmentCategoryKey, string> = {
  maquina_guiada: 'Máquina guiada',
  maquina_articulada: 'Máquina articulada',
  polia: 'Polia e cabos',
  halter: 'Halteres',
  barra: 'Barras e anilhas',
  kettlebell: 'Kettlebell',
  elastico: 'Elásticos e bandas',
  peso_corporal: 'Peso corporal',
  banco: 'Bancos e suportes',
  funcional: 'Funcional',
  acessorio: 'Acessórios',
  smith: 'Máquina Smith',
  corda: 'Corda',
  medicine_ball: 'Medicine ball',
  caixa: 'Caixa e pliômetros',
  treno: 'Trenó',
  cardio_machine: 'Equipamentos de cardio',
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  iniciante: 'Iniciante',
  intermediario: 'Intermediário',
  avancado: 'Avançado',
};

export const SOURCE_KIND_LABELS: Record<SourceKind, string> = {
  cientifica: 'Evidência científica',
  tecnica: 'Orientação técnica',
  fabricante: 'Fabricante',
  pratica: 'Prática comum',
};

export function muscleLabel(key: MuscleKey): string {
  return MUSCLE_LABELS[key];
}

export function primaryRegion(exercise: LibraryExercise): MuscleRegion | null {
  const first = exercise.primaryMuscles[0];
  return first ? MUSCLE_REGION[first] : null;
}
