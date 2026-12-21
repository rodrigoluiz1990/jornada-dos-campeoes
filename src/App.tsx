import { useEffect } from 'react'
import { ehClara, useConfig } from './store/config'
import { useJogo } from './store/jogo'
import { useUi } from './store/ui'
import Central from './telas/Central'
import Inicio from './telas/Inicio'
import NovoJogo from './telas/NovoJogo'

export default function App() {
  const emJogo = useUi((s) => s.emJogo)
  const telaInicio = useUi((s) => s.telaInicio)
  const aviso = useUi((s) => s.aviso)
  const temJogo = useJogo((s) => s.jogo !== null)
  const tema = useConfig((c) => c.tema)
  const corTema = useConfig((c) => c.corTema)

  useEffect(() => {
    const raiz = document.documentElement
    const personalizado = tema === 'personalizado'
    raiz.dataset.tema = personalizado ? (ehClara(corTema) ? 'claro' : 'escuro') : tema
    const vars: Record<string, string> = personalizado
      ? {
          '--fundo': `radial-gradient(circle at top, color-mix(in srgb, ${corTema} 80%, white) 0%, color-mix(in srgb, ${corTema} 70%, black) 100%)`,
          '--painel-fundo': `color-mix(in srgb, color-mix(in srgb, ${corTema} 75%, ${ehClara(corTema) ? 'white' : 'black'}) 88%, transparent)`,
          '--painel-borda': `color-mix(in srgb, ${corTema} 55%, ${ehClara(corTema) ? 'black' : 'white'} 25%)`,
        }
      : { '--fundo': '', '--painel-fundo': '', '--painel-borda': '' }
    for (const [k, v] of Object.entries(vars)) {
      if (v) raiz.style.setProperty(k, v)
      else raiz.style.removeProperty(k)
    }
  }, [tema, corTema])

  return (
    <>
      {emJogo && temJogo ? <Central /> : telaInicio === 'novo-jogo' ? <NovoJogo /> : <Inicio />}
      {aviso && (
        <div
          key={aviso.id}
          className={`fixed top-3 left-1/2 -translate-x-1/2 z-[80] max-w-md px-4 py-3 rounded-2xl bg-slate-900 border text-forte text-xs font-bold shadow-2xl ${
            aviso.tipo === 'ok' ? 'border-emerald-500/60' : 'border-rose-500/60'
          }`}
        >
          {aviso.texto}
        </div>
      )}
    </>
  )
}
