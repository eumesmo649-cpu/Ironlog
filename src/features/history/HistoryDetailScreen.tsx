import { useState } from 'react';
import { Check, Clock, Pencil } from 'lucide-react';
import { goBack, paths } from '../../app/router';
import { useAction } from '../../app/useAction';
import { Button, IconButton } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge, EmptyState, Tag } from '../../components/ui/misc';
import { ScreenHeader } from '../../components/layout/ScreenHeader';
import {
  addSet, removeLastSet, setSkipped, updateFinishedTimes, updateSet, useFinishedSessionDetail,
} from '../../db/sessionsRepo';
import { durationMinutes, summarizeSession } from '../../domain/session';
import { formatDate, formatDuration, formatKg, formatTime } from '../../lib/format';
import { ExerciseCard } from '../session/ExerciseCard';
import { FinishedTimesSheet } from '../session/TimeSheets';
import './history.css';

/**
 * Sessão finalizada. Por padrão é SOMENTE LEITURA: não há campos editáveis,
 * então nada muda por toque acidental. Corrigir registros exige tocar em
 * "Editar registro" (ação explícita).
 */
export function HistoryDetailScreen({ id }: { id: string }) {
  const run = useAction();
  const s = useFinishedSessionDetail(id);
  const [editing, setEditing] = useState(false);
  const [timesOpen, setTimesOpen] = useState(false);
  const back = () => goBack(paths.history());

  if (s === undefined) return <main className="screen" aria-busy="true" />;

  if (s === null) {
    return (
      <main className="screen">
        <ScreenHeader title="Sessão" onBack={back} />
        <EmptyState title="Sessão não encontrada" />
      </main>
    );
  }

  const sum = summarizeSession(s);
  const mins = s.finishedAt ? durationMinutes(s.startedAt, s.finishedAt) : 0;

  return (
    <main className="screen screen--with-cta">
      <ScreenHeader
        title={s.workoutName}
        subtitle={formatDate(s.date)}
        onBack={back}
        actions={
          editing && (
            <IconButton label="Corrigir horários" onClick={() => setTimesOpen(true)}>
              <Clock size={20} />
            </IconButton>
          )
        }
      />

      {editing && (
        <p className="edit-banner" role="status">
          Modo de edição: as alterações são salvas na hora.
        </p>
      )}

      <Card className="hist-stats">
        <Stat label="Início" value={formatTime(s.startedAt)} />
        <Stat label="Término" value={s.finishedAt ? formatTime(s.finishedAt) : '—'} />
        <Stat label="Duração" value={formatDuration(mins)} accent />
      </Card>

      <p className="muted hist-summary">
        {sum.performed} de {sum.total} exercícios realizados
        {sum.skipped > 0 && ` · ${sum.skipped} pulado${sum.skipped > 1 ? 's' : ''}`} · {sum.completedSets} séries
      </p>

      <div className="stack">
        {s.exercises.map((ex, i) =>
          editing ? (
            <ExerciseCard
              key={ex.id}
              index={i}
              exercise={ex}
              last={undefined}
              showReference={false}
              onSetChange={(setId, patch) => void run(() => updateSet(setId, patch))}
              onAddSet={() => void run(() => addSet(ex.id))}
              onRemoveSet={() => void run(() => removeLastSet(ex.id))}
              onToggleSkip={() => void run(() => setSkipped(ex.id, !ex.skipped))}
            />
          ) : (
            <article key={ex.id} className={`hist-ex ${ex.skipped ? 'hist-ex--skipped' : ''}`}>
              <div className="hist-ex__head">
                <Badge>{i + 1}</Badge>
                <h3 className="hist-ex__name">{ex.exerciseName}</h3>
                {ex.skipped && <Tag>Pulado</Tag>}
              </div>
              {!ex.skipped &&
                (ex.sets.length === 0 ? (
                  <p className="muted hist-ex__none">Nenhuma série registrada</p>
                ) : (
                  <table className="hist-sets">
                    <thead>
                      <tr>
                        <th>Série</th>
                        <th>Carga</th>
                        <th>Reps</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ex.sets.map((set, j) => (
                        <tr key={set.id} className={set.completed ? '' : 'is-incomplete'}>
                          <td className="num">{j + 1}</td>
                          <td className="num">{formatKg(set.weightKg)} kg</td>
                          <td className="num">{set.reps ?? '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ))}
            </article>
          ),
        )}
      </div>

      <div className="cta-bar cta-bar--above-nav">
        {editing ? (
          <Button variant="primary" size="lg" block icon={<Check size={20} />} onClick={() => setEditing(false)}>
            Concluir edição
          </Button>
        ) : (
          <Button variant="secondary" size="lg" block icon={<Pencil size={18} />} onClick={() => setEditing(true)}>
            Editar registro
          </Button>
        )}
      </div>

      {timesOpen && s.finishedAt && (
        <FinishedTimesSheet
          startedAt={s.startedAt}
          finishedAt={s.finishedAt}
          onClose={() => setTimesOpen(false)}
          onSave={(a, b) => run(() => updateFinishedTimes(s.id, a, b))}
        />
      )}
    </main>
  );
}

function Stat({ label, value, accent }: { label: string; value: string; accent?: boolean }) {
  return (
    <div className="stat">
      <span className="stat__label">{label}</span>
      <span className={`stat__value num ${accent ? 'stat__value--accent' : ''}`}>{value}</span>
    </div>
  );
}
