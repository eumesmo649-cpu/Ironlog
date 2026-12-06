/** Converte texto digitado (aceita vírgula ou ponto) em número. */
export function parseNumber(text: string, kind: 'decimal' | 'integer'): number | null | 'invalid' {
  const t = text.trim().replace(',', '.');
  if (t === '') return null;
  const n = Number(t);
  if (!Number.isFinite(n) || n < 0) return 'invalid';
  if (kind === 'integer') return Math.round(n);
  return Math.round(n * 100) / 100;
}
