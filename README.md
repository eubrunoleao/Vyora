# VYORA

**Personal Performance & Lifestyle System** — um sistema pessoal de saúde, condicionamento, recuperação e hábitos.

> Não construir o maior corpo possível. Construir um corpo funcional, equilibrado, saudável, ágil e preparado para a vida.

VYORA não é um app de hipertrofia nem um contador de calorias. Ele organiza treino, recuperação, sono, hidratação, agenda e contexto clínico, respeitando limitações ortopédicas reais.

---

## Como rodar

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + build de produção em dist/
npm run preview    # serve o build
npm test           # testes de domínio (Vitest)
npm run pwa:verify # audita o build PWA (rode depois do build)
npm run icons      # regenera ícones e splash screens
npm run library:validate  # valida a biblioteca de exercícios
npm run library:docs      # regenera docs/exercise-library
```

Requisitos: Node 20+ (testado no Node 26) e npm.

> **Não abra o `index.html` fonte direto no navegador** (tela branca): o app é uma SPA com módulos ES e precisa ser servido pelo Vite. No Windows, dê um duplo clique em **`VYORA.cmd`** (inicia o servidor e abre o navegador) ou rode `npm run dev`.

### Arquivo único, sem servidor

```bash
npm run build:single   # gera VYORA.html na raiz + dist-single/index.html
```

Abra **`VYORA.html`** com duplo clique: é um único arquivo com JS e CSS embutidos, sem servidor e sem internet. Os dados ficam no armazenamento local da máquina (IndexedDB do navegador) e sobrevivem a recarregamentos; em Settings você pode pedir armazenamento persistente e exportar backup. A versão PWA (instalável) continua sendo gerada por `npm run build`.

> **Nota sobre o caminho do projeto:** o Vite/Rollup quebra quando o caminho contém `#` (o workspace original é `C:\IA Local\#1`). Por isso o projeto vive fisicamente em `C:\IA Local\vyora` e existe um atalho de diretório em `C:\IA Local\#1\vyora` apontando para ele. Sempre execute os comandos a partir de um caminho sem `#`.

> **Ambientes com pouca memória:** se o build falhar com erro de memória, rode `NODE_OPTIONS=--max-old-space-size=1024 npm run build` (no PowerShell: `$env:NODE_OPTIONS="--max-old-space-size=1024"`). Limitar o heap faz o V8 coletar lixo mais cedo e evita o estouro nativo.

---

## Publicar (HTTPS)

O PWA exige HTTPS na primeira carga (localhost é a exceção). O build é estático e portátil (`base: './'`, HashRouter):

- **Netlify:** arraste a pasta `dist` em `app.netlify.com/drop` ou conecte o repositório (`netlify.toml` já configurado).
- **Vercel:** `vercel` na raiz do projeto (`vercel.json` já configurado).
- **GitHub Pages / outro host estático:** publique o conteúdo de `dist/`.

Não há credenciais de hospedagem neste ambiente, então a publicação em domínio público precisa ser feita por você (ou me passe um token de deploy). Depois de publicado, abra no Safari do iPhone e use **Compartilhar → Adicionar à Tela de Início**.

## Conta Google e backup (opcional)

O VYORA não tem conta própria nem servidor. A integração com Google serve **apenas** para backup na conta do próprio usuário:

1. No Google Cloud Console, crie um projeto, ative a **Google Drive API** e configure a tela de consentimento OAuth.
2. Crie credenciais → **ID do cliente OAuth** → **Aplicativo da Web**.
3. Autorize as origens JavaScript: `http://localhost:5173` e o domínio HTTPS publicado.
4. Copie o Client ID e cole em **Settings → Perfil → Conta e backup → Conectar** (ou no fim do onboarding).

Escopo usado: `https://www.googleapis.com/auth/drive.appdata` + `openid email`. O backup é gravado na pasta privada do app no Google Drive, associado à conta/e-mail conectado (não aparece na lista normal de arquivos). O token fica apenas na memória do dispositivo.

Sem Client ID, o backup JSON local (**Exportar/Importar backup**) continua funcionando. Nenhum dado é enviado a servidores do VYORA.

O VYORA **não apaga os dados locais automaticamente ao abrir**. Uma limpeza a cada entrada destruiria o histórico de saúde de quem usa o app offline e ainda não conectou o Google. A ação **Apagar tudo** continua explícita, com confirmação, e os backups salvos no Google não são apagados.

