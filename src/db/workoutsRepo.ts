/**
 * Repositório de fichas e exercícios.
 *
 * Toda operação com mais de uma gravação roda dentro de uma transação, para
 * que o banco nunca fique pela metade. Sessões já registradas NÃO são
 * alteradas aqui: elas guardam cópias dos nomes, então renomear ou excluir
 * fichas/exercícios preserva o histórico.
 */
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import { newId } from '../lib/id';
import type { Exercise, Workout } from '../domain/types';

export const NAME_MAX = 60;

export class ValidationError extends Error {}

function cleanName(name: string): string {
  const n = name.trim().replace(/\s+/g, ' ');
  if (!n) throw new ValidationError('Informe um nome.');
  if (n.length > NAME_MAX) throw new ValidationError(`Use no máximo ${NAME_MAX} caracteres.`);
  return n;
}

export interface ExerciseInput {
  name: string;
  initialSets: number;
  loadIncrementKg: number | null;
}

function cleanExercise(input: ExerciseInput): ExerciseInput {
  const sets = Math.round(input.initialSets);
  if (!Number.isFinite(sets) || sets < 1 || sets > 20) {
    throw new ValidationError('O número de séries deve ficar entre 1 e 20.');
  }
  const inc = input.loadIncrementKg;
  if (inc != null && (!Number.isFinite(inc) || inc <= 0 || inc > 100)) {
    throw new ValidationError('Incremento inválido. Deixe vazio para não usar.');
  }
  return { name: cleanName(input.name), initialSets: sets, loadIncrementKg: inc };
}

const now = () => new Date().toISOString();

/* ------------------------------ Fichas ------------------------------ */

export async function createWorkout(name: string): Promise<string> {
  const clean = cleanName(name);
  return db.transaction('rw', db.workouts, async () => {
    const last = await db.workouts.orderBy('order').last();
    const id = newId();
    const t = now();
    await db.workouts.add({ id, name: clean, order: (last?.order ?? -1) + 1, createdAt: t, updatedAt: t });
    return id;
  });
}

export async function renameWorkout(id: string, name: string): Promise<void> {
  const clean = cleanName(name);
  const n = await db.workouts.update(id, { name: clean, updatedAt: now() });
  if (n === 0) throw new Error('Ficha não encontrada.');
}

/** Exclui a ficha e seus exercícios. O histórico de sessões é mantido. */
export async function deleteWorkout(id: string): Promise<void> {
  await db.transaction('rw', db.workouts, db.exercises, async () => {
    await db.exercises.where('workoutId').equals(id).delete();
    await db.workouts.delete(id);
  });
}

/* ----------------------------- Exercícios ----------------------------- */

export async function createExercise(workoutId: string, input: ExerciseInput): Promise<string> {
  const clean = cleanExercise(input);
  return db.transaction('rw', db.workouts, db.exercises, async () => {
    if (!(await db.workouts.get(workoutId))) throw new Error('Ficha não encontrada.');
    const count = await db.exercises.where('workoutId').equals(workoutId).count();
    const id = newId();
    const t = now();
    await db.exercises.add({ id, workoutId, order: count, ...clean, createdAt: t, updatedAt: t });
    return id;
  });
}

export async function updateExercise(id: string, input: ExerciseInput): Promise<void> {
  const clean = cleanExercise(input);
  const n = await db.exercises.update(id, { ...clean, updatedAt: now() });
  if (n === 0) throw new Error('Exercício não encontrado.');
}

/** Lista ordenada dos exercícios de uma ficha. */
async function listExercises(workoutId: string): Promise<Exercise[]> {
  return db.exercises.where('[workoutId+order]').between([workoutId, -Infinity], [workoutId, Infinity]).toArray();
}

/** Regrava a ordem 0..n-1 (corrige buracos e duplicidades). */
async function renumber(list: Exercise[]): Promise<void> {
  const t = now();
  await Promise.all(
    list.map((e, i) => (e.order === i ? null : db.exercises.update(e.id, { order: i, updatedAt: t }))),
  );
}

export async function deleteExercise(id: string): Promise<void> {
  await db.transaction('rw', db.exercises, async () => {
    const ex = await db.exercises.get(id);
    if (!ex) return;
    await db.exercises.delete(id);
    await renumber(await listExercises(ex.workoutId));
  });
}

/** Move um exercício uma posição para cima (-1) ou para baixo (+1). */
export async function moveExercise(id: string, direction: -1 | 1): Promise<void> {
  await db.transaction('rw', db.exercises, async () => {
    const ex = await db.exercises.get(id);
    if (!ex) return;
    const list = await listExercises(ex.workoutId);
    const i = list.findIndex((e) => e.id === id);
    const j = i + direction;
    if (i < 0 || j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    await renumber(list);
  });
}

/* ------------------------------ Consultas reativas ------------------------------ */
// useLiveQuery atualiza a tela automaticamente quando o banco muda.
// Retorna `undefined` enquanto carrega.

export function useWorkouts(): Workout[] | undefined {
  return useLiveQuery(() => db.workouts.orderBy('order').toArray(), []);
}

/** null = não encontrada; undefined = carregando. */
export function useWorkout(id: string): Workout | null | undefined {
  return useLiveQuery(async () => (await db.workouts.get(id)) ?? null, [id]);
}

export function useExercises(workoutId: string): Exercise[] | undefined {
  return useLiveQuery(() => listExercises(workoutId), [workoutId]);
}

/** Quantidade de exercícios por ficha. */
export function useExerciseCounts(): Map<string, number> | undefined {
  return useLiveQuery(async () => {
    const map = new Map<string, number>();
    await db.exercises.each((e) => map.set(e.workoutId, (map.get(e.workoutId) ?? 0) + 1));
    return map;
  }, []);
}
