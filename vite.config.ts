import { defineConfig } from 'vite';
import preact from '@preact/preset-vite';
import { VitePWA } from 'vite-plugin-pwa';

// Relative Basis, damit die App unter https://<name>.github.io/<repo>/ läuft (siehe ADR 0001).
export default defineConfig({
  base: './',
  plugins: [
    preact(),
    VitePWA({
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      includeAssets: ['icon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Meine bunte Welt',
        short_name: 'Bunte Welt',
        description: 'Malkasten mit bunten Erlebniswelten',
        lang: 'de',
        display: 'standalone',
        orientation: 'any',
        background_color: '#fffaf0',
        theme_color: '#fffaf0',
        start_url: './',
        scope: './',
        icons: [
          { src: 'icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,mp3,ogg}'],
      },
    }),
  ],
});
