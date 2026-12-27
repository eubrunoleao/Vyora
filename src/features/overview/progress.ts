import type { CheckIn, HydrationLog, Session, SetLog, SleepLog } from '../../db/types';
import { addDays, daysBetween, sleepHours } from '../../lib/date';

/**
 * Pure progress math for the Overview dashboard.
 *
 * Every number here is a direct description of what was registered in a
 * period: no estimates, projections or health conclusions. Periods with no
 * records produce `null` instead of a misleading zero.
 */

export interface ProgressInput {
  sessions: Session[];
  setLogs: SetLog[];
  checkIns: CheckIn[];
  sleep: SleepLog[];
  hydration: HydrationLog[];
}

export interface ProgressStats {
  /** Calendar days in the period (inclusive). */
  days: number;
  /** Sessions dated in the period, whatever their status. */
  plannedSessions: number;
  completedSessions: number;
  /** Completed / planned, or null when nothing was planned. */
  adherence: number | null;
  /** Session-RPE load: duration (min) × RPE of completed sessions. */
  trainingLoad: number;
  loggedSets: number;
  /** Sum of load (kg) × reps across logged sets. */
  volumeKg: number;
  checkInDays: number;
  checkInCoverage: number;
  avgPain: number | null;
  avgSleep: number | null;
  sleepNights: number;
  /** Average ml per day that had at least one hydration log. */
  hydrationPerDay: number | null;
  hydrationDays: number;
  /** Days with at least one record of any kind. */
  activeDays: number;
  activeCoverage: number;
}

export function inRange(date: string, start: string, end: string): boolean {
  return date >= start && date <= end;
}

export function average(values: number[]): number | null {
  if (values.length === 0) return null;
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

function uniqueDays(records: Array<{ date: string }>): number {
  return new Set(records.map((record) => record.date)).size;
}

function ratio(part: number, total: number): number {
  return total > 0 ? part / total : 0;
}

export function periodStats(input: ProgressInput, start: string, end: string): ProgressStats {
  const days = Math.max(0, daysBetween(start, end) + 1);

  const sessions = input.sessions.filter((session) => inRange(session.date, start, end));
  const completed = sessions.filter((session) => session.status === 'completed');
  const checkIns = input.checkIns.filter((checkIn) => inRange(checkIn.date, start, end));
  const sleep = input.sleep.filter((night) => inRange(night.date, start, end));
  const hydration = input.hydration.filter((log) => inRange(log.date, start, end));

  // Set logs only carry the session id, so the session date is the source of truth.
  const sessionDate = new Map<number, string>();
  for (const session of input.sessions) {
    if (session.id != null) sessionDate.set(session.id, session.date);
  }
  const setLogs = input.setLogs.filter((log) => {
    const date = sessionDate.get(log.sessionId);
    return date != null && inRange(date, start, end);
  });

  const trainingLoad = completed.reduce(
    (sum, session) => sum + (session.durationMin ?? 0) * (session.rpe ?? 0),
    0,
  );
  const volumeKg = setLogs.reduce((sum, log) => sum + log.loadKg * log.reps, 0);
  const hydrationDays = uniqueDays(hydration);
  const hydrationTotal = hydration.reduce((sum, log) => sum + log.ml, 0);

  const activeDates = new Set<string>();
  for (const session of sessions) activeDates.add(session.date);
  for (const checkIn of checkIns) activeDates.add(checkIn.date);
  for (const night of sleep) activeDates.add(night.date);
  for (const log of hydration) activeDates.add(log.date);

  return {
    days,
    plannedSessions: sessions.length,
    completedSessions: completed.length,
    adherence: sessions.length > 0 ? completed.length / sessions.length : null,
    trainingLoad,
    loggedSets: setLogs.length,
    volumeKg,
    checkInDays: uniqueDays(checkIns),
    checkInCoverage: ratio(uniqueDays(checkIns), days),
    avgPain: average(checkIns.map((checkIn) => checkIn.pain)),
    avgSleep: average(sleep.map((night) => sleepHours(night.bedTime, night.wakeTime))),
    sleepNights: sleep.length,
    hydrationPerDay: hydrationDays > 0 ? hydrationTotal / hydrationDays : null,
    hydrationDays,
    activeDays: activeDates.size,
    activeCoverage: ratio(activeDates.size, days),
  };
}

/**
 * Consecutive days with at least one record, counting back from today.
 * If nothing was logged today yet, the streak still runs from yesterday so
 * it doesn't drop to zero before the day is over.
 */
export function currentStreak(dates: Iterable<string>, today: string): number {
  const logged = new Set(dates);
  let cursor = logged.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (logged.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}
