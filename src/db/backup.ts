/**
 * Backup e restauração (arquivo JSON).
 *
 * Exportação: lê todas as tabelas em uma única transação de leitura, então o
 * arquivo é um retrato consistente do banco.
 *
 * Restauração: (1) valida o arquivo inteiro SEM tocar no banco; (2) só depois
 * da confirmação do usuário, apaga e regrava tudo dentro de UMA transação.
 * Se qualquer gravação falhar, o IndexedDB desfaz a transação inteira e os
 * dados atuais permanecem como estavam — nunca há importação parcial.
 * O modo é "substituir": nada é mesclado, logo não há registros duplicados.
 */
import { useLiveQuery } from 'dexie-react-hooks';
import { db } from './db';
import type {
  Exercise, ID, Session, SessionExercise, SetEntry, Settings, Workout,
} from '../domain/types';

export const BACKUP_FORMAT = 'ironlog-backup';
export const BACKUP_VERSION = 1;
const MAX_FILE_BYTES = 50 * 1024 * 1024;

export interface BackupData {
  workouts: Workout[];
  exercises: Exercise[];
  sessions: Session[];
  sessionExercises: SessionExercise[];
  sets: SetEntry[];
  settings: Settings[];
}

export interface BackupFile {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: string;
  data: BackupData;
}

export interface BackupCounts {
  workouts: number;
  exercises: number;
  sessions: number;
  sets: number;
}

export const countsOf = (d: BackupData): BackupCounts => ({
  workouts: d.workouts.length,
  exercises: d.exercises.length,
  sessions: d.sessions.length,
  sets: d.sets.length,
});

/* ------------------------------ Exportação ------------------------------ */

export async function buildBackup(): Promise<BackupFile> {
  const data = await db.transaction(
    'r',
    [db.workouts, db.exercises, db.sessions, db.sessionExercises, db.sets, db.settings],
    async (): Promise<BackupData> => ({
      workouts: await db.workouts.toArray(),
      exercises: await db.exercises.toArray(),
      sessions: await db.sessions.toArray(),
      sessionExercises: await db.sessionExercises.toArray(),
      sets: await db.sets.toArray(),
      settings: await db.settings.toArray(),
    }),
  );
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: new Date().toISOString(), data };
}

const pad = (n: number) => String(n).padStart(2, '0');

export function backupFileName(d = new Date()): string {
  return `ironlog-backup-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}.json`;
}

/** Gera o backup, baixa o arquivo e registra a data do último backup. */
export async function exportBackup(): Promise<{ fileName: string; counts: BackupCounts }> {
  const backup = await buildBackup();
  const fileName = backupFileName();
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
  await db.settings.put({ id: 'app', lastBackupAt: backup.exportedAt });
  return { fileName, counts: countsOf(backup.data) };
}

/* ------------------------------ Validação ------------------------------ */

export type ParseResult =
  | { ok: true; backup: BackupFile; counts: BackupCounts; exportedAt: string }
  | { ok: false; error: string };

type Rec = Record<string, unknown>;
const isRec = (v: unknown): v is Rec => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string' && v.length > 0;
const isIso = (v: unknown): v is string => typeof v === 'string' && !Number.isNaN(Date.parse(v));
const isNumOrNull = (v: unknown): v is number | null => v === null || (typeof v === 'number' && Number.isFinite(v));
const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v) && v >= 0;
const isLocalDate = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v);

class BackupError extends Error {}
const fail = (msg: string): never => {
  throw new BackupError(msg);
};

function list(raw: unknown, name: string): Rec[] {
  if (!Array.isArray(raw)) return fail(`Campo "${name}" ausente ou inválido.`);
  raw.forEach((r, i) => {
    if (!isRec(r)) fail(`Registro ${i + 1} de "${name}" é inválido.`);
  });
  return raw as Rec[];
}

/** Garante campos obrigatórios e ids únicos; devolve o conjunto de ids. */
function check(rows: Rec[], name: string, rule: (r: Rec) => boolean): Set<ID> {
  const ids = new Set<ID>();
  rows.forEach((r, i) => {
    if (!isStr(r.id)) fail(`"${name}" #${i + 1}: identificador ausente.`);
    if (ids.has(r.id as string)) fail(`"${name}" contém identificadores repetidos.`);
    ids.add(r.id as string);
    if (!rule(r)) fail(`"${name}" #${i + 1}: dados inválidos.`);
  });
  return ids;
}

