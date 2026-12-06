import type { ReactNode } from 'react';
import './misc.css';

export function Tag({ tone = 'neutral', children }: { tone?: 'neutral' | 'accent' | 'danger'; children: ReactNode }) {
  return <span className={`tag tag--${tone}`}>{children}</span>;
}

export function EmptyState({ icon, title, text, action }: {
  icon?: ReactNode;
  title: string;
  text?: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty">
      {icon && <div className="empty__icon">{icon}</div>}
      <p className="empty__title">{title}</p>
      {text && <p className="empty__text">{text}</p>}
      {action}
    </div>
  );
}

/** Marca IRONLOG */
export function Wordmark({ size = 24 }: { size?: number }) {
  return (
    <span className="wordmark" style={{ fontSize: size }}>
      <span className="wordmark__bar" aria-hidden />
      IRON<span className="wordmark__accent">LOG</span>
    </span>
  );
}

/** Pequeno indicador numérico redondo (ordem de exercício, série). */
export function Badge({ children, tone = 'neutral' }: { children: ReactNode; tone?: 'neutral' | 'accent' }) {
  return <span className={`badge badge--${tone} num`}>{children}</span>;
}
