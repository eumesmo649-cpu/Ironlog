import { ChevronRight, History } from 'lucide-react';
import { navigate, paths } from '../../app/router';
import { ListRow } from '../../components/ui/Card';
import { EmptyState } from '../../components/ui/misc';
import { ScreenHeader } from '../../components/layout/ScreenHeader';
import { useFinishedSessions } from '../../db/sessionsRepo';
import { durationMinutes } from '../../domain/session';
import type { Session } from '../../domain/types';
import { formatDateShort, formatDuration, formatMonthYear, formatTime } from '../../lib/format';
import './history.css';

export function HistoryScreen() {
  const sessions = useFinishedSessions();

  if (sessions === undefined) return <main className="screen" aria-busy="true" />;

  // Agrupa por mês (a lista já vem do mais recente para o mais antigo).
  const groups: { month: string; items: Session[] }[] = [];
  for (const s of sessions) {
    const month = formatMonthYear(s.date);
    const g = groups[groups.length - 1];
    if (g?.month === month) g.items.push(s);
    else groups.push({ month, items: [s] });
  }

  return (
    <main className="screen">
      <ScreenHeader
        large
        title="Histórico"
        subtitle={sessions.length === 0 ? undefined : `${sessions.length} ${sessions.length === 1 ? 'sessão' : 'sessões'}`}
      />
      {sessions.length === 0 ? (
        <EmptyState
          icon={<History size={28} />}
          title="Nenhum treino finalizado"
          text="Seus treinos aparecem aqui depois de finalizados."
        />
      ) : (
        groups.map((g) => (
          <section key={g.month} className="section">
            <h2 className="section__title">{g.month}</h2>
            <div className="stack">
              {g.items.map((s) => (
                <ListRow
                  key={s.id}
                  onClick={() => navigate(paths.historySession(s.id))}
                  leading={<DateChip date={s.date} />}
                  title={s.workoutName}
                  subtitle={
                    <span className="num">
                      {formatTime(s.startedAt)} – {s.finishedAt && formatTime(s.finishedAt)} ·{' '}
                      {s.finishedAt && formatDuration(durationMinutes(s.startedAt, s.finishedAt))}
                    </span>
                  }
                  trailing={<ChevronRight size={20} />}
                />
              ))}
            </div>
          </section>
        ))
      )}
    </main>
  );
}

function DateChip({ date }: { date: string }) {
  const [wd, dm] = formatDateShort(date).split(', ');
  return (
    <span className="date-chip">
      <span className="date-chip__wd">{wd}</span>
      <span className="date-chip__d num">{dm.split('/')[0]}</span>
    </span>
  );
}
