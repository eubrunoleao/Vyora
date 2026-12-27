import { describe, expect, it } from 'vitest';
import {
  elapsedSeconds,
  formatDuration,
  fromDateTimeLocal,
  minutesBetween,
  timeOfDay,
  toDateTimeLocal,
} from './time';

describe('formatDuration', () => {
  it('formats under an hour as MM:SS', () => {
    expect(formatDuration(0)).toBe('00:00');
    expect(formatDuration(5)).toBe('00:05');
    expect(formatDuration(65)).toBe('01:05');
    expect(formatDuration(3599)).toBe('59:59');
  });

  it('formats an hour or more as H:MM:SS', () => {
    expect(formatDuration(3600)).toBe('1:00:00');
    expect(formatDuration(3725)).toBe('1:02:05');
  });

  it('never goes negative', () => {
    expect(formatDuration(-10)).toBe('00:00');
  });
});

describe('elapsedSeconds', () => {
  const start = '2026-12-21T10:00:00.000Z';

  it('is zero without a start', () => {
    expect(elapsedSeconds(undefined, undefined, Date.now())).toBe(0);
  });

  it('counts to now while running', () => {
    const now = new Date(start).getTime() + 90_000;
    expect(elapsedSeconds(start, undefined, now)).toBe(90);
  });

  it('uses the end timestamp when finished', () => {
    expect(elapsedSeconds(start, '2026-12-21T10:05:30.000Z', Date.now())).toBe(330);
  });

  it('ignores invalid dates', () => {
    expect(elapsedSeconds('não é data', undefined, Date.now())).toBe(0);
  });
});

describe('minutesBetween', () => {
  it('is undefined without both ends', () => {
    expect(minutesBetween('2026-12-21T10:00:00.000Z', undefined)).toBeUndefined();
  });

  it('rounds to the nearest minute with a minimum of 1', () => {
    expect(minutesBetween('2026-12-21T10:00:00.000Z', '2026-12-21T10:20:00.000Z')).toBe(20);
    expect(minutesBetween('2026-12-21T10:00:00.000Z', '2026-12-21T10:00:20.000Z')).toBe(1);
  });

  it('returns 0 when end equals start', () => {
    expect(minutesBetween('2026-12-21T10:00:00.000Z', '2026-12-21T10:00:00.000Z')).toBe(0);
  });
});

describe('datetime-local conversion', () => {
  it('round-trips through the local timezone', () => {
    const iso = '2026-12-21T13:45:00.000Z';
    const local = toDateTimeLocal(iso);
    expect(local).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(fromDateTimeLocal(local)).toBe(iso);
  });

  it('handles empty and invalid values', () => {
    expect(toDateTimeLocal(undefined)).toBe('');
    expect(fromDateTimeLocal('')).toBeUndefined();
  });
});

describe('timeOfDay', () => {
  it('returns an empty string without a value', () => {
    expect(timeOfDay(undefined)).toBe('');
  });

  it('returns HH:MM for a valid instant', () => {
    expect(timeOfDay('2026-12-21T10:07:00.000Z')).toMatch(/^\d{2}:\d{2}$/);
  });
});
