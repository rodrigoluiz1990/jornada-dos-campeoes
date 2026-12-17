import { useMemo, useState } from 'react'
import { spriteHdUrl } from '../data/especies'
import type { Batalha, LadoBatalha, PartidaRodada } from '../game/modelo'
import { useEstado } from '../store/jogo'
import { Avatar, Painel, Sprite } from './componentes'
import FichaTreinador from './FichaTreinador'

const MAX_EQUIPE = 6
export const COR_A = '#10b981'
export const COR_B = '#f43f5e'

// ---------- Destaque da partida do jogador (estilo do placar do anime) ----------

export type EstadoMoldura = 'vazio' | 'oculto' | 'normal' | 'ativo' | 'ko'

/** Placar redondo: o número de Pokémon de pé de cada lado, com um anel de 6 fatias por lado que apagam a cada nocaute. */
export function Placar({ vivosA, totalA, vivosB, totalB }: { vivosA: number; totalA: number; vivosB: number; totalB: number }) {
  const raio = 70
  const centro = 74
  const fatia = (inicio: number, fim: number) => {
    const ponto = (ang: number, r: number) => [centro + r * Math.cos((ang * Math.PI) / 180), centro + r * Math.sin((ang * Math.PI) / 180)]
    const [x1, y1] = ponto(inicio, raio)
    const [x2, y2] = ponto(fim, raio)
    const [x3, y3] = ponto(fim, raio - 18)
    const [x4, y4] = ponto(inicio, raio - 18)
    return `M${x1},${y1} A${raio},${raio} 0 0 1 ${x2},${y2} L${x3},${y3} A${raio - 18},${raio - 18} 0 0 0 ${x4},${y4} Z`
  }
  // Lado A ocupa a metade esquerda (de baixo para cima), lado B a direita (de cima para baixo).
  const fatias = Array.from({ length: MAX_EQUIPE * 2 }, (_, k) => {
    const ladoA = k < MAX_EQUIPE
    const i = ladoA ? k : k - MAX_EQUIPE
    const inicio = ladoA ? 90 + i * 30 : 270 + i * 30
    const [vivos, total, cor] = ladoA ? [vivosA, totalA, COR_A] : [vivosB, totalB, COR_B]
    const preenchimento = i < vivos ? cor : i < total ? '#334155' : '#1e293b'
    return <path key={k} d={fatia(inicio + 1.5, inicio + 28.5)} fill={preenchimento} />
  })
  return (
    <svg viewBox="0 0 148 148" className="w-[60px] h-[60px] shrink-0 drop-shadow-lg">
      <circle cx={centro} cy={centro} r={raio + 3} fill="#0f172a" stroke="#475569" strokeWidth="2" />
      {fatias}
      <circle cx={centro} cy={centro} r={raio - 22} fill="#f8f3d4" />
      <text x={centro} y={centro + 12} textAnchor="middle" fontSize="34" fontWeight="900" fill="#0f172a">
        {vivosA} × {vivosB}
      </text>
    </svg>
  )
}

/** Resultado no lugar do placar quando a batalha termina. */
export function PlacarFinal({ venceu, vivosA, vivosB, destaque }: { venceu: boolean; vivosA: number; vivosB: number; destaque?: string }) {
  return (
    <div className={`h-[60px] w-full rounded-xl border-2 flex flex-col items-center justify-center leading-tight ${venceu ? 'border-emerald-500 bg-emerald-500/15' : 'border-rose-500 bg-rose-500/15'}`}>
      <div className={`text-sm font-black uppercase ${venceu ? 'text-emerald-400' : 'text-rose-400'}`}>{venceu ? 'Vitória' : 'Derrota'}</div>
      <div className="text-xs font-black text-forte">
        {vivosA} × {vivosB}
      </div>
      {destaque && <div className="text-[10px] font-bold text-slate-300">{destaque}</div>}
    </div>
  )
}

