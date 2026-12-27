import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';
import { viteSingleFile } from 'vite-plugin-singlefile';

export default defineConfig(({ mode }) => {
  const single = mode === 'single';

  return {
    base: './',
    plugins: [
      react(),
      ...(single
        ? [viteSingleFile()]
        : [
            VitePWA({
              registerType: 'autoUpdate',
              includeAssets: ['favicon.svg', 'apple-touch-icon.png', 'icons/*.png', 'splash/*.png'],
              manifest: {
                name: 'VYORA',
                short_name: 'VYORA',
                id: './',
                description:
                  'Sistema pessoal de saúde, condicionamento, recuperação e hábitos. Build your balance.',
                lang: 'pt-BR',
                start_url: './',
                scope: './',
                display: 'standalone',
                orientation: 'portrait',
                background_color: '#0D0B14',
                theme_color: '#0D0B14',
                categories: ['health', 'fitness', 'lifestyle'],
                icons: [
                  { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
                  { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
                  {
                    src: 'icons/icon-maskable-512.png',
                    sizes: '512x512',
                    type: 'image/png',
                    purpose: 'maskable',
                  },
                ],
              },
              workbox: {
                globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
                navigateFallback: 'index.html',
                cleanupOutdatedCaches: true,
                clientsClaim: true,
                skipWaiting: true,
              },
              devOptions: { enabled: false },
            }),
          ]),
    ],
    resolve: single
      ? {
          alias: {
            'virtual:pwa-register': fileURLToPath(
              new URL('./src/lib/pwa-register-stub.ts', import.meta.url),
            ),
          },
        }
      : undefined,
    build: single
      ? {
          // Everything goes into one index.html so it can be opened from disk.
          assetsInlineLimit: 100_000_000,
          cssCodeSplit: false,
          chunkSizeWarningLimit: 100_000,
          rollupOptions: { output: { inlineDynamicImports: true } },
        }
      : {
          chunkSizeWarningLimit: 650,
          rollupOptions: {
            output: {
              manualChunks: {
                react: ['react', 'react-dom', 'react-router-dom'],
                charts: ['recharts'],
                db: ['dexie', 'dexie-react-hooks'],
              },
            },
          },
        },
    test: {
      environment: 'node',
      include: ['src/**/*.test.ts'],
    },
    // Allows temporary tunnels (e.g. trycloudflare.com) to reach the preview.
    // Static hosts like Netlify/Vercel serve dist/ directly and are unaffected.
    preview: { allowedHosts: ['.trycloudflare.com'] },
  };
});
