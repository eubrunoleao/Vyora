import { useLiveQuery } from 'dexie-react-hooks';
import { useMemo } from 'react';
import { db } from '../../db/db';
import { deriveSafety, type SafetySnapshot } from '../../domain/safety';
import type { Profile } from '../../db/types';

export function useProfile(): Profile | undefined {
  return useLiveQuery(() => db.profile.get(1), []);
}

export function useSettings() {
  return useLiveQuery(() => db.settings.get(1), []);
}

export function useSafety(): SafetySnapshot {
  const conditions = useLiveQuery(() => db.conditions.toArray(), [], []);
  const assessments = useLiveQuery(() => db.assessments.toArray(), [], []);
  const checkIns = useLiveQuery(() => db.checkIns.toArray(), [], []);
  return useMemo(
    () => deriveSafety({ conditions, assessments, checkIns }),
    [conditions, assessments, checkIns],
  );
}
