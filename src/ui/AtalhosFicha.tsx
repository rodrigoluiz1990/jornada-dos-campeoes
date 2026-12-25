import { useState } from 'react'
import Carreira from '../telas/Carreira'
import Conquistas from '../telas/Conquistas'
import HallDaFama from '../telas/HallDaFama'
import Insignias from '../telas/Insignias'
import { Modal } from './componentes'
import { type Atalho, SeletorRegioes } from './SeletorRegioes'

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
