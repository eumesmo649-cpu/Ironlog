/**
 * Repositório de sessões de treino.
 *
 * Cada alteração (série, carga, repetição, pular, horário) é gravada no
 * IndexedDB no mesmo instante em que acontece — a tela apenas reflete o que
 * está no banco (useLiveQuery). Fechar o app a qualquer momento não perde nada.
 *
 * Integridade histórica: ao iniciar, a sessão copia o nome da ficha e dos
 * exercícios (snapshot). Mudanças posteriores no cadastro não a afetam.
 */
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { ValidationError } from './workoutsRepo';
import { newId } from '../lib/id';
import { toLocalDate } from '../lib/format';
import type {
  LastExecution, Session, SessionDetail, SessionExerciseDetail, SetEntry,
} from '../domain/types';

/** Mais recente primeiro; empate no início desempata pelo término (ordem sempre estável). */
function newestFirst(a: Session, b: Session): number {
  return (
    b.startedAt.localeCompare(a.startedAt) ||
    (b.finishedAt ?? '').localeCompare(a.finishedAt ?? '') ||
    b.id.localeCompare(a.id)
  );
}

/* ------------------------------ Montagem ------------------------------ */

async function loadDetail(session: Session): Promise<SessionDetail> {
  const [exs, sets] = await Promise.all([
    db.sessionExercises.where('sessionId').equals(session.id).sortBy('order'),
    db.sets.where('sessionId').equals(session.id).sortBy('order'),
  ]);
  const bySE = new Map<string, SetEntry[]>();
  for (const s of sets) {
    const list = bySE.get(s.sessionExerciseId);
    if (list) list.push(s);
    else bySE.set(s.sessionExerciseId, [s]);
  }
  const exercises: SessionExerciseDetail[] = exs.map((e) => ({ ...e, sets: bySE.get(e.id) ?? [] }));
  return { ...session, exercises };
}

async function findActive(): Promise<Session | undefined> {
  return db.sessions.where('status').equals('in_progress').first();
}

/* ------------------------------ Início ------------------------------ */

/**
 * Inicia uma sessão para a ficha. Se já existir uma em andamento, devolve o id
 * dela (nunca há duas sessões abertas ao mesmo tempo).
 */
export async function startSession(workoutId: string): Promise<string> {
  return db.transaction('rw', [db.workouts, db.exercises, db.sessions, db.sessionExercises, db.sets], async () => {
    const active = await findActive();
    if (active) return active.id;

    const workout = await db.workouts.get(workoutId);
    if (!workout) throw new Error('Ficha não encontrada.');
    const exercises = await db.exercises.where('workoutId').equals(workoutId).sortBy('order');
    if (exercises.length === 0) throw new ValidationError('Esta ficha não tem exercícios.');

    const now = new Date();
    const sessionId = newId();
    await db.sessions.add({
      id: sessionId,
      workoutId,
      workoutName: workout.name,
      date: toLocalDate(now),
      startedAt: now.toISOString(),
      finishedAt: null,
      status: 'in_progress',
    });

    for (const [i, ex] of exercises.entries()) {
      const seId = newId();
      await db.sessionExercises.add({
        id: seId,
        sessionId,
        exerciseId: ex.id,
        exerciseName: ex.name,
        order: i,
        loadIncrementKg: ex.loadIncrementKg,
        skipped: false,
      });
      const sets: SetEntry[] = Array.from({ length: ex.initialSets }, (_, k) => ({
        id: newId(),
        sessionId,
        sessionExerciseId: seId,
        order: k,
        weightKg: null,
        reps: null,
        completed: false,
      }));
      await db.sets.bulkAdd(sets);
    }
    return sessionId;
  });
}

/* ------------------------------ Registro ------------------------------ */

export type SetPatch = Partial<Pick<SetEntry, 'weightKg' | 'reps' | 'completed'>>;

