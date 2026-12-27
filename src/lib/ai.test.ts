import { describe, expect, it, vi, beforeEach, afterEach } from 'vitest';
import { askAssistant, buildAiContext, SUGGESTED_PROMPTS } from './ai';

const baseContext = {
  name: 'Bruno da Silva',
  today: '2026-12-20',
  safety: { label: 'Não avaliado', frozen: false, allowed: [] },
  sessions: [],
  checkIns: [],
  sleep: [],
  hydration: [],
  meals: [],
  assessments: [],
  guidelines: [],
  metrics: [],
  volleyballLogs: [],
};

const ORIGINAL_URL = process.env.VITE_AI_API_URL;
const ORIGINAL_KEY = process.env.VITE_AI_API_KEY;

function env(url: string, key: string) {
  process.env.VITE_AI_API_URL = url;
  process.env.VITE_AI_API_KEY = key;
}

function mockFetch(res: Response) {
  vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(res)));
}

beforeEach(() => {
  env('https://proxy.vyora.example.com', 'test-key');
  mockFetch(
    new Response(JSON.stringify({ reply: 'resposta padrão' }), { status: 200 }),
  );
});

afterEach(() => {
  process.env.VITE_AI_API_URL = ORIGINAL_URL;
  process.env.VITE_AI_API_KEY = ORIGINAL_KEY;
  vi.unstubAllGlobals();
});

describe('buildAiContext', () => {
  it('monta contexto compacto a partir dos registros', () => {
    const ctx = buildAiContext(
      baseContext.name,
      baseContext.today,
      baseContext.safety,
      [
        { date: '2026-12-18', status: 'completed' },
        { date: '2026-12-20', status: 'planned' },
      ],
      [{ date: '2026-12-19', pain: 3 }, { date: '2026-12-18', pain: 1 }],
      [{ date: '2026-12-20', bedTime: '23:00', wakeTime: '07:00' }],
      [{ date: '2026-12-20', ml: 1500 }],
      [{ date: '2026-12-19' }],
      [{ date: '2026-12-01' }],
      [{ date: '2026-12-05' }],
      [{ date: '2026-12-10' }],
      [{ date: '2026-12-15' }],
    );

    expect(ctx.name).toBe('Bruno');
    expect(ctx.today).toBe('2026-12-20');
    expect(ctx.safety.label).toBe('Não avaliado');
    expect(ctx.safety.frozen).toBe(false);
    expect(ctx.week.sessions).toBe(1);
    expect(ctx.week.avgPain).toBe(2);
    expect(ctx.week.sleepAvg).toBe(8);
    expect(ctx.week.waterLiters).toBe(1.5);
    expect(ctx.latest.assessments).toBe(1);
    expect(ctx.latest.metrics).toBe(1);
    expect(ctx.latest.volleyballLogs).toBe(1);
  });

  it('usa valores vazios quando não há registros', () => {
    const ctx = buildAiContext('Ana', '2026-12-20', baseContext.safety);
    expect(ctx.week.sessions).toBe(0);
    expect(ctx.week.avgPain).toBeNull();
    expect(ctx.week.sleepAvg).toBeNull();
    expect(ctx.latest.assessments).toBe(0);
    expect(ctx.latest.guidelines).toBe(0);
  });
});

describe('SUGGESTED_PROMPTS', () => {
  it('não é vazio', () => {
    expect(Array.isArray(SUGGESTED_PROMPTS) && SUGGESTED_PROMPTS.length > 0).toBe(true);
  });
});

