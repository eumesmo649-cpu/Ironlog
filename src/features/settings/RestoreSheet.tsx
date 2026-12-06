import { useState } from 'react';
import { AlertTriangle, Download } from 'lucide-react';
import { Button } from '../../components/ui/Button';
import { Sheet } from '../../components/ui/Sheet';
import { countsOf, type BackupCounts, type BackupFile } from '../../db/backup';
import { formatDate, toLocalDate } from '../../lib/format';

export type RestoreState =
  | { kind: 'error'; fileName: string; message: string }
  | { kind: 'confirm'; fileName: string; backup: BackupFile };

interface Props {
  state: RestoreState;
  current: BackupCounts | undefined;
  onClose: () => void;
  onRestore: (backup: BackupFile) => Promise<boolean>;
  onExportCurrent: () => Promise<unknown>;
}

function CountsList({ c }: { c: BackupCounts }) {
  return (
    <ul className="restore-counts num">
      <li><strong>{c.workouts}</strong> ficha{c.workouts === 1 ? '' : 's'}</li>
      <li><strong>{c.exercises}</strong> exercício{c.exercises === 1 ? '' : 's'}</li>
      <li><strong>{c.sessions}</strong> {c.sessions === 1 ? 'sessão' : 'sessões'} de treino</li>
      <li><strong>{c.sets}</strong> série{c.sets === 1 ? '' : 's'}</li>
    </ul>
  );
}

/** Erro de validação ou confirmação explícita antes de substituir os dados. */
export function RestoreSheet({ state, current, onClose, onRestore, onExportCurrent }: Props) {
  const [busy, setBusy] = useState(false);

  if (state.kind === 'error') {
    return (
      <Sheet
        open
        title="Arquivo não pode ser restaurado"
        onClose={onClose}
        footer={<Button variant="primary" size="lg" block onClick={onClose}>Entendi</Button>}
      >
        <p className="sheet__text">
          <strong className="confirm-name">{state.fileName}</strong>
        </p>
        <p className="restore-error" role="alert">{state.message}</p>
        <p className="sheet__text">Nenhum dado do aplicativo foi alterado.</p>
      </Sheet>
    );
  }

  const counts = countsOf(state.backup.data);
  const exported = state.backup.exportedAt ? formatDate(toLocalDate(new Date(state.backup.exportedAt))) : null;

  return (
    <Sheet
      open
      title="Restaurar este backup?"
      onClose={onClose}
      footer={
        <>
          <Button
            variant="danger"
            size="lg"
            block
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              const ok = await onRestore(state.backup);
              setBusy(false);
              if (ok) onClose();
            }}
          >
            Substituir meus dados
          </Button>
          <Button variant="secondary" block icon={<Download size={18} />} disabled={busy} onClick={() => void onExportCurrent()}>
            Salvar backup atual antes
          </Button>
          <Button variant="ghost" block onClick={onClose}>
            Cancelar
          </Button>
        </>
      }
    >
      <p className="sheet__text">
        <strong className="confirm-name">{state.fileName}</strong>
        {exported && <> · gerado em <span className="num">{exported}</span></>}
      </p>

      <div className="restore-compare">
        <div>
          <p className="restore-compare__title">Arquivo</p>
          <CountsList c={counts} />
        </div>
        <div>
          <p className="restore-compare__title">Neste aparelho agora</p>
          {current ? <CountsList c={current} /> : <p className="muted">…</p>}
        </div>
      </div>

      <p className="restore-warning" role="note">
        <AlertTriangle size={18} aria-hidden />
        <span>Todos os dados atuais serão substituídos pelos do arquivo, inclusive um treino em andamento. Isso não pode ser desfeito.</span>
      </p>
    </Sheet>
  );
}
