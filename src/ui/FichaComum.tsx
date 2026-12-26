import type { ReactNode } from 'react'
import { corpoInteiro, ehPixelArt } from '../data/avatares'
import { especie } from '../data/especies'
import type { PokemonResumo } from '../game/modelo'
import { formatarData } from '../game/util'
import { useUi } from '../store/ui'
import { Avatar, Sprite, Vazio } from './componentes'

/** Peças da ficha de treinador (a sua e a dos rivais): destaque em degradê, sprite, hexágono da equipe e cartões. */

/** Fundo da parte de baixo das fichas: as mesmas cores do destaque (vinho, roxo e azul), sem os brilhos. */
export const FUNDO_PARTE_BAIXA = 'var(--ficha-fundo-baixo, linear-gradient(120deg, #34091f 0%, #261048 50%, #0e2447 100%))'

export const FUNDO_DESTAQUE = 'var(--ficha-fundo, radial-gradient(ellipse at 18% 40%, #e11d4855 0, transparent 55%), radial-gradient(ellipse at 60% 30%, #7c3aed55 0, transparent 60%), linear-gradient(120deg, #3b0a24 0%, #2a1250 50%, #10284f 100%))'

/**
 * Imagem do treinador no destaque: o corpo inteiro do Masters ou o sprite em pixel, do topo à base; um retrato
 * (rosto recortado, com fundo) fica num quadro centralizado.
 */
export function SpriteDestaque({ avatar, id }: { avatar: string; id?: string }) {
  const corpo = corpoInteiro(avatar, id)
  return (
    <div className="relative hidden md:block">
      {corpo ? (
        <img src={corpo} alt="" className="absolute bottom-0 left-1/2 -translate-x-1/2 h-[96%] max-w-none object-contain drop-shadow-[0_14px_22px_#0008]" />
      ) : ehPixelArt(avatar) ? (
        <img
          src={avatar}
          alt=""
          className="absolute -bottom-1 left-1/2 -translate-x-1/2 h-[106%] max-w-none [image-rendering:pixelated] drop-shadow-[0_14px_22px_#0008]"
        />
      ) : (
        <div className="absolute inset-0 grid place-items-center">
          <img src={avatar} alt="" className="w-44 h-44 rounded-3xl object-cover border-2 border-white/25 shadow-[0_14px_30px_#0009]" />
        </div>
      )}
    </div>
  )
}

export function Destaque({ icone, rotulo, valor, estilo }: { icone: string; rotulo: string; valor: ReactNode; estilo: string }) {
  return (
    <div className={`rounded-2xl border px-2 py-3 text-center ${estilo}`}>
      <div className="text-xl leading-none">{icone}</div>
      <div className="mt-1.5 text-[10px] font-extrabold uppercase">{rotulo}</div>
      <b className="text-2xl font-black text-white">{valor}</b>
    </div>
  )
}

export function Mini({ rotulo, valor }: { rotulo: string; valor: ReactNode }) {
  return (
    <div className="rounded-xl bg-white/5 border border-white/10 px-1.5 py-2 text-center min-w-0 flex flex-col justify-center">
      <div className="text-[9px] font-extrabold uppercase text-slate-400 truncate">{rotulo}</div>
      {/* Nomes longos (ex.: cidade natal) quebram em duas linhas em vez de cortar. */}
      <div className="text-sm font-black leading-tight break-words">{valor}</div>
    </div>
  )
}

export function Cabecalho({ titulo, acao }: { titulo: string; acao?: { rotulo: string; aoClicar: () => void } }) {
  return (
    <div className="flex items-center justify-between mb-2 min-h-5">
      <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">{titulo}</h4>
      {acao && (
        <button type="button" onClick={acao.aoClicar} className="cursor-pointer text-xs font-extrabold text-rose-400 hover:text-rose-300">
          {acao.rotulo}
        </button>
      )}
    </div>
  )
}

/** Ordem dos eixos da média de atributos, no sentido horário a partir do topo. */
const EIXOS = ['hp', 'atk', 'def', 'vel', 'defEsp', 'atkEsp'] as const

