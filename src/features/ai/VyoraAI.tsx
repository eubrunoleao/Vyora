import { useEffect, useRef, useState } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { SendHorizontal, Sparkles, Trash2 } from "lucide-react";
import { db } from "../../db/db";
import { nowISO, todayISO } from "../../lib/date";
import { useProfile, useSafety } from "../shared/queries";
import { PageHeader } from "../shared/PageHeader";
import { Badge, Button, Card, Chip } from "../../components/ui/primitives";
import { useToast } from "../../components/ui/Toast";
import {
  askAssistant,
  buildAiContext,
  SUGGESTED_PROMPTS,
  type AiContext,
} from "../../lib/ai";
import { cn } from "../../lib/cn";

export function VyoraAI() {
  const profile = useProfile();
  const safety = useSafety();
  const toast = useToast();

  const messages = useLiveQuery(() => db.aiMessages.orderBy('id').toArray(), [], []);
  const sessions = useLiveQuery(() => db.sessions.toArray(), [], []);
  const checkIns = useLiveQuery(() => db.checkIns.orderBy('date').reverse().toArray(), [], []);
  const sleep = useLiveQuery(() => db.sleep.orderBy('date').reverse().toArray(), [], []);
  const hydration = useLiveQuery(() => db.hydration.toArray(), [], []);
  const meals = useLiveQuery(() => db.meals.toArray(), [], []);
  const assessments = useLiveQuery(() => db.assessments.orderBy('date').reverse().toArray(), [], []);
  const guidelines = useLiveQuery(() => db.guidelines.orderBy('date').reverse().toArray(), [], []);
  const metrics = useLiveQuery(() => db.performanceMetrics.orderBy('date').reverse().toArray(), [], []);
  const volleyballLogs = useLiveQuery(() => db.volleyballLogs.toArray(), [], []);

  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages.length, thinking]);

  const send = async (raw: string) => {
    const question = raw.trim();
    if (!question || thinking) return;
    setInput('');
    await db.aiMessages.add({ role: 'user', text: question, createdAt: nowISO() });
    setThinking(true);
    await new Promise((resolve) => setTimeout(resolve, 450));

    const context: AiContext = buildAiContext(
      profile?.name?.split(' ')[0] ?? 'você',
      todayISO(),
      {
        label: safety.label,
        frozen: safety.frozen,
        allowed: safety.allowed,
      },
      sessions ?? [],
      checkIns ?? [],
      sleep ?? [],
      hydration ?? [],
      meals ?? [],
      assessments ?? [],
      guidelines ?? [],
      metrics ?? [],
      volleyballLogs ?? [],
    );

    const { reply } = await askAssistant(question, context);
    await db.aiMessages.add({ role: 'assistant', text: reply, createdAt: nowISO() });
    setThinking(false);
  };

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5">
      <PageHeader
        eyebrow="Assistente"
        title="Vyora AI"
        subtitle="Responde sobre treino, exercícios e indicadores a partir dos seus registros. Sem modelo local."
        action={<Badge tone="purple"><Sparkles size={9} /> Remoto</Badge>}
      />

      <Card className="flex min-h-[62dvh] flex-col overflow-hidden">
        <div className="flex items-center justify-between border-b border-line/60 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-b from-primary/25 to-primary/5 text-primary-soft ring-1 ring-inset ring-primary/20">
              <Sparkles size={15} />
            </span>
            <div>
              <p className="text-[12.5px] font-medium text-ink">Assistente VYORA</p>
              <p className="text-[10px] text-muted">Via proxy de API remota · sem modelo pesado local · não diagnostica nem prescreve</p>
            </div>
          </div>
          {messages.length > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={async () => {
                await db.aiMessages.clear();
                toast('Conversa limpa.', 'info');
              }}
            >
              <Trash2 size={13} /> Limpar
            </Button>
          )}
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
          {messages.length === 0 && (
            <div className="flex flex-col items-center py-6 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary-soft ring-1 ring-inset ring-primary/15">
                <Sparkles size={20} />
              </div>
              <p className="mt-3 text-[13.5px] font-medium text-ink">Olá{profile?.name ? `, ${profile.name.split(' ')[0]}` : ''}.</p>
              <p className="mt-1 max-w-sm text-[11.5px] leading-relaxed text-muted">
                Posso resumir seus registros de treino, exercícios e indicadores. Nunca diagnostico, nunca libero
                exercício e nunca prescrevo reabilitação.
              </p>
              <div className="mt-4 flex max-w-md flex-wrap justify-center gap-1.5">
                {SUGGESTED_PROMPTS.map((prompt) => (
                  <Chip key={prompt} onClick={() => void send(prompt)}>
                    {prompt}
                  </Chip>
                ))}
              </div>
            </div>
          )}

          {messages.map((message) => (
            <div
              key={message.id}
              className={cn('flex gap-2.5', message.role === 'user' ? 'justify-end' : 'justify-start')}
            >
              {message.role === 'assistant' && (
                <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-primary/15 text-primary-soft">
                  <Sparkles size={12} />
                </span>
              )}
              <div
                className={cn(
                  'max-w-[85%] whitespace-pre-line rounded-2xl px-3.5 py-2.5 text-[12px] leading-relaxed',
                  message.role === 'user'
                    ? 'rounded-br-md bg-primary/85 text-white'
                    : 'rounded-bl-md border border-line/70 bg-white/[0.03] text-muted',
                )}
              >
                {message.text}
              </div>
            </div>
          ))}

          {thinking && (
            <div className="flex items-center gap-2.5">
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-primary/15 text-primary-soft">
                <Sparkles size={12} />
              </span>
              <div className="flex gap-1 rounded-2xl rounded-bl-md border border-line/70 bg-white/[0.03] px-3.5 py-3">
                {[0, 1, 2].map((dot) => (
                  <span
                    key={dot}
                    className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary-soft/70"
                    style={{ animationDelay: `${dot * 150}ms` }}
                  />
                ))}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        <div className="border-t border-line/60 px-3 py-3 safe-b">
          <div className="flex items-end gap-2">
            <textarea
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault();
                  void send(input);
                }
              }}
              rows={1}
              placeholder="Pergunte sobre seus registros, treino ou indicadores…"
              aria-label="Mensagem para o Vyora AI"
              className="max-h-32 min-h-10 flex-1 resize-none rounded-xl border border-line bg-[#120F1B] px-3.5 py-2.5 text-[12.5px] text-ink outline-none transition placeholder:text-muted/50 focus:border-primary/60 focus:ring-2 focus:ring-primary/20"
            />
            <Button
              size="icon"
              aria-label="Enviar"
              disabled={input.trim().length === 0 || thinking}
              onClick={() => void send(input)}
            >
              <SendHorizontal size={16} />
            </Button>
          </div>
          <p className="mt-2 px-1 text-[9.5px] leading-relaxed text-muted/60">
            Assistente via proxy de API remota, sem modelo local. Não é um serviço médico: não diagnostica, não
            libera exercício e não prescreve. Em caso de sintomas importantes, procure seu profissional de saúde.
          </p>
        </div>
      </Card>
    </div>
  );
}
