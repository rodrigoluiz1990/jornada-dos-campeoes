import type { ComponentType } from 'react'
import { LIGAS } from '../data/ligas'
import { eliteLiberada } from '../game/liga'
import HallDaFama from '../telas/HallDaFama'
import { regiaoInicialInsignias } from './regiaoInsignias'
import { useEstadoFicha } from './estadoFicha'
import { IconePokedex } from './IconePokedex'

export interface Atalho {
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

/**
 * Uma Pokédex por região com liga, lado a lado embaixo do ícone (Insígnias ou Hall da Fama); cada uma abre a tela
 * daquela região. Insígnias: borda dourada no estojo completo. Hall da Fama: dourada na liga vencida, verde na liberada.
 */
export function SeletorRegioes({ atalho, aoEscolher, aoFechar }: { atalho: Atalho; aoEscolher: (regiao: string) => void; aoFechar: () => void }) {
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