/** Os titulares nas pontas de um hexágono; no miolo, bem apagada, a média dos atributos base da equipe. */
/** `equipe`: os titulares (o primeiro é o parceiro). */
export function EquipeHexagono({ equipe, rank }: { equipe: PokemonResumo[]; rank: number }) {
  const R = 34 // raio do hexágono, em % do quadro
  const ponto = (i: number, r: number) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 3
    return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r]
  }
  const poligono = (r: (i: number) => number) => EIXOS.map((_, i) => ponto(i, r(i)).join(',')).join(' ')
  const media = EIXOS.map((k) => (equipe.length ? equipe.reduce((t, p) => t + especie(p.dex).base[k], 0) / equipe.length : 0))

  return (
    <div className="relative w-full max-w-[380px] aspect-square">
      <div className="absolute inset-0 grid place-items-center text-[90px] font-black tracking-tighter text-white/[0.07] select-none">#{rank}</div>
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full">
        {[0.33, 0.66].map((f) => (
          <polygon key={f} points={poligono(() => R * f)} fill="none" stroke="#ffffff14" strokeWidth={0.3} />
        ))}
        {EIXOS.map((_, i) => {
          const [x, y] = ponto(i, R)
          return <line key={i} x1={50} y1={50} x2={x} y2={y} stroke="#ffffff10" strokeWidth={0.3} />
        })}
        {equipe.length > 0 && (
          <polygon
            points={poligono((i) => Math.min(1, media[i] / 150) * R * 0.85)}
            fill="#ffffff0d"
            stroke="#ffffff38"
            strokeWidth={0.35}
            strokeDasharray="1 1"
            strokeLinejoin="round"
          >
            <title>Média dos atributos da equipe</title>
          </polygon>
        )}
        <polygon points={poligono(() => R)} fill="#fb71851a" stroke="#fb7185" strokeWidth={0.7} strokeLinejoin="round" />
      </svg>
      {EIXOS.map((_, i) => {
        const p = equipe[i]
        const [x, y] = ponto(i, R)
        return (
          <div key={i} className="absolute -translate-x-1/2 -translate-y-1/2 w-24 flex flex-col items-center text-center" style={{ left: `${x}%`, top: `${y + 4}%` }}>
            {p ? (
              <>
                <Sprite dex={p.dex} tamanho={60} className="drop-shadow-[0_4px_6px_#0007]" />
                <div className="text-xs font-black leading-tight truncate max-w-full">
                  {especie(p.dex).nome}
                  {i === 0 && <span className="text-amber-300" title="Parceiro"> ★</span>}
                </div>
                <div className="text-[10px] font-extrabold text-amber-300">Lv. {p.nivel}</div>
              </>
            ) : (
              <div className="w-10 h-10 rounded-full border-2 border-dashed border-white/20" title="Vaga de titular" />
            )}
          </div>
        )
      })}
    </div>
  )
}

/** Uma linha da tabela de partidas: a data, o adversário, o resultado de quem é a ficha e o rank depois. */
export interface LinhaPartida {
  data: string
  /** `id`: abre a ficha dele no clique ('jogador' ou id de rival). */
  adversario: { nome: string; avatar: string; id?: string | null } | null
  venceu: boolean
  wo?: boolean
  rankAntes?: number
  rank?: number
  /** Tipo da batalha, quando não é partida oficial (Ginásio, Elite 4, Selvagem). */
  tipo?: string
}