export async function updateSet(setId: string, patch: SetPatch): Promise<void> {
  const clean: SetPatch = {};
  if ('weightKg' in patch) {
    const w = patch.weightKg;
    if (w != null && (!Number.isFinite(w) || w < 0 || w > 2000)) throw new ValidationError('Carga inválida.');
    clean.weightKg = w ?? null;
  }
  if ('reps' in patch) {
    const r = patch.reps;
    if (r != null && (!Number.isInteger(r) || r < 0 || r > 999)) throw new ValidationError('Repetições inválidas.');
    clean.reps = r ?? null;
  }
  if ('completed' in patch) clean.completed = !!patch.completed;
  await db.sets.update(setId, clean);
}

export async function addSet(sessionExerciseId: string): Promise<void> {
  await db.transaction('rw', db.sets, db.sessionExercises, async () => {
    const se = await db.sessionExercises.get(sessionExerciseId);
    if (!se) throw new Error('Exercício não encontrado.');
    const count = await db.sets.where('sessionExerciseId').equals(sessionExerciseId).count();
    await db.sets.add({
      id: newId(),
      sessionId: se.sessionId,
      sessionExerciseId,
      order: count,
      weightKg: null,
      reps: null,
      completed: false,
    });
  });
}

/** Remove a última série do exercício. */
export async function removeLastSet(sessionExerciseId: string): Promise<void> {
  await db.transaction('rw', db.sets, async () => {
    const sets = await db.sets.where('sessionExerciseId').equals(sessionExerciseId).sortBy('order');
    const last = sets[sets.length - 1];
    if (last) await db.sets.delete(last.id);
  });
}

/** Marca/desmarca o exercício como pulado (as séries digitadas são mantidas). */
export async function setSkipped(sessionExerciseId: string, skipped: boolean): Promise<void> {
  await db.sessionExercises.update(sessionExerciseId, { skipped });
}

/* ------------------------------ Horários ------------------------------ */

/** Combina uma data (YYYY-MM-DD) e "HH:MM" em um instante ISO local. */
export function combineDateTime(date: string, hhmm: string): string {
  const m = /^(\d{2}):(\d{2})$/.exec(hhmm);
  if (!m) throw new ValidationError('Horário inválido.');
  const [y, mo, d] = date.split('-').map(Number);
  const dt = new Date(y, mo - 1, d, Number(m[1]), Number(m[2]), 0, 0);
  if (Number.isNaN(dt.getTime()) || Number(m[1]) > 23 || Number(m[2]) > 59) {
    throw new ValidationError('Horário inválido.');
  }
  return dt.toISOString();
}

/** Corrige o horário de início de uma sessão em andamento. */
export async function updateStartTime(sessionId: string, hhmm: string): Promise<void> {
  await db.transaction('rw', db.sessions, async () => {
    const s = await db.sessions.get(sessionId);
    if (!s) throw new Error('Sessão não encontrada.');
    const startedAt = combineDateTime(s.date, hhmm);
    if (new Date(startedAt).getTime() > Date.now() + 60_000) {
      throw new ValidationError('O início não pode ser no futuro.');
    }
    await db.sessions.update(sessionId, { startedAt });
  });
}

/**
 * Finaliza a sessão. O término é sempre uma ação explícita do usuário.
 * `startHHMM`/`endHHMM` permitem corrigir os horários no momento de finalizar.
 */
export async function finishSession(sessionId: string, startHHMM: string, endHHMM: string): Promise<void> {
  await db.transaction('rw', db.sessions, async () => {
    const s = await db.sessions.get(sessionId);
    if (!s) throw new Error('Sessão não encontrada.');
    if (s.status === 'finished') return;
    const startedAt = combineDateTime(s.date, startHHMM);
    const finishedAt = combineDateTime(s.date, endHHMM);
    if (new Date(finishedAt).getTime() <= new Date(startedAt).getTime()) {
      throw new ValidationError('O término deve ser depois do início.');
    }
    await db.sessions.update(sessionId, { startedAt, finishedAt, status: 'finished' });
  });
}

