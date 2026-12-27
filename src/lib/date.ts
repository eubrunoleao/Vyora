import { addDays as dfAddDays, differenceInCalendarDays, format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

/** Local-time ISO date (YYYY-MM-DD). Never uses UTC, to avoid off-by-one days. */
export function iso(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseDate(value: string): Date {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y ?? 1970, (m ?? 1) - 1, d ?? 1);
}

export function todayISO(): string {
  return iso();
}

export function nowISO(): string {
  return new Date().toISOString();
}

export function addDays(value: string, days: number): string {
  return iso(dfAddDays(parseDate(value), days));
}

/** Monday-based start of the week containing `value`. */
export function startOfWeek(value: string = todayISO()): string {
  const d = parseDate(value);
  const day = d.getDay(); // 0 sunday
  const diff = day === 0 ? -6 : 1 - day;
  return addDays(value, diff);
}

export function weekDays(start: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

export function daysBetween(a: string, b: string): number {
  return differenceInCalendarDays(parseDate(b), parseDate(a));
}

/** True when `value` is within the last `n` days (inclusive of today). */
export function isWithinDays(value: string, n: number, reference: string = todayISO()): boolean {
  const diff = daysBetween(value, reference);
  return diff >= 0 && diff < n;
}

export function formatLong(value: string): string {
  return format(parseDate(value), "EEEE, d 'de' MMMM", { locale: ptBR });
}

export function formatMedium(value: string): string {
  return format(parseDate(value), "d 'de' MMM', yyyy", { locale: ptBR });
}

export function formatShort(value: string): string {
  return format(parseDate(value), 'dd MMM', { locale: ptBR });
}

export function weekdayShort(value: string): string {
  return format(parseDate(value), 'EEEEEE', { locale: ptBR });
}

export function dayNumber(value: string): string {
  return format(parseDate(value), 'd');
}

export function monthLabel(value: string): string {
  return format(parseDate(value), 'MMMM', { locale: ptBR });
}

export function greeting(date: Date = new Date()): string {
  const h = date.getHours();
  if (h < 6) return 'Boa madrugada';
  if (h < 12) return 'Bom dia';
  if (h < 19) return 'Boa tarde';
  return 'Boa noite';
}

export function formatTime(value: string | undefined): string {
  return value && value.length >= 5 ? value.slice(0, 5) : '';
}

export function durationLabel(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return m === 0 ? `${h} h` : `${h} h ${m} min`;
}

/** Hours between bedtime and wake time, handling overnight spans. */
export function sleepHours(bed: string, wake: string): number {
  const [bh = 0, bm = 0] = bed.split(':').map(Number);
  const [wh = 0, wm = 0] = wake.split(':').map(Number);
  let minutes = wh * 60 + wm - (bh * 60 + bm);
  if (minutes <= 0) minutes += 24 * 60;
  return Math.round((minutes / 60) * 10) / 10;
}
