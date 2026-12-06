import { useCallback } from 'react';
import { useToast } from '../components/layout/Toast';
import { ValidationError } from '../db/workoutsRepo';

/**
 * Executa uma operação de gravação tratando erros de forma clara.
 * Retorna true se deu certo. Erros de validação mostram a própria mensagem;
 * erros do banco mostram um aviso genérico e são registrados no console.
 */
export function useAction() {
  const toast = useToast();
  return useCallback(
    async (fn: () => Promise<unknown>, successMessage?: string): Promise<boolean> => {
      try {
        await fn();
        if (successMessage) toast(successMessage);
        return true;
      } catch (err) {
        if (err instanceof ValidationError) {
          toast(err.message, 'error');
        } else {
          console.error('[IRONLOG] Falha ao gravar:', err);
          toast('Não foi possível salvar. Tente novamente.', 'error');
        }
        return false;
      }
    },
    [toast],
  );
}
