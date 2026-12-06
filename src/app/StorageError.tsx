import { DatabaseZap } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Wordmark } from '../components/ui/misc';

/** Tela exibida quando o armazenamento local não pode ser aberto. */
export function StorageError({ error }: { error: unknown }) {
  const detail = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
  return (
    <main className="screen" style={{ paddingTop: 48, gap: 16 }}>
      <Wordmark size={26} />
      <DatabaseZap size={32} color="var(--danger)" />
      <h1 style={{ fontSize: 22, fontWeight: 800 }}>Não foi possível abrir seus dados</h1>
      <p className="muted">
        O armazenamento local do navegador está indisponível. Isso costuma acontecer em aba anônima ou quando o
        armazenamento de sites está bloqueado. Nenhum dado foi apagado.
      </p>
      <p className="muted" style={{ fontSize: 12, wordBreak: 'break-word' }}>{detail}</p>
      <Button variant="primary" size="lg" block onClick={() => location.reload()}>
        Tentar novamente
      </Button>
    </main>
  );
}
