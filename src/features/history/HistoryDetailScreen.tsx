import { Pencil } from 'lucide-react';
import { goBack, paths } from '../../app/router';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Badge, EmptyState, Tag } from '../../components/ui/misc';
import { ScreenHeader } from '../../components/layout/ScreenHeader';
import { useToast } from '../../components/layout/Toast';
import { getSessionDetail } from '../../data/demo';
import { durationMinutes, summarizeSession } from '../../domain/session';
import { formatDate, formatDuration, formatKg, formatTime } from '../../lib/format';
import './history.css';

/** Visualização somente leitura de uma sessão finalizada. */
export function HistoryDetailScreen({ id }: { id: string }) {
  const toast = useToast();
  const s = getSessionDetail(id);
  const back = () => goBack(paths.history());

  if (!s || s.status !== 'finished') {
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
    <main className="screen">
      <ScreenHeader title={s.workoutName} subtitle={formatDate(s.date)} onBack={back} />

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
        {s.exercises.map((ex, i) => (
          <article key={ex.id} className={`hist-ex ${ex.skipped ? 'hist-ex--skipped' : ''}`}>
            <div className="hist-ex__head">
              <Badge>{i + 1}</Badge>
              <h3 className="hist-ex__name">{ex.exerciseName}</h3>
              {ex.skipped && <Tag>Pulado</Tag>}
            </div>
            {!ex.skipped && (
              ex.sets.length === 0 ? (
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
              )
            )}
          </article>
        ))}
      </div>

      <Button variant="secondary" block icon={<Pencil size={18} />} onClick={() => toast('Edição de sessões passadas será implementada na Etapa 4.')}>
        Editar registro
      </Button>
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
