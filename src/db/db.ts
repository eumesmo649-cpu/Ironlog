/**
 * Banco local do IRONLOG (IndexedDB via Dexie).
 *
 * O schema já contém todas as entidades do app, para evitar migrações nas
 * próximas etapas. Qualquer mudança futura de schema deve criar uma NOVA
 * versão (this.version(2)...) — nunca alterar a versão 1 — para preservar os
 * dados já gravados no aparelho.
 */
import Dexie, { type Table } from 'dexie';
import type { Exercise, Session, SessionExercise, SetEntry, Settings, Workout } from '../domain/types';

export class IronlogDB extends Dexie {
  declare workouts: Table<Workout, string>;
  declare exercises: Table<Exercise, string>;
  declare sessions: Table<Session, string>;
  declare sessionExercises: Table<SessionExercise, string>;
  declare sets: Table<SetEntry, string>;
  declare settings: Table<Settings, string>;

  constructor() {
    super('ironlog');
    this.version(1).stores({
      workouts: 'id, order',
      exercises: 'id, workoutId, [workoutId+order]',
      sessions: 'id, workoutId, status, startedAt, date',
      sessionExercises: 'id, sessionId, exerciseId',
      sets: 'id, sessionId, sessionExerciseId',
      settings: 'id',
    });
  }
}

export const db = new IronlogDB();

/**
 * Pede ao navegador armazenamento persistente, para que o Android não apague
 * os dados do app automaticamente quando o espaço do aparelho ficar baixo.
 */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (!navigator.storage?.persist) return false;
    if (await navigator.storage.persisted()) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
