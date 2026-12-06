/**
 * DADOS DE DEMONSTRAÇÃO — Etapa 1.
 *
 * Usados apenas para validar a interface. Serão substituídos pela camada de
 * persistência (IndexedDB/Dexie) nas próximas etapas. A API exposta aqui
 * (getWorkouts, getSessionDetail, getLastExecution...) espelha o formato que
 * os repositórios reais vão oferecer, para facilitar a troca.
 */
import { toLocalDate } from '../lib/format';
import type {
  Exercise, LastExecution, Session, SessionDetail, SessionExercise, SetEntry, Workout,
} from '../domain/types';

const CREATED = '2026-10-01T10:00:00.000Z';

/* ------------------------------- Fichas -------------------------------- */

type ExSeed = [name: string, initialSets: number, inc: number | null];

const workoutSeeds: [id: string, name: string, ex: ExSeed[]][] = [
  ['w-peito', 'Peito', [
    ['Supino reto', 4, 2],
    ['Supino inclinado com halteres', 3, 2],
    ['Crucifixo na máquina', 3, 2.5],
    ['Crossover', 3, 1],
    ['Tríceps na corda', 3, 2.5],
  ]],
  ['w-quad', 'Pernas — Quadríceps', [
    ['Agachamento livre', 4, 2],
    ['Leg press 45°', 4, 10],
    ['Cadeira extensora', 3, 5],
    ['Afundo com halteres', 3, 2],
  ]],
  ['w-costas', 'Costas', [
    ['Puxada frontal', 4, 5],
    ['Remada curvada', 4, 2],
    ['Remada baixa', 3, 5],
    ['Pulldown na polia', 3, 2.5],
    ['Rosca direta', 3, 1],
  ]],
  ['w-post', 'Pernas — Posterior', [
    ['Stiff', 4, 2],
    ['Mesa flexora', 3, 5],
    ['Cadeira flexora', 3, 5],
    ['Elevação pélvica', 3, 10],
    ['Panturrilha em pé', 4, null],
  ]],
  ['w-ombros', 'Ombros', [
    ['Desenvolvimento com halteres', 4, 2],
    ['Elevação lateral', 4, 1],
    ['Elevação frontal', 3, 1],
    ['Crucifixo inverso', 3, 1],
    ['Encolhimento', 3, 2],
  ]],
];

export const workouts: Workout[] = workoutSeeds.map(([id, name], i) => ({
  id, name, order: i, createdAt: CREATED, updatedAt: CREATED,
}));

export const exercises: Exercise[] = workoutSeeds.flatMap(([wid, , ex]) =>
  ex.map(([name, initialSets, inc], i) => ({
    id: `${wid}-e${i + 1}`,
    workoutId: wid,
    name,
    order: i,
    initialSets,
    loadIncrementKg: inc,
    createdAt: CREATED,
    updatedAt: CREATED,
  })),
);

/* ------------------------------- Sessões ------------------------------- */

function at(daysAgo: number, hhmm: string): Date {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(h, m, 0, 0);
  return d;
}

/** [peso, reps, concluída?] — concluída padrão = true */
type SetSeed = [number | null, number | null, boolean?];
/** null = exercício pulado */
type SessionExSeed = SetSeed[] | null;

export const sessions: Session[] = [];
export const sessionExercises: SessionExercise[] = [];
export const setEntries: SetEntry[] = [];

function addSession(
  id: string,
  workoutId: string,
  start: Date,
  end: Date | null,
  data: SessionExSeed[],
) {
  const workout = workouts.find((w) => w.id === workoutId)!;
  const exs = exercises.filter((e) => e.workoutId === workoutId);
  sessions.push({
    id,
    workoutId,
    workoutName: workout.name,
    date: toLocalDate(start),
    startedAt: start.toISOString(),
    finishedAt: end ? end.toISOString() : null,
    status: end ? 'finished' : 'in_progress',
  });
  exs.forEach((ex, i) => {
    const seed = data[i];
    const seId = `${id}-x${i + 1}`;
    sessionExercises.push({
      id: seId,
      sessionId: id,
      exerciseId: ex.id,
      exerciseName: ex.name,
      order: i,
      loadIncrementKg: ex.loadIncrementKg,
      skipped: seed === null,
    });
    (seed ?? []).forEach(([w, r, c = true], j) => {
      setEntries.push({
        id: `${seId}-s${j + 1}`,
        sessionId: id,
        sessionExerciseId: seId,
        order: j,
        weightKg: w,
        reps: r,
        completed: c,
      });
    });
  });
}

