import { useEffect, useState } from 'react';
import { useLiveQuery } from 'dexie-react-hooks';
import { ShieldAlert } from 'lucide-react';
import { db } from '../../db/db';
import type { SwellingLevel } from '../../db/types';
import { nowISO, todayISO } from '../../lib/date';
import { cn } from '../../lib/cn';
import { Button, Field, Select, Textarea } from '../../components/ui/primitives';
import { Modal } from '../../components/ui/Modal';
import { useToast } from '../../components/ui/Toast';
import { SWELLING_LABELS } from '../../domain/labels';

export function CheckInModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const toast = useToast();
  const today = todayISO();
  const existing = useLiveQuery(() => db.checkIns.where('date').equals(today).first(), [today]);

  const [pain, setPain] = useState(0);
  const [swelling, setSwelling] = useState<SwellingLevel>('none');
  const [instability, setInstability] = useState(false);
  const [locking, setLocking] = useState(false);
  const [notes, setNotes] = useState('');

  useEffect(() => {
    if (!open) return;
    setPain(existing?.pain ?? 0);
    setSwelling(existing?.swelling ?? 'none');
    setInstability(existing?.instability ?? false);
    setLocking(existing?.locking ?? false);
    setNotes(existing?.notes ?? '');
    // Only re-sync when the modal opens or today's record arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, existing?.id]);

  const concerning = pain >= 4 || swelling === 'moderate' || swelling === 'severe' || instability || locking;

  const save = async () => {
    const record = {
      date: today,
      pain,
      swelling,
      instability,
      locking,
      notes: notes.trim() || undefined,
      createdAt: nowISO(),
    };
    if (existing?.id != null) await db.checkIns.update(existing.id, record);
    else await db.checkIns.add(record);
    toast(
      concerning
        ? 'Check-in salvo. Sintomas registrados: reduza o volume até avaliação profissional.'
        : 'Check-in salvo.',
      concerning ? 'info' : 'success',
    );
    onClose();
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={existing ? 'Atualizar check-in de hoje' : 'Check-in de recuperação'}
      description="Registre como o joelho está hoje. Uma entrada por dia."
    >
      <div className="space-y-5">
        <div>
          <div className="mb-2 flex items-end justify-between">
            <label htmlFor="pain" className="text-xs font-medium text-muted">
              Dor no momento (0–10)
            </label>
            <span className="text-lg font-semibold leading-none text-ink tnum">{pain}</span>
          </div>
          <input
            id="pain"
            type="range"
            min={0}
            max={10}
            step={1}
            value={pain}
            onChange={(e) => setPain(Number(e.target.value))}
            className="h-1.5 w-full cursor-pointer appearance-none rounded-full bg-line accent-[#8065C9]"
          />
          <div className="mt-1 flex justify-between text-[10px] text-muted/70">
            <span>Sem dor</span>
            <span>Moderada</span>
            <span>Intensa</span>
          </div>
        </div>

        <Field label="Inchaço percebido" htmlFor="swelling">
          <Select id="swelling" value={swelling} onChange={(e) => setSwelling(e.target.value as SwellingLevel)}>
            {Object.entries(SWELLING_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </Field>

        <div className="grid gap-2 sm:grid-cols-2">
          <CheckToggle
            label="Sensação de instabilidade"
            hint="O joelho “falhou” ou pareceu frouxo"
            checked={instability}
            onChange={setInstability}
          />
          <CheckToggle
            label="Travamento"
            hint="Dificuldade para estender ou dobrar"
            checked={locking}
            onChange={setLocking}
          />
        </div>

        <Field label="Observações (opcional)" htmlFor="checkin-notes">
          <Textarea
            id="checkin-notes"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="O que você fez hoje, quando sentiu, o que melhorou ou piorou…"
          />
        </Field>

        {concerning && (
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/25 bg-amber-400/[0.06] px-3.5 py-3 text-[11.5px] leading-relaxed text-amber-100/90">
            <ShieldAlert size={15} className="mt-0.5 shrink-0 text-amber-300" />
            <span>
              Esses sintomas merecem atenção profissional. O VYORA vai pausar progressões de treino, mas não
              diagnostica nem substitui seu ortopedista ou fisioterapeuta.
            </span>
          </div>
        )}

        <Button className="w-full" onClick={() => void save()}>
          Salvar check-in
        </Button>
      </div>
    </Modal>
  );
}

function CheckToggle({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (value: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={cn(
        'rounded-xl border px-3.5 py-3 text-left transition',
        checked ? 'border-amber-400/35 bg-amber-400/[0.07]' : 'border-line bg-white/[0.02] hover:bg-white/[0.04]',
      )}
    >
      <span className="flex items-center gap-2">
        <span
          className={cn(
            'flex h-4 w-4 items-center justify-center rounded border transition',
            checked ? 'border-amber-300 bg-amber-300 text-[#1A120A]' : 'border-line',
          )}
        >
          {checked && (
            <svg width="10" height="10" viewBox="0 0 12 12" fill="none" aria-hidden>
              <path d="M2 6.5L4.5 9L10 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
          )}
        </span>
        <span className="text-[12.5px] font-medium text-ink">{label}</span>
      </span>
      <span className="mt-1 block pl-6 text-[10.5px] leading-relaxed text-muted">{hint}</span>
    </button>
  );
}
