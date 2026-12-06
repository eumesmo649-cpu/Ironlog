import { History, House, ListChecks, Settings } from 'lucide-react';
import { navigate, paths, type TabId } from '../../app/router';
import './layout.css';

const TABS: { id: TabId; label: string; path: string; Icon: typeof House }[] = [
  { id: 'home', label: 'Início', path: paths.home(), Icon: House },
  { id: 'workouts', label: 'Fichas', path: paths.workouts(), Icon: ListChecks },
  { id: 'history', label: 'Histórico', path: paths.history(), Icon: History },
  { id: 'settings', label: 'Configurações', path: paths.settings(), Icon: Settings },
];

export function BottomNav({ active }: { active: TabId }) {
  return (
    <nav className="bottom-nav" aria-label="Navegação principal">
      {TABS.map(({ id, label, path, Icon }) => {
        const isActive = id === active;
        return (
          <button
            key={id}
            type="button"
            className={`bottom-nav__item ${isActive ? 'is-active' : ''}`}
            aria-current={isActive ? 'page' : undefined}
            onClick={() => navigate(path, { replace: true })}
          >
            <Icon size={22} strokeWidth={isActive ? 2.4 : 2} />
            <span>{label}</span>
          </button>
        );
      })}
    </nav>
  );
}
