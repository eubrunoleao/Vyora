import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Bell,
  Download,
  HardDrive,
  HeartPulse,
  Info,
  Lock,
  Plus,
  ShieldCheck,
  Smartphone,
  Share,
  Trash2,
  Upload,
  User,
} from "lucide-react";
import { db, updateSettings } from "../../db/db";
import { exportBackup, restoreBackup } from "../../db/backup";
import type { AppSettings, Experience, Profile } from "../../db/types";
import { nowISO, todayISO } from "../../lib/date";
import { cn } from "../../lib/cn";
import { SPORTS, type SportCategory } from "../shared/sports";
import { useProfile, useSettings } from "../shared/queries";
import { PageHeader } from "../shared/PageHeader";
import { CreateSportModal } from "../shared/CreateSportModal";
import {
  Badge,
  Button,
  Card,
  Chip,
  Field,
  Input,
  SectionHeader,
  Select,
  Textarea,
  Toggle,
} from "../../components/ui/primitives";
import { Modal } from "../../components/ui/Modal";
import { useToast } from "../../components/ui/Toast";

const EQUIPMENT = ["Nenhum", "Halteres", "Elásticos", "Barra fixa", "Kettlebell", "Bola de vôlei", "Bicicleta", "Esteira", "Academia completa"];
const FOOD_PREFS = ["Sem restrições", "Vegetariano", "Vegano", "Sem lactose", "Sem glúten", "Refeições simples", "Alta proteína"];
const FOCUS = ["Força funcional", "Mobilidade", "Condicionamento", "Coordenação", "Agilidade", "Saúde a longo prazo", "Rotina consistente"];

