import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Fonte Inter empacotada localmente (funciona offline, sem Google Fonts).
import '@fontsource-variable/inter';
import './styles/tokens.css';
import './styles/base.css';
import { App } from './app/App';
import { initPwa } from './app/pwa';
import { StorageError } from './app/StorageError';
import { db, requestPersistentStorage } from './db/db';

const root = createRoot(document.getElementById('root')!);

// Abre o banco antes de mostrar o app: se o IndexedDB falhar (modo anônimo,
// armazenamento bloqueado), o usuário vê um aviso claro em vez de perder dados.
db.open()
  .then(() => {
    void requestPersistentStorage();
    initPwa();
    root.render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
  })
  .catch((err: unknown) => {
    console.error('[IRONLOG] Não foi possível abrir o banco local:', err);
    root.render(<StorageError error={err} />);
  });
