import { describe, expect, it } from 'vitest';
import { Table } from 'dexie';
import { db } from './db';
import type { Session, SetLog, CustomExerciseRecord } from './types';
import { nowISO } from '../lib/date';

function indexKeyPaths(table: Table<any, any, any>) {
  return table.schema.indexes
    .map((i) => (Array.isArray(i.keyPath) ? i.keyPath : [i.keyPath]))
    .flat();
}

describe('DB migration v4', () => {
  it('atualiza para a versão 4 do schema', () => {
    expect(db.verno).toBe(4);
  });

  it('sessions tem índice scheduledAt', () => {
    expect(indexKeyPaths(db.sessions)).toContain('scheduledAt');
  });

  it('setLogs tem índice completed', () => {
    expect(indexKeyPaths(db.setLogs)).toContain('completed');
  });

  it('customExercises tem índices favorite e hidden', () => {
    const paths = indexKeyPaths(db.customExercises);
    expect(paths).toContain('favorite');
    expect(paths).toContain('hidden');
  });

  it('monta um Session com scheduledAt', () => {
    const session: Session = {
      id: 1,
      date: '2026-12-20',
      title: 'Treino A',
      status: 'planned',
      scheduledAt: '2026-12-20T08:00:00Z',
      createdAt: nowISO(),
    };
    expect(session.scheduledAt).toBe('2026-12-20T08:00:00Z');
    expect(session.startedAt).toBeUndefined();
    expect(session.endedAt).toBeUndefined();
    expect(session.durationMin).toBeUndefined();
  });

  it('monta um Session com startedAt, endedAt e durationMin preenchidos', () => {
    const session: Session = {
      id: 2,
      date: '2026-12-20',
      title: 'Treino B',
      status: 'completed',
      startedAt: '2026-12-20T08:00:00Z',
      endedAt: '2026-12-20T09:00:00Z',
      durationMin: 60,
      createdAt: nowISO(),
    };
    expect(session.durationMin).toBe(60);
    expect(session.scheduledAt).toBeUndefined();
  });

  it('monta um SetLog com restSec e completed', () => {
    const setLog: SetLog = {
      id: 1,
      sessionId: 1,
      exerciseId: 10,
      exerciseName: 'Flexão na parede',
      setIndex: 1,
      reps: 12,
      loadKg: 0,
      restSec: 60,
      completed: true,
      rpe: 6,
      createdAt: nowISO(),
    };
    expect(setLog.restSec).toBe(60);
    expect(setLog.completed).toBe(true);
  });

  it('monta um SetLog sem completed (compatibilidade com registros antigos)', () => {
    const setLog: SetLog = {
      id: 2,
      sessionId: 1,
      exerciseId: 10,
      exerciseName: 'Flexão na parede',
      setIndex: 2,
      reps: 10,
      loadKg: 0,
      restSec: 90,
      rpe: 7,
      createdAt: nowISO(),
    };
    expect(setLog.completed).toBeUndefined();
  });

  it('monta um CustomExerciseRecord com favorite e hidden', () => {
    const exercise: CustomExerciseRecord = {
      id: 1,
      namePt: 'Rosca martelo',
      nameEn: 'Hammer curl',
      equipmentCategory: 'Halteres',
      equipment: ['Halteres'],
      primaryMuscles: ['Bíceps'],
      secondaryMuscles: ['Antebraço'],
      patterns: ['Flexão de cotovelo'],
      difficulty: 'Iniciante',
      movementCategory: 'strength_upper',
      notes: '',
      createdAt: nowISO(),
      favorite: true,
      hidden: false,
    };
    expect(exercise.favorite).toBe(true);
    expect(exercise.hidden).toBe(false);
  });

  it('monta um CustomExerciseRecord sem favorite/hidden (compatibilidade)', () => {
    const exercise: CustomExerciseRecord = {
      id: 2,
      namePt: 'Remada unilateral',
      nameEn: 'One-arm row',
      equipmentCategory: 'Halteres',
      equipment: ['Halteres'],
      primaryMuscles: ['Costas'],
      secondaryMuscles: [],
      patterns: ['Puxada horizontal'],
      difficulty: 'Iniciante',
      movementCategory: 'strength_upper',
      notes: '',
      createdAt: nowISO(),
    };
    expect(exercise.favorite).toBeUndefined();
    expect(exercise.hidden).toBeUndefined();
  });
});
