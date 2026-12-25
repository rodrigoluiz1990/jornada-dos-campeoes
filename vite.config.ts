import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Caminhos relativos: o jogo funciona numa subpasta (GitHub Pages).
  base: './',
  // O JSX passa por src/jsx, que troca os emojis dos textos pelos ícones do estilo de tela.
  plugins: [
    react({ jsxImportSource: '@jsx' }),
    tailwindcss(),
    {
      // O plugin do React manda pré-empacotar o JSX; o nosso usa as configurações do jogo e viraria uma segunda cópia delas.
      name: 'jsx-do-projeto',
      enforce: 'post',
      config(c) {
        if (c.optimizeDeps?.include) c.optimizeDeps.include = c.optimizeDeps.include.filter((x) => !x.startsWith('@jsx')).concat('react/jsx-runtime', 'react/jsx-dev-runtime')
      },
    },
  ],
  resolve: { alias: { '@jsx': fileURLToPath(new URL('./src/jsx', import.meta.url)) } },
})
