import { RefreshCw } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { applyAppUpdate, useUpdateAvailable } from './pwa';

/** Faixa discreta: versão nova disponível. Só aparece fora da tela de treino. */
export function UpdateBanner() {
  const available = useUpdateAvailable();
  if (!available) return null;
  return (
    <div className="update-banner" role="status">
      <span>Nova versão do IRONLOG disponível.</span>
      <Button variant="primary" size="sm" icon={<RefreshCw size={16} />} onClick={applyAppUpdate}>
        Atualizar
      </Button>
    </div>
  );
}
