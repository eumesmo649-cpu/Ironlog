import { useState } from 'react';
import { Dumbbell, Play, Plus } from 'lucide-react';
import { navigate, paths } from '../../app/router';
import { Button } from '../../components/ui/Button';
import { ListRow } from '../../components/ui/Card';
import { EmptyState, Wordmark } from '../../components/ui/misc';
import { useToast } from '../../components/layout/Toast';
import { useExerciseCounts, useWorkouts } from '../../db/workoutsRepo';
import { useNow } from '../../lib/useNow';
import './home.css';

const DATE_FMT = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' });

/*
 * Etapa 2: fichas reais (IndexedDB).
 * O card de treino em andamento e o resumo da última sessão voltam na
 * Etapa 3, quando as sessões passarem a ser gravadas de verdade.
 */
export function HomeScreen() {
  const toast = useToast();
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
      </main>

      {hasWorkouts && (
        <div className="cta-bar cta-bar--above-nav">
          <Button
            variant="primary"
            size="lg"
            block
            disabled={!selected || selectedCount === 0}
            icon={<Play size={20} fill="currentColor" />}
            onClick={() => toast('O registro do treino será implementado na Etapa 3.')}
          >
            {!selected ? 'Selecione uma ficha' : selectedCount === 0 ? 'Ficha sem exercícios' : `Iniciar ${selected.name}`}
          </Button>
        </div>
      )}
    </>
  );
}