## Documentação

- [docs/PWA_SETUP.md](docs/PWA_SETUP.md) — manifest, ícones, iOS, service worker e offline.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — pastas, componentes, rotas e dados.

## Stack

- **React 18 + TypeScript + Vite**
- **Tailwind CSS** com tokens do design system VYORA
- **Dexie / IndexedDB** para persistência local (fonte de verdade offline)
- **React Router** (HashRouter, portátil para qualquer subpasta)
- **Recharts** para gráficos
- **Zod** disponível para validação de esquemas
- **vite-plugin-pwa / Workbox** para manifest, service worker e precache
- **Vitest** para a lógica de domínio
- Ícones e splash screens gerados por script próprio (PNG puro, sem dependências)

---

## Estrutura

```
vyora/
  public/                 ícones, splash screens, favicon
  scripts/                geração de ícones e verificação de UI/PWA
  src/
    app/                  App, rotas, Shell (sidebar desktop + bottom nav mobile), navegação
    components/           design system (Button, Card, Field, Modal, Toast, charts…)
    db/                   schema Dexie, tipos do domínio, seed da biblioteca
    domain/               regras puras: motor de segurança, rótulos, estatísticas
    features/             onboarding, overview, training, recovery, nutrition, performance, lifestyle, evolution, ai, settings, shared
    lib/                  datas, utilitários, texto
  docs/                   PWA_SETUP.md, ARCHITECTURE.md
  index.html
  vite.config.ts
```

---

## Dados e privacidade

- Todos os registros ficam **no dispositivo**, em IndexedDB (`vyora`), exceto se uma sincronização for configurada.
- Nada é enviado para servidores nesta versão. O app nunca simula sincronização: quando offline, avisa que nada foi sincronizado.
- Backup completo (JSON) e restauração em **Settings → Dados e privacidade**.
- Informações de saúde são tratadas como sensíveis: o backup deve ser guardado com cuidado.
- A arquitetura de acesso a dados está isolada para permitir Supabase (auth + RLS + sync) numa fase futura, sem reescrever as telas.

---

## VYORA AI — Fase 12

O assistente é leve: **não há modelo local**. As perguntas são enviadas a um backend proxy de IA que você controla, e a resposta volta para o app.

### Como configurar

1. Copie `.env.example` para `.env` (ou defina as variáveis no seu ambiente de build/hospedagem).
2. Preencha `VITE_AI_API_URL` com a URL base do seu proxy de IA (ex. `https://api.seudominio.com/ai`).
3. Opcionalmente defina `VITE_AI_API_KEY`; se configurada, é enviada como `Authorization: Bearer <chave>`.

Sem `VITE_AI_API_URL`, o assistente exibe um aviso de que não está configurado e permanece inativo.

### Contrato com o proxy

`POST {VITE_AI_API_URL}/ai/chat` com corpo `{ question, context }`, onde `context` é um resumo compacto dos registros do usuário (nome, semana, dor média, sono, água, indicadores, etc.). O proxy deve responder com `{ reply: string }`.

O prompt de sistema do proxy deve determinar:
- responder **em português**, apenas sobre **treino, exercícios e indicadores**, com base no contexto enviado;
- **não diagnosticar**, **não prescrever exercícios nem medicamentos**, **não liberar treino**;
- dizer quando os dados são insuficientes e indicar o profissional de saúde.

O cliente reaplica esse filtro localmente: se a resposta conter sinais de diagnóstico, prescrição ou liberação clínica, ela é substituída por uma recusa segura.

### Privacidade

Quando o proxy está configurado, **somente resumos agregados** (não registros brutos) são enviados para fora do dispositivo. Nenhum dado é enviado sem que você configure a URL. Se preferir não usar o assistente, não defina `VITE_AI_API_URL`: todas as outras funções seguem offline e locais.

---

## Motor de segurança ortopédica (o núcleo)

O app conhece LCA e menisco como condições registradas, mas **nunca presume liberação**.

Estados possíveis, derivados apenas do que foi registrado:

1. **Não avaliado** — nenhum treino é liberado; só conteúdo educativo.
2. **Em acompanhamento profissional** — apenas o que o profissional indicou.
3. **Liberação parcial / liberado** — apenas as categorias marcadas explicitamente na avaliação.

