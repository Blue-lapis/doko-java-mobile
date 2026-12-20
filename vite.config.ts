import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import pkg from './package.json' with { type: 'json' };

// GitHub Pages のリポジトリ名に合わせたベースパス
const BASE = '/doko-java-mobile/';

export default defineConfig({
  base: BASE,
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      manifest: {
        name: 'DokoJava Mobile',
        short_name: 'DokoJava',
        description: 'スキマ時間にJavaを書いて実行・エラー確認できる学習用アプリ',
        lang: 'ja',
        start_url: BASE,
        scope: BASE,
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#0f766e',
        background_color: '#f8fafc',
        icons: [
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // 静的アセットのみをプリキャッシュする
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
        navigateFallback: `${BASE}index.html`,
        cleanupOutdatedCaches: true,
        // Java実行API（ce.judge0.com / wandbox.org）は絶対にキャッシュしない。
        // urlPattern は sw.js に関数ソースとして埋め込まれるため、外部の定数は参照しないこと。
        runtimeCaching: [
          {
            urlPattern: ({ url }) => url.hostname === 'ce.judge0.com' || url.hostname === 'wandbox.org',
            handler: 'NetworkOnly',
            method: 'GET',
          },
          {
            urlPattern: ({ url }) => url.hostname === 'ce.judge0.com' || url.hostname === 'wandbox.org',
            handler: 'NetworkOnly',
            method: 'POST',
          },
        ],
      },
    }),
  ],
});
