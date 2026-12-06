import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Field, Stepper, TextInput } from '../../components/ui/fields';
import { Sheet } from '../../components/ui/Sheet';
import { NAME_MAX, type ExerciseInput } from '../../db/workoutsRepo';
import type { Exercise } from '../../domain/types';
import { formatKg } from '../../lib/format';
import { parseNumber } from '../../lib/parseNumber';

const QUICK_INCREMENTS = [1, 2, 2.5, 5, 10];
const DEFAULT_SETS = 3;

interface Props {
  open: boolean;
  /** Exercício em edição; ausente = criar novo. */
  exercise?: Exercise;
  onClose: () => void;
  onSave: (input: ExerciseInput) => Promise<boolean>;
  onDelete?: () => void;
}

export function ExerciseSheet({ open, exercise, onClose, onSave, onDelete }: Props) {
  // Montado ao abrir (renderização condicional no pai): estado inicial vem dos props.
  const [name, setName] = useState(exercise?.name ?? '');
  const [sets, setSets] = useState(exercise?.initialSets ?? DEFAULT_SETS);
  const [incText, setIncText] = useState(
    exercise?.loadIncrementKg != null ? formatKg(exercise.loadIncrementKg) : '',
  );
  const [busy, setBusy] = useState(false);

  const parsedInc = parseNumber(incText, 'decimal');
  const incInvalid = parsedInc === 'invalid' || parsedInc === 0;

  const submit = async () => {
    if (busy || incInvalid) return;
    setBusy(true);
    const ok = await onSave({ name, initialSets: sets, loadIncrementKg: parsedInc as number | null });
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <Sheet
      open={open}
      title={exercise ? 'Editar exercício' : 'Novo exercício'}
      onClose={onClose}
      onSubmit={submit}
      autoFocus={!exercise}
      footer={
        <>
          <Button type="submit" variant="primary" size="lg" block disabled={busy || !name.trim() || incInvalid}>
            {exercise ? 'Salvar' : 'Adicionar'}
          </Button>
          {exercise && onDelete && (
            <Button variant="ghost" block icon={<Trash2 size={18} />} onClick={onDelete} className="btn--danger-text">
              Excluir exercício
            </Button>
          )}
        </>
      }
    >
      <Field label="Nome">
        {(id) => (
          <TextInput
            id={id}
            value={name}
            maxLength={NAME_MAX}
            enterKeyHint="done"
            autoCapitalize="sentences"
            placeholder="Ex.: Supino reto"
            onChange={(e) => setName(e.target.value)}
          />
        )}
      </Field>

      <Field label="Séries iniciais" hint="Quantas séries aparecem ao iniciar o treino. Dá para adicionar ou remover na hora.">
        {(id) => <Stepper id={id} label="Séries iniciais" value={sets} min={1} max={10} onChange={setSets} />}
      </Field>

      <Field
        label="Incremento de carga (opcional)"
        hint={
          incInvalid
            ? <span className="field__error">Valor inválido. Deixe vazio para não usar.</span>
            : 'Só uma referência visual de progressão. Nunca é aplicado automaticamente.'
        }
      >
        {(id) => (
          <>
            <div className="input-suffix">
              <input
                id={id}
                className="text-input text-input--num num"
                type="text"
                inputMode="decimal"
                autoComplete="off"
                placeholder="Sem incremento"
                value={incText}
                onChange={(e) => setIncText(e.target.value.replace(/[^\d.,]/g, ''))}
              />
              {incText && <span className="input-suffix__unit">kg</span>}
            </div>
            <div className="chips" role="group" aria-label="Incrementos rápidos">
              <button type="button" className="chip" aria-pressed={parsedInc === null} onClick={() => setIncText('')}>
                Sem
              </button>
              {QUICK_INCREMENTS.map((v) => (
                <button
                  key={v}
                  type="button"
                  className="chip num"
                  aria-pressed={parsedInc === v}
                  onClick={() => setIncText(formatKg(v))}
                >
                  {formatKg(v)} kg
                </button>
              ))}
            </div>
          </>
        )}
      </Field>
    </Sheet>
  );
}
