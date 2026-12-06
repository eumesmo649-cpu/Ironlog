import { useState } from 'react';
import { Clock, Flag, Trash2 } from 'lucide-react';
import { goBack, navigate, paths } from '../../app/router';
import { useAction } from '../../app/useAction';
import { Button, IconButton } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { EmptyState } from '../../components/ui/misc';
import { ScreenHeader } from '../../components/layout/ScreenHeader';
import {
  addSet, discardSession, finishSession, removeLastSet, setSkipped, updateSet, updateStartTime,
  useActiveSession, useLastExecutions,
} from '../../db/sessionsRepo';
import { durationMinutes, exerciseProgress } from '../../domain/session';
import { formatDuration, formatTime } from '../../lib/format';
import { useNow } from '../../lib/useNow';
import { ExerciseCard } from './ExerciseCard';
import { FinishSheet, StartTimeSheet } from './TimeSheets';
import './session.css';

type Panel = 'none' | 'startTime' | 'finish' | 'discard';

/**
 * Tela de registro da sessão em andamento.
 * Não guarda dados em memória: cada toque grava no IndexedDB e a tela reflete o banco.
 */
export function SessionScreen() {
  const run = useAction();
  const now = useNow(30_000);
  const session = useActiveSession();
  const lastExecs = useLastExecutions(session ? session.exercises.map((e) => e.exerciseId) : []);
  const [panel, setPanel] = useState<Panel>('none');
  const close = () => setPanel('none');
  const back = () => goBack(paths.home());

  if (session === undefined) return <main className="screen screen--full" aria-busy="true" />;

  if (session === null) {
    return (
      <main className="screen screen--full">
        <ScreenHeader title="Treino" onBack={() => navigate(paths.home(), { replace: true })} />
        <EmptyState title="Nenhum treino em andamento" text="Escolha uma ficha na tela inicial para começar." />
      </main>
    );
  }

  const total = session.exercises.length;
  const doneCount = session.exercises.filter((e) => {
    const p = exerciseProgress(e);
    return p === 'done' || p === 'skipped';
  }).length;
  const pending = total - doneCount;
  const finishSummary =
    pending === 0
      ? 'Todos os exercícios estão concluídos ou pulados.'
      : `${pending} exercício${pending > 1 ? 's' : ''} ainda sem todas as séries concluídas. Ficam registrados como estão.`;

  return (
    <>
      <main className="screen screen--full session">
        <div className="session__header">
          <ScreenHeader
            title={session.workoutName}
            subtitle={
              <span className="num">
                Início {formatTime(session.startedAt)} · {formatDuration(durationMinutes(session.startedAt, now.toISOString()))} ·{' '}
                {doneCount}/{total} exercícios
              </span>
            }
            onBack={back}
            actions={
              <>
                <IconButton label="Corrigir horário de início" onClick={() => setPanel('startTime')}>
                  <Clock size={20} />
                </IconButton>
                <IconButton label="Descartar treino" onClick={() => setPanel('discard')}>
                  <Trash2 size={20} />
                </IconButton>
              </>
            }
          />
          <div className="session__progress" aria-hidden>
            <span style={{ width: `${(doneCount / Math.max(1, total)) * 100}%` }} />
          </div>
        </div>

        {session.exercises.map((ex, i) => (
          <ExerciseCard
            key={ex.id}
            index={i}
            exercise={ex}
            last={lastExecs?.get(ex.exerciseId)}
            onSetChange={(setId, patch) => void run(() => updateSet(setId, patch))}
            onAddSet={() => void run(() => addSet(ex.id))}
            onRemoveSet={() => void run(() => removeLastSet(ex.id))}
            onToggleSkip={() => void run(() => setSkipped(ex.id, !ex.skipped))}
          />
        ))}
      </main>

      <div className="cta-bar cta-bar--bottom">
        <Button variant="primary" size="lg" block icon={<Flag size={20} />} onClick={() => setPanel('finish')}>
          Finalizar treino
        </Button>
      </div>

      {panel === 'startTime' && (
        <StartTimeSheet
          startedAt={session.startedAt}
          onClose={close}
          onSave={(hhmm) => run(() => updateStartTime(session.id, hhmm))}
        />
      )}

      {panel === 'finish' && (
        <FinishSheet
          startedAt={session.startedAt}
          summary={finishSummary}
          onClose={close}
          onFinish={async (s, e) => {
            const ok = await run(() => finishSession(session.id, s, e), 'Treino finalizado');
            if (ok) navigate(paths.home(), { replace: true });
            return ok;
          }}
        />
      )}

      <ConfirmDialog
        open={panel === 'discard'}
        title="Descartar este treino?"
        danger
        confirmLabel="Descartar treino"
        message="Tudo o que foi registrado nesta sessão será apagado e ela não entrará no histórico. Use apenas se iniciou a ficha por engano."
        onClose={close}
        onConfirm={async () => {
          if (await run(() => discardSession(session.id), 'Treino descartado')) {
            close();
            navigate(paths.home(), { replace: true });
          }
        }}
      />
    </>
  );
}
