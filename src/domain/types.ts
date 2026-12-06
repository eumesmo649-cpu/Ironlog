/**
 * Modelos de dados do IRONLOG.
 *
 * Entidades normalizadas, com identificadores próprios (UUID), pensadas para
 * mapear 1:1 em tabelas do IndexedDB (Dexie) a partir da Etapa 5.
 *
 * Integridade histórica: sessões, exercícios executados e séries guardam
 * cópias ("snapshots") dos nomes no momento do treino. Renomear uma ficha ou
 * exercício depois NÃO altera o histórico.
 */

export type ID = string;

/** Data/hora em ISO 8601 (ex.: 2026-12-05T07:15:00.000Z). */
export type ISODateTime = string;

/** Data local do treino no formato YYYY-MM-DD. */
export type LocalDate = string;

/** Ficha de treino (ex.: Peito, Costas). */
export interface Workout {
  id: ID;
  name: string;
  /** Posição da ficha na lista. */
  order: number;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

/** Exercício cadastrado dentro de uma ficha. */
export interface Exercise {
  id: ID;
  workoutId: ID;
  name: string;
  /** Posição do exercício dentro da ficha. */
  order: number;
  /** Quantidade de séries criadas ao iniciar o exercício numa sessão. */
  initialSets: number;
  /** Incremento de carga de referência (kg). Apenas sugestão visual; null = não usar. */
  loadIncrementKg: number | null;
  createdAt: ISODateTime;
  updatedAt: ISODateTime;
}

export type SessionStatus = 'in_progress' | 'finished';

/** Sessão de treino (uma execução de uma ficha num dia). */
export interface Session {
  id: ID;
  workoutId: ID;
  /** Nome da ficha no momento do treino (snapshot). */
  workoutName: string;
  /** Data real em que o treino foi realizado. */
  date: LocalDate;
  startedAt: ISODateTime;
  finishedAt: ISODateTime | null;
  status: SessionStatus;
}

/** Exercício executado dentro de uma sessão. */
export interface SessionExercise {
  id: ID;
  sessionId: ID;
  /** Referência ao exercício cadastrado (para buscar a última execução). */
  exerciseId: ID;
  /** Nome do exercício no momento do treino (snapshot). */
  exerciseName: string;
  order: number;
  /** Incremento de referência no momento do treino (snapshot). */
  loadIncrementKg: number | null;
  /**
   * Exercício marcado explicitamente como não realizado.
   * Diferente de um exercício sem séries concluídas.
   */
  skipped: boolean;
}

/** Série registrada de um exercício executado. */
export interface SetEntry {
  id: ID;
  sessionId: ID;
  sessionExerciseId: ID;
  /** Posição da série (0, 1, 2...). */
  order: number;
  weightKg: number | null;
  reps: number | null;
  completed: boolean;
}

/** Configurações do aplicativo (registro único). */
export interface Settings {
  id: 'app';
  lastBackupAt: ISODateTime | null;
}

/* ---------- Modelos de leitura (montados a partir das entidades) ---------- */

export interface SessionExerciseDetail extends SessionExercise {
  sets: SetEntry[];
}

export interface SessionDetail extends Session {
  exercises: SessionExerciseDetail[];
}

/** Referência da última execução de um exercício. */
export interface LastExecution {
  sessionId: ID;
  date: LocalDate;
  sets: Pick<SetEntry, 'order' | 'weightKg' | 'reps'>[];
}
