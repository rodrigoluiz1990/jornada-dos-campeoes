import { useState, type ComponentType } from 'react'
import { especie } from '../data/especies'
import { titulares } from '../game/acoes'
import { divisaoDoRank } from '../game/divisao'
import { formatarDinheiro } from '../game/util'
import { useEstado } from '../store/jogo'
import Carreira from '../telas/Carreira'
import HallDaFama from '../telas/HallDaFama'
import Insignias from '../telas/Insignias'
import Trofeus from '../telas/Trofeus'
import { Avatar, DivisaoTag, Estatistica, Modal, Sprite, TipoTag } from './componentes'

interface Atalho {
  rotulo: string
  icone: string
  descricao: string
  tela: ComponentType
}

/** Telas do perfil: abrem em modal por cima desta ficha. */
const ATALHOS: Atalho[] = [
  { rotulo: 'Insígnias', icone: '🎖️', descricao: 'Estojo de insígnias por região', tela: Insignias },
  { rotulo: 'Hall da Fama', icone: '🖼️', descricao: 'Troféus de liga e equipes campeãs', tela: HallDaFama },
  { rotulo: 'Carreira', icone: '📈', descricao: 'Histórico, títulos e estatísticas', tela: Carreira },
  { rotulo: 'Troféus', icone: '🥇', descricao: 'Conquistas da sua jornada', tela: Trofeus },
]

/** Modal com as informações do próprio treinador, no mesmo formato da ficha dos rivais. */
export default function FichaJogador({ aoFechar }: { aoFechar: () => void }) {
  const s = useEstado()
  const [aberto, setAberto] = useState<Atalho | null>(null)
  const j = s.jogador
  const vitorias = s.historicoOficial.filter((h) => h.venceu).length
  const derrotas = s.historicoOficial.length - vitorias
  const ligas = new Set(s.hallDaFama.map((h) => h.regiao)).size
  const equipe = titulares(s)

  return (
    <>
      <Modal titulo="Treinador" aoFechar={aoFechar}>
        <div className="flex flex-wrap items-center gap-4 mb-4">
          <Avatar src={j.avatar} tamanho={96} />
          <div className="space-y-1">
            <div className="text-lg font-black text-forte">{j.nome}</div>
            <div className="text-sm text-slate-300">
              {j.idade} anos • {j.cidadeNatal}
            </div>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              {j.regiao} <DivisaoTag rank={j.rank} />
            </div>
          </div>
          <div className="sm:ml-auto grid grid-cols-2 gap-x-1 gap-y-0.5">
            {ATALHOS.map((a) => (
              <button
                key={a.rotulo}
                type="button"
                onClick={() => setAberto(a)}
                title={a.descricao}
                className="cursor-pointer flex items-center gap-1.5 px-2 py-1 rounded-lg text-xs font-extrabold text-slate-300 hover:text-forte hover:bg-slate-800 transition"
              >
                <span className="text-base">{a.icone}</span>
                {a.rotulo}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-2">
          <Estatistica rotulo="Rank" valor={`#${j.rank}`} cor="text-sky-400" />
          <Estatistica rotulo="Pontos" valor={j.pontos} cor="text-emerald-400" />
          <Estatistica rotulo="Dinheiro" valor={formatarDinheiro(j.dinheiro)} cor="text-emerald-400" />
        </div>
        <div className="grid grid-cols-3 gap-2 mb-4">
          <Estatistica rotulo="Oficiais" valor={s.historicoOficial.length ? `${vitorias}V / ${derrotas}D` : '—'} />
          <Estatistica rotulo="Insígnias" valor={s.insignias.length} cor="text-amber-300" />
          <Estatistica rotulo="Ligas" valor={ligas} cor="text-amber-300" />
        </div>

        <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">Equipe titular ({divisaoDoRank(j.rank).nome})</h4>
        {equipe.length === 0 ? (
          <p className="text-xs text-slate-500">Nenhum titular. Tire Pokémon do treino na tela Pokémons.</p>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {equipe.map((p, i) => {
              const e = especie(p.dex)
              return (
                <div key={p.uid} className="flex items-center gap-2 p-2 rounded-xl bg-slate-900 border border-slate-800">
                  <Sprite dex={p.dex} tamanho={48} />
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-forte">
                      {p.nome} <span className="text-amber-300 text-xs">Nv. {p.nivel}</span>
                      {i === 0 && <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 text-[9px] font-black uppercase">Parceiro</span>}
                    </div>
                    <div className="flex gap-1 mt-0.5">{e.tipos.map((t) => <TipoTag key={t} tipo={t} />)}</div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </Modal>

      {/* Fora do primeiro modal: o desfoque do fundo dele prenderia um modal fixo aninhado. */}
      {aberto && (
        <Modal titulo={`${aberto.icone} ${aberto.rotulo}`} aoFechar={() => setAberto(null)} largura="max-w-5xl">
          <aberto.tela />
        </Modal>
      )}
    </>
  )
}