Regras implementadas:

- Categorias de alto risco (impacto, corrida, saltos, mudança de direção, vôlei, membros inferiores) exigem autorização explícita.
- Uma avaliação “liberada” sem categorias marcadas **não** libera nada.
- Check-ins recentes com dor ≥ 4, inchaço moderado/intenso, instabilidade ou travamento **pausam progressões**.
- Exercícios prescritos por fisioterapeuta permanecem visíveis, com aviso, pois o app não substitui a prescrição profissional.
- O app não diagnostica, não interpreta exames, não cria testes de retorno ao esporte e não aumenta carga/volume por conta própria.
- Exercícios de membros inferiores não são sugeridos pela biblioteca: só entram via prescrição no Recovery Center.

As regras são puras e testadas em `src/domain/safety.test.ts` (15 testes).

---

## O que está implementado (Fases 1–5)

- **Fundação:** design system, layout responsivo, navegação completa, PWA instalável (manifest, ícones, splash, service worker, offline, safe areas do iPhone).
- **Onboarding:** perfil, objetivos, esporte, rotina, equipamentos, preferências e contexto clínico, com validação, persistência e etapa final opcional de conta/backup. Nenhuma condição clínica vem pré-marcada.
- **Overview:** saudação, resumo do dia, plano diário, quick actions reais (água, sono, check-in, compromissos), gráficos com dados reais ou estados vazios honestos.
- **Training:** calendário semanal, criação de sessões a partir da biblioteca autorizada, modelos seguros, cronômetro com início/fim e duração calculada, edição de sessões planejadas ou já realizadas, reordenação de exercícios, registro e edição de séries (reps, carga, descanso, RPE), histórico e progressão por exercício.
- **Biblioteca de exercícios:** catálogo pesquisável com 302 exercícios, filtros por equipamento, região muscular, padrão, dificuldade, tipo, característica e acesso de segurança, detalhe técnico, criação de exercícios personalizados e envio para a biblioteca de treino com o mesmo motor de segurança.
- **Recovery Center:** avaliações profissionais, orientações do fisioterapeuta, exercícios prescritos, check-ins diários de sintomas, histórico de dor e indicador de estado de segurança.
- **Nutrition:** refeições por período, hidratação com histórico, favoritos, receitas simples, lista de compras e histórico alimentar — sem metas restritivas.
- **Performance:** indicadores por capacidade (força, resistência, mobilidade, coordenação, equilíbrio, cardio, recuperação, esportivo) com histórico individual e **Volleyball Performance** (posição, experiência, objetivos, registros de prática e retorno progressivo).
- **Lifestyle:** sono com gráfico e histórico, hidratação, hábitos com sequência (streak), e agenda mensal integrada com compromissos.
- **Evolution Center:** comparação entre períodos, consistência em 90 dias, sono, dor e histórico de acompanhamento profissional, sempre avisando quando os dados são insuficientes.
- **Vyora AI (Fase 12):** assistente leve via proxy de API remota, sem modelo local. Responde sobre treino, exercícios e indicadores a partir dos registros do próprio app, com limites clínicos explícitos (não diagnostica, não libera exercício, não prescreve reabilitação). Requer `VITE_AI_API_URL` configurado (ver `.env.example`).
- **Settings:** perfil organizado em Identidade, Rotina e preferências, Observações e Conta e backup; notificações, backup/restauração, instalação PWA e informações.

A biblioteca de exercícios começa apenas com movimentos de membros superiores, core, mobilidade e caminhada: exercícios de membros inferiores só entram pelo Recovery Center, quando prescritos por um fisioterapeuta.

---

## PWA no iPhone

1. Abra o app no **Safari**.
2. Toque em **Compartilhar**.
3. Escolha **Adicionar à Tela de Início**.
4. Abra pelo ícone do VYORA (modo standalone).

Os dados permanecem disponíveis offline depois do primeiro carregamento. Notificações push em segundo plano exigem um servidor de push (não incluído).

---

## Limites do produto

VYORA é uma ferramenta de organização, acompanhamento e educação em saúde. Não substitui ortopedistas, fisioterapeutas, nutricionistas ou qualquer profissional de saúde, não diagnostica lesões e não prescreve reabilitação.
