# Configuração PWA

O VYORA é uma SPA React servida como estático, com PWA gerado pelo `vite-plugin-pwa` (Workbox `generateSW`).

## Manifest

Gerado no build a partir de `vite.config.ts` (`VitePWA.manifest`) em `/manifest.webmanifest`:

| Campo | Valor |
| --- | --- |
| `name` / `short_name` | `VYORA` |
| `id` | `./` |
| `start_url` / `scope` | `./` (portável para qualquer domínio ou subpasta) |
| `display` | `standalone` |
| `orientation` | `portrait` |
| `background_color` / `theme_color` | `#0D0B14` |
| `lang` | `pt-BR` |
| `icons` | 192, 512 e 512 maskable |

O `base: './'` do Vite faz o build funcionar em raiz de domínio ou em subpasta (ex.: GitHub Pages).

## Ícones

Gerados por `npm run icons` (`scripts/generate-icons.mjs`, PNG puro sem dependências):

- `public/icons/icon-192.png`
- `public/icons/icon-512.png`
- `public/icons/icon-maskable-512.png` (safe zone para Android)
- `public/apple-touch-icon.png` (180×180, sem transparência)
- `public/favicon.svg`, `public/favicon-32.png`
- Splash screens iOS em `public/splash/` (1170×2532, 1284×2778, 1290×2796)

A marca é um “V” equilibrado sobre gradiente roxo — identidade própria, sem logotipos de terceiros.

## Compatibilidade com iOS

Em `index.html`:

```html
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover, interactive-widget=resizes-content" />
<link rel="apple-touch-icon" href="./apple-touch-icon.png" />
<meta name="apple-mobile-web-app-capable" content="yes" />
<meta name="mobile-web-app-capable" content="yes" />
<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
<meta name="apple-mobile-web-app-title" content="VYORA" />
<link rel="apple-touch-startup-image" ... />
```

Além das meta tags da Apple, o padrão Web App Manifest é usado normalmente: o iOS é apenas um cliente adicional, não a única configuração.

Safe areas: `viewport-fit=cover` + `env(safe-area-inset-*)` via classes `.safe-t`, `.safe-b`, `.pb-nav` (header mobile, bottom nav, modais e onboarding). O conteúdo nunca fica sob a barra de status nem atrás do home indicator.

## Instalação no iPhone

1. Abrir o site no **Safari** (precisa ser Safari, não Chrome no iOS).
2. Compartilhar → **Adicionar à Tela de Início**.
3. Ativar “Abrir como App da Web” quando a opção aparecer.
4. O ícone do VYORA aparece na tela inicial e abre em modo standalone, sem barra de endereço.

Requisitos: HTTPS (ou localhost) na primeira carga. Depois de carregado uma vez, o app shell fica em cache e abre offline.

## Service Worker

- `registerType: 'autoUpdate'` + `skipWaiting` + `clientsClaim`: uma nova versão assume o controle assim que possível, sem manter versões antigas rodando indefinidamente.
- `cleanupOutdatedCaches`: remove caches de versões anteriores.
- Precache do app shell (`js`, `css`, `html`, `svg`, `png`, `woff2`).
- `navigateFallback: 'index.html'`: as rotas usam `HashRouter`, então qualquer navegação interna é resolvida no mesmo documento.
- **Nenhum dado de saúde entra no cache**: o cache contém apenas os arquivos do aplicativo. Perfil, check-ins, treinos etc. ficam no IndexedDB do dispositivo.

## Offline

- Com o app já carregado uma vez, o shell abre offline.
- Um aviso discreto informa quando o dispositivo está offline: os dados salvos continuam disponíveis e **nada foi sincronizado** (o app não simula sincronização).
- Dados novos são gravados localmente no IndexedDB mesmo offline.

## Atualização

Ao abrir online, o navegador busca um novo `sw.js`; quando existe, o novo service worker assume (`skipWaiting`) e o cache antigo é removido. Como o modo standalone pode ficar aberto por dias, o app também procura atualização de hora em hora (`registration.update()` em `src/main.tsx`). Recarregar a página aplica a versão nova.

## Verificação automatizada

```bash
npm run build
npm run pwa:verify
```

`scripts/verify-pwa.mjs` audita o `dist/` gerado: campos do manifest, existência e dimensões reais dos PNGs (192, 512, maskable, 180 Apple, splash), meta tags iOS no HTML, `viewport-fit=cover`, precache do `index.html` no service worker, limpeza de caches antigos, ausência de IndexedDB no SW e presença de `safe-area-inset` no CSS compilado. Falha com código de saída 1 se qualquer critério não for atendido.

## Testes realizados

- `npm run pwa:verify`: **38 verificações OK, 0 falhas** no build de produção.
- `vite preview`: `/`, `/manifest.webmanifest` (`application/manifest+json`), `/sw.js`, `/icons/icon-192.png` e `/apple-touch-icon.png` respondem **200**.
- `npm test`: 23 testes de domínio passando.
- Safe areas, bottom nav, header sticky e modais usam `env(safe-area-inset-*)`.
- Pendente: instalação real em um iPhone físico (sem dispositivo disponível neste ambiente), abertura standalone pelo ícone e recarga offline no dispositivo.
