import { useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, ArrowRight, Check, HeartPulse, Lock, Plus, ShieldAlert, Sparkles } from 'lucide-react';
import { db, updateSettings } from '../../db/db';
import type { ConditionKind, Experience, Profile } from '../../db/types';
import { SPORTS, type SportCategory } from '../../features/shared/sports';
import { nowISO } from '../../lib/date';
import { cn } from '../../lib/cn';
import { Button, Chip, Field, Input, Select, Textarea } from '../../components/ui/primitives';
import { useToast } from '../../components/ui/Toast';
import { Logo } from '../../app/Shell';
import { useSettings } from '../shared/queries';
import { GoogleAccountConnect } from '../settings/GoogleBackup';
import { CreateSportModal } from '../shared/CreateSportModal';

const EQUIPMENT = ['Nenhum', 'Halteres', 'Elásticos', 'Barra fixa', 'Kettlebell', 'Bola de vôlei', 'Bicicleta', 'Esteira', 'Academia completa'];
const FOOD_PREFS = ['Sem restrições', 'Vegetariano', 'Vegano', 'Sem lactose', 'Sem glúten', 'Refeições simples', 'Alta proteína'];
const FOCUS = ['Força funcional', 'Mobilidade', 'Condicionamento', 'Coordenação', 'Agilidade', 'Saúde a longo prazo', 'Rotina consistente'];

const CONDITION_OPTIONS: Array<{ kind: ConditionKind; label: string; hint: string }> = [
  { kind: 'other', label: 'Outra condição', hint: 'Descreva nas observações' },
];

interface Draft {
  name: string;
  age: string;
  heightCm: string;
  weightKg: string;
  experience: Experience;
  goal: string;
  focus: string[];
  sports: string[];
  weeklyDays: number;
  equipment: string[];
  foodPreferences: string[];
  sleepFrom: string;
  sleepTo: string;
  conditions: ConditionKind[];
  surgery: string;
  treatment: string;
  followUp: 'sim' | 'nao' | 'nao_sei' | '';
  clinicalNotes: string;
}

const INITIAL: Draft = {
  name: '',
  age: '21',
  heightCm: '182',
  weightKg: '75',
  experience: 'intermediario',
  goal: '',
  focus: ['Força funcional', 'Mobilidade', 'Condicionamento'],
  sports: ['Vôlei'],
  weeklyDays: 3,
  equipment: ['Elásticos', 'Halteres'],
  foodPreferences: ['Sem restrições'],
  sleepFrom: '23:00',
  sleepTo: '07:00',
  conditions: [],
  surgery: '',
  treatment: '',
  followUp: '',
  clinicalNotes: '',
};

