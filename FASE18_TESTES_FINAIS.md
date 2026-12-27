# Fase 18 — Testes Finais

Checklist completo de todas as funcionalidades, build, PWA e testes automatizados do **VYORA** (Personal Performance & Lifestyle System).

> Stack: React 18 · TypeScript · Vite 5 · Tailwind CSS · Dexie/IndexedDB · React Router (HashRouter) · Recharts · Zod · vite-plugin-pwa (Workbox) · Vitest.

---

## 0. Antes de começar

- [ ] Node 20+ instalado (testado no Node 26) e `npm install` executado.
- [ ] Caminho do projeto **sem `#`** (o projeto vive em `C:\IA Local\vyora`; o atalho `C:\IA Local\#1\vyora` aponta para ele).
- [ ] `.env` copiado de `.env.example` (mínimo: `VITE_AI_API_URL` se for testar o Vyora AI; vazio desativa o assistente com aviso seguro).
- [ ] Backups atuais do IndexedDB exportados (Settings → Dados e privacidade → Exportar backup) antes de testes destrutivos.

---

## Resultado da execução da Fase 18

Executado em `C:\IA Local\vyora` com todas as verificações passando.

| Etapa | Comando | Resultado |
| --- | --- | --- |
| Testes automatizados | `npm test` | **75 testes passando** — 7 arquivos, 0 falhas |
| Typecheck + Build PWA | `npm run build` | **OK** — `dist/` gerado (manifest, `sw.js`, workbox, 59 entradas precache) |
| Verificação PWA | `npm run pwa:verify` | **38 verificações OK, 0 falhas** |
| Build single-file | `npm run build:single` | **OK** — `VYORA.html` (1,18 MB) + `dist-single/index.html`, abre sem servidor |
| Preview estático | `npm run preview` | Rotas de `dist/` respondem 200 |

### Bugs corrigidos durante a Fase 18 (bloqueavam o `tsc --noEmit`)
1. `src/lib/ai.ts` — `buildAiContext` filtrava `sleep` por `s.date`, mas o tipo do parágrafo não incluía `date`. Corrigido o tipo para `{ date: string; bedTime: string; wakeTime: string }`.
2. `src/lib/ai.test.ts` — `buildAiContext(...Object.values(baseContext))` não é espalhável em parâmetros posicionais (`Object.values` retorna `any[]`). Substituído por argumentos explícitos em todos os chamados de `askAssistant`. Também adicionado `!` em `mock.calls[0]`.
3. `src/features/ai/VyoraAI.tsx` — `habits` e `habitLogs` declarados via `useLiveQuery` e nunca lidos. Removidos (não entram no contexto da IA).
4. `src/features/settings/Settings.tsx` — `ProfileForm` declarado duas vezes (linhas 352 e 575, idênticos). Removida a cópia duplicada (bloco final).

> Após as correções, o build de produção é limpo e o app está pronto para publicação em HTTPS (Netlify/Vercel/estático).

---

## 1. Testes de funcionalidades — todas as rotas e telas

Navegação: `HashRouter` com guarda `RequireOnboarding`. Todas as rotas fora de `/onboarding` exigem `settings.onboardingDone`.

### 1.1 Onboarding (`/onboarding`)
- [ ] Redireciona para `/` quando `onboardingDone` já for true.
- [ ] Mostra `SplashScreen` enquanto `settings` não carrega.
- [ ] Perfil, objetivos, esporte, rotina, equipamentos, preferências e contexto clínico preenchidos com validação.
- [ ] Nenhuma condição clínica vem pré-marcada.
- [ ] Etapa final opcional de conta/backup (Google OAuth) funciona quando `VITE_AI_API_URL`/Client ID configurado; sem credenciais, segue para o app sem erro.
- [ ] Persiste `onboardingDone = true` e libera o restante do app.

### 1.2 Overview (`/`)
- [ ] Saudação, resumo do dia e plano diário renderizam.
- [ ] Quick actions reais: água, sono, check-in, compromissos.
- [ ] Gráficos com dados reais ou estados vazios honestos (sem dados fictícios).
- [ ] `SafetyBanner` exibe estado de segurança derivado do domínio.

