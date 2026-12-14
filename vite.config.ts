import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

// BASE_PATH lets the same build run under a sub-path (e.g. GitHub Pages /repo-name/).
export default defineConfig({
  base: process.env.BASE_PATH ?? '/',
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Head of Football',
        short_name: 'HoF',
        description: 'Gra menedżerska: jesteś dyrektorem sportowym klubu.',
        lang: 'pl',
        theme_color: '#14201B',
        background_color: '#1C2B25',
        display: 'standalone',
        orientation: 'landscape',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
    }),
  ],
});