function toggle(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

function StepDots({ step, total }: { step: number; total: number }) {
  return (
    <div className="flex items-center gap-1.5" aria-label={`Etapa ${step} de ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className={cn(
            'h-1 rounded-full transition-all duration-300',
            i === step - 1 ? 'w-6 bg-primary-soft' : i < step - 1 ? 'w-3 bg-primary/60' : 'w-3 bg-line',
          )}
        />
      ))}
    </div>
  );
}

function StepShell({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="animate-fade-up">
      <h2 className="text-xl font-semibold tracking-[-0.02em] text-ink">{title}</h2>
      {description && <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{description}</p>}
      <div className="mt-5 space-y-4">{children}</div>
    </div>
  );
}

export function Onboarding() {
  const navigate = useNavigate();
  const toast = useToast();
  const settings = useSettings();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<Draft>(INITIAL);
  const [sportCreateOpen, setSportCreateOpen] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [consent, setConsent] = useState(false);
  const [saving, setSaving] = useState(false);

  const set = <K extends keyof Draft>(key: K, value: Draft[K]) => {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => {
      if (!current[key]) return current;
      const next = { ...current };
      delete next[key];
      return next;
    });
  };

  const validate = (): boolean => {
    const next: Record<string, string> = {};
    if (step === 1) {
      if (draft.name.trim().length < 2) next.name = 'Informe seu nome.';
      const age = Number(draft.age);
      if (!draft.age || Number.isNaN(age) || age < 13 || age > 100) next.age = 'Idade entre 13 e 100.';
      const height = Number(draft.heightCm);
      if (!draft.heightCm || Number.isNaN(height) || height < 100 || height > 250)
        next.heightCm = 'Altura em centímetros (100–250).';
      if (draft.weightKg) {
        const weight = Number(draft.weightKg);
        if (Number.isNaN(weight) || weight < 30 || weight > 300) next.weightKg = 'Peso entre 30 e 300 kg, ou deixe em branco.';
      }
    }
    if (step >= 4 && !consent) next.consent = 'É necessário confirmar que você entendeu os limites do VYORA.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const next = () => {
    if (!validate()) return;
    setStep((s) => Math.min(5, s + 1));
  };

  const back = () => {
    if (step === 0) return;
    setStep((s) => s - 1);
  };

  const finish = async () => {
    if (!validate()) {
      if (!consent) setStep(4);
      return;
    }
    setSaving(true);
    try {
      const profile: Profile = {
        id: 1,
        name: draft.name.trim(),
        age: draft.age ? Number(draft.age) : null,
        heightCm: draft.heightCm ? Number(draft.heightCm) : null,
        weightKg: draft.weightKg ? Number(draft.weightKg) : null,
        experience: draft.experience,
        sports: draft.sports,
        weeklyDays: draft.weeklyDays,
        equipment: draft.equipment,
        foodPreferences: draft.foodPreferences,
        sleepFrom: draft.sleepFrom,
        sleepTo: draft.sleepTo,
        goal: draft.goal.trim(),
        focus: draft.focus,
        clinicalFollowUp: draft.followUp || null,
        clinicalNotes: draft.clinicalNotes.trim(),
        updatedAt: nowISO(),
      };

      await db.transaction('rw', [db.profile, db.conditions, db.settings], async () => {
        await db.profile.put(profile);
        for (const kind of draft.conditions) {
          const option = CONDITION_OPTIONS.find((item) => item.kind === kind);
          await db.conditions.add({
            kind,
            label: option?.label ?? 'Condição registrada',
            notes: kind === 'other' ? draft.clinicalNotes.trim() || undefined : undefined,
            surgery: draft.surgery.trim() || undefined,
            treatment: draft.treatment.trim() || undefined,
            createdAt: nowISO(),
          });
        }
        const current = await db.settings.get(1);
        if (current) await db.settings.put({ ...current, onboardingDone: true, updatedAt: nowISO() });
      });

      toast('Perfil criado. Você já pode usar as recomendações gerais; registre avaliações no Recovery Center quando tiver.');
      navigate('/');
    } catch (error) {
      console.error(error);
      toast('Não foi possível salvar o perfil. Tente novamente.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateSport = (data: { name: string; category: SportCategory }) => {
    set('sports', toggle(draft.sports, data.name));
    setSportCreateOpen(false);
  };

  const totalSteps = 5;

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="mx-auto flex w-full max-w-2xl items-center justify-between px-5 pb-2 pt-6 safe-t">
        <Logo />
        {step > 0 && <StepDots step={step} total={totalSteps} />}
      </header>

      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 pb-8 pt-4">
        {step === 0 && (
          <div className="flex flex-1 flex-col justify-center py-6 animate-fade-up">
            <div className="mb-6 inline-flex w-fit items-center gap-2 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-[10.5px] font-medium uppercase tracking-[0.12em] text-primary-soft">
              <Sparkles size={12} />
              Personal Performance & Lifestyle
            </div>
            <h1 className="text-balance text-3xl font-semibold leading-[1.12] tracking-[-0.03em] text-ink sm:text-4xl">
              Não construir o maior corpo.
              <br />
              <span className="bg-gradient-to-r from-primary-soft to-accent bg-clip-text text-transparent">
                Construir um corpo funcional.
              </span>
            </h1>
            <p className="mt-4 max-w-lg text-[13.5px] leading-relaxed text-muted">
              Equilibrado, saudável, ágil e preparado para a vida. O VYORA organiza treino, recuperação,
              alimentação e hábitos em um único sistema pessoal.
            </p>

            <div className="mt-7 grid gap-2 sm:grid-cols-3">
              {[
                { icon: HeartPulse, title: 'Saúde primeiro', text: 'Respeitando suas limitações clínicas.' },
                { icon: ShieldAlert, title: 'Sem presunções', text: 'Recomendações com base científica, sem substituir avaliação.' },
                { icon: Lock, title: 'Dados locais', text: 'Privacidade por padrão, no seu aparelho.' },
              ].map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-xl border border-line/70 bg-card/60 p-3.5">
                  <Icon size={16} className="text-primary-soft" />
                  <p className="mt-2 text-xs font-medium text-ink">{title}</p>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-muted">{text}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 max-w-sm">
              <Field label="Como você quer ser chamado?" htmlFor="ob-name">
                <Input
                  id="ob-name"
                  value={draft.name}
                  onChange={(e) => set('name', e.target.value)}
                  placeholder="Seu primeiro nome"
                  autoComplete="given-name"
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      setStep(1);
                    }
                  }}
                />
              </Field>
            </div>

            <div className="mt-6 flex items-center gap-3">
              <Button
                size="lg"
                onClick={() => {
                  if (draft.name.trim().length < 2) {
                    setErrors({ name: 'Informe seu nome para começar.' });
                    setStep(1);
                    return;
                  }
                  setStep(1);
                }}
              >
                Começar configuração
                <ArrowRight size={16} />
              </Button>
            </div>
            <p className="mt-3 text-[11px] text-muted/70">
              Leva menos de 3 minutos. Você pode pular informações não essenciais.
            </p>
          </div>
        )}

        {step === 1 && (
          <StepShell
            title="Seus dados básicos"
            description="Usamos esses dados apenas para contextualizar seus registros. Nada é enviado para fora deste dispositivo."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Nome" htmlFor="ob-name-2" error={errors.name} className="sm:col-span-2">
                <Input id="ob-name-2" value={draft.name} onChange={(e) => set('name', e.target.value)} />
              </Field>
              <Field label="Idade" htmlFor="ob-age" error={errors.age}>
                <Input
                  id="ob-age"
                  inputMode="numeric"
                  value={draft.age}
                  onChange={(e) => set('age', e.target.value.replace(/\D/g, '').slice(0, 3))}
                />
              </Field>
              <Field label="Altura (cm)" htmlFor="ob-height" error={errors.heightCm}>
                <Input
                  id="ob-height"
                  inputMode="numeric"
                  value={draft.heightCm}
                  onChange={(e) => set('heightCm', e.target.value.replace(/\D/g, '').slice(0, 3))}
                />
              </Field>
              <Field
                label="Peso aproximado (kg)"
                hint="Opcional. Nunca calculamos percentual de gordura a partir dele."
                htmlFor="ob-weight"
                error={errors.weightKg}
              >
                <Input
                  id="ob-weight"
                  inputMode="decimal"
                  value={draft.weightKg}
                  onChange={(e) => set('weightKg', e.target.value.replace(/[^\d.,]/g, '').replace(',', '.'))}
                  placeholder="Opcional"
                />
              </Field>
              <Field label="Experiência com treino" htmlFor="ob-exp">
                <Select
                  id="ob-exp"
                  value={draft.experience}
                  onChange={(e) => set('experience', e.target.value as Experience)}
                >
                  <option value="iniciante">Iniciante</option>
                  <option value="intermediario">Intermediário</option>
                  <option value="avancado">Avançado</option>
                </Select>
              </Field>
            </div>
          </StepShell>
        )}

        {step === 2 && (
          <StepShell
            title="Objetivo e rotina"
            description="Escolha o que importa para você. O VYORA não vai aumentar volume ou intensidade por conta própria."
          >
            <Field label="Objetivo geral" htmlFor="ob-goal" hint="Ex.: físico esguio, funcional e condicionado para jogar vôlei com segurança.">
              <Textarea
                id="ob-goal"
                value={draft.goal}
                onChange={(e) => set('goal', e.target.value)}
                placeholder="Descreva seu objetivo em poucas palavras"
              />
            </Field>

            <Field label="O que você quer desenvolver">
              <div className="flex flex-wrap gap-1.5">
                {FOCUS.map((item) => (
                  <Chip key={item} selected={draft.focus.includes(item)} onClick={() => set('focus', toggle(draft.focus, item))}>
                    {item}
                  </Chip>
                ))}
              </div>
            </Field>

            <Field label="Esportes e atividades">
              <div className="flex flex-wrap gap-1.5">
                {SPORTS.map((item) => (
                  <Chip key={item} selected={draft.sports.includes(item)} onClick={() => set('sports', toggle(draft.sports, item))}>
                    {item}
                  </Chip>
                ))}
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setSportCreateOpen(true)}
                  className="h-7"
                >
                  <Plus size={11} /> + Criar
                </Button>
              </div>
            </Field>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Dias disponíveis por semana" htmlFor="ob-days">
                <Select
                  id="ob-days"
                  value={String(draft.weeklyDays)}
                  onChange={(e) => set('weeklyDays', Number(e.target.value))}
                >
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                    <option key={n} value={n}>
                      {n} {n === 1 ? 'dia' : 'dias'}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Horário habitual de sono">
                <div className="flex items-center gap-2">
                  <Input
                    type="time"
                    aria-label="Hora de dormir"
                    value={draft.sleepFrom}
                    onChange={(e) => set('sleepFrom', e.target.value)}
                  />
                  <span className="text-xs text-muted">até</span>
                  <Input
                    type="time"
                    aria-label="Hora de acordar"
                    value={draft.sleepTo}
                    onChange={(e) => set('sleepTo', e.target.value)}
                  />
                </div>
              </Field>
            </div>

            <Field label="Equipamentos disponíveis">
              <div className="flex flex-wrap gap-1.5">
                {EQUIPMENT.map((item) => (
                  <Chip key={item} selected={draft.equipment.includes(item)} onClick={() => set('equipment', toggle(draft.equipment, item))}>
                    {item}
                  </Chip>
                ))}
              </div>
            </Field>

            <Field label="Preferências alimentares">
              <div className="flex flex-wrap gap-1.5">
                {FOOD_PREFS.map((item) => (
                  <Chip
                    key={item}
                    selected={draft.foodPreferences.includes(item)}
                    onClick={() => set('foodPreferences', toggle(draft.foodPreferences, item))}
                  >
                    {item}
                  </Chip>
                ))}
              </div>
            </Field>
          </StepShell>
        )}

        {step === 3 && (
          <StepShell
            title="Saúde e limitações"
            description="Essas informações ajudam o VYORA a recomendar com segurança. Elas não substituem uma avaliação profissional."
          >
            <Field label="Condições conhecidas">
              <div className="grid gap-2">
                {CONDITION_OPTIONS.map((option) => {
                  const selected = draft.conditions.includes(option.kind);
                  return (
                    <button
                      key={option.kind}
                      type="button"
                      onClick={() => set('conditions', toggle(draft.conditions, option.kind) as ConditionKind[])}
                      className={cn(
                        'flex items-center justify-between rounded-xl border px-3.5 py-3 text-left transition',
                        selected
                          ? 'border-primary/50 bg-primary/10'
                          : 'border-line bg-white/[0.02] hover:border-line hover:bg-white/[0.04]',
                      )}
                    >
                      <span>
                        <span className="block text-[13px] font-medium text-ink">{option.label}</span>
                        <span className="block text-[11px] text-muted">{option.hint}</span>
                      </span>
                      <span
                        className={cn(
                          'flex h-5 w-5 items-center justify-center rounded-full border transition',
                          selected ? 'border-primary bg-primary text-white' : 'border-line text-transparent',
                        )}
                      >
                        <Check size={12} />
                      </span>
                    </button>
                  );
                })}
              </div>
            </Field>

            <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] px-3.5 py-3 text-[11.5px] leading-relaxed text-amber-100/90">
              <ShieldAlert size={15} className="mt-0.5 shrink-0 text-amber-300" />
              <span>
                O VYORA não diagnostica lesões nem interpreta exames. Você recebe recomendações gerais de baixo risco;
                cargas no joelho, impacto e vôlei dependem de avaliação profissional registrada no Recovery Center.
              </span>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Cirurgia realizada" htmlFor="ob-surgery" hint="Deixe em branco se não houve.">
                <Input
                  id="ob-surgery"
                  value={draft.surgery}
                  onChange={(e) => set('surgery', e.target.value)}
                  placeholder="Ex.: cirurgia de joelho em 2024"
                />
              </Field>
              <Field label="Tratamento atual" htmlFor="ob-treatment" hint="Fisioterapia, orientações, medicação...">
                <Input
                  id="ob-treatment"
                  value={draft.treatment}
                  onChange={(e) => set('treatment', e.target.value)}
                  placeholder="Ex.: fisioterapia 2x por semana"
                />
              </Field>
            </div>

            <Field label="Você está em acompanhamento com ortopedista ou fisioterapeuta?" htmlFor="ob-follow">
              <Select
                id="ob-follow"
                value={draft.followUp}
                onChange={(e) => set('followUp', e.target.value as Draft['followUp'])}
              >
                <option value="">Selecione (opcional)</option>
                <option value="sim">Sim</option>
                <option value="nao">Não</option>
                <option value="nao_sei">Não sei</option>
              </Select>
            </Field>

            <Field
              label="Observações"
              htmlFor="ob-notes"
              hint="O que você sente, o que já foi orientado, dúvidas para levar à consulta."
            >
              <Textarea
                id="ob-notes"
                value={draft.clinicalNotes}
                onChange={(e) => set('clinicalNotes', e.target.value)}
                placeholder="Ex.: dor ao subir escadas, orientação para evitar impacto, dúvidas para a próxima consulta."
              />
            </Field>
          </StepShell>
        )}

        {step === 4 && (
          <StepShell title="Revisão" description="Confira o que será salvo no seu perfil local.">
            <div className="divide-y divide-line/60 rounded-xl border border-line/70 bg-card/60 px-4">
              {[
                ['Nome', draft.name || '—'],
                ['Idade', draft.age ? `${draft.age} anos` : '—'],
                ['Altura', draft.heightCm ? `${draft.heightCm} cm` : '—'],
                ['Peso', draft.weightKg ? `${draft.weightKg} kg (opcional)` : 'Não informado'],
                ['Experiência', draft.experience === 'iniciante' ? 'Iniciante' : draft.experience === 'intermediario' ? 'Intermediário' : 'Avançado'],
                ['Esportes', draft.sports.join(', ') || '—'],
                ['Foco', draft.focus.join(', ') || '—'],
                ['Disponibilidade', `${draft.weeklyDays} dias por semana`],
                ['Condições', CONDITION_OPTIONS.filter((o) => draft.conditions.includes(o.kind)).map((o) => o.label).join(', ') || 'Nenhuma registrada'],
                ['Acompanhamento', draft.followUp === 'sim' ? 'Sim' : draft.followUp === 'nao' ? 'Não' : draft.followUp === 'nao_sei' ? 'Não sei' : 'Não informado'],
              ].map(([label, value]) => (
                <div key={label} className="flex items-start justify-between gap-4 py-2.5 text-xs">
                  <span className="shrink-0 text-muted">{label}</span>
                  <span className="text-right text-ink">{value}</span>
                </div>
              ))}
            </div>

            <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line/70 bg-white/[0.02] px-3.5 py-3">
              <input
                type="checkbox"
                checked={consent}
                onChange={(e) => {
                  setConsent(e.target.checked);
                  setErrors((c) => ({ ...c, consent: '' }));
                }}
                className="mt-0.5 h-4 w-4 shrink-0 accent-[#8065C9]"
              />
              <span className="text-[11.5px] leading-relaxed text-muted">
                Entendo que o VYORA é uma ferramenta de organização e acompanhamento, não um serviço médico,
                e que não substitui ortopedistas, fisioterapeutas ou nutricionistas.
              </span>
            </label>
            {errors.consent && <p className="-mt-2 text-[11px] text-red-300">{errors.consent}</p>}
          </StepShell>
        )}

        {step === 5 && (
          <StepShell
            title="Conta e backup"
            description="Opcional. Conecte sua conta Google apenas para guardar e restaurar seus dados. Você pode fazer isso depois em Settings."
          >
            {settings ? (
              <GoogleAccountConnect settings={settings} onUpdate={updateSettings} compact />
            ) : (
              <p className="text-xs text-muted">Carregando configurações…</p>
            )}
          </StepShell>
        )}

        {step > 0 && (
          <div className="mt-8 flex flex-wrap items-center justify-between gap-3 border-t border-line/60 pt-4 safe-b">
            <Button variant="ghost" onClick={back} disabled={saving}>
              <ArrowLeft size={15} />
              Voltar
            </Button>
            {step < 5 ? (
              <Button onClick={next}>
                Continuar
                <ArrowRight size={15} />
              </Button>
            ) : (
              <div className="flex flex-wrap items-center justify-end gap-2">
                <Button variant="ghost" onClick={() => void finish()} disabled={saving}>
                  Agora não
                </Button>
                <Button onClick={() => void finish()} loading={saving}>
                  Concluir configuração
                  <Check size={15} />
                </Button>
              </div>
            )}
          </div>
        )}
      </main>

      <CreateSportModal
        open={sportCreateOpen}
        onClose={() => setSportCreateOpen(false)}
        onCreate={handleCreateSport}
      />
    </div>
  );
}
