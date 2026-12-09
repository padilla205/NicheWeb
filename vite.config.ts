import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // App instalable: guarda la app en el celular para abrir rapido. Con "prompt" la version nueva no
    // se aplica sola: la app avisa "Hay una version nueva" (ver UpdatePrompt) y se recarga al aceptar
    VitePWA({
      registerType: 'prompt',
      // Ya hay manifest propio en public/site.webmanifest (con los iconos de la marca)
      manifest: false,
      workbox: {
        globPatterns: ['**/*.{js,css,html,png,svg,woff2}'],
        // No se guarda lo pesado que casi nadie usa: el modelo de quitar fondo (26 MB), los videos e
        // imagenes de la bienvenida y la imagen para compartir. Se bajan cuando se necesitan
        globIgnores: ['**/*.wasm', 'landing/**', 'og.jpg'],
        // Las direcciones de la app abren index.html aunque no haya internet
        navigateFallback: '/index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
})
