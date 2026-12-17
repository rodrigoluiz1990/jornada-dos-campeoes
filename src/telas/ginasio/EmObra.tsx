import { campo } from '../../game/ginasio'
import { useEstado } from '../../store/jogo'
import { Insignia, Painel, TipoTag, TituloTela } from '../../ui/componentes'

export default function EmObra() {
  const g = useEstado().ginasio
  const obra = g.obra!
  const feito = obra.semanasTotais - obra.semanasRestantes
  const pct = Math.round((feito / obra.semanasTotais) * 100)
  const c = campo(g.campo)

  return (
    <>
      <TituloTela titulo={g.nome} subtitulo="Em construção" />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Painel titulo="🏗️ Andamento da obra">
          <div className="flex justify-between text-xs text-slate-300 mb-1">
            <span>Semana {feito} de {obra.semanasTotais}</span>
            <span>{pct}%</span>
          </div>
          <div className="h-3 rounded bg-slate-800 overflow-hidden">
            <div className="h-full bg-amber-500 transition-all" style={{ width: `${pct}%` }} />
          </div>
          <p className="text-xs text-slate-400 mt-3">
            Faltam {obra.semanasRestantes} semana(s). Continue disputando as partidas oficiais; a Construtora avisa pelo Rotom Phone quando terminar.
          </p>
        </Painel>
        <Painel titulo="Projeto">
          <div className="flex items-center gap-4">
            <Insignia id={g.insignia} cor={g.insigniaCor} tamanho={72} />
            <div className="space-y-1 text-xs text-slate-300">
              <div className="text-sm font-extrabold text-forte">{g.insigniaNome}</div>
              <div>{g.cidade} ({g.regiao})</div>
              <div className="flex items-center gap-2">Tipo: <TipoTag tipo={g.tipo} /></div>
              <div>Campo: {c.icone} {c.nome}</div>
            </div>
          </div>
        </Painel>
      </div>
    </>
  )
}