/** Valida o texto do arquivo. Não escreve nada no banco. */
export function parseBackup(text: string, sizeBytes = text.length): ParseResult {
  try {
    if (sizeBytes > MAX_FILE_BYTES) fail('Arquivo grande demais.');
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      return fail('O arquivo não é um JSON válido.');
    }
    if (!isRec(json) || json.format !== BACKUP_FORMAT) fail('Este arquivo não é um backup do IRONLOG.');
    const root = json as Rec;
    if (typeof root.version !== 'number' || !Number.isInteger(root.version) || root.version < 1) {
      fail('Versão do backup ausente ou inválida.');
    }
    if ((root.version as number) > BACKUP_VERSION) {
      fail('Este backup foi gerado por uma versão mais nova do IRONLOG. Atualize o app para restaurá-lo.');
    }
    if (!isRec(root.data)) fail('O backup não contém dados.');
    const d = root.data as Rec;

    const workouts = list(d.workouts, 'workouts');
    const exercises = list(d.exercises, 'exercises');
    const sessions = list(d.sessions, 'sessions');
    const sessionExercises = list(d.sessionExercises, 'sessionExercises');
    const sets = list(d.sets, 'sets');
    const settings = d.settings === undefined ? [] : list(d.settings, 'settings');

    const workoutIds = check(workouts, 'workouts', (r) => isStr(r.name) && isInt(r.order) && isIso(r.createdAt) && isIso(r.updatedAt));
    check(exercises, 'exercises', (r) =>
      isStr(r.workoutId) && isStr(r.name) && isInt(r.order) && isInt(r.initialSets) &&
      isNumOrNull(r.loadIncrementKg) && isIso(r.createdAt) && isIso(r.updatedAt));
    const sessionIds = check(sessions, 'sessions', (r) =>
      isStr(r.workoutId) && isStr(r.workoutName) && isLocalDate(r.date) && isIso(r.startedAt) &&
      (r.status === 'in_progress' || r.status === 'finished') &&
      (r.status === 'finished' ? isIso(r.finishedAt) : r.finishedAt === null));
    const seIds = check(sessionExercises, 'sessionExercises', (r) =>
      isStr(r.sessionId) && isStr(r.exerciseId) && isStr(r.exerciseName) && isInt(r.order) &&
      isNumOrNull(r.loadIncrementKg) && typeof r.skipped === 'boolean');
    check(sets, 'sets', (r) =>
      isStr(r.sessionId) && isStr(r.sessionExerciseId) && isInt(r.order) &&
      isNumOrNull(r.weightKg) && isNumOrNull(r.reps) && typeof r.completed === 'boolean');
    if (settings.length > 1) fail('"settings" contém registros repetidos.');
    settings.forEach((r) => {
      if (r.id !== 'app' || !(r.lastBackupAt === null || isIso(r.lastBackupAt))) fail('"settings" inválido.');
    });

    // Integridade referencial (evita banco inconsistente após restaurar).
    exercises.forEach((r) => {
      if (!workoutIds.has(r.workoutId as string)) fail('Há exercícios ligados a uma ficha que não existe no arquivo.');
    });
    sessionExercises.forEach((r) => {
      if (!sessionIds.has(r.sessionId as string)) fail('Há exercícios de treino ligados a uma sessão inexistente.');
    });
    const seToSession = new Map(sessionExercises.map((r) => [r.id as string, r.sessionId as string]));
    sets.forEach((r) => {
      if (!seIds.has(r.sessionExerciseId as string)) fail('Há séries ligadas a um exercício de treino inexistente.');
      if (seToSession.get(r.sessionExerciseId as string) !== r.sessionId) fail('Há séries ligadas à sessão errada.');
    });
    if (sessions.filter((r) => r.status === 'in_progress').length > 1) {
      fail('O arquivo contém mais de uma sessão em andamento.');
    }

    const backup: BackupFile = {
      format: BACKUP_FORMAT,
      version: root.version as number,
      exportedAt: isIso(root.exportedAt) ? (root.exportedAt as string) : '',
      data: {
        workouts: workouts as unknown as Workout[],
        exercises: exercises as unknown as Exercise[],
        sessions: sessions as unknown as Session[],
        sessionExercises: sessionExercises as unknown as SessionExercise[],
        sets: sets as unknown as SetEntry[],
        settings: settings as unknown as Settings[],
      },
    };
    return { ok: true, backup, counts: countsOf(backup.data), exportedAt: backup.exportedAt };
  } catch (err) {
    if (err instanceof BackupError) return { ok: false, error: err.message };
    throw err;
  }
}

/* ------------------------------ Restauração ------------------------------ */

/** Substitui TODOS os dados atuais pelo conteúdo do backup, em uma transação. */
export async function restoreBackup(backup: BackupFile): Promise<void> {
  const { data } = backup;
  await db.transaction(
    'rw',
    [db.workouts, db.exercises, db.sessions, db.sessionExercises, db.sets, db.settings],
    async () => {
      await Promise.all([
        db.workouts.clear(), db.exercises.clear(), db.sessions.clear(),
        db.sessionExercises.clear(), db.sets.clear(), db.settings.clear(),
      ]);
      await db.workouts.bulkAdd(data.workouts);
      await db.exercises.bulkAdd(data.exercises);
      await db.sessions.bulkAdd(data.sessions);
      await db.sessionExercises.bulkAdd(data.sessionExercises);
      await db.sets.bulkAdd(data.sets);
      await db.settings.bulkAdd(data.settings.length ? data.settings : [{ id: 'app', lastBackupAt: null }]);
    },
  );
}

/* ------------------------------ Consultas ------------------------------ */

/** Data do último backup exportado (null = nunca; undefined = carregando). */
export function useLastBackupAt(): string | null | undefined {
  return useLiveQuery(async () => (await db.settings.get('app'))?.lastBackupAt ?? null, []);
}

/** Quantidades atuais no aparelho (para comparar na confirmação). */
export function useCurrentCounts(): BackupCounts | undefined {
  return useLiveQuery(async () => ({
    workouts: await db.workouts.count(),
    exercises: await db.exercises.count(),
    sessions: await db.sessions.count(),
    sets: await db.sets.count(),
  }), []);
}
