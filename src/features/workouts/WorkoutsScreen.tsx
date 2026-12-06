import { ChevronRight, Dumbbell, Plus } from 'lucide-react';
import { navigate, paths } from '../../app/router';
import { Button } from '../../components/ui/Button';
import { ListRow } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/misc';
import { ScreenHeader } from '../../components/layout/ScreenHeader';
import { useToast } from '../../components/layout/Toast';
import { getExercises, getWorkouts } from '../../data/demo';
import './workouts.css';

export function WorkoutsScreen() {
  const toast = useToast();
  const workouts = getWorkouts();
  const soon = () => toast('Cadastro de fichas será implementado na Etapa 2.');

  return (
    <main className="screen">
      <ScreenHeader
        large
        title="Fichas"
        actions={
          <Button variant="primary" size="sm" icon={<Plus size={18} />} onClick={soon}>
            Nova ficha
          </Button>
        }
      />
      {workouts.length === 0 ? (
        <EmptyState icon={<Dumbbell size={28} />} title="Nenhuma ficha" text="Crie fichas como Peito, Costas ou Pernas." />
      ) : (
        <div className="stack">
          {workouts.map((w) => {
            const exs = getExercises(w.id);
            return (
              <ListRow
                key={w.id}
                onClick={() => navigate(paths.workout(w.id))}
                leading={<span className="workout-initial">{w.name.charAt(0)}</span>}
                title={w.name}
                subtitle={exs.map((e) => e.name).slice(0, 3).join(' · ') + (exs.length > 3 ? '…' : '')}
                trailing={
                  <>
                    <span className="num workout-count">{exs.length}</span>
                    <ChevronRight size={20} />
                  </>
                }
              />
            );
          })}
        </div>
      )}
    </main>
  );
}
