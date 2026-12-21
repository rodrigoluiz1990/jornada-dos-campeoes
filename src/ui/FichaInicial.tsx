import { artworkUrl, especie } from '../data/especies'
import { efetividade, TIPOS } from '../data/tipos'
import { calcularStats } from '../game/pokemon'
import { Botao, Modal, TipoTag } from './componentes'
import { CadeiaEvolutiva } from './evolucao'
import { GolpesPorNivel } from './golpes'
import { TabelaStats } from './stats'

const NIVEL_INICIAL = 5

/**
 * Ficha de uma espécie num nível: a do Pokémon inicial (com o botão de escolher) e a dos Pokémon de outros treinadores
 * (sem `aoEscolher`, só consulta).
 */
export default function FichaInicial({ dex, nivel = NIVEL_INICIAL, escolhido = false, aoEscolher, aoFechar }: {
  dex: number
  nivel?: number
  escolhido?: boolean
  aoEscolher?: () => void
  aoFechar: () => void
}) {
  const e = especie(dex)
  const noNivel = calcularStats(dex, nivel)
  const fraquezas = TIPOS.filter((t) => efetividade(t, e.tipos) > 1)
  const resistencias = TIPOS.filter((t) => efetividade(t, e.tipos) < 1)

  // Como a tela do Pokémon HOME: a imagem em cima; embaixo, stats (com fraquezas e resistências) à esquerda e golpes à direita.
  return (
    <Modal titulo={`#${String(dex).padStart(3, '0')} ${e.nome}`} aoFechar={aoFechar} largura="max-w-4xl">
      <div className="flex flex-col items-center gap-2">
        <div className="w-full h-52 rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center">
          <img src={artworkUrl(dex)} alt={e.nome} className="h-[88%] object-contain" />
        </div>
        <div className="flex items-center gap-2">
          {e.tipos.map((t) => <TipoTag key={t} tipo={t} />)}
          <span className="text-xs font-bold text-slate-400">Level {nivel}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-4">
        <div className="space-y-4">
          <section>
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">Stats</h4>
            <TabelaStats base={e.base} noNivel={noNivel} nivel={nivel} semCabecalho />
          </section>

          <section>
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">Evolução</h4>
            <CadeiaEvolutiva dex={dex} />
          </section>

          <section className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-rose-400 mb-1.5">Fraqueza</h4>
              <div className="flex flex-wrap gap-1">{fraquezas.map((t) => <TipoTag key={t} tipo={t} />)}</div>
            </div>
            <div>
              <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 mb-1.5">Resistência</h4>
              <div className="flex flex-wrap gap-1">{resistencias.map((t) => <TipoTag key={t} tipo={t} />)}</div>
            </div>
          </section>
        </div>

        <section className="min-w-0">
          <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">Golpes por nível</h4>
          <div className="max-h-72 overflow-y-auto pr-1">
            <GolpesPorNivel dex={dex} />
          </div>
        </section>
      </div>

      {aoEscolher && (
        <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-slate-800">
          <Botao variante="sucesso" className="px-6" onClick={aoEscolher}>
            {escolhido ? `✓ ${e.nome} selecionado` : `Escolher ${e.nome}`}
          </Botao>
          <Botao onClick={aoFechar}>Voltar</Botao>
        </div>
      )}
    </Modal>
  )
}
