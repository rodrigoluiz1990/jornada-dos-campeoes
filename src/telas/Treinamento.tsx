import { especie } from '../data/especies'
import { generoDe } from '../data/generos'
import { SimboloSexo } from '../ui/CartaoPokemon'
import { CHANCE_OVO_DIA, CIDADES_PARA_CHOCAR, colocarEmTreino, especieDoOvo, retirarDoTreino } from '../game/acoes'
import { ginasioAtivo, semanasRestantesTreino, vagasTreino, xpDiarioTreino } from '../game/ginasio'
import type { Pokemon } from '../game/modelo'
import { xpParaProximoNivel } from '../game/pokemon'
import { formatarData } from '../game/util'
import { useEstado } from '../store/jogo'
import { Botao, Estatistica, Painel, Sprite, TituloTela, Vazio } from '../ui/componentes'
import { useAcao } from '../ui/useAcao'

/** ♂ / ♀ ao lado do nome (nada para os sem gênero). */
export function SimboloGenero({ p, className = 'inline-block align-[-3px]' }: { p: Pokemon; className?: string }) {
  const g = generoDe(p)
  if (!g) return null
  return <SimboloSexo genero={g} className={className} />
}

export default function Treinamento() {
  const s = useEstado()
  const acao = useAcao()
  const g = s.ginasio
  const vagas = vagasTreino(g)
  const treinando = s.equipe.filter((p) => p.treino)
  const disponiveis = s.equipe.filter((p) => !p.treino)
  const cheio = treinando.length >= vagas
  const ovo = treinando.length === 2 ? especieDoOvo(treinando[0], treinando[1]) : null
  const ovos = s.ovos ?? []
  const comCentro = ginasioAtivo(g) && g.instalacoes.treino > 0

  return (
    <>
      <TituloTela titulo="Treinamento" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Estatistica rotulo="Vagas" valor={`${treinando.length}/${vagas}`} />
        <Estatistica rotulo="Centro do ginásio" valor={comCentro ? `Nível ${g.instalacoes.treino}` : 'Sem Centro'} cor={comCentro ? 'text-sky-400' : 'text-slate-400'} />
        <Estatistica
          rotulo="Chance de ovo"
          valor={ovo !== null ? `${Math.round(CHANCE_OVO_DIA * 100)}% por dia` : treinando.length === 2 ? 'Casal incompatível' : '—'}
          cor={ovo !== null ? 'text-amber-300' : 'text-slate-400'}
        />
        <Estatistica rotulo="Ovos" valor={ovos.length} cor="text-amber-300" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="space-y-4">
          <Painel titulo="🏋️ No treino">
            <div className="space-y-2">
              {Array.from({ length: vagas }, (_, i) => {
                const p = treinando[i]
                if (!p) {
                  return (
                    <div key={`vaga${i}`} className="p-3 rounded-xl border border-dashed border-slate-700 text-xs text-slate-500 text-center">
                      Vaga livre
                    </div>
                  )
                }
                const xpProx = xpParaProximoNivel(p.nivel)
                return (
                  <div key={p.uid} className="cartao-simples p-3 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
                    <Sprite dex={p.dex} shiny={p.shiny} adorno={p.adorno} tamanho={48} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-extrabold text-forte">
                        {p.nome} <SimboloGenero p={p} /> <span className="text-amber-300 text-xs">Lv. {p.nivel} → {p.nivel + 1}</span>
                      </div>
                      <div className="h-2 rounded bg-slate-800 overflow-hidden mt-1">
                        <div className="h-full bg-sky-500 transition-all" style={{ width: `${Math.round((p.xp / xpProx) * 100)}%` }} />
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        {p.xp}/{xpProx} XP • +{xpDiarioTreino(g, p)} XP/dia • próximo nível em ~{semanasRestantesTreino(g, p)} semana(s)
                      </div>
                    </div>
                    <Botao onClick={() => acao((e) => retirarDoTreino(e, p.uid))}>Retirar</Botao>
                  </div>
                )
              })}
            </div>
            {treinando.length === 2 && (
              <p className={`text-[11px] mt-3 font-bold ${ovo !== null ? 'text-amber-300' : 'text-slate-500'}`}>
                {ovo !== null
                  ? `🥚 Casal compatível: ${Math.round(CHANCE_OVO_DIA * 100)}% de chance por dia de um ovo de ${especie(ovo).nome}.`
                  : 'Sem ovos: precisa ser a mesma espécie com gêneros diferentes, ou um Ditto com outro Pokémon.'}
              </p>
            )}
          </Painel>

          <Painel titulo={`🥚 Ovos (${ovos.length})`}>
            {ovos.length === 0 ? (
              <Vazio>Nenhum ovo. Um casal no treino pode deixar um.</Vazio>
            ) : (
              <div className="space-y-2">
                {ovos.map((o) => (
                  <div key={o.id} className="cartao-simples p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
                    <span className="text-3xl leading-none">🥚</span>
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-extrabold text-forte">Ovo</div>
                      <div className="h-2 rounded bg-slate-800 overflow-hidden mt-1">
                        <div className="h-full bg-amber-400" style={{ width: `${((CIDADES_PARA_CHOCAR - o.cidades) / CIDADES_PARA_CHOCAR) * 100}%` }} />
                      </div>
                      <div className="text-[11px] text-slate-400 mt-1">
                        Desde {formatarData(o.data)} • choca depois de mais {o.cidades} cidade(s) visitada(s) nas expedições
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </Painel>
        </div>

        <Painel titulo="Colocar no treino">
          {disponiveis.length === 0 ? (
            <Vazio>Nenhum Pokémon disponível.</Vazio>
          ) : (
            <div className="space-y-2">
              {disponiveis.map((p) => {
                const comOutro = treinando.length === 1 ? especieDoOvo(treinando[0], p) : null
                return (
                  <div key={p.uid} className="cartao-simples p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
                    <Sprite dex={p.dex} shiny={p.shiny} adorno={p.adorno} tamanho={40} />
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-extrabold text-forte">
                        {p.nome} <SimboloGenero p={p} /> <span className="text-amber-300 text-xs">Lv. {p.nivel}</span>
                      </div>
                      <div className="text-[11px] text-slate-400">
                        +{xpDiarioTreino(g, p)} XP/dia
                        {comOutro !== null && <span className="text-amber-300 font-bold"> • 🥚 forma casal com {treinando[0].nome}</span>}
                      </div>
                    </div>
                    <Botao variante="sucesso" disabled={cheio || disponiveis.length <= 1} onClick={() => acao((e) => colocarEmTreino(e, p.uid))}>
                      Treinar
                    </Botao>
                  </div>
                )
              })}
            </div>
          )}
        </Painel>
      </div>
    </>
  )
}
