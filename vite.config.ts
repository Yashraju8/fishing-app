import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: '/fishing-app/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/apple-touch-icon.png'],
      workbox: {
        // Map data (PMTiles range requests) and Open-Meteo aren't cached here: saved conditions cover them.
        globIgnores: ['**/data/**'],
        // Fish and bait photos and the two fonts are bundled and precached so everything works offline.
        globPatterns: ['**/*.{js,css,html,woff2}', 'photos/*.webp', 'photos/grid/*.webp'],
        runtimeCaching: [
          {
            urlPattern: /\/data\/near\.json/,
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'near', cacheableResponse: { statuses: [0, 200] } },
          },
          {
            urlPattern: /^https:\/\/tiles\.openfreemap\.org\//,
            handler: 'CacheFirst',
            options: { cacheName: 'basemap', expiration: { maxEntries: 3000, maxAgeSeconds: 30 * 24 * 3600 }, cacheableResponse: { statuses: [0, 200] } },
          },
          {
            urlPattern: /^https:\/\/ibasemaps-api\.arcgis\.com\//,
            handler: 'CacheFirst',
            options: { cacheName: 'satellite', expiration: { maxEntries: 1500, maxAgeSeconds: 14 * 24 * 3600 }, cacheableResponse: { statuses: [0, 200] } },
          },
        ],
      },
      manifest: {
        name: 'Fishing Spots',
        short_name: 'Fishing',
        display: 'standalone',
        background_color: '#07111c',
        theme_color: '#07111c',
        start_url: '/fishing-app/',
        scope: '/fishing-app/',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
        ],
      },
    }),
  ],
});
