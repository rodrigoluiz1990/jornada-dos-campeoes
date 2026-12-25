import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App.tsx'
import './index.css'
import { salvarAgora } from './store/jogo'
import LimiteDeErro from './ui/LimiteDeErro.tsx'

// Saiu uma versão nova com o jogo aberto: os arquivos antigos das telas não existem mais. Grava e recarrega (uma vez).
window.addEventListener('vite:preloadError', (e) => {
  if (sessionStorage.getItem('recarregou')) return
  sessionStorage.setItem('recarregou', '1')
  e.preventDefault()
  void salvarAgora().finally(() => location.reload())
})
window.addEventListener('load', () => setTimeout(() => sessionStorage.removeItem('recarregou'), 10_000))

// Guarda as imagens e as telas já vistas no navegador (public/sw.js): abrem na hora e o jogo funciona sem internet.
if (import.meta.env.PROD && 'serviceWorker' in navigator) window.addEventListener('load', () => void navigator.serviceWorker.register('./sw.js').catch(() => undefined))

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <LimiteDeErro>
      <App />
    </LimiteDeErro>
  </StrictMode>,
)
