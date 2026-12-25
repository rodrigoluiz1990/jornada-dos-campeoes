import type { Batalha } from '../game/modelo'
import CartaoPokemon from './CartaoPokemon'
import { useGradeCartoes } from './useGradeCartoes'
import { Avatar, Painel } from './componentes'
import { useIdTreinador } from './idTreinador'
import { pokemonNoPasso } from './pokemonNoPasso'

/**
 * Equipe de um treinador na partida em andamento, no cartão da pré-partida: HP, nível e EXP de cada Pokémon na linha atual
 * da narração (a EXP entra logo depois de cada nocaute). O que está em campo fica destacado; o adversário só aparece quando entra.
 */
export default function EquipePartida({ batalha, passo, lado, className }: { batalha: Batalha; passo: number; lado: 'a' | 'b'; className?: string }) {
  const idTreinador = useIdTreinador()
  const grade = useGradeCartoes('partida')
  const linha = batalha.linhas[passo]
  // Numa partida assistida, os dois lados são de adversários.
  const adversario = lado === 'b' || !!batalha.assistida
  const revelados = new Set(batalha.linhas.slice(0, passo + 1).map((l) => l[lado].ativo))
  const info = batalha[lado]
  return (
    <Painel
      className={className}
      titulo={
        <span className="flex items-center gap-2 min-w-0">
          <Avatar src={info.avatar} tamanho={30} treinador={idTreinador(info.nome)} />
          <span className="truncate">{info.nome}</span>
        </span>
      }
    >
      <div className={grade}>
        {info.equipe.map((p, i) => {
          const emCampo = linha[lado].ativo === i && linha[lado].hp[i] > 0
          return (
            <div
              key={i}
              className={`cartao-partida min-h-[72px] flex items-center p-1.5 pr-2 rounded-2xl border transition ${
                emCampo ? 'cartao-campo bg-amber-500/10 border-amber-400/60 shadow-[0_0_12px_-4px_rgba(251,191,36,0.7)]' : 'bg-slate-900/60 border-slate-800'
              }`}
            >
              {adversario && !revelados.has(i) ? (
                <div className="flex items-center gap-2.5 text-sm font-extrabold text-slate-500">
                  <span className="w-14 h-14 rounded-full grid place-items-center bg-slate-800 border-2 border-slate-700 text-xl">?</span>
                  Ainda não entrou
                </div>
              ) : (
                <div className="flex-1 min-w-0">
                  <CartaoPokemon p={pokemonNoPasso(p, linha[lado], i, passo)} semExp={adversario} />
                </div>
              )}
            </div>
          )
        })}
      </div>
    </Painel>
  )
}
