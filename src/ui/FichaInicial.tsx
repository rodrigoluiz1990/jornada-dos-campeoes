import { artworkUrl, especie } from '../data/especies'
import { efetividade, TIPOS } from '../data/tipos'
import { calcularStats, criarPokemon } from '../game/pokemon'
import { Botao, Modal, TipoTag } from './componentes'
import { GolpesPorNivel } from './golpes'
import { TabelaStats } from './stats'

const NIVEL_INICIAL = 5

export default function FichaInicial({ dex, escolhido, aoEscolher, aoFechar }: { dex: number; escolhido: boolean; aoEscolher: () => void; aoFechar: () => void }) {
  const e = especie(dex)
  const noNivel = calcularStats(dex, NIVEL_INICIAL)
  const iniciais = criarPokemon(dex, NIVEL_INICIAL).golpes
  const fraquezas = TIPOS.filter((t) => efetividade(t, e.tipos) > 1)
  const resistencias = TIPOS.filter((t) => efetividade(t, e.tipos) < 1)

  return (
    <Modal titulo={`#${String(dex).padStart(3, '0')} ${e.nome}`} aoFechar={aoFechar} largura="max-w-3xl">
      <div className="grid grid-cols-1 sm:grid-cols-5 gap-5">
        <div className="sm:col-span-2 flex flex-col items-center gap-3">
          <div className="w-full aspect-square rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center">
            <img src={artworkUrl(dex)} alt={e.nome} className="w-4/5 h-4/5 object-contain" />
          </div>
          <div className="flex gap-1.5">{e.tipos.map((t) => <TipoTag key={t} tipo={t} />)}</div>
          <div className="text-xs text-slate-400">Começa no nível {NIVEL_INICIAL}</div>
        </div>

        <div className="sm:col-span-3 space-y-4">
          <section>
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">Stats</h4>
            <TabelaStats base={e.base} noNivel={noNivel} nivel={NIVEL_INICIAL} />
          </section>

          <section>
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">Golpes por nível</h4>
            <div className="max-h-64 overflow-y-auto pr-1">
              <GolpesPorNivel
                dex={dex}
                situacao={(id, nivel) =>
                  iniciais.includes(id) ? (
                    <span className="font-bold text-emerald-400">Inicial</span>
                  ) : nivel <= NIVEL_INICIAL ? (
                    <span className="text-sky-400">Aprendido</span>
                  ) : (
                    <span className="text-slate-500">Nv. {nivel}</span>
                  )
                }
              />
            </div>
          </section>

          <section className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-rose-400 mb-1.5">Fraco contra</h4>
              <div className="flex flex-wrap gap-1">{fraquezas.map((t) => <TipoTag key={t} tipo={t} />)}</div>
            </div>
            <div>
              <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-400 mb-1.5">Resiste a</h4>
              <div className="flex flex-wrap gap-1">{resistencias.map((t) => <TipoTag key={t} tipo={t} />)}</div>
            </div>
          </section>
        </div>
      </div>

      <div className="flex justify-end gap-2 mt-5 pt-4 border-t border-slate-800">
        <Botao onClick={aoFechar}>Voltar</Botao>
        <Botao variante="sucesso" className="px-6" onClick={aoEscolher}>
          {escolhido ? `✓ ${e.nome} selecionado` : `Escolher ${e.nome}`}
        </Botao>
      </div>
    </Modal>
  )
}
