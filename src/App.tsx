import { useEffect } from 'react'
import { useConfig } from './store/config'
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

  useEffect(() => {
    document.documentElement.dataset.tema = tema
  }, [tema])

  return (
    <>
      {emJogo && temJogo ? <Central /> : telaInicio === 'novo-jogo' ? <NovoJogo /> : <Inicio />}
      {aviso && (
        <div
          key={aviso.id}
          className={`fixed bottom-4 right-4 z-50 max-w-sm px-4 py-3 rounded-2xl bg-slate-900 border text-forte text-xs font-bold shadow-2xl ${
            aviso.tipo === 'ok' ? 'border-emerald-500/60' : 'border-rose-500/60'
          }`}
        >
          {aviso.texto}
        </div>
      )}
    </>
  )
}
