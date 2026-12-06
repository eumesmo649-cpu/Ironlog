import { useState } from 'react';
import { ChevronRight, Dumbbell, Plus } from 'lucide-react';
import { navigate, paths } from '../../app/router';
import { useAction } from '../../app/useAction';
import { Button } from '../../components/ui/Button';
import { ListRow } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/misc';
import { ScreenHeader } from '../../components/layout/ScreenHeader';
import { createWorkout, useExerciseCounts, useWorkouts } from '../../db/workoutsRepo';
import { WorkoutNameSheet } from './WorkoutNameSheet';
import './workouts.css';

export function WorkoutsScreen() {
  const run = useAction();
  const workouts = useWorkouts();
  const counts = useExerciseCounts();
  const [creating, setCreating] = useState(false);

  const create = async (name: string) => {
    let id = '';
    const ok = await run(async () => {
      id = await createWorkout(name);
    });
    if (ok) navigate(paths.workout(id));
    return ok;
  };

  return (
    <main className="screen">
      <ScreenHeader
        large
        title="Fichas"
        actions={
          workouts && workouts.length > 0 && (
            <Button variant="primary" size="sm" icon={<Plus size={18} />} onClick={() => setCreating(true)}>
              Nova ficha
            </Button>
          )
        }
      />

      {workouts === undefined ? null : workouts.length === 0 ? (
        <EmptyState
          icon={<Dumbbell size={28} />}
          title="Nenhuma ficha ainda"
          text="Crie fichas como Peito, Costas ou Pernas e adicione os exercícios de cada uma."
          action={
            <Button variant="primary" icon={<Plus size={18} />} onClick={() => setCreating(true)}>
              Criar primeira ficha
            </Button>
          }
        />
      ) : (
        <div className="stack">
          {workouts.map((w) => {
            const n = counts?.get(w.id) ?? 0;
            return (
              <ListRow
                key={w.id}
                onClick={() => navigate(paths.workout(w.id))}
                leading={<span className="workout-initial">{w.name.charAt(0).toUpperCase()}</span>}
                title={w.name}
                subtitle={n === 0 ? 'Sem exercícios' : `${n} exercício${n > 1 ? 's' : ''}`}
                trailing={<ChevronRight size={20} />}
              />
            );
          })}
        </div>
      )}

      {creating && <WorkoutNameSheet open mode="create" onClose={() => setCreating(false)} onSave={create} />}
    </main>
  );
}
