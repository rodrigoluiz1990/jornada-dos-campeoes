import type { PartidaRodada } from '../game/modelo'
import { useUi } from '../store/ui'
import { Avatar, Painel, Sprite } from './componentes'

/** Resultado no lugar do placar quando a batalha termina. O placar é de nocautes: quantos Pokémon cada lado derrubou.
 * `vencedor`: o nome de quem venceu, nas partidas a que o jogador só assiste. */
export function PlacarFinal({ venceu, vencedor, pontosA, pontosB, destaque }: { venceu: boolean; vencedor?: string; pontosA: number; pontosB: number; destaque?: string }) {
  return (
    <div className={`h-[60px] w-full rounded-xl border-2 flex flex-col items-center justify-center leading-tight ${venceu || vencedor ? 'border-emerald-500 bg-emerald-500/15' : 'border-rose-500 bg-rose-500/15'}`}>
      <div className={`max-w-full px-1 text-sm font-black uppercase truncate ${venceu || vencedor ? 'text-emerald-400' : 'text-rose-400'}`}>{vencedor ?? (venceu ? 'Vitória' : 'Derrota')}</div>
      <div className="text-xs font-black text-forte">
        {pontosA} × {pontosB}
      </div>
      {destaque && <div className="text-[10px] font-bold text-slate-300">{destaque}</div>}
    </div>
  )
}

// ---------- Outras partidas da rodada ----------

/** Pokébolas da equipe; o primeiro Pokémon fica mais perto do centro (`espelhado` no lado esquerdo). */
function Pokebolas({ equipe, kos, espelhado, n }: { equipe: number[]; kos: Set<number>; espelhado: boolean; n: number }) {
  return (
    <div className={`flex gap-1 ${espelhado ? 'flex-row-reverse' : ''}`}>
      {Array.from({ length: n }, (_, i) =>
        i < equipe.length ? (
          <span
            key={i}
            className={`w-8 h-8 rounded-full border-2 border-slate-600 border-t-rose-500 bg-slate-900 flex items-center justify-center overflow-hidden ${kos.has(i) ? 'opacity-35 grayscale' : ''}`}
          >
            <Sprite dex={equipe[i]} tamanho={28} />
          </span>
        ) : (
          // Vaga vazia: guarda o lugar dos 6, para os treinadores ficarem na mesma coluna em todas as partidas.
          <span key={i} className="w-8 h-8 rounded-full border-2 border-dashed border-slate-700/70" />
        ),
      )}
    </div>
  )
}

function Treinador({ nome, avatar, rank, rankDepois, venceu, fim, espelhado, aoAbrir }: {
  nome: string
  avatar: string
  rank: number
  rankDepois: number
  venceu: boolean
  fim: boolean
  espelhado: boolean
  aoAbrir: () => void
}) {
  const mudou = rankDepois - rank
  return (
    <button type="button" onClick={aoAbrir} className={`min-w-0 flex items-center gap-2 hover:opacity-80 ${espelhado ? '' : 'flex-row-reverse text-right'}`}>
      <Avatar src={avatar} tamanho={36} />
      <div className="min-w-0">
        <div className={`text-sm truncate ${fim && venceu ? 'font-black text-emerald-400' : 'font-bold text-forte'}`}>{nome}</div>
        <div className="text-[10px] text-slate-400">
          #{rank}
          {fim && mudou !== 0 && <span className={mudou < 0 ? 'text-emerald-400' : 'text-rose-400'}> {mudou < 0 ? `▲${-mudou}` : `▼${mudou}`}</span>}
        </div>
      </div>
    </button>
  )
}

/** Partidas da rodada com ranks próximos, que avançam junto com a partida do jogador (`progresso` de 0 a 1). */
export function OutrasPartidas({ partidas, progresso, rodada, titulo }: { partidas: PartidaRodada[]; progresso: number; rodada?: number; titulo?: string }) {
  const abrirFicha = useUi((u) => u.abrirFicha)

  return (
    <Painel titulo={titulo ?? (rodada ? `Rodada ${rodada}` : 'Rodada')} className="mt-4">
      <div className="divide-y divide-slate-800/70">
        {partidas.map((p, k) => {
          const vistos = p.kos.filter((x) => x.t <= progresso)
          const kosA = new Set(vistos.filter((x) => x.lado === 'a').map((x) => x.i))
          const kosB = new Set(vistos.filter((x) => x.lado === 'b').map((x) => x.i))
          const fim = progresso >= 1
          return (
            <div key={k} className="grid grid-cols-[1fr_auto_1fr] md:grid-cols-[1fr_auto_auto_auto_1fr] items-center gap-2 sm:gap-3 py-2">
              <div className="flex justify-end min-w-0">
                <Treinador {...p.a} rankDepois={p.rankDepois.a} venceu={p.vencedor === 'a'} fim={fim} espelhado={false} aoAbrir={() => abrirFicha(p.a.id)} />
              </div>
              {/* No celular ficam só os treinadores e o placar. */}
              <div className="max-md:hidden">
                <Pokebolas equipe={p.a.equipe} kos={kosA} espelhado n={6} />
              </div>
              <div className="w-16 text-center">
                {fim && <div className="text-[9px] font-black text-slate-500 uppercase">Fim</div>}
                <div className="font-black text-forte">
                  {kosB.size} × {kosA.size}
                </div>
              </div>
              <div className="max-md:hidden">
                <Pokebolas equipe={p.b.equipe} kos={kosB} espelhado={false} n={6} />
              </div>
              <div className="flex justify-start min-w-0">
                <Treinador {...p.b} rankDepois={p.rankDepois.b} venceu={p.vencedor === 'b'} fim={fim} espelhado aoAbrir={() => abrirFicha(p.b.id)} />
              </div>
            </div>
          )
        })}
      </div>
    </Painel>
  )
}
