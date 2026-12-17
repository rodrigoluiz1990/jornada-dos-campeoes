import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  // Caminhos relativos: o jogo funciona numa subpasta (GitHub Pages).
  base: './',
  plugins: [react(), tailwindcss()],
})
