import type { ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { IconButton } from '../ui/Button';
import './layout.css';

interface Props {
  title: ReactNode;
  subtitle?: ReactNode;
  onBack?: () => void;
  actions?: ReactNode;
  /** Cabeçalho grande (telas raiz das abas) ou compacto (telas internas). */
  large?: boolean;
}

export function ScreenHeader({ title, subtitle, onBack, actions, large }: Props) {
  return (
    <header className={`screen-header ${large ? 'screen-header--large' : ''}`}>
      {onBack && (
        <IconButton label="Voltar" onClick={onBack} className="screen-header__back">
          <ArrowLeft size={22} />
        </IconButton>
      )}
      <div className="screen-header__titles">
        <h1 className="screen-header__title">{title}</h1>
        {subtitle && <p className="screen-header__subtitle">{subtitle}</p>}
      </div>
      {actions && <div className="screen-header__actions">{actions}</div>}
    </header>
  );
}
