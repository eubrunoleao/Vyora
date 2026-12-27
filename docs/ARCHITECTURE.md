# Arquitetura

## Stack

React 18 · TypeScript · Vite 5 · Tailwind CSS 3 · Dexie (IndexedDB) · React Router (HashRouter) · Recharts · Zod · vite-plugin-pwa (Workbox) · Vitest.

## Estrutura de pastas

```
vyora/
  public/               ícones, splash screens, favicon
  scripts/              geração de ícones, finalização do build single-file
  src/
    app/                App (rotas), Shell (layout), nav.ts (registro de navegação)
    components/
      ui/               design system: primitives.tsx, Modal.tsx, Toast.tsx
      charts.tsx        Sparkline, tooltip e paleta dos gráficos
    db/
      types.ts          modelo de domínio (perfil, clínico, treino, nutrição, performance…)
      db.ts             schema Dexie + defaults
      seed.ts           biblioteca inicial de exercícios
    domain/             regras puras e testáveis
      safety.ts         motor de segurança ortopédica
      labels.ts         rótulos em pt-BR
    features/
      onboarding/       configuração inicial
      overview/         dashboard
      training/         Training + TrainingSession
      recovery/         Recovery + CheckInModal
      nutrition/        Nutrition
      performance/      Performance + Volleyball Performance
      lifestyle/        Sono, hidratação, hábitos, agenda
      evolution/        Evolution Center
      ai/               interface de chat do Vyora AI
      research/         base científica navegável (Research)
      library/          biblioteca de exercícios (dados, tipos e tela)
      settings/         perfil, notificações, backup, PWA
      shared/           PageHeader, SafetyBanner, queries (hooks de dados), NotFound
    lib/                datas, cn, texto e cliente de IA
      ai.ts             Vyora AI: cliente leve via proxy remoto (sem modelo local)
  docs/                 PWA_SETUP.md, ARCHITECTURE.md
```

## Rotas

HashRouter (funciona em qualquer hospedagem estática sem rewrites):

| Rota | Tela |
| --- | --- |
| `/onboarding` | Configuração inicial (redireciona se já concluída) |
| `/` | Overview |
| `/training` | Training |
| `/training/:sessionId` | Sessão de treino |
| `/recovery` | Recovery Center |
| `/nutrition` | Nutrition |
| `/performance` | Performance |
| `/lifestyle` | Lifestyle |
| `/evolution` | Evolution Center |
| `/ai` | Vyora AI |
| `/research` | Research (base científica) |
| `/library` | Biblioteca de exercícios |
| `/settings` | Settings |

Todas as rotas fora de `/onboarding` passam por `RequireOnboarding` (guarda baseada em `settings.onboardingDone`).

## Componentes principais

- **Shell** (`src/app/Shell.tsx`): sidebar no desktop, header + bottom nav no mobile, sheet “Mais”, banner offline, Suspense por rota. Logo e Avatar.
- **Design system** (`components/ui/primitives.tsx`): Button, Card, SectionHeader, Input, Textarea, Select, Field, Chip, Badge, Toggle, Stat, ProgressRing, EmptyState, Segmented, Divider, Spinner, PageLoader.
- **Modal** (`components/ui/Modal.tsx`): diálogo acessível, fechamento por Esc/overlay, scroll lock, bottom sheet no mobile com safe area.
- **Toast** (`components/ui/Toast.tsx`): provider + `useToast()`.
- **SafetyBanner**: estado de segurança reaproveitado em Overview, Training, Performance e sessão.

## Dados

Fonte de verdade local: IndexedDB via Dexie (`VyoraDB`), com hooks reativos `useLiveQuery`. Não há store global; cada tela assina as tabelas que usa.

Tabelas: `profile`, `conditions`, `assessments`, `guidelines`, `exercises`, `sessions`, `setLogs`, `checkIns`, `hydration`, `sleep`, `meals`, `habits`, `habitLogs`, `events`, `settings`, `aiMessages`, `favoriteFoods`, `recipes`, `shoppingItems`, `performanceMetrics`, `volleyballLogs`, `customExercises`.

Sessões de treino guardam `startedAt`/`endedAt` (timestamps ISO) além de `durationMin`, e o status pode ser `planned`, `in_progress` ou `completed`. A duração é derivada dos horários quando ambos existem; o cronômetro da tela apenas conta o tempo desde `startedAt`. Exercícios criados pelo usuário na Biblioteca ficam em `customExercises` (nunca misturados à base estática verificada).

O schema é versionado (`version(1)`, `version(2)`); novas versões só adicionam stores, preservando os dados existentes. Exportar/importar backup JSON está em Settings.

## Motor de segurança

`src/domain/safety.ts` é puro e testado. Deriva um `SafetySnapshot` de condições + avaliações + check-ins e devolve níveis de recomendação (`recommended`, `caution`, `restricted`):

- recomendações gerais de baixo risco (membros superiores, core, mobilidade superior e cardio leve) permanecem visíveis sem avaliação, com aviso;
- carga no joelho, impacto, corrida, saltos, cortada e vôlei continuam exigindo autorização explícita do profissional;
- sintomas recentes (dor ≥ 4, inchaço moderado/intenso, instabilidade, travamento) geram cautela forte; categorias de alto risco ficam restritas;
- exercícios prescritos por fisioterapeuta permanecem visíveis com aviso;
- o app nunca diagnostica, nunca prescreve reabilitação e nunca aumenta carga.

`exerciseAccess()` decide o nível exibido; a biblioteca inicial não contém exercícios de membros inferiores.

## Vyora AI

`src/lib/ai.ts`: cliente leve que envia a pergunta + um contexto compacto dos registros do usuário para o backend proxy definido em `VITE_AI_API_URL` (`POST /ai/chat`), sem modelo local. Responde sobre treino, exercícios e indicadores. Nunca emite liberação clínica, diagnóstico ou dieta restritiva: isso é imposto no prompt de sistema do proxy e reavaliado por um filtro no cliente, que substitui qualquer resposta fora dos limites por uma recusa segura. A interface (`features/ai/VyoraAI.tsx`) persiste as mensagens em `aiMessages`. Sem `VITE_AI_API_URL`, o assistente exibe um aviso de não configurado e permanece inativo.

## Modos de build

- `npm run build`: build PWA multi-arquivo em `dist/` (manifest + service worker).
- `npm run build:single`: build self-contained em `dist-single/index.html` e `VYORA.html`, com JS/CSS embutidos e o módulo PWA substituído por um stub (funciona via `file://`, sem service worker).

## Convenções

- Tudo em pt-BR na interface; nomes dos módulos conforme o briefing (Training, Recovery…).
- Datas sempre em ISO local (`YYYY-MM-DD`), nunca UTC, para evitar erros de um dia.
- Nenhum dado fictício: sem registros, a tela mostra estado vazio com orientação.
- Regras de negócio ficam em `domain/` e são cobertas por testes; componentes cuidam apenas de UI.
