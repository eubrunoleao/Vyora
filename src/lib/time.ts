/** Utilitários de tempo para sessões de treino (timestamps em ISO UTC). */

function pad(value: number): string {
  return String(value).padStart(2, '0');
}

/** Segundos entre dois instantes ISO; 0 se inválido ou negativo. */
export function elapsedSeconds(startedAt?: string, endedAt?: string, now: number = Date.now()): number {
  if (!startedAt) return 0;
  const start = new Date(startedAt).getTime();
  if (Number.isNaN(start)) return 0;
  const end = endedAt ? new Date(endedAt).getTime() : now;
  if (Number.isNaN(end)) return 0;
  return Math.max(0, Math.floor((end - start) / 1000));
}

/** MM:SS ou H:MM:SS. */
export function formatDuration(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

/** Minutos arredondados entre início e fim (mínimo 1 quando houver algum tempo). */
export function minutesBetween(startedAt?: string, endedAt?: string): number | undefined {
  if (!startedAt || !endedAt) return undefined;
  const seconds = elapsedSeconds(startedAt, endedAt, new Date(endedAt).getTime());
  if (seconds <= 0) return 0;
  return Math.max(1, Math.round(seconds / 60));
}

/** ISO → valor de <input type="datetime-local"> no fuso local. */
export function toDateTimeLocal(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Valor de <input type="datetime-local"> (hora local) → ISO UTC. */
export function fromDateTimeLocal(value: string): string | undefined {
  if (!value) return undefined;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
}

/** HH:MM local de um instante ISO. */
export function timeOfDay(iso?: string): string {
  if (!iso) return '';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