/** Corrige início e término de uma sessão já finalizada (edição explícita). */
export async function updateFinishedTimes(sessionId: string, startHHMM: string, endHHMM: string): Promise<void> {
  await db.transaction('rw', db.sessions, async () => {
    const s = await db.sessions.get(sessionId);
    if (!s || s.status !== 'finished') throw new Error('Sessão não encontrada.');
    const startedAt = combineDateTime(s.date, startHHMM);
    const finishedAt = combineDateTime(s.date, endHHMM);
    if (new Date(finishedAt).getTime() <= new Date(startedAt).getTime()) {
      throw new ValidationError('O término deve ser depois do início.');
    }
    await db.sessions.update(sessionId, { startedAt, finishedAt });
  });
}

/** Descarta uma sessão em andamento (ex.: ficha iniciada por engano). */
export async function discardSession(sessionId: string): Promise<void> {
  await db.transaction('rw', [db.sessions, db.sessionExercises, db.sets], async () => {
    const s = await db.sessions.get(sessionId);
    if (!s || s.status !== 'in_progress') return; // nunca apaga sessão finalizada
    await db.sets.where('sessionId').equals(sessionId).delete();
    await db.sessionExercises.where('sessionId').equals(sessionId).delete();
    await db.sessions.delete(sessionId);
  });
}

/* ------------------------------ Última execução ------------------------------ */

/**
 * Última execução de um exercício: sessão FINALIZADA mais recente em que ele
 * não foi pulado e teve ao menos uma série concluída.
 */
export async function getLastExecution(exerciseId: string): Promise<LastExecution | undefined> {
  const ses = await db.sessionExercises.where('exerciseId').equals(exerciseId).toArray();
  const candidates: { se: (typeof ses)[number]; session: Session }[] = [];
  for (const se of ses) {
    if (se.skipped) continue;
    const session = await db.sessions.get(se.sessionId);
    if (session?.status === 'finished') candidates.push({ se, session });
  }
  candidates.sort((a, b) => newestFirst(a.session, b.session));
  for (const { se, session } of candidates) {
    const sets = (await db.sets.where('sessionExerciseId').equals(se.id).sortBy('order')).filter((s) => s.completed);
    if (sets.length > 0) {
      return {
        sessionId: session.id,
        date: session.date,
        sets: sets.map(({ order, weightKg, reps }) => ({ order, weightKg, reps })),
      };
    }
  }
  return undefined;
}

/* ------------------------------ Consultas reativas ------------------------------ */

/** null = não há sessão em andamento; undefined = carregando. */
export function useActiveSession(): SessionDetail | null | undefined {
  return useLiveQuery(async () => {
    const s = await findActive();
    return s ? loadDetail(s) : null;
  }, []);
}

/** Sessão finalizada mais recente (para o resumo da tela inicial). */
export function useLastFinishedSession(): SessionDetail | null | undefined {
  return useLiveQuery(async () => {
    const all = await db.sessions.where('status').equals('finished').toArray();
    all.sort(newestFirst);
    return all[0] ? loadDetail(all[0]) : null;
  }, []);
}

/** Última execução de cada exercício informado (chave: exerciseId). */
export function useLastExecutions(exerciseIds: string[]): Map<string, LastExecution> | undefined {
  const key = exerciseIds.join('|');
  return useLiveQuery(async () => {
    const map = new Map<string, LastExecution>();
    for (const id of exerciseIds) {
      const last = await getLastExecution(id);
      if (last) map.set(id, last);
    }
    return map;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
}

/** Sessões finalizadas, da mais recente para a mais antiga. */
export function useFinishedSessions(): Session[] | undefined {
  return useLiveQuery(async () => {
    const all = await db.sessions.where('status').equals('finished').toArray();
    return all.sort(newestFirst);
  }, []);
}

/** Detalhe de uma sessão finalizada. null = não encontrada; undefined = carregando. */
export function useFinishedSessionDetail(id: string): SessionDetail | null | undefined {
  return useLiveQuery(async () => {
    const s = await db.sessions.get(id);
    return s && s.status === 'finished' ? loadDetail(s) : null;
  }, [id]);
}
