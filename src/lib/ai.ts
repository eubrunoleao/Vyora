/**
 * VYORA AI — cliente leve do assistente via proxy remoto.
 *
 * Não há modelo local nem biblioteca de regras pesada no dispositivo.
 * Este cliente apenas:
 * 1. Monta um contexto compacto (somente resumos, nunca registros brutos)
 *    a partir dos dados locais do usuário.
 * 2. Envia a pergunta para o backend proxy configurado em VITE_AI_API_URL.
 * 3. Aplica uma camada de segurança cliente sobre a resposta: nunca permite
 *    diagnóstico, prescrição de exercício/medicamento nem liberação clínica.
 *
 * O modelo e o prompt de sistema ficam no proxy. O contrato esperado é:
 *   POST {VITE_AI_API_URL}/ai/chat  body: { question, context }
 *   resposta: { reply: string }
 *
 * Variáveis de ambiente:
 *   VITE_AI_API_URL  URL base do proxy de IA (ex. https://api.seudominio.com/ai)
 *   VITE_AI_API_KEY  chave opcional, enviada como Bearer
 */

import { addDays, sleepHours, startOfWeek } from './date';

export interface AiContext {
  name: string;
  today: string;
  safety: {
    label: string;
    frozen: boolean;
    allowedCount: number;
  };
  week: {
    sessions: number;
    checkIns: number;
    avgPain: number | null;
    sleepAvg: number | null;
    waterLiters: number;
    meals: number;
  };
  latest: {
    assessments: number;
    guidelines: number;
    metrics: number;
    volleyballLogs: number;
  };
}

export interface SafetyLike {
  label: string;
  frozen: boolean;
  allowed: string[];
}

export const SUGGESTED_PROMPTS: string[] = [
  'Resuma minha semana',
  'Como estão meus indicadores?',
  'Posso ver meus exercícios autorizados?',
  'Organize minha rotina de hoje',
  'Prepare perguntas para minha consulta',
];

const DEFAULT_TIMEOUT_MS = 30_000;
const CHAT_PATH = '/ai/chat';

function getConfig() {
  const base = (import.meta.env.VITE_AI_API_URL ?? '').replace(/\/$/, '');
  const key = import.meta.env.VITE_AI_API_KEY ?? '';
  return { base, key };
}

/**
 * Contexto leve enviado ao proxy: apenas agregados, suficientes para o
 * assistente responder sobre treino, exercícios e indicadores sem expor
 * registros brutos.
 */
export function buildAiContext(
  name: string,
  today: string,
  safety: SafetyLike,
  sessions: Array<{ date: string; status: string }> = [],
  checkIns: Array<{ date: string; pain: number }> = [],
  sleep: Array<{ date: string; bedTime: string; wakeTime: string }> = [],
  hydration: Array<{ date: string; ml: number }> = [],
  meals: Array<{ date: string }> = [],
  assessments: Array<{ date: string }> = [],
  guidelines: Array<{ date: string }> = [],
  metrics: Array<{ date: string }> = [],
  volleyballLogs: Array<{ date: string }> = [],
): AiContext {
  const weekStart = startOfWeek(today);
  const weekSessions = sessions.filter((s) => s.date >= weekStart && s.status === 'completed');
  const weekCheckIns = checkIns.filter((c) => c.date >= weekStart);
  const weekSleep = sleep.filter((s) => s.date >= weekStart);
  const weekWater = hydration.filter((h) => h.date >= weekStart);
  const weekMeals = meals.filter((m) => m.date >= weekStart);

  const pain14 = checkIns.filter((c) => c.date >= addDays(today, -13)).map((c) => c.pain);
  const avgPain = average(pain14);
  const sleepAvg = average(weekSleep.map((s) => sleepHours(s.bedTime, s.wakeTime)));
  const waterLiters = weekWater.reduce((sum, h) => sum + h.ml, 0) / 1000;

  return {
    name: (name.split(' ')[0] ?? 'você'),
    today,
    safety: {
      label: safety.label,
      frozen: Boolean(safety.frozen),
      allowedCount: safety.allowed.length,
    },
    week: {
      sessions: weekSessions.length,
      checkIns: weekCheckIns.length,
      avgPain,
      sleepAvg,
      waterLiters: Math.round(waterLiters * 10) / 10,
      meals: weekMeals.length,
    },
    latest: {
      assessments: assessments.length,
      guidelines: guidelines.length,
      metrics: metrics.length,
      volleyballLogs: volleyballLogs.length,
    },
  };
}

function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return Math.round((values.reduce((sum, value) => sum + value, 0) / values.length) * 10) / 10;
}

/**
 * Padrões que indicam que a resposta ultrapassou os limites do VYORA:
 * diagnóstico, prescrição de exercício/medicamento ou liberação clínica.
 * Quando algum casal, a resposta é substituída por uma recusa segura.
 */
const RED_FLAG = /diagnostic|você tem|lesão de|ruptura|tendinite|bursite|prescrev|receit|tome |use este|faça esse|faça esses|recomendo que você faça|está liberado|liberado para|pode voltar|pode correr|pode saltar|pode jogar|pode treinar|sem contraindicação/i;

function sanitizeReply(text: string): string {
  if (!text || RED_FLAG.test(text)) {
    return 'Não posso responder isso. O assistente VYORA não diagnostica, não prescreve exercícios nem libera treino. Pergunte sobre seus registros de treino, exercícios ou indicadores, ou leve suas dúvidas ao seu profissional de saúde.';
  }
  return text.trim();
}

export function aiUnavailableMessage(): string {
  return [
    'O assistente VYORA não está disponível no momento.',
    'Configure VITE_AI_API_URL apontando para o seu backend proxy de IA (não há modelo local no app).',
    'Enquanto isso, use os registros do app (Overview, Recovery, Performance e Evolution Center) para acompanhar treino, exercícios e indicadores.',
    'O VYORA não diagnostica e não prescreve.',
  ].join('\n');
}

export interface AskResult {
  reply: string;
  error?: 'not_configured' | 'timeout' | 'fetch_error';
}

export async function askAssistant(question: string, context: AiContext): Promise<AskResult> {
  const { base, key } = getConfig();
  if (!base) {
    return { reply: aiUnavailableMessage(), error: 'not_configured' };
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  try {
    const res = await fetch(`${base}${CHAT_PATH}`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(key ? { Authorization: `Bearer ${key}` } : {}),
      },
      body: JSON.stringify({ question, context }),
      signal: controller.signal,
    });

    if (!res.ok) {
      throw new Error(`HTTP ${res.status}`);
    }

    const data = (await res.json()) as { reply?: string };
    return { reply: sanitizeReply(data.reply ?? '') };
  } catch (err) {
    if (err instanceof Error && err.name === 'AbortError') {
      return {
        reply: `${aiUnavailableMessage()}\n\nA requisição excedeu o tempo limite. Tente novamente.`,
        error: 'timeout',
      };
    }
    return {
      reply: `${aiUnavailableMessage()}\n\nNão foi possível alcançar o serviço de IA. Verifique sua conexão e a URL do proxy.`,
      error: 'fetch_error',
    };
  } finally {
    clearTimeout(timeout);
  }
}
