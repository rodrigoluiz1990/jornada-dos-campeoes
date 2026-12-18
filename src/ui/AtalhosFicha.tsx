import { useState, type ComponentType } from 'react'
import { LIGAS } from '../data/ligas'
import { eliteLiberada } from '../game/liga'
import Carreira from '../telas/Carreira'
import Conquistas from '../telas/Conquistas'
import HallDaFama from '../telas/HallDaFama'
import Insignias, { regiaoInicialInsignias } from '../telas/Insignias'
import { Modal } from './componentes'
import { useEstadoFicha } from './estadoFicha'
import { IconePokedex } from './IconePokedex'

interface Atalho {
  rotulo: string
  icone: string
  descricao: string
  tela: ComponentType<{ regiao?: string; aoFechar?: () => void; aoMudarRegiao?: (regiao: string) => void }>
  /** Largura do modal da tela. */
  largura: string
  /** A tela é a própria janela: sem painel nem cabeçalho, com o fechar desenhado por ela. */
  semFundo?: boolean
  /** O ícone abre a fileira de regiões, e a tela mostra só a região escolhida. */
  porRegiao?: boolean
}

/** Telas do perfil: abrem em modal por cima da ficha (a sua ou a de um rival). */
const ATALHOS: Atalho[] = [
  { rotulo: 'Insígnias', icone: '🎖️', descricao: 'Estojo de insígnias por região', tela: Insignias, largura: 'max-w-2xl', semFundo: true, porRegiao: true },
  { rotulo: 'Hall da Fama', icone: '🖼️', descricao: 'Troféus de liga e equipes campeãs', tela: HallDaFama, largura: 'max-w-4xl', porRegiao: true },
  { rotulo: 'Carreira', icone: '📈', descricao: 'Histórico, títulos e estatísticas', tela: Carreira, largura: 'max-w-4xl' },
  { rotulo: 'Conquistas', icone: '🥇', descricao: 'Metas da jornada', tela: Conquistas, largura: 'max-w-4xl' },
]

/**
 * Os ícones de Insígnias, Hall da Fama, Carreira e Conquistas da ficha e o modal de cada um. As telas leem o estado
 * da ficha (useEstadoFicha): quem usa precisa estar dentro do EstadoFichaProvider do treinador mostrado.
 * `botoes` vai em cima do hexágono, `modal` fora do modal da ficha; `abrirCarreira` abre a Carreira direto.
 */
export function useAtalhosFicha() {
  const [aberto, setAberto] = useState<{ atalho: Atalho; regiao?: string } | null>(null)
  /** Atalho com a fileira de regiões aberta embaixo do ícone. */
  const [regioes, setRegioes] = useState<Atalho | null>(null)

  const botoes = (
    <div className="relative z-10 flex gap-2">
      {ATALHOS.map((a) => {
        const ativo = regioes === a
        return (
          <button
            key={a.rotulo}
            type="button"
            onClick={() => (a.porRegiao ? setRegioes(ativo ? null : a) : setAberto({ atalho: a }))}
            title={`${a.rotulo}: ${a.descricao}`}
            aria-label={a.rotulo}
            aria-expanded={a.porRegiao ? ativo : undefined}
            className={`cursor-pointer w-10 h-10 grid place-items-center rounded-xl text-lg border transition ${
              ativo ? 'bg-white/30 border-white/40' : 'bg-white/10 border-white/15 hover:bg-white/25'
            }`}
          >
            {a.icone}
          </button>
        )
      })}
      {regioes && (
        <SeletorRegioes
          atalho={regioes}
          aoEscolher={(regiao) => {
            setAberto({ atalho: regioes, regiao })
            setRegioes(null)
          }}
          aoFechar={() => setRegioes(null)}
        />
      )}
    </div>
  )

  // Fora do modal da ficha: o desfoque do fundo dele prenderia um modal fixo aninhado.
  const modal = aberto && (
    <Modal
      titulo={`${aberto.atalho.icone} ${aberto.atalho.rotulo}${aberto.regiao ? ` de ${aberto.regiao}` : ''}`}
      aoFechar={() => setAberto(null)}
      largura={aberto.atalho.largura}
      semFundo={aberto.atalho.semFundo}
    >
      <aberto.atalho.tela regiao={aberto.regiao} aoFechar={() => setAberto(null)} aoMudarRegiao={(regiao) => setAberto({ ...aberto, regiao })} />
    </Modal>
  )

  return { botoes, modal, abrirCarreira: () => setAberto({ atalho: ATALHOS[2] }) }
}

/**
 * Uma Pokédex por região com liga, lado a lado embaixo do ícone (Insígnias ou Hall da Fama); cada uma abre a tela
 * daquela região. Insígnias: borda dourada no estojo completo. Hall da Fama: dourada na liga vencida, verde na liberada.
 */
function SeletorRegioes({ atalho, aoEscolher, aoFechar }: { atalho: Atalho; aoEscolher: (regiao: string) => void; aoFechar: () => void }) {
  const s = useEstadoFicha()
  const atual = regiaoInicialInsignias(s)
  const hall = atalho.tela === HallDaFama
  return (
    <>
      {/* Clique fora fecha a lista. */}
      <div className="fixed inset-0" onClick={aoFechar} />
      <div className="absolute left-1/2 top-full mt-2 -translate-x-1/2 flex gap-2">
        {LIGAS.map((l) => {
          const campea = s.hallDaFama.some((h) => h.regiao === l.regiao)
          const completo = eliteLiberada(s, l)
          const ouro = 'border-amber-300/70 bg-amber-400/15'
          const borda = hall ? (campea ? ouro : completo ? 'border-emerald-300/60 bg-emerald-400/10' : null) : completo ? ouro : null
          return (
            <button
              key={l.regiao}
              type="button"
              onClick={() => aoEscolher(l.regiao)}
              title={`${atalho.rotulo} de ${l.regiao}`}
              aria-label={l.regiao}
              className={`relative cursor-pointer w-10 h-10 grid place-items-center rounded-xl border backdrop-blur-sm transition hover:bg-white/25 ${
                borda ?? (l.regiao === atual ? 'border-white/40 bg-white/20' : 'border-white/15 bg-white/10')
              }`}
            >
              <IconePokedex regiao={l.regiao} tamanho={22} />
              {campea && <span className="absolute -top-1.5 -right-1.5 text-[11px] leading-none">🏆</span>}
            </button>
          )
        })}
      </div>
    </>
  )
}
