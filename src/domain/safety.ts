import type { Assessment, CheckIn, Condition, Exercise, MovementCategory } from '../db/types';
import { daysBetween, todayISO } from '../lib/date';
import { CATEGORY_LABELS } from './labels';

export type SafetyStatus = 'unconfigured' | 'not_assessed' | 'follow_up' | 'partial' | 'cleared';
export type SafetyTone = 'blocked' | 'caution' | 'ok';

export interface SafetySnapshot {
  status: SafetyStatus;
  label: string;
  tone: SafetyTone;
  allowed: MovementCategory[];
  frozen: boolean;
  freezeReason: string | null;
  latestAssessment: Assessment | null;
  latestCheckIn: CheckIn | null;
  hasConditions: boolean;
  conditions: Condition[];
  restrictions: string[];
  explanation: string;
}

const STATUS_LABELS: Record<SafetyStatus, string> = {
  unconfigured: 'Configuração pendente',
  not_assessed: 'Não avaliado',
  follow_up: 'Em acompanhamento profissional',
  partial: 'Liberação parcial',
  cleared: 'Liberado pelo profissional',
};

const STATUS_TONE: Record<SafetyStatus, SafetyTone> = {
  unconfigured: 'caution',
  not_assessed: 'caution',
  follow_up: 'caution',
  partial: 'caution',
  cleared: 'ok',
};

const STATUS_EXPLANATION: Record<SafetyStatus, string> = {
  unconfigured:
    'Complete seu perfil quando puder. Sem os dados clínicos, o VYORA mostra recomendações gerais de baixo risco e não presume liberação para cargas no joelho.',
  not_assessed:
    'Nenhuma avaliação profissional foi registrada. Você ainda pode usar recomendações gerais de baixo risco (membros superiores, core, mobilidade e cardio leve), mas o VYORA não presume liberação para cargas no joelho ou impacto. Registre a avaliação no Recovery Center para ampliar o que é recomendado.',
  follow_up:
    'Você está em acompanhamento profissional. As categorias indicadas pelo profissional são as recomendadas; as demais permanecem apenas como referência.',
  partial:
    'Há liberação parcial registrada. As categorias marcadas pelo profissional são as recomendadas; as demais exigem nova avaliação.',
  cleared:
    'O profissional responsável registrou liberação. As categorias autorizadas são as recomendadas pela avaliação.',
};

/**
 * Categorias que o VYORA pode mostrar como recomendação geral mesmo sem
 * avaliação registrada: não carregam o joelho lesionado por prescrição.
 */
export const ADVISORY_CATEGORIES: MovementCategory[] = [
  'education',
  'strength_upper',
  'mobility_upper',
  'core',
  'cardio_low_impact',
];

export function isAdvisoryCategory(category: MovementCategory): boolean {
  return ADVISORY_CATEGORIES.includes(category);
}

function sortAssessments(assessments: Assessment[]): Assessment[] {
  return [...assessments].sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    return byDate !== 0 ? byDate : b.createdAt.localeCompare(a.createdAt);
  });
}

function sortCheckIns(checkIns: CheckIn[]): CheckIn[] {
  return [...checkIns].sort((a, b) => {
    const byDate = b.date.localeCompare(a.date);
    return byDate !== 0 ? byDate : b.createdAt.localeCompare(a.createdAt);
  });
}

export interface DeriveSafetyInput {
  conditions: Condition[];
  assessments: Assessment[];
  checkIns: CheckIn[];
  today?: string;
}

/**
 * The safety snapshot is the single source of truth for what the app may show
 * as available. It never infers clearance: only a registered professional
 * assessment can open categories, and recent worrying symptoms can only close
 * them, never open them.
 */
export function deriveSafety({
  conditions,
  assessments,
  checkIns,
  today = todayISO(),
}: DeriveSafetyInput): SafetySnapshot {
  const sortedAssessments = sortAssessments(assessments);
  const latestAssessment = sortedAssessments[0] ?? null;
  const latestCheckIn = sortCheckIns(checkIns)[0] ?? null;

  const status: SafetyStatus = latestAssessment ? latestAssessment.clearance : 'not_assessed';
  const allowed = Array.from(new Set(latestAssessment?.allowed ?? []));

  let frozen = false;
  const freezeParts: string[] = [];
  if (latestCheckIn && daysBetween(latestCheckIn.date, today) < 5) {
    if (latestCheckIn.pain >= 4) freezeParts.push(`dor ${latestCheckIn.pain}/10`);
    if (latestCheckIn.swelling === 'moderate' || latestCheckIn.swelling === 'severe') {
      freezeParts.push(`inchaço ${latestCheckIn.swelling === 'severe' ? 'intenso' : 'moderado'}`);
    }
    if (latestCheckIn.instability) freezeParts.push('sensação de instabilidade');
    if (latestCheckIn.locking) freezeParts.push('travamento');
    frozen = freezeParts.length > 0;
  }

  const restrictions: string[] = [];
  if (latestAssessment?.restrictions.trim()) restrictions.push(latestAssessment.restrictions.trim());
  for (const c of conditions) {
    if (c.notes?.trim()) restrictions.push(`${c.label}: ${c.notes.trim()}`);
  }

  return {
    status,
    label: STATUS_LABELS[status],
    tone: STATUS_TONE[status],
    allowed,
    frozen,
    freezeReason: frozen
      ? `Sintomas recentes registrados (${freezeParts.join(', ')}). Recomendação: reduza o volume, evite carga no joelho e procure avaliação se persistirem.`
      : null,
    latestAssessment,
    latestCheckIn,
    hasConditions: conditions.length > 0,
    conditions,
    restrictions,
    explanation: STATUS_EXPLANATION[status],
  };
}

