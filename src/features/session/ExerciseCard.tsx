import { Check, Minus, Plus, SkipForward, Undo2 } from 'lucide-react';
import { Button, IconButton } from '../../components/ui/Button';
import { Badge, Tag } from '../../components/ui/misc';
import { NumberInput } from '../../components/ui/NumberInput';
import { exerciseProgress } from '../../domain/session';
import { suggestWeight } from '../../domain/progression';
import type { LastExecution, SessionExerciseDetail, SetEntry } from '../../domain/types';
import { formatDate, formatKg } from '../../lib/format';
import './session.css';

interface Props {
  index: number;
  exercise: SessionExerciseDetail;
  last: LastExecution | undefined;
  /** false = oculta a referência da última execução (edição de sessão passada). */
  showReference?: boolean;
  onSetChange: (setId: string, patch: Partial<SetEntry>) => void;
  onAddSet: () => void;
  onRemoveSet: () => void;
  onToggleSkip: () => void;
}

export function ExerciseCard({ index, exercise, last, showReference = true, onSetChange, onAddSet, onRemoveSet, onToggleSkip }: Props) {
  const progress = exerciseProgress(exercise);
  const inc = exercise.loadIncrementKg;

  if (exercise.skipped) {
    return (
      <article className="ex-card ex-card--skipped">
        <div className="ex-card__head">
          <Badge>{index + 1}</Badge>
          <h3 className="ex-card__name">{exercise.exerciseName}</h3>
          <Tag>Pulado</Tag>
        </div>
        <IconButton label="Desfazer: voltar a registrar este exercício" variant="surface" onClick={onToggleSkip}>
          <Undo2 size={18} />
        </IconButton>
      </article>
    );
  }

  return (
    <article className={`ex-card ex-card--${progress}`}>
      <div className="ex-card__head">
        <Badge tone={progress === 'done' ? 'accent' : 'neutral'}>
          {progress === 'done' ? <Check size={16} strokeWidth={3} /> : index + 1}
        </Badge>
        <h3 className="ex-card__name">{exercise.exerciseName}</h3>
      </div>

      {showReference && (
      <p className="ex-card__ref">
        {last ? (
          <>
            Última execução: <strong className="num">{formatDate(last.date)}</strong>
            {inc != null && <span className="ex-card__inc num"> · ref. +{formatKg(inc)} kg</span>}
          </>
        ) : (
          'Primeira vez registrando este exercício'
        )}
      </p>
      )}

      <div className={`set-grid ${showReference ? '' : 'set-grid--noprev'}`} role="table" aria-label={`Séries de ${exercise.exerciseName}`}>
        <div className="set-grid__head" role="row">
          <span role="columnheader" aria-label="Série">#</span>
          {showReference && <span role="columnheader">{last ? 'Anterior' : ''}</span>}
          <span role="columnheader">kg</span>
          <span role="columnheader">Reps</span>
          <span role="columnheader" className="sr-only">Concluída</span>
        </div>
        {exercise.sets.map((set, i) => {
          const prev = showReference ? last?.sets[i] : undefined;
          const sug = suggestWeight(prev?.weightKg, inc);
          return (
            <div key={set.id} className={`set-row ${set.completed ? 'is-done' : ''}`} role="row">
              <span className="set-row__n num" role="cell">{i + 1}</span>
              {showReference && <span role="cell" className="set-row__prev-cell">
                {prev ? (
                  <button
                    type="button"
                    className="set-row__prev"
                    aria-label={`Copiar anterior: ${formatKg(prev.weightKg)} kg, ${prev.reps ?? '—'} repetições`}
                    onClick={() => onSetChange(set.id, { weightKg: prev.weightKg, reps: prev.reps })}
                  >
                    <span className="num">
                      {formatKg(prev.weightKg)}<span className="x">×</span>{prev.reps ?? '—'}
                    </span>
                    {sug != null && <span className="set-row__sug num">↗ {formatKg(sug)}</span>}
                  </button>
                ) : (
                  <span className="set-row__prev set-row__prev--empty">—</span>
                )}
              </span>}
              <span role="cell">
                <NumberInput
                  kind="decimal"
                  label={`Carga da série ${i + 1}`}
                  value={set.weightKg}
                  placeholder={prev?.weightKg != null ? formatKg(prev.weightKg) : 'kg'}
                  onChange={(v) => onSetChange(set.id, { weightKg: v })}
                />
              </span>
              <span role="cell">
                <NumberInput
                  kind="integer"
                  label={`Repetições da série ${i + 1}`}
                  value={set.reps}
                  placeholder={prev?.reps != null ? String(prev.reps) : '0'}
                  onChange={(v) => onSetChange(set.id, { reps: v })}
                />
              </span>
              <span role="cell">
                <button
                  type="button"
                  className="set-row__check"
                  aria-pressed={set.completed}
                  aria-label={set.completed ? `Desmarcar série ${i + 1}` : `Concluir série ${i + 1}`}
                  onClick={() => onSetChange(set.id, { completed: !set.completed })}
                >
                  <Check size={20} strokeWidth={3} />
                </button>
              </span>
            </div>
          );
        })}
      </div>

      <div className="ex-card__actions">
        <Button variant="secondary" size="sm" icon={<Plus size={16} />} onClick={onAddSet}>
          Série
        </Button>
        <Button
          variant="secondary"
          size="sm"
          icon={<Minus size={16} />}
          onClick={onRemoveSet}
          disabled={exercise.sets.length === 0}
          aria-label="Remover última série"
        >
          Série
        </Button>
        <span className="spacer" />
        <Button variant="ghost" size="sm" icon={<SkipForward size={16} />} onClick={onToggleSkip}>
          Pular
        </Button>
      </div>
    </article>
  );
}
