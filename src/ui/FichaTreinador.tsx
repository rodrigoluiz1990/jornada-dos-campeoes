import { especie } from '../data/especies'
import { divisaoDoRank } from '../game/divisao'
import type { Rival } from '../game/modelo'
import { formatarData } from '../game/util'
import { useEstado } from '../store/jogo'
import { Avatar, DivisaoTag, Estatistica, Modal, Sprite, TipoTag } from './componentes'

/** Modal com as informações de um treinador do ranking. */
export default function FichaTreinador({ rival, aoFechar }: { rival: Rival; aoFechar: () => void }) {
  const s = useEstado()
  const confrontos = s.historicoOficial.filter((h) => h.rivalId === rival.id)
  const vitorias = confrontos.filter((h) => h.venceu).length

  return (
    <Modal titulo={rival.nome} aoFechar={aoFechar}>
      <div className="flex flex-wrap items-center gap-4 mb-4">
        <Avatar src={rival.avatar} tamanho={96} />
        <div className="space-y-1">
          <div className="text-lg font-black text-forte">{rival.nome}</div>
          <div className="text-sm text-slate-300">{rival.titulo}</div>
          <div className="flex items-center gap-2 text-xs text-slate-400">
            {rival.regiao} <DivisaoTag rank={rival.rank} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-4">
        <Estatistica rotulo="Rank" valor={`#${rival.rank}`} cor="text-sky-400" />
        <Estatistica rotulo="Pontos" valor={rival.pontos} cor="text-emerald-400" />
        <Estatistica rotulo="Contra você" valor={confrontos.length ? `${vitorias}V / ${confrontos.length - vitorias}D` : '—'} />
      </div>

      <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">Equipe ({divisaoDoRank(rival.rank).nome})</h4>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mb-4">
        {rival.equipe.map((p, i) => {
          const e = especie(p.dex)
          return (
            <div key={i} className="flex items-center gap-2 p-2 rounded-xl bg-slate-900 border border-slate-800">
              <Sprite dex={p.dex} tamanho={48} />
              <div className="min-w-0">
                <div className="text-sm font-extrabold text-forte">
                  {e.nome} <span className="text-amber-300 text-xs">Nv. {p.nivel}</span>
                  {i === 0 && <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-black uppercase">Parceiro</span>}
                </div>
                <div className="flex gap-1 mt-0.5">{e.tipos.map((t) => <TipoTag key={t} tipo={t} />)}</div>
              </div>
            </div>
          )
        })}
      </div>

      {confrontos.length > 0 && (
        <>
          <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">Histórico de confrontos</h4>
          <ul className="text-xs space-y-1">
            {[...confrontos].reverse().map((h, i) => (
              <li key={i} className="flex justify-between">
                <span className="text-slate-400">{formatarData(h.data)}</span>
                <span className={h.venceu ? 'text-emerald-400 font-bold' : 'text-rose-400 font-bold'}>
                  {h.venceu ? 'Você venceu' : h.wo ? 'Derrota por W.O.' : 'Você perdeu'}
                </span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Modal>
  )
}