### 1.3 Training (`/training`) e TrainingSession (`/training/:sessionId`)
- [ ] Calendário semanal renderiza e navega entre semanas.
- [ ] Criação de sessões a partir da biblioteca autorizada (motor de segurança respeitado).
- [ ] Modelos seguros de treino carregam.
- [ ] Cronômetro com início/fim; duração derivada de `startedAt`/`endedAt` (timestamps ISO).
- [ ] Edição de sessões planejadas e já realizadas.
- [ ] Reordenação de exercícios dentro da sessão.
- [ ] Registro e edição de séries: reps, carga, descanso, RPE.
- [ ] Histórico e progressão por exercício.
- [ ] Sessões com status `planned`, `in_progress`, `completed`.

### 1.4 Recovery Center (`/recovery`) + CheckInModal
- [ ] Avaliações profissionais cadastradas e listadas.
- [ ] Orientações do fisioterapeuta exibidas.
- [ ] Exercícios prescritos visíveis com aviso (não substituem prescrição profissional).
- [ ] Check-ins diários de sintomas (dor, inchaço, instabilidade, travamento).
- [ ] Histórico de dor e indicador de estado de segurança.
- [ ] Sintomas recentes (dor ≥ 4, inchaço moderado/intenso, instabilidade, travamento) geram cautela forte.

### 1.5 Nutrition (`/nutrition`)
- [ ] Refeições por período (café, almoço, jantar, lanches).
- [ ] Hidratação com histórico em ml.
- [ ] Favoritos de alimentos e receitas simples.
- [ ] Lista de compras (adicionar/remover/marcar).
- [ ] Histórico alimentar.
- [ ] Sem metas restritivas de calorias.

### 1.6 Performance (`/performance`) + Volleyball Performance
- [ ] Indicadores por capacidade: força, resistência, mobilidade, coordenação, equilíbrio, cardio, recuperação, esportivo.
- [ ] Histórico individual de cada métrica.
- [ ] Volleyball: posição, experiência, objetivos, registros de prática e retorno progressivo.
- [ ] Avisa quando dados são insuficientes.

### 1.7 Lifestyle (`/lifestyle`)
- [ ] Sono com gráfico e histórico (hora deitar/acordar, qualidade).
- [ ] Hidratação diária.
- [ ] Hábitos com sequência (streak).
- [ ] Agenda mensal integrada com compromissos.

### 1.8 Evolution Center (`/evolution`)
- [ ] Comparação entre períodos.
- [ ] Consistência em 90 dias.
- [ ] Sono, dor e histórico de acompanhamento profissional.
- [ ] Aviso claro quando dados são insuficientes.

### 1.9 Vyora AI (`/ai`) — Fase 12
- [ ] Sem `VITE_AI_API_URL`: exibe aviso de não configurado e permanece inativo (não chama fetch).
- [ ] Com URL configurada: envia pergunta + contexto compacto ao proxy `POST /ai/chat`.
- [ ] Cabeçalho `Authorization: Bearer <chave>` enviado quando `VITE_AI_API_KEY` definido.
- [ ] Filtro de segurança do cliente substitui respostas de diagnóstico/prescrição/liberação por recusa segura ("Não posso responder isso").
- [ ] Erro de rede retorna `fetch_error` com mensagem segura.
- [ ] Mensagens persistidas em `aiMessages` (IndexedDB).
- [ ] Nunca diagnostica, nunca libera treino, nunca prescreve reabilitação.

### 1.10 Research (`/research`)
- [ ] Base científica navegável (ACL, menisco, prehab, força, híbrido, nutrição, vôlei, referências).
- [ ] Links de referência funcionam.

### 1.11 Biblioteca de exercícios (`/library`)
- [ ] Catálogo pesquisável com os exercícios do seed (302 exercícios).
- [ ] Filtros: equipamento, região muscular, padrão, dificuldade, tipo, característica, acesso de segurança.
- [ ] Detalhe técnico de cada exercício.
- [ ] Criação de exercícios personalizados (vão para `customExercises`, nunca misturados à base estática verificada).
- [ ] Envio para biblioteca de treino com o mesmo motor de segurança.
- [ ] Exercícios de membros inferiores não aparecem na biblioteca inicial (só via Recovery Center prescrito).