addSession('s1', 'w-peito', at(9, '07:12'), at(9, '08:09'), [
  [[58, 12], [62, 10], [66, 8], [66, 7]],
  [[22, 12], [24, 10], [24, 9]],
  [[40, 12], [42.5, 11], [42.5, 10]],
  [[15, 15], [16, 12], [16, 12]],
  [[25, 12], [27.5, 10], [27.5, 9]],
]);
addSession('s2', 'w-quad', at(8, '07:20'), at(8, '08:31'), [
  [[60, 10], [70, 8], [75, 8], [75, 6]],
  [[180, 12], [200, 10], [220, 10], [220, 9]],
  [[45, 12], [50, 12], [55, 10]],
  [[14, 10], [14, 10], [16, 8]],
]);
addSession('s3', 'w-costas', at(6, '07:05'), at(6, '08:02'), [
  [[55, 12], [60, 10], [65, 8], [65, 8]],
  [[40, 10], [44, 10], [46, 8], [46, 8]],
  [[50, 12], [55, 10], [55, 10]],
  [[25, 12], [27.5, 12], [27.5, 10]],
  [[12, 12], [13, 10], [13, 9]],
]);
addSession('s4', 'w-peito', at(4, '07:15'), at(4, '08:16'), [
  [[60, 12], [64, 10], [68, 8], [68, 7]],
  [[24, 12], [24, 10], [26, 8]],
  [[42.5, 12], [45, 10], [45, 9]],
  [[16, 12], [16, 12], [17, 10]],
  null,
]);
addSession('s5', 'w-ombros', at(3, '18:40'), at(3, '19:32'), [
  [[18, 12], [20, 10], [22, 8], [22, 7]],
  [[8, 15], [9, 12], [9, 12], [10, 10]],
  [[8, 12], [8, 12], [9, 10]],
  [[6, 15], [6, 15], [7, 12]],
  [[24, 15], [26, 12], [28, 12]],
]);
addSession('s6', 'w-post', at(1, '07:10'), at(1, '08:04'), [
  [[50, 12], [55, 10], [60, 10], [60, 8]],
  [[35, 12], [40, 10], [40, 10]],
  [[40, 12], [45, 10], [45, 9]],
  null,
  [[60, 15], [70, 12], [70, 12], [70, 12]],
]);

// Sessão em andamento (iniciada há ~34 minutos).
const activeStart = new Date(Date.now() - 34 * 60000);
addSession('s-active', 'w-peito', activeStart, null, [
  [[62, 12], [66, 10], [70, 8], [null, null, false]],
  [[24, 12], [null, null, false], [null, null, false]],
  [[null, null, false], [null, null, false], [null, null, false]],
  [[null, null, false], [null, null, false], [null, null, false]],
  [[null, null, false], [null, null, false], [null, null, false]],
]);

/* ------------------------------ Consultas ------------------------------ */

export function getWorkouts(): Workout[] {
  return [...workouts].sort((a, b) => a.order - b.order);
}

export function getWorkout(id: string): Workout | undefined {
  return workouts.find((w) => w.id === id);
}

export function getExercises(workoutId: string): Exercise[] {
  return exercises.filter((e) => e.workoutId === workoutId).sort((a, b) => a.order - b.order);
}

export function getSessionDetail(id: string): SessionDetail | undefined {
  const s = sessions.find((x) => x.id === id);
  if (!s) return undefined;
  return {
    ...s,
    exercises: sessionExercises
      .filter((e) => e.sessionId === id)
      .sort((a, b) => a.order - b.order)
      .map((e) => ({
        ...e,
        sets: setEntries
          .filter((x) => x.sessionExerciseId === e.id)
          .sort((a, b) => a.order - b.order),
      })),
  };
}

export function getActiveSession(): SessionDetail | undefined {
  const s = sessions.find((x) => x.status === 'in_progress');
  return s ? getSessionDetail(s.id) : undefined;
}

export function getFinishedSessions(): Session[] {
  return sessions
    .filter((s) => s.status === 'finished')
    .sort((a, b) => b.startedAt.localeCompare(a.startedAt));
}

export function getLastSessionForWorkout(workoutId: string): Session | undefined {
  return getFinishedSessions().find((s) => s.workoutId === workoutId);
}

/**
 * Última execução de um exercício: sessão finalizada mais recente em que ele
 * NÃO foi pulado e teve ao menos uma série concluída.
 */
export function getLastExecution(exerciseId: string): LastExecution | undefined {
  for (const s of getFinishedSessions()) {
    const se = sessionExercises.find(
      (e) => e.sessionId === s.id && e.exerciseId === exerciseId && !e.skipped,
    );
    if (!se) continue;
    const sets = setEntries
      .filter((x) => x.sessionExerciseId === se.id && x.completed)
      .sort((a, b) => a.order - b.order);
    if (sets.length === 0) continue;
    return {
      sessionId: s.id,
      date: s.date,
      sets: sets.map(({ order, weightKg, reps }) => ({ order, weightKg, reps })),
    };
  }
  return undefined;
}
