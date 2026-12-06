import { useState } from 'react';
import { ChevronRight, Dumbbell, Play, Timer } from 'lucide-react';
import { navigate, paths } from '../../app/router';
import { Button } from '../../components/ui/Button';
import { Card, ListRow } from '../../components/ui/Card';
import { EmptyState, Tag, Wordmark } from '../../components/ui/misc';
import { useToast } from '../../components/layout/Toast';
import { useNow } from '../../lib/useNow';
import {
  getActiveSession, getExercises, getFinishedSessions, getLastSessionForWorkout,
  getSessionDetail, getWorkouts,
} from '../../data/demo';
import { durationMinutes, summarizeSession } from '../../domain/session';
import { formatDateShort, formatDuration, formatTime, relativeDay } from '../../lib/format';
import './home.css';

const DATE_FMT = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

export function HomeScreen() {
  const toast = useToast();
  const now = useNow(30_000);
  const workouts = getWorkouts();
  const active = getActiveSession();
  const last = getFinishedSessions()[0];
  const lastDetail = last ? getSessionDetail(last.id) : undefined;
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = workouts.find((w) => w.id === selectedId);

  const today = DATE_FMT.format(now);

  return (
    <>
      <main className="screen screen--with-cta">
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
              {summarizeSession(active).completedSets} séries registradas
            </p>
            <Button variant="primary" block icon={<Play size={18} fill="currentColor" />} onClick={() => navigate(paths.session())}>
              Continuar treino
            </Button>
          </Card>
        )}

        <section className="section" aria-labelledby="fichas-title">
          <h2 id="fichas-title" className="section__title">Escolha a ficha</h2>
          {workouts.length === 0 ? (
            <EmptyState
              icon={<Dumbbell size={28} />}
              title="Nenhuma ficha cadastrada"
              text="Crie sua primeira ficha para começar a registrar treinos."
              action={<Button variant="primary" onClick={() => navigate(paths.workouts())}>Criar ficha</Button>}
            />
          ) : (
            <div className="stack" role="radiogroup" aria-label="Fichas">
              {workouts.map((w) => {
                const lastW = getLastSessionForWorkout(w.id);
                const count = getExercises(w.id).length;
                const isSel = w.id === selectedId;
                return (
                  <ListRow
                    key={w.id}
                    selected={isSel}
                    onClick={() => setSelectedId(isSel ? null : w.id)}
                    leading={<span className={`radio ${isSel ? 'radio--on' : ''}`} aria-hidden />}
                    title={w.name}
                    subtitle={
                      <>
                        {count} exercícios
                        {lastW && <> · último: {relativeDay(lastW.date).toLowerCase()}</>}
                      </>
                    }
                  />
                );
              })}
            </div>
          )}
        </section>

        {last && lastDetail && (
          <section className="section" aria-labelledby="ultima-title">
            <h2 id="ultima-title" className="section__title">Última sessão</h2>
            <ListRow
              onClick={() => navigate(paths.historySession(last.id))}
              title={last.workoutName}
              subtitle={<LastSummary detail={lastDetail} />}
              trailing={<ChevronRight size={20} />}
            />
          </section>
        )}
      </main>

      <div className="cta-bar cta-bar--above-nav">
        <Button
          variant="primary"
          size="lg"
          block
          disabled={!selected}
          icon={<Play size={20} fill="currentColor" />}
          onClick={() => toast('Início de sessão real será implementado na Etapa 3.')}
        >
          {selected ? `Iniciar ${selected.name}` : 'Selecione uma ficha'}
        </Button>
      </div>
    </>
  );
}

function LastSummary({ detail }: { detail: NonNullable<ReturnType<typeof getSessionDetail>> }) {
  const sum = summarizeSession(detail);
  const mins = detail.finishedAt ? durationMinutes(detail.startedAt, detail.finishedAt) : 0;
  return (
    <span className="last-summary">
      <span>
        {formatDateShort(detail.date)} · <span className="num">{formatTime(detail.startedAt)}–{detail.finishedAt && formatTime(detail.finishedAt)}</span> · {formatDuration(mins)}
      </span>
      <span>
        {sum.performed} de {sum.total} exercícios
        {sum.skipped > 0 && <> · {sum.skipped} pulado{sum.skipped > 1 ? 's' : ''}</>}
      </span>
    </span>
  );
}