### 1.12 Settings (`/settings`)
- [ ] Perfil: Identidade, Rotina e preferências, Observações.
- [ ] Conta e backup: conectar Google, exportar/importar backup JSON, apagar tudo (com confirmação explícita).
- [ ] Notificações.
- [ ] Instalação PWA (botão de instalar quando suportado).
- [ ] Informações do app e privacidade.
- [ ] Armazenamento persistente solicitável.
- [ ] "Apagar tudo" não remove backups salvos no Google Drive.

### 1.13 Shell, layout e design system
- [ ] Desktop: sidebar com navegação; Mobile: header + bottom nav + sheet "Mais".
- [ ] Logo e Avatar renderizam.
- [ ] Suspense por rota com fallback `SplashScreen`.
- [ ] Rota inexistente → `NotFound`.
- [ ] Componentes UI: Button, Card, Input, Textarea, Select, Field, Chip, Badge, Toggle, Stat, ProgressRing, EmptyState, Segmented, Divider, Spinner, PageLoader, Modal, Toast.
- [ ] Modal: fechamento por Esc/overlay, scroll lock, bottom sheet no mobile com safe area.
- [ ] Toast provider + `useToast()`.
- [ ] Banner offline discreto quando sem conexão.

### 1.14 Dados e IndexedDB (Dexie)
- [ ] Tabelas reativas via `useLiveQuery`: profile, conditions, assessments, guidelines, exercises, sessions, setLogs, checkIns, hydration, sleep, meals, habits, habitLogs, events, settings, aiMessages, favoriteFoods, recipes, shoppingItems, performanceMetrics, volleyballLogs, customExercises.
- [ ] Schema versionado (`version(1)`, `version(2)`); novas versões só adicionam stores.
- [ ] Datas em ISO local (`YYYY-MM-DD`), nunca UTC.
- [ ] Exportar/importar backup JSON em Settings.
- [ ] Sem dados fictícios: tela vazia mostra orientação honesta.

---

## 2. Build

### 2.1 Typecheck
- [ ] `npm run typecheck` (`tsc --noEmit`) → sem erros.
- [ ] `npm run build` inclui o typecheck automaticamente.

### 2.2 Build de produção PWA (`dist/`)
- [ ] `npm run build` → gera `dist/` com manifest + service worker.
- [ ] Chunks separados: `react`, `charts`, `db` (manualChunks).
- [ ] `chunkSizeWarningLimit: 650` respeitado.
- [ ] `vite preview` serve `dist/` e rotas retornam 200 (`/`, `/manifest.webmanifest`, `/sw.js`, `/icons/icon-192.png`, `/apple-touch-icon.png`).
- [ ] Build funciona em raiz de domínio ou subpasta (`base: './'`).

### 2.3 Build single-file (`dist-single/` + `VYORA.html`)
- [ ] `npm run build:single` → `tsc --noEmit && vite build --mode single --outDir dist-single && node scripts/finalize-single.mjs`.
- [ ] Gera `VYORA.html` na raiz e `dist-single/index.html`.
- [ ] JS e CSS embutidos (assetsInlineLimit alto, inlineDynamicImports).
- [ ] Módulo PWA substituído por `pwa-register-stub` (sem service worker, funciona via `file://`).
- [ ] `VYORA.html` abre com duplo clique no Windows (`VYORA.cmd` inicia servidor e abre navegador).
- [ ] Dados no IndexedDB do navegador local; sobrevivem a recarregamentos.

### 2.4 Memória
- [ ] Se o build falhar por memória: `NODE_OPTIONS=--max-old-space-size=1024 npm run build` (PowerShell: `$env:NODE_OPTIONS="--max-old-space-size=1024"`).

---

## 3. PWA (Progressive Web App)

Verificação automatizada: `npm run build && npm run pwa:verify` → script `scripts/verify-pwa.mjs` (38 verificações OK, 0 falhas no build de produção).

