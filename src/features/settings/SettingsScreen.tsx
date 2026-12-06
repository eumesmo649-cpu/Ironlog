import { Download, HardDrive, Info, Upload } from 'lucide-react';
import { ListRow } from '../../components/ui/Card';
import { ScreenHeader } from '../../components/layout/ScreenHeader';
import { useToast } from '../../components/layout/Toast';
import './settings.css';

export function SettingsScreen() {
  const toast = useToast();
  const soon = () => toast('Backup e restauração serão implementados na Etapa 5.');

  return (
    <main className="screen">
      <ScreenHeader large title="Configurações" />

      <section className="section">
        <h2 className="section__title">Backup</h2>
        <div className="stack">
          <ListRow
            onClick={soon}
            leading={<span className="set-icon"><Download size={20} /></span>}
            title="Exportar dados"
            subtitle="Salvar fichas, exercícios e histórico em um arquivo JSON"
          />
          <ListRow
            onClick={soon}
            leading={<span className="set-icon"><Upload size={20} /></span>}
            title="Restaurar backup"
            subtitle="Substituir os dados atuais por um arquivo exportado"
          />
        </div>
        <p className="settings-note">Último backup: nunca</p>
      </section>

      <section className="section">
        <h2 className="section__title">Dados</h2>
        <ListRow
          leading={<span className="set-icon"><HardDrive size={20} /></span>}
          title="Armazenamento local"
          subtitle="Seus treinos ficam salvos apenas neste aparelho."
        />
      </section>

      <section className="section">
        <h2 className="section__title">Sobre</h2>
        <ListRow
          leading={<span className="set-icon"><Info size={20} /></span>}
          title="IRONLOG"
          subtitle="Versão 0.1.0 · Diário de treino pessoal"
        />
      </section>
    </main>
  );
}
