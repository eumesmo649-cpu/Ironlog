import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

// https://vite.dev/config/
export default defineConfig({
  // Caminhos relativos: o app funciona em qualquer endereço, inclusive na
  // subpasta do GitHub Pages (usuario.github.io/Ironlog/).
  base: './',
  plugins: [
    react(),
    VitePWA({
      // 'prompt': a versão nova só entra quando o usuário toca em "Atualizar".
      // Assim o app nunca recarrega sozinho no meio de um treino.
      registerType: 'prompt',
      includeAssets: ['icon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        id: './',
        name: 'IRONLOG',
        short_name: 'IRONLOG',
        description: 'Diário pessoal de treinos de musculação.',
        lang: 'pt-BR',
        start_url: './',
        scope: './',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#111111',
        theme_color: '#111111',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Cache dos ARQUIVOS DO APP (para abrir offline). Os treinos ficam no
        // IndexedDB e não passam pelo Service Worker.
        // Fonte: só os subconjuntos latinos (português) entram no cache.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}', '**/inter-latin-*.woff2'],
        navigateFallback: 'index.html',
        cleanupOutdatedCaches: true,
      },
    }),
  ],
})