export function isCategoryAllowed(snapshot: SafetySnapshot, category: MovementCategory): boolean {
  if (isAdvisoryCategory(category)) return true;
  return snapshot.allowed.includes(category);
}

export type AccessLevel = 'recommended' | 'caution' | 'restricted';

export interface ExerciseAccess {
  allowed: boolean;
  level: AccessLevel;
  warning?: string;
  reason?: string;
}

/**
 * Access rules for one exercise, now expressed as recommendations:
 * - low-risk library work (upper body, core, upper mobility, light cardio)
 *   stays available without a professional assessment, with a caution;
 * - knee-loading and high-impact categories still need explicit allowance;
 * - physiotherapist-prescribed exercises stay visible, with a warning when
 *   recent symptoms were registered;
 * - recent worrying symptoms add a strong caution instead of hiding the whole
 *   library.
 */
export function exerciseAccess(exercise: Exercise, snapshot: SafetySnapshot): ExerciseAccess {
  if (exercise.source === 'physio' && exercise.authorized) {
    return snapshot.frozen
      ? {
          allowed: true,
          level: 'caution',
          warning:
            'Você registrou sintomas recentes. Siga apenas a orientação do seu fisioterapeuta e relate o que sentiu antes de aumentar qualquer coisa.',
        }
      : { allowed: true, level: 'recommended' };
  }

  const cleared = snapshot.allowed.includes(exercise.category);

  if (snapshot.frozen) {
    if (isAdvisoryCategory(exercise.category)) {
      return {
        allowed: true,
        level: 'caution',
        warning:
          'Sintomas recentes registrados. Mantenha apenas o que você tolera bem, reduza o volume e procure avaliação se dor, inchaço, instabilidade ou travamento persistirem.',
      };
    }
    return {
      allowed: false,
      level: 'restricted',
      reason:
        'Categoria que carrega o joelho ou envolve impacto, com sintomas recentes registrados. Aguarde avaliação profissional antes de retomar.',
    };
  }

  if (cleared) return { allowed: true, level: 'recommended' };

  if (isAdvisoryCategory(exercise.category)) {
    return {
      allowed: true,
      level: 'caution',
      warning:
        'Recomendação geral de baixo risco, não uma liberação clínica. Pare se houver dor no joelho, inchaço, instabilidade ou travamento.',
    };
  }

  return {
    allowed: false,
    level: 'restricted',
    reason: `A categoria "${CATEGORY_LABELS[exercise.category]}" exige avaliação profissional registrada. O VYORA não recomenda carga no joelho, impacto, corrida, saltos ou vôlei sem essa avaliação.`,
  };
}

export function safetyGuidance(snapshot: SafetySnapshot): string[] {
  const guidance: string[] = [];
  if (snapshot.status === 'not_assessed' || snapshot.status === 'unconfigured') {
    guidance.push(
      'Recomendações gerais de baixo risco seguem disponíveis. Para qualquer carga no joelho, impacto ou vôlei, registre a avaliação no Recovery Center.',
    );
  }
  if (snapshot.frozen) {
    guidance.push(
      'Se houve dor, inchaço, instabilidade ou travamento, reduza o volume e procure seu profissional antes de progredir.',
    );
  }
  if (snapshot.status === 'follow_up') {
    guidance.push('Priorize o que foi indicado pelo profissional responsável.');
  }
  if (snapshot.status === 'partial' || snapshot.status === 'cleared') {
    guidance.push('A liberação vale apenas para as categorias registradas - não para o vôlei por analogia.');
  }
  return guidance;
}

export const RETURN_TO_SPORT_NOTE =
  'A ausência de dor não significa recuperação completa, e caminhar bem não significa que o joelho está pronto para saltos ou mudanças de direção. O retorno ao vôlei exige avaliação profissional e critérios clínicos e funcionais.';
