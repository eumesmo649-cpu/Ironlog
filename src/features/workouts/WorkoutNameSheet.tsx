import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Field, TextInput } from '../../components/ui/fields';
import { Sheet } from '../../components/ui/Sheet';
import { NAME_MAX } from '../../db/workoutsRepo';

interface Props {
  open: boolean;
  mode: 'create' | 'rename';
  initialName?: string;
  onClose: () => void;
  /** Deve retornar true se salvou (para fechar o painel). */
  onSave: (name: string) => Promise<boolean>;
}

export function WorkoutNameSheet({ open, mode, initialName = '', onClose, onSave }: Props) {
  // O painel é montado ao abrir (renderização condicional no pai),
  // então o estado inicial já vem dos props.
  const [name, setName] = useState(initialName);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (busy) return;
    setBusy(true);
    const ok = await onSave(name);
    setBusy(false);
    if (ok) onClose();
  };

  return (
    <Sheet
      open={open}
      title={mode === 'create' ? 'Nova ficha' : 'Renomear ficha'}
      onClose={onClose}
      onSubmit={submit}
      footer={
        <Button type="submit" variant="primary" size="lg" block disabled={busy || !name.trim()}>
          {mode === 'create' ? 'Criar ficha' : 'Salvar'}
        </Button>
      }
    >
      <Field label="Nome da ficha" hint={mode === 'create' ? 'Ex.: Peito, Costas, Pernas — Quadríceps' : undefined}>
        {(id) => (
          <TextInput
            id={id}
            value={name}
            maxLength={NAME_MAX}
            enterKeyHint="done"
            autoCapitalize="sentences"
            placeholder="Nome"
            onChange={(e) => setName(e.target.value)}
          />
        )}
      </Field>
    </Sheet>
  );
}