### 3.1 Manifest (`dist/manifest.webmanifest`)
- [ ] `name` = `VYORA`
- [ ] `short_name` = `VYORA`
- [ ] `display` = `standalone`
- [ ] `start_url` e `scope` definidos (`./`, portável)
- [ ] `theme_color` e `background_color` definidos (`#0D0B14`)
- [ ] `description` definida
- [ ] `lang` = `pt-BR`
- [ ] Ícone 192×192 presente no manifest
- [ ] Ícone 512×512 presente no manifest
- [ ] Ícone maskable 512×512 presente no manifest
- [ ] Todos os ícones do manifest existem fisicamente em `dist/`

### 3.2 Ícones e splash screens (`dist/`)
- [ ] `icons/icon-192.png` = 192×192 PNG válido
- [ ] `icons/icon-512.png` = 512×512 PNG válido
- [ ] `icons/icon-maskable-512.png` = 512×512 PNG válido (safe zone Android)
- [ ] `apple-touch-icon.png` = 180×180 PNG válido (sem transparência)
- [ ] `favicon-32.png` = 32×32 PNG válido
- [ ] `favicon.svg` presente
- [ ] `splash/splash-1170x2532.png` = 1170×2532
- [ ] `splash/splash-1284x2778.png` = 1284×2778
- [ ] `splash/splash-1290x2796.png` = 1290×2796
- [ ] Ícones gerados por `npm run icons` (`scripts/generate-icons.mjs`, PNG puro, sem dependências)

### 3.3 Service Worker (`dist/sw.js`)
- [ ] `sw.js` existe e precacheia `index.html`
- [ ] `registerType: 'autoUpdate'`
- [ ] `skipWaiting: true` e `clientsClaim: true`
- [ ] `cleanupOutdatedCaches: true` (remove caches antigos na ativação)
- [ ] `navigateFallback: 'index.html'` (HashRouter resolve rotas no mesmo documento)
- [ ] **Não referencia IndexedDB** (nenhum dado de saúde entra no cache)
- [ ] Atualização horária via `registration.update()` em `src/main.tsx`
- [ ] App shell abre offline após primeira carga

### 3.4 Meta tags iOS (`dist/index.html`)
- [ ] `rel="manifest"`
- [ ] `rel="apple-touch-icon"`
- [ ] `apple-mobile-web-app-capable" content="yes"`
- [ ] `apple-mobile-web-app-title" content="VYORA"`
- [ ] `apple-mobile-web-app-status-bar-style`
- [ ] `name="theme-color"`
- [ ] `viewport-fit=cover`
- [ ] `apple-touch-startup-image` (splash screens iOS)

### 3.5 CSS e safe areas
- [ ] CSS compilado usa `safe-area-inset`
- *Classes*: `.safe-t`, `.safe-b`, `.pb-nav` (header mobile, bottom nav, modais, onboarding)
- [ ] Conteúdo nunca fica sob a barra de status nem atrás do home indicator.

### 3.6 Instalação e offline (teste manual)
- [ ] HTTPS (ou localhost) na primeira carga — requisito do PWA/iOS.
- [ ] iPhone: Safari → Compartilhar → Adicionar à Tela de Início → "Abrir como App da Web".
- [ ] Ícone aparece na tela inicial; abre em modo standalone (sem barra de endereço).
- [ ] Recarga offline funciona (app shell em cache).
- [ ] Aviso discreto: offline = dados salvos disponíveis, nada sincronizado.
- [ ] Dados novos gravados localmente no IndexedDB mesmo offline.
- [ ] Pendente: instalação real em iPhone físico (sem dispositivo disponível neste ambiente).

### 3.7 Publicação (HTTPS)
- [ ] Netlify: arrastar `dist` em `app.netlify.com/drop` ou conectar repositório (`netlify.toml` configurado).
- [ ] Vercel: `vercel` na raiz (`vercel.json` configurado).
- [ ] GitHub Pages / host estático: publicar conteúdo de `dist/`.
- [ ] `base: './'` e HashRouter → funciona em qualquer subpasta sem rewrites.
- [ ] Credenciais de hospedagem não estão no repositório; publicar com token próprio.

---

## 4. Testes automatizados (Vitest)

Configuração: `vite.config.ts` → `test: { environment: 'node', include: ['src/**/*.test.ts'] }`.

