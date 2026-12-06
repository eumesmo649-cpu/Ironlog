import { useState } from 'react';
import { Clock, Flag } from 'lucide-react';
import { goBack, paths } from '../../app/router';
import { Button, IconButton } from '../../components/ui/Button';
import { EmptyState } from '../../components/ui/misc';
import { ScreenHeader } from '../../components/layout/ScreenHeader';
import { useToast } from '../../components/layout/Toast';
import { getActiveSession, getLastExecution } from '../../data/demo';
import { durationMinutes, exerciseProgress } from '../../domain/session';
import type { SessionDetail, SetEntry } from '../../domain/types';
import { formatDuration, formatTime } from '../../lib/format';
import { useNow } from '../../lib/useNow';
import { ExerciseCard } from './ExerciseCard';
import './session.css';

/**
 * Tela de registro da sessão.
 * Etapa 1: edita uma cópia em memória dos dados de demonstração.
 * A persistência automática a cada alteração entra nas próximas etapas.
 */
export function SessionScreen() {
  const toast = useToast();
  const now = useNow(30_000);
  const [session, setSession] = useState<SessionDetail | undefined>(() => getActiveSession());
  const back = () => goBack(paths.home());

  if (!session) {
    return (
      <main className="screen screen--full">
        <ScreenHeader title="Treino" onBack={back} />
        <EmptyState title="Nenhum treino em andamento" text="Escolha uma ficha na tela inicial para começar." />
      </main>
    );
  }

  const updateExercise = (exId: string, fn: (sets: SetEntry[], skipped: boolean) => { sets?: SetEntry[]; skipped?: boolean }) =>
    setSession((s) =>
      s && {
        ...s,
        exercises: s.exercises.map((e) => (e.id === exId ? { ...e, ...fn(e.sets, e.skipped) } : e)),
      },
    );

  const doneCount = session.exercises.filter((e) => {
    const p = exerciseProgress(e);
    return p === 'done' || p === 'skipped';
  }).length;

  return (
    <>
      <main className="screen screen--full session">
        <div className="session__header">
          <ScreenHeader
            title={session.workoutName}
            subtitle={
              <span className="num">
                Início {formatTime(session.startedAt)} · {formatDuration(durationMinutes(session.startedAt, now.toISOString()))} ·{' '}
                {doneCount}/{session.exercises.length} exercícios
              </span>
            }
            onBack={back}
            actions={
              <IconButton label="Corrigir horário de início" onClick={() => toast('Correção de horário será implementada na Etapa 3.')}>
                <Clock size={20} />
              </IconButton>
            }
          />
          <div className="session__progress" aria-hidden>
            <span style={{ width: `${(doneCount / Math.max(1, session.exercises.length)) * 100}%` }} />
          </div>
        </div>

        {session.exercises.map((ex, i) => (
          <ExerciseCard
            key={ex.id}
            index={i}
            exercise={ex}
            last={getLastExecution(ex.exerciseId)}
            onSetChange={(setId, patch) =>
              updateExercise(ex.id, (sets) => ({ sets: sets.map((s) => (s.id === setId ? { ...s, ...patch } : s)) }))
            }
            onAddSet={() =>
              updateExercise(ex.id, (sets) => ({
                sets: [
                  ...sets,
                  {
                    id: crypto.randomUUID(),
                    sessionId: session.id,
                    sessionExerciseId: ex.id,
                    order: sets.length,
                    weightKg: null,
                    reps: null,
                    completed: false,
                  },
                ],
              }))
            }
            onRemoveSet={() => updateExercise(ex.id, (sets) => ({ sets: sets.slice(0, -1) }))}
            onToggleSkip={() => updateExercise(ex.id, (_s, skipped) => ({ skipped: !skipped }))}
          />
        ))}
      </main>

      <div className="cta-bar cta-bar--bottom">
        <Button
          variant="primary"
          size="lg"
          block
          icon={<Flag size={20} />}
          onClick={() => toast('Finalização de sessão será implementada na Etapa 3.')}
        >
          Finalizar treino
        </Button>
      </div>
    </>
  );
}