function PainelTreinador({ lado, cor, espelhado = false, fim }: { lado: LadoBatalha; cor: string; espelhado?: boolean; fim: boolean }) {
  const mudou = fim && lado.rank !== undefined && lado.rankDepois !== undefined ? lado.rankDepois - lado.rank : 0
  return (
    <div
      className={`min-w-0 flex items-center gap-2 p-2 rounded-xl ${espelhado ? 'flex-row-reverse text-right' : ''}`}
      style={{ background: `linear-gradient(${espelhado ? '270deg' : '90deg'}, ${cor}d0, ${cor}30)` }}
    >
      <Avatar src={lado.avatar} tamanho={44} className="bg-slate-950/40 shrink-0" />
      <div className="min-w-0">
        <div className="text-sm font-black text-white truncate">{lado.nome}</div>
        <div className="text-[10px] font-bold text-white/80 truncate">
          {lado.detalhe}
          {lado.detalhe && lado.rank !== undefined && ' • '}
          {lado.rank !== undefined && `#${lado.rank}`}
          {mudou !== 0 && (
            <span className={`ml-1 px-1 rounded bg-slate-950/50 font-black ${mudou < 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{mudou < 0 ? `▲${-mudou}` : `▼${mudou}`}</span>
          )}
        </div>
      </div>
    </div>
  )
}

/** Moldura inclinada de um Pokémon na grade 1–6. */
function Moldura({ dex, estado, hp, hpMax, espelhado }: { dex?: number; estado: EstadoMoldura; hp: number; hpMax: number; espelhado: boolean }) {
  const forma = espelhado ? 'polygon(0 0, 100% 0, 100% 100%, 14% 100%)' : 'polygon(0 0, 100% 0, 86% 100%, 0 100%)'
  const filtro = estado === 'oculto' ? 'brightness(0) invert(0.6)' : estado === 'ko' ? 'grayscale(1)' : undefined
  return (
    <div
      className={`w-20 sm:w-24 h-12 sm:h-14 p-[3px] ${estado === 'ativo' ? 'bg-orange-400 drop-shadow-[0_0_10px_rgba(251,146,60,0.8)]' : 'bg-slate-700'}`}
      style={{ clipPath: forma }}
    >
      <div className={`relative w-full h-full ${estado === 'ativo' ? 'bg-orange-300/90' : 'bg-slate-800'}`} style={{ clipPath: forma }}>
        {dex !== undefined && estado !== 'vazio' && (
          <img
            src={spriteHdUrl(dex)}
            alt=""
            loading="lazy"
            className={`absolute inset-0 m-auto h-[92%] object-contain ${estado === 'ko' ? 'opacity-40' : ''} ${espelhado ? '' : '-scale-x-100'}`}
            style={{ filter: filtro }}
          />
        )}
        {(estado === 'normal' || estado === 'ativo') && hpMax > 0 && (
          <div className={`absolute bottom-1.5 h-1.5 w-[55%] rounded bg-slate-950/70 overflow-hidden ${espelhado ? 'right-2' : 'left-2'}`}>
            <div className="h-full" style={{ width: `${(hp / hpMax) * 100}%`, backgroundColor: hp / hpMax > 0.5 ? '#22c55e' : hp / hpMax > 0.2 ? '#eab308' : '#ef4444' }} />
          </div>
        )}
      </div>
    </div>
  )
}

/** Estilo Liga Johto: grade 1–6 com molduras inclinadas e placar redondo. Ao terminar, o resultado ocupa o lugar do placar. */
export function ConfrontoJohto({ batalha, passo, fim }: { batalha: Batalha; passo: number; fim: boolean }) {
  const linha = batalha.linhas[passo]
  // O adversário só é revelado quando entra em campo (eles entram em ordem).
  const reveladosB = useMemo(() => Math.max(...batalha.linhas.slice(0, passo + 1).map((l) => l.b.ativo)), [batalha, passo])
  const vivos = (hp: number[]) => hp.filter((h) => h > 0).length

  const estado = (lado: 'a' | 'b', i: number): EstadoMoldura => {
    const equipe = batalha[lado].equipe
    if (i >= equipe.length) return 'vazio'
    if (linha[lado].hp[i] === 0) return 'ko'
    if (lado === 'b' && i > reveladosB) return 'oculto'
    return linha[lado].ativo === i ? 'ativo' : 'normal'
  }

  const moldura = (lado: 'a' | 'b', i: number) => {
    const p = batalha[lado].equipe[i]
    return <Moldura dex={p?.dex} estado={estado(lado, i)} hp={linha[lado].hp[i] ?? 0} hpMax={p?.stats.hp ?? 0} espelhado={lado === 'b'} />
  }

  return (
    <Painel>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <PainelTreinador lado={batalha.a} cor={COR_A} fim={fim} />
        <div className="w-28 flex justify-center">
          {fim ? (
            <PlacarFinal venceu={batalha.vencedor === 'a'} vivosA={vivos(linha.a.hp)} vivosB={vivos(linha.b.hp)} destaque={batalha.destaque} />
          ) : (
            <Placar vivosA={vivos(linha.a.hp)} totalA={batalha.a.equipe.length} vivosB={vivos(linha.b.hp)} totalB={batalha.b.equipe.length} />
          )}
        </div>
        <PainelTreinador lado={batalha.b} cor={COR_B} espelhado fim={fim} />
      </div>

      <div className="mt-2 space-y-1">
        {Array.from({ length: MAX_EQUIPE }, (_, i) => (
          <div key={i} className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div className={`flex justify-end ${i % 2 ? '' : 'mr-16 sm:mr-20'}`}>{moldura('a', i)}</div>
            <div className="flex items-center gap-1.5 text-slate-500">
              <span className="w-4 sm:w-6 h-0.5 bg-slate-600" />
              <span className="text-base font-black text-amber-100 w-4 text-center">{i + 1}</span>
              <span className="w-4 sm:w-6 h-0.5 bg-slate-600" />
            </div>
            <div className={`flex justify-start ${i % 2 ? '' : 'ml-16 sm:ml-20'}`}>{moldura('b', i)}</div>
          </div>
        ))}
      </div>
    </Painel>
  )
}

// ---------- Outras partidas da rodada ----------

/** Pokébolas da equipe; o primeiro Pokémon fica mais perto do centro (`espelhado` no lado esquerdo). */
function Pokebolas({ equipe, kos, espelhado }: { equipe: number[]; kos: Set<number>; espelhado: boolean }) {
  return (
    <div className={`flex gap-1 ${espelhado ? 'flex-row-reverse' : ''}`}>
      {Array.from({ length: MAX_EQUIPE }, (_, i) =>
        i < equipe.length ? (
          <span
            key={i}
            className={`w-8 h-8 rounded-full border-2 border-slate-600 border-t-rose-500 bg-slate-900 flex items-center justify-center overflow-hidden ${kos.has(i) ? 'opacity-35 grayscale' : ''}`}
          >
            <Sprite dex={equipe[i]} tamanho={28} />
          </span>
        ) : (
          <span key={i} className="w-8 h-8 rounded-full border-2 border-dashed border-slate-700" />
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
export function OutrasPartidas({ partidas, progresso, rodada }: { partidas: PartidaRodada[]; progresso: number; rodada?: number }) {
  const s = useEstado()
  const [aberto, setAberto] = useState<string | null>(null)
  const rivalAberto = s.rivais.find((r) => r.id === aberto)

  return (
    <Painel titulo={rodada ? `Rodada ${rodada}` : 'Rodada'} className="mt-4">
      <div className="divide-y divide-slate-800/70">
        {partidas.map((p, k) => {
          const vistos = p.kos.filter((x) => x.t <= progresso)
          const kosA = new Set(vistos.filter((x) => x.lado === 'a').map((x) => x.i))
          const kosB = new Set(vistos.filter((x) => x.lado === 'b').map((x) => x.i))
          const fim = progresso >= 1
          return (
            <div key={k} className="grid grid-cols-[1fr_auto_auto_auto_1fr] items-center gap-2 sm:gap-3 py-2">
              <div className="flex justify-end min-w-0">
                <Treinador {...p.a} rankDepois={p.rankDepois.a} venceu={p.vencedor === 'a'} fim={fim} espelhado={false} aoAbrir={() => setAberto(p.a.id)} />
              </div>
              <Pokebolas equipe={p.a.equipe} kos={kosA} espelhado />
              <div className="w-16 text-center">
                {fim && <div className="text-[9px] font-black text-slate-500 uppercase">Fim</div>}
                <div className="font-black text-forte">
                  {p.a.equipe.length - kosA.size} × {p.b.equipe.length - kosB.size}
                </div>
              </div>
              <Pokebolas equipe={p.b.equipe} kos={kosB} espelhado={false} />
              <div className="flex justify-start min-w-0">
                <Treinador {...p.b} rankDepois={p.rankDepois.b} venceu={p.vencedor === 'b'} fim={fim} espelhado aoAbrir={() => setAberto(p.b.id)} />
              </div>
            </div>
          )
        })}
      </div>
      {rivalAberto && <FichaTreinador rival={rivalAberto} aoFechar={() => setAberto(null)} />}
    </Painel>
  )
}