function toggle(list: string[], value: string): string[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export function Settings() {
  const profile = useProfile();
  const settings = useSettings();
  const toast = useToast();
  const [resetOpen, setResetOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [sportCreateOpen, setSportCreateOpen] = useState(false);
  const [sports, setSports] = useState(profile?.sports ?? []);
  const fileRef = useRef<HTMLInputElement>(null);
  const [storage, setStorage] = useState<{ usage: number | null; quota: number | null; persisted: boolean | null }>({
    usage: null,
    quota: null,
    persisted: null,
  });

  useEffect(() => {
    let alive = true;
    const load = async () => {
      if (!("storage" in navigator)) return;
      try {
        const estimate = await navigator.storage.estimate();
        const persisted = await navigator.storage.persisted();
        if (alive) {
          setStorage({ usage: estimate.usage ?? null, quota: estimate.quota ?? null, persisted });
        }
      } catch {
        // Storage API is optional; the app still works without it.
      }
    };
    void load();
    return () => {
      alive = false;
    };
  }, []);

  const requestPersistence = async () => {
    if (!("storage" in navigator) || !navigator.storage.persist) {
      toast("Este navegador não oferece armazenamento persistente.", "error");
      return;
    }
    const granted = await navigator.storage.persist();
    setStorage((current) => ({ ...current, persisted: granted }));
    toast(
      granted
        ? "Armazenamento persistente concedido."
        : "O navegador não concedeu. O backup JSON continua disponível.",
      granted ? "success" : "info",
    );
  };

  const formatBytes = (value: number | null) => {
    if (value == null) return "—";
    if (value < 1024 * 1024) return `${Math.max(1, Math.round(value / 1024))} KB`;
    return `${(value / 1024 / 1024).toFixed(1)} MB`;
  };

  const standalone =
    typeof window !== "undefined" &&
    (window.matchMedia("(display-mode: standalone)").matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true);

  const requestNotifications = async (value: boolean) => {
    if (!value) {
      await updateSettings({ notifications: false });
      return;
    }
    if (!("Notification" in window)) {
      toast("Este navegador não suporta notificações.", "error");
      return;
    }
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      await updateSettings({ notifications: true });
      toast("Notificações ativadas.");
    } else {
      await updateSettings({ notifications: false });
      toast("Permissão de notificação não concedida.", "error");
    }
  };

  const testNotification = async () => {
    if (!("Notification" in window) || Notification.permission !== "granted") {
      toast("Ative as notificações primeiro.", "error");
      return;
    }
    new Notification("VYORA", { body: "Notificações funcionando neste dispositivo." });
  };

  const exportData = async () => {
    const content = await exportBackup();
    const blob = new Blob([content], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `vyora-backup-${todayISO()}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
    toast("Backup exportado.");
  };

  const importData = async (file: File) => {
    setImporting(true);
    try {
      await restoreBackup(await file.text());
      toast("Backup restaurado. Recarregando…");
      window.setTimeout(() => window.location.reload(), 700);
    } catch (error) {
      console.error(error);
      toast("Não foi possível importar. Verifique se é um backup do VYORA.", "error");
    } finally {
      setImporting(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  };

  const resetAll = async () => {
    await db.delete();
    window.location.hash = "#/onboarding";
    window.location.reload();
  };

  const handleCreateSport = (data: { name: string; category: SportCategory }) => {
    setSports((current) => (current.includes(data.name) ? current : [...current, data.name]));
    toast(`Esporte "${data.name}" criado.`);
    setSportCreateOpen(false);
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <PageHeader eyebrow="Sistema" title="Settings" subtitle="Perfil, privacidade, notificações e instalação." />

      {profile && <ProfileForm profile={profile} sports={sports} setSports={setSports} setSportCreateOpen={setSportCreateOpen} />}

      {/* Notifications */}
      <Card className="p-5">
        <SectionHeader
          title="Notificações"
          subtitle="Opcionais. Sem mensagens de culpa por atividades não concluídas."
          action={<Badge tone={settings?.notifications ? "green" : "neutral"}>{settings?.notifications ? "Ativas" : "Desativadas"}</Badge>}
        />
        <div className="divide-y divide-line/60">
          <Toggle
            label="Permitir notificações"
            description="Pede permissão ao navegador. No iPhone, requer o app instalado na Tela de Início."
            checked={Boolean(settings?.notifications)}
            onChange={(value) => void requestNotifications(value)}
          />
          {(
            [
              ["hydration", "Hidratação", "Lembretes para registrar água ao longo do dia."],
              ["appointments", "Consultas", "Avisos de compromissos e consultas no calendário."],
              ["physio", "Fisioterapia", "Lembretes dos exercícios prescritos."],
              ["sleep", "Sono", "Aviso próximo do horário habitual de dormir."],
              ["training", "Atividades planejadas", "Sessões de treino marcadas para o dia."],
              ["weekly", "Organização da semana", "Um resumo semanal para planejar."],
            ] as const
          ).map(([key, label, description]) => (
            <Toggle
              key={key}
              label={label}
              description={description}
              checked={Boolean(settings?.reminders[key])}
              disabled={!settings?.notifications}
              onChange={(value) =>
                void updateSettings({ reminders: { ...(settings?.reminders ?? ({} as AppSettings["reminders"])), [key]: value } })
              }
            />
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Button size="sm" variant="secondary" onClick={() => void testNotification()}>
            <Bell size={13} /> Notificação de teste
          </Button>
          <span className="text-[10.5px] leading-relaxed text-muted/70">
            Nesta versão os lembretes funcionam com o app aberto. Notificações em segundo plano exigem um servidor de push.
          </span>
        </div>
      </Card>

      {/* Data */}
      <Card className="p-5">
        <SectionHeader
          title="Dados e privacidade"
          subtitle="Seus registros de saúde ficam no seu dispositivo, em IndexedDB."
          action={<Badge tone="purple"><Lock size={9} /> Local</Badge>}
        />
        <div className="grid gap-2 sm:grid-cols-3">
          <Button variant="secondary" onClick={() => void exportData()}>
            <Download size={14} /> Exportar backup
          </Button>
          <Button variant="secondary" loading={importing} onClick={() => fileRef.current?.click()}>
            <Upload size={14} /> Importar backup
          </Button>
          <Button variant="danger" onClick={() => setResetOpen(true)}>
            <Trash2 size={14} /> Apagar tudo
          </Button>
        </div>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void importData(file);
          }}
        />
        <p className="mt-3 text-[10.5px] leading-relaxed text-muted/70">
          O backup inclui perfil, condições clínicas, avaliações, check-ins e sessões. Guarde-o com cuidado: são
          informações sensíveis de saúde. Nenhum dado é enviado para servidores nesta versão.
        </p>
        <div className="mt-3 flex flex-wrap items-center gap-3 rounded-xl border border-line/70 bg-white/[0.02] px-3.5 py-3">
          <HardDrive size={15} className="shrink-0 text-primary-soft" />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium text-ink">Armazenamento nesta máquina</p>
            <p className="text-[10px] leading-relaxed text-muted">
              {formatBytes(storage.usage)} usados
              {storage.quota != null ? ` de ${formatBytes(storage.quota)}` : ""} ·{" "}
              {storage.persisted == null
                ? "IndexedDB local"
                : storage.persisted
                ? "persistente (protegido contra limpeza automática)"
                : "pode ser limpo pelo navegador se faltar espaço"}
            </p>
          </div>
          {storage.persisted === false && (
            <Button size="sm" variant="secondary" onClick={() => void requestPersistence()}>
              Tornar persistente
            </Button>
          )}
        </div>
      </Card>

      {/* App / install */}
      <Card className="p-5">
        <SectionHeader title="Aplicativo" subtitle="VYORA v1.0 · PWA instalável" />
        <div className="flex items-start gap-3 rounded-xl border border-line/70 bg-white/[0.02] px-3.5 py-3 text-[11.5px] leading-relaxed text-muted">
          <Smartphone size={17} className="mt-0.5 shrink-0 text-primary-soft" />
          <div className="text-[11.5px] leading-relaxed text-muted">
            <p className="font-medium text-ink">
              {standalone ? "Você está usando o app instalado." : "Instalar no iPhone"}
            </p>
            {standalone ? (
              <p className="mt-1">Modo standalone ativo. Os dados permanecem disponíveis offline.</p>
            ) : (
              <ol className="mt-1 list-decimal space-y-0.5 pl-4">
                <li>Abra o VYORA no Safari.</li>
                <li>Toque em Compartilhar (<Share size={11} className="inline" />).</li>
                <li>Escolha "Adicionar à Tela de Início".</li>
                <li>Abra pelo ícone do VYORA.</li>
              </ol>
            )}
          </div>
        </div>

        <div className="mt-3 flex items-start gap-3 rounded-xl border border-line/70 bg-white/[0.02] px-3.5 py-3 text-[11.5px] leading-relaxed text-muted">
          <ShieldCheck size={17} className="mt-0.5 shrink-0 text-emerald-300" />
          <div>
            <p className="font-medium text-ink">O que o VYORA é e não é</p>
            <p className="mt-1">
              É uma ferramenta de organização, acompanhamento e educação em saúde. Não diagnostica, não interpreta
              exame e não libera exercício para o joelho lesionado.
            </p>
            <Link
              to="/recovery"
              className="mt-1.5 inline-flex items-center gap-1 font-medium text-primary-soft hover:text-ink"
            >
              <HeartPulse size={12} /> Ver Recovery Center
            </Link>
          </div>
        </div>

        <p className="mt-3 flex items-center gap-1.5 text-[10.5px] text-muted/70">
          <Info size={11} /> Versão 1.0.0 · Fases 1–5 (fundação, perfil, módulos, inteligência e finalização)
        </p>
      </Card>

      <Modal
        open={resetOpen}
        onClose={() => setResetOpen(false)}
        title="Apagar todos os dados?"
        description="Perfil, avaliações, check-ins, treinos e histórico serão removidos deste dispositivo. Exporte um backup antes. Backups já salvos na sua conta Google não são apagados."
      >
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setResetOpen(false)}>
            Cancelar
          </Button>
          <Button variant="danger" onClick={() => void resetAll()}>
            Apagar tudo
          </Button>
        </div>
      </Modal>

      <CreateSportModal
        open={sportCreateOpen}
        onClose={() => setSportCreateOpen(false)}
        onCreate={handleCreateSport}
      />
    </div>
    );
}

function ProfileForm({
  profile,
  sports,
  setSports,
  setSportCreateOpen,
}: {
  profile: Profile;
  sports: string[];
  setSports: (value: string[]) => void;
  setSportCreateOpen: (open: boolean) => void;
}) {
  const toast = useToast();
  const [name, setName] = useState(profile.name);
  const [age, setAge] = useState(profile.age?.toString() ?? "");
  const [heightCm, setHeightCm] = useState(profile.heightCm?.toString() ?? "");
  const [weightKg, setWeightKg] = useState(profile.weightKg?.toString() ?? "");
  const [experience, setExperience] = useState<Experience>(profile.experience);
  const [weeklyDays, setWeeklyDays] = useState(profile.weeklyDays);
  const [sleepFrom, setSleepFrom] = useState(profile.sleepFrom);
  const [sleepTo, setSleepTo] = useState(profile.sleepTo);
  const customSports = sports.filter((item) => !SPORTS.includes(item));
  const allSports = [...SPORTS, ...customSports];
  const [equipment, setEquipment] = useState(profile.equipment);
  const [foodPreferences, setFoodPreferences] = useState(profile.foodPreferences);
  const [focus, setFocus] = useState(profile.focus);
  const [goal, setGoal] = useState(profile.goal);
  const [followUp, setFollowUp] = useState<Profile["clinicalFollowUp"]>(profile.clinicalFollowUp);
  const [clinicalNotes, setClinicalNotes] = useState(profile.clinicalNotes);
  const [saving, setSaving] = useState(false);

  const save = async () => {
    if (name.trim().length < 2) {
      toast("Informe seu nome.", "error");
      return;
    }
    const ageValue = age ? Number(age) : null;
    if (ageValue != null && (ageValue < 13 || ageValue > 100)) {
      toast("Idade entre 13 e 100.", "error");
      return;
    }
    const heightValue = heightCm ? Number(heightCm) : null;
    if (heightValue != null && (heightValue < 100 || heightValue > 250)) {
      toast("Altura em centímetros (100–250).", "error");
      return;
    }
    setSaving(true);
    try {
      await db.profile.put({
        ...profile,
        name: name.trim(),
        age: ageValue,
        heightCm: heightValue,
        weightKg: weightKg ? Number(weightKg) : null,
        experience,
        weeklyDays,
        sleepFrom,
        sleepTo,
        sports,
        equipment,
        foodPreferences,
        focus,
        goal: goal.trim(),
        clinicalFollowUp: followUp,
        clinicalNotes: clinicalNotes.trim(),
        updatedAt: nowISO(),
      });
      toast("Perfil atualizado.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Card className="p-5">
      <SectionHeader
        title="Perfil"
        subtitle="Dados usados para personalizar o app. Peso é opcional."
        action={<User size={15} className="text-muted" />}
      />
      <div className="space-y-4">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Nome" htmlFor="set-name" className="sm:col-span-2">
            <Input id="set-name" value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Idade" htmlFor="set-age">
            <Input id="set-age" inputMode="numeric" value={age} onChange={(e) => setAge(e.target.value.replace(/\D/g, "").slice(0, 3))} />
          </Field>
          <Field label="Altura (cm)" htmlFor="set-height">
            <Input id="set-height" inputMode="numeric" value={heightCm} onChange={(e) => setHeightCm(e.target.value.replace(/\D/g, "").slice(0, 3))} />
          </Field>
          <Field
            label="Peso (kg) · opcional"
            htmlFor="set-weight"
            hint="Não usamos peso para estimar gordura corporal."
          >
            <Input id="set-weight" inputMode="decimal" value={weightKg} onChange={(e) => setWeightKg(e.target.value.replace(/[^\d.,]/g, "").replace(",", "."))} />
          </Field>
          <Field label="Experiência" htmlFor="set-exp">
            <Select
              id="set-exp"
              value={experience}
              onChange={(e) => setExperience(e.target.value as Experience)}
            >
              <option value="iniciante">Iniciante</option>
              <option value="intermediario">Intermediário</option>
              <option value="avancado">Avançado</option>
            </Select>
          </Field>
          <Field label="Dias por semana" htmlFor="set-days">
            <Select id="set-days" value={String(weeklyDays)} onChange={(e) => setWeeklyDays(Number(e.target.value))}>
              {[1, 2, 3, 4, 5, 6, 7].map((n) => (
                <option key={n} value={n}>
                  {n} {n === 1 ? "dia" : "dias"}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Sono habitual">
            <div className="flex items-center gap-2">
              <Input type="time" aria-label="Dormir" value={sleepFrom} onChange={(e) => setSleepFrom(e.target.value)} />
              <span className="text-xs text-muted">até</span>
              <Input type="time" aria-label="Acordar" value={sleepTo} onChange={(e) => setSleepTo(e.target.value)} />
            </div>
          </Field>
        </div>

        <Field label="Esportes">
          <div className="flex flex-wrap gap-1.5">
            {allSports.map((item) => (
              <Chip key={item} selected={sports.includes(item)} onClick={() => setSports(toggle(sports, item))}>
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

        <Field label="Equipamentos">
          <div className="flex flex-wrap gap-1.5">
            {EQUIPMENT.map((item) => (
              <Chip key={item} selected={equipment.includes(item)} onClick={() => setEquipment(toggle(equipment, item))}>
                {item}
              </Chip>
            ))}
          </div>
        </Field>

        <Field label="Foco de desenvolvimento">
          <div className="flex flex-wrap gap-1.5">
            {FOCUS.map((item) => (
              <Chip key={item} selected={focus.includes(item)} onClick={() => setFocus(toggle(focus, item))}>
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
                selected={foodPreferences.includes(item)}
                onClick={() => setFoodPreferences(toggle(foodPreferences, item))}
              >
                {item}
              </Chip>
            ))}
          </div>
        </Field>

        <Field label="Objetivo geral" htmlFor="set-goal">
          <Textarea id="set-goal" value={goal} onChange={(e) => setGoal(e.target.value)} />
        </Field>

        <div className="rounded-xl border border-line/70 bg-white/[0.015] p-3.5">
          <p className="mb-2 flex items-center gap-1.5 text-[10.5px] font-semibold uppercase tracking-[0.12em] text-muted/70">
            <HeartPulse size={11} /> Contexto clínico
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            <Field label="Acompanhamento profissional" htmlFor="set-follow">
              <Select
                id="set-follow"
                value={followUp ?? ""}
                onChange={(e) => setFollowUp((e.target.value || null) as Profile["clinicalFollowUp"])}
              >
                <option value="">Não informado</option>
                <option value="sim">Sim</option>
                <option value="nao">Não</option>
                <option value="nao_sei">Não sei</option>
              </Select>
            </Field>
            <Field label="Restrições e observações" htmlFor="set-clinical" className="sm:col-span-1">
              <Textarea
                id="set-clinical"
                value={clinicalNotes}
                onChange={(e) => setClinicalNotes(e.target.value)}
                placeholder="Dor, amplitude limitada, orientações…"
              />
            </Field>
          </div>
          <p className={cn("mt-2 text-[10.5px] leading-relaxed text-muted/70")}>
            Condições, avaliações e exercícios prescritos são gerenciados no Recovery Center.
          </p>
        </div>

        <div className="flex justify-end">
          <Button onClick={() => void save()} loading={saving}>
            Salvar alterações
          </Button>
        </div>
      </div>
      </Card>
    );
}

