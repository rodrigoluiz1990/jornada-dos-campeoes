import { useState } from 'react'
import type { TipoEvento } from '../game/modelo'
import { eventosDaExpedicao } from '../game/acoes'
import { useEstado } from '../store/jogo'
import { Botao, Painel, TituloTela } from '../ui/componentes'

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']
const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']
const COR_EVENTO: Record<TipoEvento, string> = {
  oficial: 'text-sky-300',
  ginasio: 'text-purple-300',
  obra: 'text-amber-300',
  expedicao: 'text-emerald-300',
  liga: 'text-rose-300',
}

export default function Calendario() {
  const s = useEstado()
  const [ano, mesAtual] = s.data.split('-').map(Number)
  const [ref, setRef] = useState({ ano, mes: mesAtual })

  const primeiro = new Date(ref.ano, ref.mes - 1, 1)
  const diasNoMes = new Date(ref.ano, ref.mes, 0).getDate()
  const celulas: (number | null)[] = [...Array(primeiro.getDay()).fill(null), ...Array.from({ length: diasNoMes }, (_, i) => i + 1)]

  // A expedição aparece dia a dia: a semana marcada e as cidades (visitadas e planejadas).
  const expedicao = eventosDaExpedicao(s)
  const chave = (d: number) => `${ref.ano}-${String(ref.mes).padStart(2, '0')}-${String(d).padStart(2, '0')}`
  const mudar = (delta: number) => {
    const m = ref.mes + delta
    setRef(m < 1 ? { ano: ref.ano - 1, mes: 12 } : m > 12 ? { ano: ref.ano + 1, mes: 1 } : { ano: ref.ano, mes: m })
  }

  return (
    <>
      <TituloTela titulo="Calendário" subtitulo="Partidas oficiais, defesas do ginásio e obras." />
      <Painel
        titulo={`${MESES[ref.mes - 1]} de ${ref.ano}`}
        acoes={
          <div className="flex gap-1">
            <Botao onClick={() => mudar(-1)}>◄</Botao>
            <Botao onClick={() => setRef({ ano, mes: mesAtual })}>Hoje</Botao>
            <Botao onClick={() => mudar(1)}>►</Botao>
          </div>
        }
      >
        <div className="grid grid-cols-7 gap-1.5">
          {DIAS_SEMANA.map((d) => (
            <div key={d} className="text-center text-[10px] font-extrabold uppercase text-slate-500">{d}</div>
          ))}
          {celulas.map((d, i) => {
            if (d === null) return <div key={`v${i}`} />
            const data = chave(d)
            const eventos = [
              ...s.calendario.filter((e) => e.data === data),
              ...expedicao.filter((e) => e.data === data).map((e, k) => ({ id: `exp${data}${k}`, data, titulo: e.titulo, tipo: 'expedicao' as const })),
            ]
            const hoje = data === s.data
            return (
              <div key={data} className={`min-h-[70px] p-1.5 rounded-lg border ${hoje ? 'bg-emerald-500/15 border-emerald-400' : 'bg-slate-900/80 border-slate-800'}`}>
                <div className={`text-[11px] font-black ${hoje ? 'text-emerald-300' : 'text-slate-400'}`}>{d}</div>
                {eventos.map((e) => (
                  <div key={e.id} className={`text-[9px] font-bold leading-tight truncate ${COR_EVENTO[e.tipo]}`} title={e.titulo}>
                    {e.titulo}
                  </div>
                ))}
              </div>
            )
          })}
        </div>
        <div className="flex gap-4 mt-3 text-[10px] font-bold">
          <span className={COR_EVENTO.oficial}>● Oficial WCS</span>
          <span className={COR_EVENTO.ginasio}>● Ginásio</span>
          <span className={COR_EVENTO.obra}>● Obras</span>
          <span className={COR_EVENTO.expedicao}>● Expedições</span>
          <span className={COR_EVENTO.liga}>● Liga (insígnias)</span>
        </div>
      </Painel>
    </>
  )
}
