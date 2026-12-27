import { describe, expect, it } from 'vitest';
import type { CheckIn, HydrationLog, Session, SetLog, SleepLog } from '../../db/types';
import { currentStreak, inRange, periodStats } from './progress';

const createdAt = '2026-03-01T08:00:00.000Z';

function session(overrides: Partial<Session> & { id: number }): Session {
  return { date: '2026-03-01', title: 'Sessão', status: 'planned', createdAt, ...overrides };
}

function checkIn(date: string, pain: number): CheckIn {
  return { date, pain, swelling: 'none', instability: false, locking: false, createdAt };
}

function sleep(date: string, bedTime: string, wakeTime: string): SleepLog {
  return { date, bedTime, wakeTime, quality: 3, createdAt };
}

function water(date: string, ml: number): HydrationLog {
  return { date, ml, createdAt };
}

function setLog(sessionId: number, reps: number, loadKg: number): SetLog {
  return {
    sessionId,
    exerciseId: 1,
    exerciseName: 'Agachamento',
    setIndex: 0,
    reps,
    loadKg,
    restSec: 60,
    rpe: 6,
    createdAt,
  };
}

describe('inRange', () => {
  it('includes both boundaries and excludes outside dates', () => {
    expect(inRange('2026-03-01', '2026-03-01', '2026-03-07')).toBe(true);
    expect(inRange('2026-03-07', '2026-03-01', '2026-03-07')).toBe(true);
    expect(inRange('2026-02-28', '2026-03-01', '2026-03-07')).toBe(false);
    expect(inRange('2026-03-08', '2026-03-01', '2026-03-07')).toBe(false);
  });
});

describe('periodStats', () => {
  it('describes a week of records without estimating missing data', () => {
    const sessions: Session[] = [
      session({ id: 1, date: '2026-03-01', status: 'completed', durationMin: 40, rpe: 7 }),
      session({ id: 2, date: '2026-03-02', status: 'planned' }),
      session({ id: 3, date: '2026-03-03', status: 'completed', durationMin: 30, rpe: 5 }),
      session({ id: 4, date: '2026-02-27', status: 'completed', durationMin: 60, rpe: 8 }),
    ];
    const setLogs: SetLog[] = [setLog(1, 10, 20), setLog(1, 10, 20), setLog(1, 10, 20), setLog(2, 10, 10), setLog(4, 10, 50)];
    const checkIns: CheckIn[] = [checkIn('2026-03-01', 4), checkIn('2026-03-02', 2), checkIn('2026-02-20', 9)];
    const nights: SleepLog[] = [sleep('2026-03-01', '23:00', '07:00'), sleep('2026-03-02', '00:00', '06:00')];
    const hydration: HydrationLog[] = [water('2026-03-01', 1000), water('2026-03-01', 500), water('2026-03-02', 2000)];

    const stats = periodStats(
      { sessions, setLogs, checkIns, sleep: nights, hydration },
      '2026-03-01',
      '2026-03-07',
    );

    expect(stats.days).toBe(7);
    expect(stats.plannedSessions).toBe(3);
    expect(stats.completedSessions).toBe(2);
    expect(stats.adherence).toBeCloseTo(2 / 3);
    expect(stats.trainingLoad).toBe(40 * 7 + 30 * 5);
    expect(stats.loggedSets).toBe(4);
    expect(stats.volumeKg).toBe(10 * 20 * 3 + 10 * 10);
    expect(stats.checkInDays).toBe(2);
    expect(stats.checkInCoverage).toBeCloseTo(2 / 7);
    expect(stats.avgPain).toBe(3);
    expect(stats.avgSleep).toBe(7);
    expect(stats.sleepNights).toBe(2);
    expect(stats.hydrationDays).toBe(2);
    expect(stats.hydrationPerDay).toBe(1750);
    expect(stats.activeDays).toBe(3);
    expect(stats.activeCoverage).toBeCloseTo(3 / 7);
  });

  it('returns nulls instead of zeros when nothing was registered', () => {
    const stats = periodStats(
      { sessions: [], setLogs: [], checkIns: [], sleep: [], hydration: [] },
      '2026-03-01',
      '2026-03-07',
    );

    expect(stats.days).toBe(7);
    expect(stats.adherence).toBeNull();
    expect(stats.avgPain).toBeNull();
    expect(stats.avgSleep).toBeNull();
    expect(stats.hydrationPerDay).toBeNull();
    expect(stats.volumeKg).toBe(0);
    expect(stats.activeCoverage).toBe(0);
  });
});

describe('currentStreak', () => {
  const today = '2026-03-03';

  it('counts consecutive days ending today', () => {
    expect(currentStreak(['2026-03-01', '2026-03-02', '2026-03-03'], today)).toBe(3);
  });

  it('keeps yesterday’s streak when today has no record yet', () => {
    expect(currentStreak(['2026-03-01', '2026-03-02'], today)).toBe(2);
  });

  it('stops at the first gap and ignores duplicates', () => {
    expect(currentStreak(['2026-03-03', '2026-03-03', '2026-03-01'], today)).toBe(1);
  });

  it('is zero without records', () => {
    expect(currentStreak([], today)).toBe(0);
  });
});
