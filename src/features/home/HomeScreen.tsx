import { useState } from 'react';
import { ChevronRight, Dumbbell, Play, Plus, Timer } from 'lucide-react';
import { navigate, paths } from '../../app/router';
import { Button } from '../../components/ui/Button';
import { Card, ListRow } from '../../components/ui/Card';
import { EmptyState, Tag, Wordmark } from '../../components/ui/misc';
import { useAction } from '../../app/useAction';
import { startSession, useActiveSession, useLastFinishedSession } from '../../db/sessionsRepo';
import { useExerciseCounts, useWorkouts } from '../../db/workoutsRepo';
import { durationMinutes, summarizeSession } from '../../domain/session';
import { formatDateShort, formatDuration, formatTime } from '../../lib/format';
import { useNow } from '../../lib/useNow';
import './home.css';

const DATE_FMT = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

/** Início: continuar treino em andamento, escolher ficha e ver a última sessão. */
export function HomeScreen() {
  const run = useAction();
  const active = useActiveSession();
  const last = useLastFinishedSession();
  const now = useNow(60_000);
  const workouts = useWorkouts();
  const counts = useExerciseCounts();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = workouts?.find((w) => w.id === selectedId);
  const selectedCount = selected ? counts?.get(selected.id) ?? 0 : 0;

  const today = DATE_FMT.format(now);
  const hasWorkouts = !!workouts && workouts.length > 0;

  return (
    <>
      <main className={`screen ${hasWorkouts ? 'screen--with-cta' : ''}`}>
        <header className="home-header">
          <Wordmark size={26} />
          <p className="home-header__date">{today.charAt(0).toUpperCase() + today.slice(1)}</p>
        </header>

        {active && (
          <Card tone="accent" className="active-card">
            <div className="active-card__top">
              <Tag tone="accent">
                <span className="pulse" aria-hidden /> Em andamento
              </Tag>
              <span className="active-card__time num">
                <Timer size={14} /> {formatDuration(durationMinutes(active.startedAt, now.toISOString()))}
              </span>
            </div>
            <p className="active-card__name">{active.workoutName}</p>
            <p className="active-card__meta">
              Iniciado às <span className="num">{formatTime(active.startedAt)}</span> ·{' '}
              {summarizeSession(active).completedSets}{' '}
              {summarizeSession(active).completedSets === 1 ? 'série concluída' : 'séries concluídas'}
            </p>
            <Button variant="primary" block icon={<Play size={18} fill="currentColor" />} onClick={() => navigate(paths.session())}>
              Continuar treino
            </Button>
          </Card>
        )}

        {workouts === undefined ? null : !hasWorkouts ? (
          <EmptyState
            icon={<Dumbbell size={28} />}
            title="Bem-vindo ao IRONLOG"
            text="Comece criando suas fichas de treino e os exercícios de cada uma."
            action={
              <Button variant="primary" icon={<Plus size={18} />} onClick={() => navigate(paths.workouts())}>
                Criar fichas
              </Button>
            }
          />
        ) : (
          <section className="section" aria-labelledby="fichas-title">
            <h2 id="fichas-title" className="section__title">Escolha a ficha</h2>
            <div className="stack" role="radiogroup" aria-label="Fichas">
              {workouts.map((w) => {
                const n = counts?.get(w.id) ?? 0;
                const isSel = w.id === selectedId;
                return (
                  <ListRow
                    key={w.id}
                    selected={isSel}
                    onClick={() => setSelectedId(isSel ? null : w.id)}
                    leading={<span className={`radio ${isSel ? 'radio--on' : ''}`} aria-hidden />}
                    title={w.name}
                    subtitle={n === 0 ? 'Sem exercícios' : `${n} exercício${n > 1 ? 's' : ''}`}
                  />
                );
              })}
            </div>
          </section>
        )}

        {last && (
          <section className="section" aria-labelledby="ultima-title">
            <h2 id="ultima-title" className="section__title">Última sessão</h2>
            <ListRow
              onClick={() => navigate(paths.historySession(last.id))}
              trailing={<ChevronRight size={20} />}
              title={last.workoutName}
              subtitle={
                <span className="last-summary">
                  <span>
                    {formatDateShort(last.date)} ·{' '}
                    <span className="num">
                      {formatTime(last.startedAt)}–{last.finishedAt && formatTime(last.finishedAt)}
                    </span>{' '}
                    · {last.finishedAt && formatDuration(durationMinutes(last.startedAt, last.finishedAt))}
                  </span>
                  <span>
                    {summarizeSession(last).performed} de {summarizeSession(last).total} exercícios
                    {summarizeSession(last).skipped > 0 && <> · {summarizeSession(last).skipped} pulado(s)</>}
                  </span>
                </span>
              }
            />
          </section>
        )}
      </main>

      {hasWorkouts && (
        <div className="cta-bar cta-bar--above-nav">
          <Button
            variant="primary"
            size="lg"
            block
            disabled={!!active || !selected || selectedCount === 0}
            icon={<Play size={20} fill="currentColor" />}
            onClick={async () => {
              if (!selected) return;
              if (await run(() => startSession(selected.id))) navigate(paths.session());
            }}
          >
            {active ? 'Treino em andamento' : !selected ? 'Selecione uma ficha' : selectedCount === 0 ? 'Ficha sem exercícios' : `Iniciar ${selected.name}`}
          </Button>
        </div>
      )}
    </>
  );
}
