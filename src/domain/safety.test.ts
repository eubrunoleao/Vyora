import { describe, expect, it } from 'vitest';
import type { Assessment, CheckIn, Condition, Exercise } from '../db/types';
import { deriveSafety, exerciseAccess, isCategoryAllowed } from './safety';

const TODAY = '2026-12-20';

function condition(over: Partial<Condition> = {}): Condition {
  return { kind: 'acl', label: 'Ruptura de LCA', createdAt: '2026-01-01T00:00:00Z', ...over };
}

function assessment(over: Partial<Assessment> = {}): Assessment {
  return {
    date: '2026-12-01',
    professional: 'Dra. Marina',
    specialty: 'fisioterapeuta',
    summary: '',
    clearance: 'partial',
    allowed: [],
    restrictions: '',
    createdAt: '2026-12-01T00:00:00Z',
    ...over,
  };
}

function checkIn(over: Partial<CheckIn> = {}): CheckIn {
  return {
    date: TODAY,
    pain: 0,
    swelling: 'none',
    instability: false,
    locking: false,
    createdAt: `${TODAY}T10:00:00Z`,
    ...over,
  };
}

function exercise(over: Partial<Exercise> = {}): Exercise {
  return {
    name: 'Remada com elástico',
    category: 'strength_upper',
    capacity: 'Força de puxar',
    description: '',
    technique: '',
    equipment: ['Elástico'],
    restrictions: '',
    source: 'library',
    authorized: true,
    createdAt: '2026-01-01T00:00:00Z',
    ...over,
  };
}

const base = { conditions: [condition()], assessments: [], checkIns: [], today: TODAY };

describe('deriveSafety', () => {
  it('assume no clearance when nothing is registered', () => {
    const s = deriveSafety(base);
    expect(s.status).toBe('not_assessed');
    expect(s.allowed).toEqual([]);
    expect(isCategoryAllowed(s, 'strength_upper')).toBe(true);
    expect(isCategoryAllowed(s, 'strength_lower')).toBe(false);
    expect(isCategoryAllowed(s, 'education')).toBe(true);
  });

  it('opens only the categories the professional allowed', () => {
    const s = deriveSafety({
      ...base,
      assessments: [assessment({ clearance: 'partial', allowed: ['strength_upper', 'core'] })],
    });
    expect(s.status).toBe('partial');
    expect(isCategoryAllowed(s, 'strength_upper')).toBe(true);
    expect(isCategoryAllowed(s, 'core')).toBe(true);
    expect(isCategoryAllowed(s, 'strength_lower')).toBe(false);
    expect(isCategoryAllowed(s, 'volleyball')).toBe(false);
  });

  it('does not infer permission from a "cleared" state with no categories', () => {
    const s = deriveSafety({ ...base, assessments: [assessment({ clearance: 'cleared', allowed: [] })] });
    expect(s.status).toBe('cleared');
    expect(isCategoryAllowed(s, 'strength_lower')).toBe(false);
    expect(isCategoryAllowed(s, 'volleyball')).toBe(false);
  });

  it('keeps follow-up limited to what was listed for knee-loading categories', () => {
    const s = deriveSafety({
      ...base,
      assessments: [assessment({ clearance: 'follow_up', allowed: ['mobility_upper'] })],
    });
    expect(s.status).toBe('follow_up');
    expect(isCategoryAllowed(s, 'mobility_upper')).toBe(true);
    expect(isCategoryAllowed(s, 'strength_upper')).toBe(true);
    expect(isCategoryAllowed(s, 'strength_lower')).toBe(false);
    expect(isCategoryAllowed(s, 'volleyball')).toBe(false);
  });

  it('uses the most recent assessment', () => {
    const s = deriveSafety({
      ...base,
      assessments: [
        assessment({ date: '2026-10-01', clearance: 'cleared', allowed: ['strength_lower'] }),
        assessment({ date: '2026-12-10', clearance: 'follow_up', allowed: [] }),
      ],
    });
    expect(s.status).toBe('follow_up');
    expect(isCategoryAllowed(s, 'strength_lower')).toBe(false);
  });

  it('deduplicates allowed categories', () => {
    const s = deriveSafety({
      ...base,
      assessments: [assessment({ allowed: ['core', 'core'] })],
    });
    expect(s.allowed).toEqual(['core']);
  });

  it('freezes on a recent high-pain check-in', () => {
    const s = deriveSafety({ ...base, checkIns: [checkIn({ pain: 5 })] });
    expect(s.frozen).toBe(true);
    expect(s.freezeReason).toContain('dor 5/10');
  });

  it('freezes on recent swelling, instability or locking', () => {
    expect(deriveSafety({ ...base, checkIns: [checkIn({ swelling: 'moderate' })] }).frozen).toBe(true);
    expect(deriveSafety({ ...base, checkIns: [checkIn({ instability: true })] }).frozen).toBe(true);
    expect(deriveSafety({ ...base, checkIns: [checkIn({ locking: true })] }).frozen).toBe(true);
  });

  it('does not freeze on mild symptoms', () => {
    const s = deriveSafety({
      ...base,
      checkIns: [checkIn({ pain: 3, swelling: 'mild' })],
    });
    expect(s.frozen).toBe(false);
  });

  it('does not freeze on an old check-in', () => {
    const s = deriveSafety({
      ...base,
      checkIns: [checkIn({ date: '2026-11-30', pain: 8, swelling: 'severe' })],
    });
    expect(s.frozen).toBe(false);
  });
});

