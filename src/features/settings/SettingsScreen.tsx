import { useRef, useState } from 'react';
import { Download, HardDrive, Info, Upload } from 'lucide-react';
import { navigate, paths } from '../../app/router';
import { useAction } from '../../app/useAction';
import { ListRow } from '../../components/ui/Card';
import { ScreenHeader } from '../../components/layout/ScreenHeader';
import { useToast } from '../../components/layout/Toast';
import {
  exportBackup, parseBackup, restoreBackup, useCurrentCounts, useLastBackupAt,
} from '../../db/backup';
import { formatDate, formatTime, toLocalDate } from '../../lib/format';
import { RestoreSheet, type RestoreState } from './RestoreSheet';
import './settings.css';

export function SettingsScreen() {
  const run = useAction();
  const toast = useToast();
  const lastBackup = useLastBackupAt();
  const current = useCurrentCounts();
  const fileInput = useRef<HTMLInputElement>(null);
  const [restore, setRestore] = useState<RestoreState | null>(null);

  const doExport = async () => {
    let name = '';
    const ok = await run(async () => {
      name = (await exportBackup()).fileName;
    });
    if (ok) toast(`Backup salvo: ${name}`);
    return ok;
  };

  const onFile = async (file: File) => {
    try {
      const text = await file.text();
      const result = parseBackup(text, file.size);
      setRestore(
        result.ok
          ? { kind: 'confirm', fileName: file.name, backup: result.backup }
          : { kind: 'error', fileName: file.name, message: result.error },
      );
    } catch (err) {
      console.error('[IRONLOG] Falha ao ler o arquivo de backup:', err);
      setRestore({ kind: 'error', fileName: file.name, message: 'Não foi possível ler o arquivo.' });
    }
  };

  const lastBackupText =
    lastBackup === undefined
      ? ''
      : lastBackup === null
        ? 'Último backup: nunca'
        : `Último backup: ${formatDate(toLocalDate(new Date(lastBackup)))} às ${formatTime(lastBackup)}`;

  return (
    <main className="screen">
      <ScreenHeader large title="Configurações" />

      <section className="section">
        <h2 className="section__title">Backup</h2>
        <div className="stack">
          <ListRow
            onClick={() => void doExport()}
            leading={<span className="set-icon"><Download size={20} /></span>}
            title="Exportar dados"
            subtitle="Salvar fichas, exercícios e histórico em um arquivo JSON"
          />
          <ListRow
            onClick={() => fileInput.current?.click()}
            leading={<span className="set-icon"><Upload size={20} /></span>}
            title="Restaurar backup"
            subtitle="Substituir os dados atuais por um arquivo exportado"
          />
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="sr-only"
          tabIndex={-1}
          aria-label="Arquivo de backup"
          onChange={(e) => {
            const f = e.target.files?.[0];
            e.target.value = ''; // permite escolher o mesmo arquivo de novo
            if (f) void onFile(f);
          }}
        />
        <p className="settings-note">{lastBackupText}</p>
      </section>

      <section className="section">
        <h2 className="section__title">Dados</h2>
        <ListRow
          leading={<span className="set-icon"><HardDrive size={20} /></span>}
          title="Armazenamento local"
          subtitle="Seus treinos ficam salvos apenas neste aparelho. Faça backups de vez em quando."
        />
      </section>

      <section className="section">
        <h2 className="section__title">Sobre</h2>
        <ListRow
          leading={<span className="set-icon"><Info size={20} /></span>}
          title="IRONLOG"
          subtitle="Versão 1.0.0 · Diário de treino pessoal"
        />
      </section>

      {restore && (
        <RestoreSheet
          state={restore}
          current={current}
          onClose={() => setRestore(null)}
          onExportCurrent={doExport}
          onRestore={async (backup) => {
            const ok = await run(() => restoreBackup(backup));
            if (ok) {
              toast('Backup restaurado');
              navigate(paths.home(), { replace: true });
            }
            return ok;
          }}
        />
      )}
    </main>
  );
}
