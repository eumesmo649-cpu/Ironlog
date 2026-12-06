/**
 * Registro do Service Worker e aviso de atualização.
 *
 * O Service Worker guarda em cache apenas os arquivos do aplicativo (HTML, JS,
 * CSS, fonte, ícones) para abrir sem internet. Os dados dos treinos ficam no
 * IndexedDB e nunca passam por ele — atualizar o app não toca nos treinos.
 */
import { useSyncExternalStore } from 'react';
import { registerSW } from 'virtual:pwa-register';

let needRefresh = false;
let applyUpdate: ((reload?: boolean) => Promise<void>) | null = null;
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

export function initPwa() {
  if (!('serviceWorker' in navigator)) return;
  applyUpdate = registerSW({
    immediate: true,
    onNeedRefresh() {
      needRefresh = true;
      emit();
    },
    onRegisterError(err) {
      console.error('[IRONLOG] Falha ao registrar o Service Worker:', err);
    },
  });
}

/** true quando há uma versão nova baixada, aguardando o usuário aceitar. */
export function useUpdateAvailable(): boolean {
  return useSyncExternalStore(
    (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    () => needRefresh,
  );
}

/** Ativa a versão nova e recarrega o app. */
export function applyAppUpdate() {
  void applyUpdate?.(true);
}