describe('exerciseAccess', () => {
  const partialUpper = deriveSafety({
    ...base,
    assessments: [assessment({ allowed: ['strength_upper'] })],
  });

  it('allows an exercise whose category is authorized', () => {
    expect(exerciseAccess(exercise(), partialUpper).allowed).toBe(true);
  });

  it('blocks a category the professional did not authorize', () => {
    const access = exerciseAccess(exercise({ category: 'plyometrics' }), partialUpper);
    expect(access.allowed).toBe(false);
    expect(access.reason).toBeTruthy();
  });

  it('keeps physiotherapist-prescribed exercises available', () => {
    const prescribed = exercise({
      source: 'physio',
      category: 'strength_lower',
      authorized: true,
      prescribedBy: 'Dr. Paulo',
    });
    expect(exerciseAccess(prescribed, partialUpper).allowed).toBe(true);
  });

  it('still allows prescribed exercises when frozen but warns', () => {
    const frozen = deriveSafety({ ...base, checkIns: [checkIn({ pain: 6 })] });
    const prescribed = exercise({ source: 'physio', authorized: true });
    const access = exerciseAccess(prescribed, frozen);
    expect(access.allowed).toBe(true);
    expect(access.warning).toBeTruthy();
  });

  it('keeps low-risk library exercises with a caution when frozen', () => {
    const frozen = deriveSafety({
      ...base,
      assessments: [assessment({ allowed: ['strength_upper'] })],
      checkIns: [checkIn({ pain: 6 })],
    });
    const access = exerciseAccess(exercise(), frozen);
    expect(access.allowed).toBe(true);
    expect(access.level).toBe('caution');
    expect(access.warning).toBeTruthy();
  });

  it('restricts knee-loading exercises when frozen', () => {
    const frozen = deriveSafety({
      ...base,
      assessments: [assessment({ allowed: ['strength_lower'] })],
      checkIns: [checkIn({ pain: 6 })],
    });
    const access = exerciseAccess(exercise({ category: 'strength_lower' }), frozen);
    expect(access.allowed).toBe(false);
    expect(access.level).toBe('restricted');
  });

  it('shows general low-risk recommendations without an assessment', () => {
    const s = deriveSafety(base);
    const access = exerciseAccess(exercise(), s);
    expect(access.allowed).toBe(true);
    expect(access.level).toBe('caution');
    expect(access.warning).toBeTruthy();
  });
});
