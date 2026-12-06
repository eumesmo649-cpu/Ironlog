/**
 * Roteamento por hash (#/historico/abc).
 *
 * Decisão: hash em vez de uma biblioteca de rotas — zero dependências,
 * funciona offline e em qualquer caminho do servidor, e o botão/gesto
 * "voltar" do Android navega entre telas em vez de fechar o app.
 */
import { useSyncExternalStore } from 'react';

export type Route =
  | { name: 'home' }
  | { name: 'workouts' }
  | { name: 'workout'; id: string }
  | { name: 'history' }
  | { name: 'historySession'; id: string }
  | { name: 'settings' }
  | { name: 'session' };

export type TabId = 'home' | 'workouts' | 'history' | 'settings';

export function parseHash(hash: string): Route {
  const parts = hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  switch (parts[0]) {
    case 'fichas':
      return parts[1] ? { name: 'workout', id: parts[1] } : { name: 'workouts' };
    case 'historico':
      return parts[1] ? { name: 'historySession', id: parts[1] } : { name: 'history' };
    case 'config':
      return { name: 'settings' };
    case 'treino':
      return { name: 'session' };
    default:
      return { name: 'home' };
  }
}

export const paths = {
  home: () => '#/',
  workouts: () => '#/fichas',
  workout: (id: string) => `#/fichas/${encodeURIComponent(id)}`,
  history: () => '#/historico',
  historySession: (id: string) => `#/historico/${encodeURIComponent(id)}`,
  settings: () => '#/config',
  session: () => '#/treino',
};

export function navigate(path: string, opts: { replace?: boolean } = {}) {
  if (path === location.hash) return;
  // Entradas criadas pelo próprio app são marcadas, para que "voltar" saiba
  // se pode usar history.back() com segurança.
  if (opts.replace) {
    history.replaceState(history.state, '', path);
  } else {
    history.pushState({ ironlog: true }, '', path);
  }
  window.dispatchEvent(new HashChangeEvent('hashchange'));
}

/** Volta uma tela; se o app foi aberto direto nesta tela, vai para `fallback`. */
export function goBack(fallback: string) {
  if (history.state?.ironlog) {
    history.back();
  } else {
    navigate(fallback, { replace: true });
  }
}

function subscribe(cb: () => void) {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => location.hash);
  return parseHash(hash);
}

export function tabOf(route: Route): TabId | null {
  switch (route.name) {
    case 'home':
      return 'home';
    case 'workouts':
    case 'workout':
      return 'workouts';
    case 'history':
    case 'historySession':
      return 'history';
    case 'settings':
      return 'settings';
    default:
      return null;
  }
}
