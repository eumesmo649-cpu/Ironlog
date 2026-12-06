import type { SessionDetail, SessionExerciseDetail } from './types';

/** Duração em minutos entre dois instantes ISO (nunca negativa). */
export function durationMinutes(startISO: string, endISO: string): number {
  const ms = new Date(endISO).getTime() - new Date(startISO).getTime();
  return Math.max(0, Math.round(ms / 60000));
}

export type ExerciseProgress = 'skipped' | 'done' | 'partial' | 'pending';

/** Situação de um exercício na sessão, para indicadores visuais. */
export function exerciseProgress(ex: SessionExerciseDetail): ExerciseProgress {
  if (ex.skipped) return 'skipped';
  const done = ex.sets.filter((s) => s.completed).length;
  if (ex.sets.length > 0 && done === ex.sets.length) return 'done';
  if (done > 0) return 'partial';
  return 'pending';
}

export interface SessionSummary {
  total: number;
  performed: number;
  skipped: number;
  completedSets: number;
}

export function summarizeSession(s: SessionDetail): SessionSummary {
  let performed = 0;
  let skipped = 0;
  let completedSets = 0;
  for (const ex of s.exercises) {
    if (ex.skipped) {
      skipped++;
      continue;
    }
    const done = ex.sets.filter((x) => x.completed).length;
    completedSets += done;
    if (done > 0) performed++;
  }
  return { total: s.exercises.length, performed, skipped, completedSets };
}
