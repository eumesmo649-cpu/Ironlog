import { useState } from 'react';
import { ArrowDown, ArrowDownUp, ArrowUp, Check, Dumbbell, Pencil, Plus, Trash2 } from 'lucide-react';
import { goBack, navigate, paths } from '../../app/router';
import { useAction } from '../../app/useAction';
import { Button, IconButton } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { Badge, EmptyState } from '../../components/ui/misc';
import { ScreenHeader } from '../../components/layout/ScreenHeader';
import {
  createExercise, deleteExercise, deleteWorkout, moveExercise, renameWorkout, updateExercise,
  useExercises, useWorkout, type ExerciseInput,
} from '../../db/workoutsRepo';
import type { Exercise } from '../../domain/types';
import { formatKg } from '../../lib/format';
import { ExerciseSheet } from './ExerciseSheet';
import { WorkoutNameSheet } from './WorkoutNameSheet';
import './workouts.css';

type Panel =
  | { kind: 'none' }
  | { kind: 'rename' }
  | { kind: 'addExercise' }
  | { kind: 'editExercise'; exercise: Exercise }
  | { kind: 'confirmDeleteExercise'; exercise: Exercise }
  | { kind: 'confirmDeleteWorkout' };

export function WorkoutDetailScreen({ id }: { id: string }) {
  const run = useAction();
  const workout = useWorkout(id);
  const exercises = useExercises(id);
  const [panel, setPanel] = useState<Panel>({ kind: 'none' });
  const [reordering, setReordering] = useState(false);
  const close = () => setPanel({ kind: 'none' });
  const back = () => goBack(paths.workouts());

  if (workout === undefined || exercises === undefined) {
    return <main className="screen" aria-busy="true" />;
  }

  if (workout === null) {
    return (
      <main className="screen">
        <ScreenHeader title="Ficha" onBack={back} />
        <EmptyState title="Ficha não encontrada" text="Ela pode ter sido excluída." />
      </main>
    );
  }

  const n = exercises.length;

  return (
    <main className="screen">
      <ScreenHeader
        title={workout.name}
        subtitle={n === 0 ? 'Sem exercícios' : `${n} exercício${n > 1 ? 's' : ''}`}
        onBack={back}
        actions={
          <IconButton label="Renomear ficha" onClick={() => setPanel({ kind: 'rename' })}>
            <Pencil size={20} />
          </IconButton>
        }
      />

      <section className="section">
        <h2 className="section__title">
          Exercícios
          {n > 1 && (
            <Button
              variant={reordering ? 'primary' : 'ghost'}
              size="sm"
              icon={reordering ? <Check size={16} /> : <ArrowDownUp size={16} />}
              onClick={() => setReordering((r) => !r)}
            >
              {reordering ? 'Concluir' : 'Reordenar'}
            </Button>
          )}
        </h2>

        {n === 0 ? (
          <EmptyState
            icon={<Dumbbell size={28} />}
            title="Ficha vazia"
            text="Adicione os exercícios na ordem em que costuma fazer."
          />
        ) : (
          <ol className={`exercise-list ${reordering ? 'is-reordering' : ''}`}>
            {exercises.map((e, i) => (
              <li key={e.id}>
                {reordering ? (
                  <div className="exercise-item">
                    <Badge>{i + 1}</Badge>
                    <ExerciseText exercise={e} />
                    <span className="reorder-btns">
                      <IconButton
                        label={`Mover ${e.name} para cima`}
                        variant="surface"
                        disabled={i === 0}
                        onClick={() => run(() => moveExercise(e.id, -1))}
                      >
                        <ArrowUp size={18} />
                      </IconButton>
                      <IconButton
                        label={`Mover ${e.name} para baixo`}
                        variant="surface"
                        disabled={i === n - 1}
                        onClick={() => run(() => moveExercise(e.id, 1))}
                      >
                        <ArrowDown size={18} />
                      </IconButton>
                    </span>
                  </div>
                ) : (
                  <button
                    type="button"
                    className="exercise-item"
                    onClick={() => setPanel({ kind: 'editExercise', exercise: e })}
                    aria-label={`Editar ${e.name}`}
                  >
                    <Badge>{i + 1}</Badge>
                    <ExerciseText exercise={e} />
                    <Pencil size={16} className="exercise-item__edit" />
                  </button>
                )}
              </li>
            ))}
          </ol>
        )}

        {!reordering && (
          <Button variant="secondary" block icon={<Plus size={18} />} onClick={() => setPanel({ kind: 'addExercise' })}>
            Adicionar exercício
          </Button>
        )}
      </section>

      {!reordering && (
        <Button variant="danger" block icon={<Trash2 size={18} />} onClick={() => setPanel({ kind: 'confirmDeleteWorkout' })}>
          Excluir ficha
        </Button>
      )}

      {/* ------------------------------ Painéis ------------------------------ */}

      {panel.kind === 'rename' && (
      <WorkoutNameSheet
        open
        mode="rename"
        initialName={workout.name}
        onClose={close}
        onSave={(name) => run(() => renameWorkout(id, name))}
      />
      )}

      {(panel.kind === 'addExercise' || panel.kind === 'editExercise') && (
      <ExerciseSheet
        key={panel.kind === 'editExercise' ? panel.exercise.id : 'new'}
        open
        exercise={panel.kind === 'editExercise' ? panel.exercise : undefined}
        onClose={close}
        onSave={(input: ExerciseInput) =>
          panel.kind === 'editExercise'
            ? run(() => updateExercise(panel.exercise.id, input))
            : run(() => createExercise(id, input))
        }
        onDelete={
          panel.kind === 'editExercise'
            ? () => setPanel({ kind: 'confirmDeleteExercise', exercise: panel.exercise })
            : undefined
        }
      />
      )}

      <ConfirmDialog
        open={panel.kind === 'confirmDeleteExercise'}
        title="Excluir exercício?"
        danger
        confirmLabel="Excluir exercício"
        message={
          panel.kind === 'confirmDeleteExercise' && (
            <>
              <strong className="confirm-name">{panel.exercise.name}</strong> será removido desta ficha. Os treinos
              já registrados continuam no histórico.
            </>
          )
        }
        onClose={close}
        onConfirm={async () => {
          if (panel.kind !== 'confirmDeleteExercise') return;
          if (await run(() => deleteExercise(panel.exercise.id), 'Exercício excluído')) close();
        }}
      />

      <ConfirmDialog
        open={panel.kind === 'confirmDeleteWorkout'}
        title="Excluir ficha?"
        danger
        confirmLabel="Excluir ficha"
        message={
          <>
            A ficha <strong className="confirm-name">{workout.name}</strong>
            {n > 0 && <> e seus {n} exercício{n > 1 ? 's' : ''}</>} serão excluídos. Os treinos já registrados
            continuam no histórico.
          </>
        }
        onClose={close}
        onConfirm={async () => {
          if (await run(() => deleteWorkout(id), 'Ficha excluída')) {
            close();
            navigate(paths.workouts(), { replace: true });
          }
        }}
      />
    </main>
  );
}

function ExerciseText({ exercise: e }: { exercise: Exercise }) {
  return (
    <span className="exercise-item__body">
      <span className="exercise-item__name">{e.name}</span>
      <span className="exercise-item__meta">
        {e.initialSets} série{e.initialSets > 1 ? 's' : ''}
        {e.loadIncrementKg != null && (
          <> · incremento <span className="num">{formatKg(e.loadIncrementKg)} kg</span></>
        )}
      </span>
    </span>
  );
}
