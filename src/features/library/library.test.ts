import { describe, expect, it } from 'vitest';
import type { CustomExerciseRecord } from '../../db/types';
import { EXERCISES } from './exercises.data';
import {
  CHARACTERISTIC_LABELS,
  EMPTY_LIBRARY_FILTERS,
  EXERCISE_TYPE_LABELS,
  customToLibrary,
  exerciseTypeGroup,
  matchesLibraryFilters,
  type ExerciseCharacteristic,
} from './data';
import { EQUIPMENT_LABELS, SAFETY_TAGS, type EquipmentCategoryKey } from './library.types';

const base: CustomExerciseRecord = {
  id: 7,
  namePt: 'Remada na máquina X',
  nameEn: 'Machine X Row',
  equipmentCategory: 'maquina_guiada',
  equipment: ['Máquina X'],
  primaryMuscles: ['latissimo'],
  secondaryMuscles: ['biceps'],
  patterns: ['puxar_horizontal'],
  difficulty: 'intermediario',
  movementCategory: 'strength_upper',
  notes: 'Ajustar o assento no terceiro furo.',
  createdAt: '2026-12-21T10:00:00.000Z',
};

describe('customToLibrary', () => {
  it('maps a user record into the library shape with a USR id', () => {
    const exercise = customToLibrary(base);
    expect(exercise.id).toBe('USR-7');
    expect(exercise.namePt).toBe('Remada na máquina X');
    expect(exercise.primaryMuscles).toEqual(['latissimo']);
    expect(exercise.patterns).toEqual(['puxar_horizontal']);
    expect(exercise.verified).toBe(false);
    expect(exercise.detailLevel).toBe('catalogado');
    expect(exercise.sourceIds).toEqual([]);
  });

  it('drops unknown taxonomy values instead of breaking the UI', () => {
    const exercise = customToLibrary({
      ...base,
      equipmentCategory: 'inventado',
      difficulty: 'impossivel',
      primaryMuscles: ['latissimo', 'musculo_inventado'],
      patterns: ['puxar_horizontal', 'padrao_inventado'],
    });
    expect(exercise.equipmentCategory).toBe('acessorio');
    expect(exercise.difficulty).toBe('iniciante');
    expect(exercise.primaryMuscles).toEqual(['latissimo']);
    expect(exercise.patterns).toEqual(['puxar_horizontal']);
  });

  it('falls back to a default summary when notes are empty', () => {
    const exercise = customToLibrary({ ...base, notes: '' });
    expect(exercise.summary).toContain('criado por você');
  });
});

describe('exercise catalogue', () => {
  it('has at least 300 exercises', () => {
    expect(EXERCISES.length).toBeGreaterThanOrEqual(300);
  });

  it('has unique ids and slugs', () => {
    expect(new Set(EXERCISES.map((exercise) => exercise.id)).size).toBe(EXERCISES.length);
    expect(new Set(EXERCISES.map((exercise) => exercise.slug)).size).toBe(EXERCISES.length);
  });

  it('labels every equipment category used', () => {
    const equipmentKeys = Object.keys(EQUIPMENT_LABELS) as EquipmentCategoryKey[];
    for (const exercise of EXERCISES) {
      expect(equipmentKeys).toContain(exercise.equipmentCategory);
    }
  });

  it('uses only known safety tags', () => {
    for (const exercise of EXERCISES) {
      for (const tag of exercise.safetyTags) {
        expect(SAFETY_TAGS).toContain(tag);
      }
    }
  });

  it('maps every movement category to a labelled exercise type group', () => {
    for (const exercise of EXERCISES) {
      expect(EXERCISE_TYPE_LABELS[exerciseTypeGroup(exercise)]).toBeTruthy();
    }
  });

  it('never puts knee-loading or jumping work in an upper-body advisory category', () => {
    const upperAdvisory = ['strength_upper', 'core', 'mobility_upper'];
    for (const exercise of EXERCISES) {
      const kneeOrJump = exercise.safetyTags.includes('knee_load') || exercise.patterns.includes('salto');
      if (!kneeOrJump) continue;
      expect(upperAdvisory).not.toContain(exercise.movementCategory);
    }
  });
});

describe('library filters', () => {
  it('filters by exercise type group', () => {
    const result = EXERCISES.filter((exercise) =>
      matchesLibraryFilters(exercise, { ...EMPTY_LIBRARY_FILTERS, type: 'core' }),
    );
    expect(result.length).toBeGreaterThan(0);
    expect(result.every((exercise) => exerciseTypeGroup(exercise) === 'core')).toBe(true);
  });

  it('filters by characteristic', () => {
    const characteristics = Object.keys(CHARACTERISTIC_LABELS) as ExerciseCharacteristic[];
    for (const characteristic of characteristics) {
      const result = EXERCISES.filter((exercise) =>
        matchesLibraryFilters(exercise, { ...EMPTY_LIBRARY_FILTERS, characteristic }),
      );
      expect(result.length).toBeGreaterThan(0);
    }
    const unilateral = EXERCISES.filter((exercise) =>
      matchesLibraryFilters(exercise, { ...EMPTY_LIBRARY_FILTERS, characteristic: 'unilateral' }),
    );
    expect(unilateral.every((exercise) => exercise.unilateral)).toBe(true);
  });

  it('filters by access level using the safety level passed in', () => {
    const filters = { ...EMPTY_LIBRARY_FILTERS, access: 'restricted' as const };
    expect(matchesLibraryFilters(EXERCISES[0]!, filters, 'restricted')).toBe(true);
    expect(matchesLibraryFilters(EXERCISES[0]!, filters, 'recommended')).toBe(false);
    expect(matchesLibraryFilters(EXERCISES[0]!, EMPTY_LIBRARY_FILTERS, 'recommended')).toBe(true);
  });

  it('combines search and equipment', () => {
    const exercise = EXERCISES.find((candidate) => candidate.equipmentCategory === 'halter');
    expect(exercise).toBeDefined();
    if (!exercise) return;
    const result = EXERCISES.filter((candidate) =>
      matchesLibraryFilters(candidate, {
        ...EMPTY_LIBRARY_FILTERS,
        query: exercise.namePt.split(' ')[0] ?? '',
        equipment: 'halter',
      }),
    );
    expect(result.some((candidate) => candidate.id === exercise.id)).toBe(true);
    expect(result.every((candidate) => candidate.equipmentCategory === 'halter')).toBe(true);
  });
});
