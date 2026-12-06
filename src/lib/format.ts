/** Formatação de datas, horas, durações e cargas (pt-BR). */

const WEEKDAYS_SHORT = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];
const MONTHS = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

const pad = (n: number) => String(n).padStart(2, '0');

/** Converte YYYY-MM-DD em Date local (meio-dia, evita problemas de fuso). */
export function parseLocalDate(d: string): Date {
  const [y, m, day] = d.split('-').map(Number);
  return new Date(y, m - 1, day, 12);
}

/** Date -> YYYY-MM-DD no fuso local. */
export function toLocalDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** 05/12/2026 */
export function formatDate(d: string): string {
  const date = parseLocalDate(d);
  return `${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}

/** Sáb, 05/12 */
export function formatDateShort(d: string): string {
  const date = parseLocalDate(d);
  return `${WEEKDAYS_SHORT[date.getDay()]}, ${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
}

/** Dezembro 2026 */
export function formatMonthYear(d: string): string {
  const date = parseLocalDate(d);
  return `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;
}

/** 07:15 */
export function formatTime(iso: string): string {
  const date = new Date(iso);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 1h01min · 45min */
export function formatDuration(totalMinutes: number): string {
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (h === 0) return `${m}min`;
  return `${h}h${pad(m)}min`;
}

/** 62,5 */
export function formatKg(kg: number | null | undefined): string {
  if (kg == null) return '—';
  return kg.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

/** Rótulo relativo simples: Hoje, Ontem, Há 3 dias. */
export function relativeDay(d: string, now = new Date()): string {
  const today = parseLocalDate(toLocalDate(now));
  const diff = Math.round((today.getTime() - parseLocalDate(d).getTime()) / 86400000);
  if (diff <= 0) return 'Hoje';
  if (diff === 1) return 'Ontem';
  return `Há ${diff} dias`;
}