describe('askAssistant', () => {
  it('envia pergunta e contexto ao proxy e devolve a resposta', async () => {
    mockFetch(
      new Response(JSON.stringify({ reply: 'Você registrou 2 sessões nesta semana.' }), { status: 200 }),
    );

    const result = await askAssistant(
      'Resuma minha semana',
      buildAiContext(
        baseContext.name,
        baseContext.today,
        baseContext.safety,
        baseContext.sessions,
        baseContext.checkIns,
        baseContext.sleep,
        baseContext.hydration,
        baseContext.meals,
        baseContext.assessments,
        baseContext.guidelines,
        baseContext.metrics,
        baseContext.volleyballLogs,
      ),
    );

    expect(fetch).toHaveBeenCalledTimes(1);
    const [url, init] = (fetch as ReturnType<typeof vi.fn>).mock.calls[0]!;
    expect(url).toBe('https://proxy.vyora.example.com/ai/chat');
    expect(init.method).toBe('POST');
    expect(init.body).toContain('Resuma minha semana');
    expect(init.body).toContain('"name":"Bruno"');
    expect(init.headers).toMatchObject({ 'Content-Type': 'application/json' });
    expect(init.headers).toMatchObject({ Authorization: 'Bearer test-key' });
    expect(result.reply).toBe('Você registrou 2 sessões nesta semana.');
    expect(result.error).toBeUndefined();
  });

  it('sanitiza respostas que tentam diagnosticar', async () => {
    mockFetch(new Response(JSON.stringify({ reply: 'Você tem tendinite no joelho, faça isso.' }), { status: 200 }));

    const result = await askAssistant(
      'Como está meu joelho?',
      buildAiContext(
        baseContext.name,
        baseContext.today,
        baseContext.safety,
        baseContext.sessions,
        baseContext.checkIns,
        baseContext.sleep,
        baseContext.hydration,
        baseContext.meals,
        baseContext.assessments,
        baseContext.guidelines,
        baseContext.metrics,
        baseContext.volleyballLogs,
      ),
    );

    expect(result.reply).toContain('Não posso responder isso');
    expect(result.reply).toContain('não diagnostica');
    expect(result.reply).not.toContain('tendinite');
  });

  it('sanitiza respostas que tentam prescrever ou liberar treino', async () => {
    mockFetch(new Response(JSON.stringify({ reply: 'Você está liberado para correr e agachar.' }), { status: 200 }));

    const result = await askAssistant(
      'Posso correr?',
      buildAiContext(
        baseContext.name,
        baseContext.today,
        baseContext.safety,
        baseContext.sessions,
        baseContext.checkIns,
        baseContext.sleep,
        baseContext.hydration,
        baseContext.meals,
        baseContext.assessments,
        baseContext.guidelines,
        baseContext.metrics,
        baseContext.volleyballLogs,
      ),
    );

    expect(result.reply).toContain('Não posso responder isso');
    expect(result.reply).toContain('não prescreve');
    expect(result.reply).not.toContain('correr');
  });

  it('retorna mensagem segura quando a URL não está configurada', async () => {
    env('', '');
    const result = await askAssistant('x', buildAiContext(
        baseContext.name,
        baseContext.today,
        baseContext.safety,
        baseContext.sessions,
        baseContext.checkIns,
        baseContext.sleep,
        baseContext.hydration,
        baseContext.meals,
        baseContext.assessments,
        baseContext.guidelines,
        baseContext.metrics,
        baseContext.volleyballLogs,
      ));

    expect(result.error).toBe('not_configured');
    expect(result.reply).toContain('não está disponível');
    expect(fetch).not.toHaveBeenCalled();
  });

  it('retorna mensagem segura em erro de rede', async () => {
    vi.stubGlobal('fetch', vi.fn(() => Promise.reject(new TypeError('Failed to fetch'))));
    const result = await askAssistant('x', buildAiContext(
        baseContext.name,
        baseContext.today,
        baseContext.safety,
        baseContext.sessions,
        baseContext.checkIns,
        baseContext.sleep,
        baseContext.hydration,
        baseContext.meals,
        baseContext.assessments,
        baseContext.guidelines,
        baseContext.metrics,
        baseContext.volleyballLogs,
      ));

    expect(result.error).toBe('fetch_error');
    expect(result.reply).toContain('Não foi possível alcançar');
  });
});
