import type { HTMLAttributes, ReactNode } from 'react';
import './Card.css';

interface CardProps extends HTMLAttributes<HTMLDivElement> {
  tone?: 'default' | 'accent';
  padded?: boolean;
}

export function Card({ tone = 'default', padded = true, className = '', ...rest }: CardProps) {
  return (
    <div
      className={['card', `card--${tone}`, padded ? 'card--padded' : '', className].filter(Boolean).join(' ')}
      {...rest}
    />
  );
}

interface RowProps {
  onClick?: () => void;
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  selected?: boolean;
  ariaLabel?: string;
}

/** Linha tocável dentro de lista/cartão. */
export function ListRow({ onClick, leading, title, subtitle, trailing, selected, ariaLabel }: RowProps) {
  const content = (
    <>
      {leading && <span className="row__leading">{leading}</span>}
      <span className="row__body">
        <span className="row__title">{title}</span>
        {subtitle && <span className="row__subtitle">{subtitle}</span>}
      </span>
      {trailing && <span className="row__trailing">{trailing}</span>}
    </>
  );
  const cls = `row ${selected ? 'row--selected' : ''} ${onClick ? 'row--tappable' : ''}`;
  return onClick ? (
    <button type="button" className={cls} onClick={onClick} aria-label={ariaLabel} aria-pressed={selected}>
      {content}
    </button>
  ) : (
    <div className={cls}>{content}</div>
  );
}
