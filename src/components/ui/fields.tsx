import { useId, type InputHTMLAttributes, type ReactNode } from 'react';
import { Minus, Plus } from 'lucide-react';
import './Sheet.css';

interface FieldProps {
  label: string;
  hint?: ReactNode;
  children: (id: string) => ReactNode;
}

/** Rótulo + campo + dica, com associação acessível. */
export function Field({ label, hint, children }: FieldProps) {
  const id = useId();
  return (
    <div className="field">
      <label className="field__label" htmlFor={id}>{label}</label>
      {children(id)}
      {hint && <p className="field__hint">{hint}</p>}
    </div>
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return <input type="text" autoComplete="off" className="text-input" {...props} />;
}

interface StepperProps {
  id?: string;
  value: number;
  min: number;
  max: number;
  onChange: (v: number) => void;
  label: string;
}

/** Controle − valor + para números pequenos (ex.: séries). */
export function Stepper({ id, value, min, max, onChange, label }: StepperProps) {
  return (
    <div className="stepper" id={id} role="group" aria-label={label}>
      <button type="button" aria-label="Diminuir" disabled={value <= min} onClick={() => onChange(value - 1)}>
        <Minus size={20} />
      </button>
      <output className="stepper__value num" aria-live="polite">{value}</output>
      <button type="button" aria-label="Aumentar" disabled={value >= max} onClick={() => onChange(value + 1)}>
        <Plus size={20} />
      </button>
    </div>
  );
}
