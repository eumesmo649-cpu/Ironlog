import { useEffect, useRef, useState } from 'react';
import { formatKg } from '../../lib/format';
import { parseNumber } from '../../lib/parseNumber';

interface Props {
  value: number | null;
  onChange: (v: number | null) => void;
  /** 'decimal' para carga (aceita vírgula), 'integer' para repetições. */
  kind: 'decimal' | 'integer';
  label: string;
  placeholder?: string;
  className?: string;
}

const show = (v: number | null, kind: Props['kind']) =>
  v == null ? '' : kind === 'decimal' ? formatKg(v) : String(v);

/**
 * Campo numérico otimizado para celular: abre o teclado numérico, aceita
 * vírgula decimal e mantém o texto enquanto o usuário digita ("62,").
 */
export function NumberInput({ value, onChange, kind, label, placeholder, className = '' }: Props) {
  const [text, setText] = useState(() => show(value, kind));
  const focused = useRef(false);

  useEffect(() => {
    if (!focused.current) setText(show(value, kind));
  }, [value, kind]);

  return (
    <input
      className={`num-input num ${className}`}
      type="text"
      inputMode={kind === 'decimal' ? 'decimal' : 'numeric'}
      enterKeyHint="next"
      autoComplete="off"
      aria-label={label}
      placeholder={placeholder}
      value={text}
      onFocus={(e) => {
        focused.current = true;
        e.currentTarget.select();
      }}
      onBlur={() => {
        focused.current = false;
        setText(show(value, kind));
      }}
      onChange={(e) => {
        const raw = e.target.value.replace(kind === 'integer' ? /[^\d]/g : /[^\d.,]/g, '');
        setText(raw);
        const parsed = parseNumber(raw, kind);
        if (parsed !== 'invalid') onChange(parsed);
      }}
    />
  );
}
