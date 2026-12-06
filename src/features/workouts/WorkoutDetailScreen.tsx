import { ArrowDownUp, Pencil, Plus, Trash2 } from 'lucide-react';
import { goBack, paths } from '../../app/router';
import { Button, IconButton } from '../../components/ui/Button';
import { Badge, EmptyState } from '../../components/ui/misc';
import { ScreenHeader } from '../../components/layout/ScreenHeader';
import { useToast } from '../../components/layout/Toast';
import { getExercises, getWorkout } from '../../data/demo';
import { formatKg } from '../../lib/format';
import './workouts.css';

export function WorkoutDetailScreen({ id }: { id: string }) {
  const toast = useToast();
  const workout = getWorkout(id);
  const back = () => goBack(paths.workouts());
  const soon = () => toast('Edição de fichas e exercícios será implementada na Etapa 2.');

  if (!workout) {
    return (
      <main className="screen">
        <ScreenHeader title="Ficha" onBack={back} />
        <EmptyState title="Ficha não encontrada" text="Ela pode ter sido excluída." />
      </main>
    );
  }

  const exercises = getExercises(id);

  return (
    <main className="screen">
      <ScreenHeader
        title={workout.name}
        subtitle={`${exercises.length} exercícios`}
        onBack={back}
        actions={
          <IconButton label="Renomear ficha" onClick={soon}>
            <Pencil size={20} />
          </IconButton>
        }
      />

      <section className="section">
        <h2 className="section__title">
          Exercícios
          <Button variant="ghost" size="sm" icon={<ArrowDownUp size={16} />} onClick={soon}>
            Reordenar
          </Button>
        </h2>
        <ol className="exercise-list">
          {exercises.map((e, i) => (
            <li key={e.id}>
              <button type="button" className="exercise-item" onClick={soon}>
                <Badge>{i + 1}</Badge>
                <span className="exercise-item__body">
                  <span className="exercise-item__name">{e.name}</span>
                  <span className="exercise-item__meta">
                    {e.initialSets} séries
                    {e.loadIncrementKg != null && (
                      <> · incremento <span className="num">{formatKg(e.loadIncrementKg)} kg</span></>
                    )}
                  </span>
                </span>
                <Pencil size={16} className="exercise-item__edit" />
              </button>
            </li>
          ))}
        </ol>
        <Button variant="secondary" block icon={<Plus size={18} />} onClick={soon}>
          Adicionar exercício
        </Button>
      </section>

      <Button variant="danger" block icon={<Trash2 size={18} />} onClick={soon}>
        Excluir ficha
      </Button>
    </main>
  );
}
