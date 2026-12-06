import { useState } from 'react';
import { Button } from '../../components/ui/Button';
import { Field } from '../../components/ui/fields';
import { Sheet } from '../../components/ui/Sheet';
import { formatTime } from '../../lib/format';

/** Campo de horário nativo (seletor do Android) no formato HH:MM. */
function TimeField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  return (
    <Field label={label}>
      {(id) => (
        <input
          id={id}
          type="time"
          className="text-input text-input--num num"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
      )}
    </Field>
  );
}

/** Corrige o horário de início da sessão em andamento. */
export function StartTimeSheet({ startedAt, onClose, onSave }: {
  startedAt: string;
  onClose: () => void;
  onSave: (hhmm: string) => Promise<boolean>;
}) {
  const [start, setStart] = useState(formatTime(startedAt));
  const [busy, setBusy] = useState(false);
  return (
    <Sheet
      open
      title="Corrigir horário de início"
      onClose={onClose}
      autoFocus={false}
      onSubmit={async () => {
        setBusy(true);
        const ok = await onSave(start);
        setBusy(false);
        if (ok) onClose();
      }}
      footer={
        <Button type="submit" variant="primary" size="lg" block disabled={busy || !start}>
          Salvar
        </Button>
      }
    >
      <TimeField label="Início" value={start} onChange={setStart} />
    </Sheet>
  );
}

/** Finalizar treino: confirma e permite ajustar início e término. */
export function FinishSheet({ startedAt, summary, onClose, onFinish }: {
  startedAt: string;
  summary: string;
  onClose: () => void;
  onFinish: (startHHMM: string, endHHMM: string) => Promise<boolean>;
}) {
  const [start, setStart] = useState(formatTime(startedAt));
  const [end, setEnd] = useState(() => formatTime(new Date().toISOString()));
  const [busy, setBusy] = useState(false);
  return (
    <Sheet
      open
      title="Finalizar treino?"
      onClose={onClose}
      autoFocus={false}
      onSubmit={async () => {
        setBusy(true);
        const ok = await onFinish(start, end);
        setBusy(false);
        if (ok) onClose();
      }}
      footer={
        <>
          <Button type="submit" variant="primary" size="lg" block disabled={busy || !start || !end}>
            Finalizar treino
          </Button>
          <Button variant="ghost" block onClick={onClose}>
            Continuar treinando
          </Button>
        </>
      }
    >
      <p className="sheet__text">{summary}</p>
      <div className="time-pair">
        <TimeField label="Início" value={start} onChange={setStart} />
        <TimeField label="Término" value={end} onChange={setEnd} />
      </div>
    </Sheet>
  );
}

/** Corrige início e término de uma sessão finalizada. */
export function FinishedTimesSheet({ startedAt, finishedAt, onClose, onSave }: {
  startedAt: string;
  finishedAt: string;
  onClose: () => void;
  onSave: (startHHMM: string, endHHMM: string) => Promise<boolean>;
}) {
  const [start, setStart] = useState(formatTime(startedAt));
  const [end, setEnd] = useState(formatTime(finishedAt));
  const [busy, setBusy] = useState(false);
  return (
    <Sheet
      open
      title="Corrigir horários"
      onClose={onClose}
      autoFocus={false}
      onSubmit={async () => {
        setBusy(true);
        const ok = await onSave(start, end);
        setBusy(false);
        if (ok) onClose();
      }}
      footer={
        <Button type="submit" variant="primary" size="lg" block disabled={busy || !start || !end}>
          Salvar
        </Button>
      }
    >
      <div className="time-pair">
        <TimeField label="Início" value={start} onChange={setStart} />
        <TimeField label="Término" value={end} onChange={setEnd} />
      </div>
    </Sheet>
  );
}
