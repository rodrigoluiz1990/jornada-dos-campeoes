import { useConfig, VELOCIDADES_PARTIDA, type Tema } from '../store/config'
import { ESTILOS_PARTIDA } from './placares'

const OPCOES: { id: Tema; rotulo: string; icone: string; amostra: string }[] = [
  { id: 'escuro', rotulo: 'Escuro', icone: '🌙', amostra: 'linear-gradient(135deg, #0f172a, #020617)' },
  { id: 'claro', rotulo: 'Claro', icone: '☀️', amostra: 'linear-gradient(135deg, #ffffff, #e2e8f0)' },
]

export default function SeletorTema() {
  const { tema, definirTema } = useConfig()
  return (
    <div className="grid grid-cols-2 gap-3">
      {OPCOES.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => definirTema(o.id)}
          className={`p-3 rounded-2xl border-2 text-left transition ${tema === o.id ? 'border-rose-500' : 'border-slate-800 hover:border-slate-600'}`}
        >
          <div className="h-14 rounded-xl border border-slate-700 mb-2" style={{ background: o.amostra }} />
          <div className="text-sm font-extrabold text-forte">
            {o.icone} {o.rotulo}
          </div>
        </button>
      ))}
    </div>
  )
}

export function SeletorVelocidade() {
  const { velocidadePartida, definirVelocidadePartida } = useConfig()
  return (
    <div className="grid grid-cols-3 gap-2">
      {VELOCIDADES_PARTIDA.map((v, i) => (
        <button
          key={v.rotulo}
          type="button"
          onClick={() => definirVelocidadePartida(i)}
          className={`py-2 rounded-xl border-2 text-sm font-extrabold text-forte transition ${velocidadePartida === i ? 'border-rose-500' : 'border-slate-800 hover:border-slate-600'}`}
        >
          {v.rotulo}
        </button>
      ))}
    </div>
  )
}

export function SeletorEstiloPartida() {
  const { estiloPartida, definirEstiloPartida } = useConfig()
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {ESTILOS_PARTIDA.map((e) => (
        <button
          key={e.id}
          type="button"
          onClick={() => definirEstiloPartida(e.id)}
          title={e.descricao}
          className={`p-2 rounded-xl border-2 text-left transition ${estiloPartida === e.id ? 'border-rose-500' : 'border-slate-800 hover:border-slate-600'}`}
        >
          <div className="h-8 rounded-lg border border-slate-700 mb-1.5" style={{ background: e.amostra }} />
          <div className="text-xs font-extrabold text-forte">{e.nome}</div>
        </button>
      ))}
    </div>
  )
}
