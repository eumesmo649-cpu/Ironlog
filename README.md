# IRONLOG

Diário pessoal de treinos de musculação. PWA mobile-first para Android, offline, com dados salvos apenas no aparelho.

## Rodar

```bash
npm install
npm run dev       # desenvolvimento (abre em http://localhost:5173)
npm run build     # typecheck + build de produção em dist/
npm run preview   # serve o build
```

Para testar no celular na mesma rede: `npm run dev -- --host` e abrir o IP exibido.

## Estrutura

```
src/
  app/            App (shell) e roteador por hash
  components/
    ui/           Button, Card/ListRow, NumberInput, Tag, Badge, Wordmark…
    layout/       ScreenHeader, BottomNav, Toast
  domain/         Modelos (types.ts) e regras de negócio puras
                  (progressão de carga, resumo e duração de sessão)
  db/             Dexie (IndexedDB): schema e repositórios (fichas, exercícios, sessões)
  features/       Uma pasta por tela: home, workouts, session, history, settings
  lib/            Formatação pt-BR, parse numérico, hooks utilitários
  styles/         tokens.css (identidade visual) e base.css
```

## Modelo de dados

Entidades separadas com IDs próprios: `Workout` (ficha), `Exercise`, `Session`,
`SessionExercise` (exercício executado), `SetEntry` (série) e `Settings`.

Integridade histórica: `Session.workoutName` e `SessionExercise.exerciseName`
são cópias feitas no momento do treino. Renomear ficha/exercício depois não
altera o histórico. O vínculo com o cadastro fica em `workoutId`/`exerciseId`,
usado para buscar a última execução.

Exercício pulado (`skipped: true`) é diferente de exercício sem séries concluídas.

## Decisões técnicas

| Decisão | Motivo |
|---|---|
| Roteamento por hash (`#/historico/id`), sem biblioteca | Zero dependências, funciona offline em qualquer caminho, e o gesto "voltar" do Android navega entre telas. |
| Fonte Inter empacotada (`@fontsource-variable/inter`) | Funciona offline; não depende do Google Fonts. |
| Ícones `lucide-react` | Simples, consistentes, só os usados entram no bundle. |
| CSS puro com tokens e um arquivo por componente/tela | Sem framework de CSS; identidade centralizada em `tokens.css`. |
| Campos numéricos como `type="text"` + `inputMode` | Abre o teclado numérico, aceita vírgula decimal (62,5) e evita os problemas do `type="number"` no Android. |
| Navegação inferior oculta na tela de treino | Mais espaço e foco no registro; botão fixo "Finalizar treino". |
| Tocar no valor "Anterior" copia carga e reps para a série | Registro com um toque, sem preencher nada automaticamente. |
| Sugestão de progressão só visual (↗ valor em laranja) | Nunca altera os campos; o usuário decide. |
| Remover série remove a última | Simples e previsível com uma mão; valores de qualquer série podem ser corrigidos. |
| Persistência de fichas/exercícios adiantada para a Etapa 2 | Evita perder o cadastro ao fechar o app; as sessões foram ligadas ao banco na Etapa 3 e o histórico na Etapa 4. |
| Reordenar com setas ↑↓ | Mais preciso que arrastar, com uma mão. |
| Excluir ficha/exercício não altera o histórico | Sessões guardam cópia dos nomes. |
| Cada toque grava no IndexedDB; a tela só reflete o banco (`useLiveQuery`) | Fechar o app a qualquer momento não perde nada; não depende do estado do React. |
| Só uma sessão em andamento por vez | Evita registros duplicados; o Início oferece "Continuar treino". |
| "Finalizar treino" abre painel com início/término editáveis | Finalização explícita e correção de horário esquecido no mesmo passo. |
| "Descartar treino" (com confirmação) na sessão em andamento | Não está na especificação, mas sem ele uma ficha iniciada por engano só poderia ser finalizada e poluiria o histórico. Remove só sessão em andamento. |
| Última execução = sessão finalizada mais recente com série concluída; exercício pulado não conta | Referência confiável; ligada pelo `exerciseId`, então continua valendo após renomear. |
| Histórico somente leitura; edição só após tocar em "Editar registro" | Impede alterar dados por toque acidental. Na edição a referência da última execução é ocultada. |
| Backup JSON versionado (`format`, `version`) com todas as tabelas | Permite evoluir o formato sem quebrar backups antigos; versão mais nova que o app é recusada. |
| Restaurar = validar tudo antes, depois substituir em UMA transação | Sem importação parcial: se algo falhar, o IndexedDB desfaz e os dados atuais ficam intactos. Sem mesclar, logo sem duplicar. |
| Validação inclui integridade referencial (fichas, sessões, séries) e ids únicos | Impede restaurar um arquivo que deixaria o banco inconsistente. |
| Confirmação mostra o conteúdo do arquivo vs. o aparelho e oferece "Salvar backup atual antes" | Restaurar é destrutivo; o usuário vê o impacto e pode se proteger. |
| Sem token do GitHub no frontend | Backup remoto automático exigiria um intermediário seguro (função serverless); fica para o futuro. O código já isola backup em `src/db/backup.ts`. |
| `vite-plugin-pwa` com `registerType: 'prompt'` | O app nunca recarrega sozinho no meio de um treino; aparece "Nova versão disponível" com botão Atualizar. |
| Service Worker guarda só os arquivos do app (HTML/JS/CSS/fonte/ícones) | Treinos ficam no IndexedDB e nunca passam pelo cache; atualizar o app não toca nos dados. |
| `base: './'` (caminhos relativos) | Funciona em qualquer endereço, inclusive na subpasta do GitHub Pages. |
| Só os subconjuntos latinos da Inter vão para o cache | Português usa latin/latin-ext; economiza espaço sem perder caracteres. |
| Sem dia da semana associado às fichas | Opcional na especificação; a ficha é escolhida livremente e a sessão usa a data real. |

## Publicar e instalar

O app é publicado automaticamente no GitHub Pages a cada envio para `main`
(`.github/workflows/deploy.yml`). Configuração única no GitHub:
**Settings → Pages → Build and deployment → Source: GitHub Actions**.

Endereço: `https://eumesmo649-cpu.github.io/Ironlog/`

No Android (Chrome/Samsung Internet): abrir o endereço → menu ⋮ → **Instalar app**
(ou "Adicionar à tela inicial"). Os dados ficam no aparelho; use sempre o mesmo
endereço, pois o navegador guarda os dados separadamente por endereço.

## Etapas

- [x] **Etapa 1** — Estrutura, identidade visual, navegação e telas com dados de demonstração
- [x] **Etapa 2** — Fichas e exercícios (CRUD, ordenação com setas, IndexedDB)
- [x] **Etapa 3** — Registro de treinos (sessão salva a cada toque, retomável, finalizar com horários)
- [x] **Etapa 4** — Histórico real, edição explícita de sessões passadas, referência e sugestão de progressão
- [x] **Etapa 5** — Persistência completa, exportação e restauração JSON
- [x] **Etapa 6** — PWA instalável, funcionamento offline, publicação no GitHub Pages e testes