/** Últimas partidas, da mais recente à mais antiga. */
export function TabelaPartidas({ partidas, vazio }: { partidas: LinhaPartida[]; vazio: string }) {
  if (partidas.length === 0) return <Vazio>{vazio}</Vazio>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs border-separate border-spacing-y-1.5">
        <thead>
          <tr className="text-[10px] uppercase tracking-wider text-slate-500">
            <th className="px-3 text-left font-extrabold">Data</th>
            <th className="px-3 text-left font-extrabold">Adversário</th>
            <th className="px-3 text-left font-extrabold">Resultado</th>
            <th className="px-3 text-right font-extrabold">Rank</th>
          </tr>
        </thead>
        <tbody>
          {partidas.map((h, i) => {
            const delta = h.rank != null && h.rankAntes != null ? h.rankAntes - h.rank : null
            return (
              <tr key={i} className="[&>td]:bg-black/25 [&>td]:py-2 [&>td]:px-3 [&>td:first-child]:rounded-l-xl [&>td:last-child]:rounded-r-xl">
                <td className="font-bold text-slate-300 whitespace-nowrap">{formatarData(h.data)}</td>
                <td>
                  <div className="flex items-center gap-2 font-extrabold text-forte">
                    {h.adversario && <Avatar src={h.adversario.avatar} tamanho={26} treinador={h.adversario.id} />}
                    {h.adversario?.nome ?? 'Treinador'}
                    {h.tipo && <span className="px-1.5 py-0.5 rounded-md bg-white/10 text-[9px] font-black uppercase tracking-wider text-slate-300">{h.tipo}</span>}
                  </div>
                </td>
                <td>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${h.venceu ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                    {h.venceu ? 'Vitória' : h.wo ? 'Derrota (W.O.)' : 'Derrota'}
                  </span>
                </td>
                <td className="text-right whitespace-nowrap">
                  {h.rank != null ? <span className="font-bold text-sky-400">#{h.rank}</span> : <span className="text-slate-500">—</span>}
                  {delta != null && delta !== 0 && (
                    <span className={`ml-1.5 text-[10px] font-bold ${delta > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{delta > 0 ? `▲ ${delta}` : `▼ ${-delta}`}</span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** Partida marcada: o adversário (null quando ainda não foi sorteado), quando e que tipo de partida é. */
export interface ProximoJogo {
  id: string
  adversario: { nome: string; avatar: string; id?: string | null } | null
  quando: string
  tipo: string
  destaque?: boolean
}

/** Cartões das próximas partidas de quem é a ficha (`lado`). */
export function CartoesProximas({ lado, jogos, vazio }: { lado: { nome: string; avatar: string; id?: string | null }; jogos: ProximoJogo[]; vazio: string }) {
  if (jogos.length === 0) return <Vazio>{vazio}</Vazio>
  return (
    <div className="space-y-2">
      {jogos.slice(0, 4).map((g) => (
        <div
          key={g.id}
          className={`grid grid-cols-[72px_1fr_72px] items-center rounded-2xl border px-3 py-2.5 ${g.destaque ? 'border-rose-500/40 bg-gradient-to-r from-rose-950 to-violet-950 text-white' : 'border-white/10 bg-black/25'}`}
        >
          <Lado avatar={lado.avatar} nome={lado.nome} id={lado.id} />
          <div className="text-center">
            <div className="text-[10px] font-bold text-slate-400">{g.quando}</div>
            <div className="text-sm font-black text-rose-300">VS</div>
            <div className="text-[10px] font-bold text-slate-400">{g.tipo}</div>
          </div>
          {g.adversario ? (
            <Lado avatar={g.adversario.avatar} nome={g.adversario.nome} id={g.adversario.id} />
          ) : (
            <div className="flex flex-col items-center text-center">
              <div className="w-11 h-11 grid place-items-center rounded-full border-2 border-dashed border-slate-600 text-slate-400 font-black">?</div>
              <div className="text-[10px] font-extrabold text-slate-400">A sortear</div>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}

function Lado({ avatar, nome, id }: { avatar: string; nome: string; id?: string | null }) {
  const abrirFicha = useUi((u) => u.abrirFicha)
  const conteudo = (
    <>
      <img src={avatar} alt="" className={`w-11 h-11 object-contain ${ehPixelArt(avatar) ? '[image-rendering:pixelated]' : ''}`} />
      <div className="text-[10px] font-extrabold text-slate-300 truncate max-w-full">{nome}</div>
    </>
  )
  if (!id) return <div className="flex flex-col items-center text-center min-w-0">{conteudo}</div>
  return (
    <button
      type="button"
      onClick={() => abrirFicha(id)}
      title="Ver a ficha do treinador"
      className="cursor-pointer flex flex-col items-center text-center min-w-0 rounded-xl hover:bg-white/10 transition"
    >
      {conteudo}
    </button>
  )
}