### 4.1 Execução
- [ ] `npm test` (`vitest run`) → todos os testes passam.
- [ ] `npm run test:watch` (`vitest`) → modo watch para desenvolvimento.
- [ ] Contar total: `npm test -- --reporter=verbose` (README reporta 23 testes de domínio passando; confirmar contagem atual).
- [ ] Nenhum teste flaky; rodar 2–3 vezes para confirmar estabilidade.

### 4.2 Arquivos de teste existentes
- [ ] `src/lib/time.test.ts` — `formatDuration`, `elapsedSeconds`, `minutesBetween`, conversão `datetime-local`, `timeOfDay`.
- [ ] `src/lib/ai.test.ts` — `buildAiContext`, `SUGGESTED_PROMPTS`, `askAssistant` (sucesso, sanitização de diagnóstico/prescrição, não configurado, erro de rede).
- [ ] `src/lib/backup-format.test.ts` — `parseBackup` (aceita payload VYORA, defaults, rejeita JSON inválido, outro app, sem data, data como array).
- [ ] `src/domain/safety.test.ts` — motor de segurança ortopédica (15 testes: `deriveSafety`, `exerciseAccess`, `isCategoryAllowed`).
- [ ] `src/features/overview/progress.test.ts` — `inRange`, `periodStats`, `currentStreak`.
- [ ] `src/features/library/library.test.ts` — `customToLibrary`, filtros da biblioteca, tipos de equipamento/característica.

### 4.3 Padrões de teste a manter
- [ ] Regras de negócio puras em `domain/` cobertas por testes; componentes cuidam apenas de UI.
- [ ] Mock de `fetch` para o cliente de IA (`vi.stubGlobal('fetch', ...)`).
- [ ] Restaurar variáveis de ambiente em `afterEach`.
- [ ] Datas em ISO local; nunca UTC nos testes.
- [ ] Nenhum dado fictício nos testes de domínio.

### 4.4 Sugestão: testes a adicionar (se ainda não existirem)
- [ ] `src/db/backup.test.ts` — exportar/importar backup no Dexie.
- [ ] `src/domain/labels.test.ts` — rótulos em pt-BR.
- [ ] Testes de integração leve para rotas principais (ex: onboarding conclui e libera app).

---

## 5. Sinal verde para publicar (Definition of Done da Fase 18)

Todas as seguintes condições devem ser verdadeiras:

- [ ] `npm run typecheck` → sem erros.
- [ ] `npm run build` → build PWA em `dist/` gerado com sucesso.
- [ ] `npm run pwa:verify` → 38 verificações OK, 0 falhas.
- [ ] `npm test` → todos os testes Vitest passam.
- [ ] `npm run build:single` → `VYORA.html` e `dist-single/` gerados e abrem via `file://`.
- [ ] `vite preview` → rotas estáticas respondem 200.
- [ ] Checklist de funcionalidades (seção 1) percorrido manualmente nas rotas críticas.
- [ ] PWA instalável verificado em navegador (manifest, SW, ícones, meta tags iOS, offline).
- [ ] Backup de dados do IndexedDB exportado antes de qualquer reset.

---

## Comandos resumo

```bash
# Desenvolvimento
npm install
npm run dev              # http://localhost:5173

# Qualidade de código e build
npm run typecheck        # tsc --noEmit
npm run build            # typecheck + build PWA em dist/
npm run build:single     # build single-file em dist-single/ + VYORA.html
npm run preview          # serve dist/

# Testes
npm test                 # vitest run
npm run test:watch       # vitest (modo watch)

# PWA e utilitários
npm run pwa:verify       # audita dist/ (38 verificações)
npm run icons            # regenera ícones e splash screens
npm run library:validate # valida biblioteca de exercícios
npm run library:docs     # regenera docs/exercise-library

# Build com limite de memória (se necessário, PowerShell)
$env:NODE_OPTIONS="--max-old-space-size=1024"; npm run build
```

---

## Documentação relacionada

- `docs/PWA_SETUP.md` — manifest, ícones, iOS, service worker, offline, atualização.
- `docs/ARCHITECTURE.md` — pastas, componentes, rotas, dados, motor de segurança, Vyora AI, modos de build.
- `README.md` — como rodar, publicar, Google backup, limites do produto.
- `scripts/verify-pwa.mjs` — auditoria automatizada do build PWA.
