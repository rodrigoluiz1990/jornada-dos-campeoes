import { useMemo, type CSSProperties, type ReactNode } from 'react'
import { artworkUrl, spriteHdUrl } from '../data/especies'
import type { Batalha, LadoBatalha, LinhaBatalha } from '../game/modelo'
import { useConfig, type EstiloPartida } from '../store/config'
import { ConfrontoJohto, PlacarFinal, type EstadoMoldura } from './confronto'

// Estilos do destaque da partida do jogador, inspirados nos placares das ligas do anime. Todos mostram a mesma coisa
// (treinadores, os 6 Pokémon de cada lado com HP e o placar); muda só o desenho. A escolha fica nas Configurações.

export const ESTILOS_PARTIDA: { id: EstiloPartida; nome: string; descricao: string; amostra: string }[] = [
  { id: 'indigo', nome: 'Liga Indigo', descricao: 'Painel escuro com molduras vermelha e verde', amostra: 'linear-gradient(90deg, #dc2626 0 22%, #000 22% 78%, #16a34a 78%)' },
  { id: 'laranja', nome: 'Liga Laranja', descricao: 'Duas colunas de quadros sobre fundo azul', amostra: 'linear-gradient(90deg, #1e3a8a 0 30%, #3b3561 30% 50%, #d6c08a 50% 70%, #1e3a8a 70%)' },
  { id: 'johto', nome: 'Liga Johto', descricao: 'Grade 1–6 com molduras inclinadas e placar redondo', amostra: 'linear-gradient(90deg, #10b981 0 30%, #1e293b 30% 70%, #f43f5e 70%)' },
  { id: 'hoenn', nome: 'Liga Hoenn', descricao: 'Pista oval com os Pokémon em volta', amostra: 'radial-gradient(ellipse at center, #1e3a8a 0 45%, #e8dcb0 46% 60%, #1e3a8a 61%)' },
  { id: 'sinnoh', nome: 'Liga Sinnoh', descricao: 'Asas douradas sobre fundo em chamas', amostra: 'radial-gradient(circle at center, #fde68a, #ea580c 45%, #7c2d12)' },
  { id: 'unova', nome: 'Liga Unova', descricao: 'Cartões altos com luzes ciano', amostra: 'linear-gradient(90deg, #0c1a3a 0 20%, #22d3ee 20% 23%, #0c1a3a 23% 77%, #22d3ee 77% 80%, #0c1a3a 80%)' },
  { id: 'kalos', nome: 'Liga Kalos', descricao: 'Hexágonos e VS em diagonal', amostra: 'linear-gradient(115deg, #e0f2fe 0 47%, #f97316 47% 53%, #1d4ed8 53%)' },
  { id: 'alola', nome: 'Liga Alola', descricao: 'Cores vivas com o Pokémon em campo em destaque', amostra: 'linear-gradient(90deg, #f59e0b 0 50%, #6366f1 50%)' },
]

type Lado = 'a' | 'b'

/** O que a tela precisa saber da batalha no passo atual. */
interface Cena {
  batalha: Batalha
  linha: LinhaBatalha
  fim: boolean
  estado: (lado: Lado, i: number) => EstadoMoldura
  vivos: (lado: Lado) => number
}

function useCena(batalha: Batalha, passo: number, fim: boolean): Cena {
  const linha = batalha.linhas[passo]
  // O adversário só é revelado quando entra em campo (eles entram em ordem).
  const reveladosB = useMemo(() => Math.max(...batalha.linhas.slice(0, passo + 1).map((l) => l.b.ativo)), [batalha, passo])
  return {
    batalha,
    linha,
    fim,
    estado: (lado, i) => {
      if (i >= batalha[lado].equipe.length) return 'vazio'
      if (linha[lado].hp[i] === 0) return 'ko'
      if (lado === 'b' && i > reveladosB) return 'oculto'
      return linha[lado].ativo === i ? 'ativo' : 'normal'
    },
    vivos: (lado) => linha[lado].hp.filter((h) => h > 0).length,
  }
}

const SEIS = [0, 1, 2, 3, 4, 5]

const FORMAS = {
  quadrado: undefined,
  circulo: undefined,
  octogono: 'polygon(30% 0, 70% 0, 100% 30%, 100% 70%, 70% 100%, 30% 100%, 0 70%, 0 30%)',
  hexagono: 'polygon(25% 0, 75% 0, 100% 50%, 75% 100%, 25% 100%, 0 50%)',
  livre: undefined,
} as const
type Forma = keyof typeof FORMAS

interface TemaSlot {
  /** Cor da borda normal, da borda do Pokémon em campo e do fundo. */
  borda: string
  ativo: string
  fundo: string
}

/** Um Pokémon da equipe numa moldura (silhueta até entrar, apagado se nocauteado), com a barra de HP. */
function Slot({ c, lado, i, forma, tam, tema, style }: { c: Cena; lado: Lado; i: number; forma: Forma; tam: number; tema: TemaSlot; style?: CSSProperties }) {
  const estado = c.estado(lado, i)
  const p = c.batalha[lado].equipe[i]
  const hp = c.linha[lado].hp[i] ?? 0
  const clip = FORMAS[forma]
  const raio = forma === 'circulo' ? '9999px' : forma === 'quadrado' ? '8px' : undefined
  const filtro = estado === 'oculto' ? 'brightness(0) invert(0.6)' : estado === 'ko' ? 'grayscale(1)' : undefined
  const borda = estado === 'ativo' ? tema.ativo : tema.borda
  return (
    <div
      className="relative shrink-0"
      style={{
        width: tam,
        height: tam,
        padding: forma === 'livre' ? 0 : 3,
        background: forma === 'livre' ? undefined : borda,
        clipPath: clip,
        borderRadius: raio,
        filter: estado === 'ativo' ? `drop-shadow(0 0 8px ${tema.ativo})` : undefined,
        ...style,
      }}
    >
      <div className="relative w-full h-full overflow-hidden" style={{ background: forma === 'livre' ? undefined : estado === 'ativo' ? `${tema.ativo}55` : tema.fundo, clipPath: clip, borderRadius: raio }}>
        {p && estado !== 'vazio' && (
          <img
            src={spriteHdUrl(p.dex)}
            alt=""
            loading="lazy"
            className={`absolute inset-0 m-auto h-[82%] w-[82%] object-contain ${estado === 'ko' ? 'opacity-40' : ''} ${lado === 'a' ? '-scale-x-100' : ''}`}
            style={{ filter: filtro }}
          />
        )}
      </div>
      {(estado === 'normal' || estado === 'ativo') && p && (
        <div className="absolute left-1/2 -translate-x-1/2 bottom-[8%] h-1.5 w-[60%] rounded bg-slate-950/80 overflow-hidden">
          <div className="h-full" style={{ width: `${(hp / p.stats.hp) * 100}%`, backgroundColor: hp / p.stats.hp > 0.5 ? '#22c55e' : hp / p.stats.hp > 0.2 ? '#eab308' : '#ef4444' }} />
        </div>
      )}
    </div>
  )
}

/** Nome, detalhe e variação de rank de um treinador (no fim). */
function Nome({ lado, fim, alinhar = 'left', claro = true, className = '' }: { lado: LadoBatalha; fim: boolean; alinhar?: 'left' | 'right' | 'center'; claro?: boolean; className?: string }) {
  const mudou = fim && lado.rank !== undefined && lado.rankDepois !== undefined ? lado.rankDepois - lado.rank : 0
  return (
    <div className={`min-w-0 ${className}`} style={{ textAlign: alinhar }}>
      <div className={`text-sm font-black truncate ${claro ? 'text-white' : 'text-slate-900'}`} style={{ textShadow: claro ? '0 1px 3px #000a' : undefined }}>
        {lado.nome}
      </div>
      <div className={`text-[10px] font-bold truncate ${claro ? 'text-white/80' : 'text-slate-700'}`}>
        {lado.detalhe}
        {lado.detalhe && lado.rank !== undefined && ' • '}
        {lado.rank !== undefined && `#${lado.rank}`}
        {mudou !== 0 && <span className={`ml-1 px-1 rounded bg-slate-950/60 font-black ${mudou < 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{mudou < 0 ? `▲${-mudou}` : `▼${mudou}`}</span>}
      </div>
    </div>
  )
}

/** Retrato do treinador numa moldura. */
function Retrato({ lado, tam, forma = 'quadrado', borda, fundo = '#0f172a', style }: { lado: LadoBatalha; tam: number; forma?: Forma; borda: string; fundo?: string; style?: CSSProperties }) {
  const clip = FORMAS[forma]
  const raio = forma === 'circulo' ? '9999px' : forma === 'quadrado' ? '10px' : undefined
  return (
    <div className="shrink-0" style={{ width: tam, height: tam, padding: 4, background: borda, clipPath: clip, borderRadius: raio, ...style }}>
      <img
        src={lado.avatar}
        alt=""
        className="w-full h-full object-contain"
        style={{ background: fundo, clipPath: clip, borderRadius: raio }}
        onError={(e) => (e.currentTarget.style.visibility = 'hidden')}
      />
    </div>
  )
}

function Pokebola({ tam = 32 }: { tam?: number }) {
  return (
    <div className="relative shrink-0 rounded-full border-2 border-slate-900" style={{ width: tam, height: tam, background: 'linear-gradient(#ef4444 0 45%, #111 45% 55%, #f8fafc 55%)' }}>
      <div className="absolute inset-0 m-auto rounded-full bg-white border-2 border-slate-900" style={{ width: tam * 0.36, height: tam * 0.36 }} />
    </div>
  )
}

/** Placar ao vivo; no fim vira o resultado. */
function Marcador({ c, children }: { c: Cena; children?: (texto: string) => ReactNode }) {
  const texto = `${c.vivos('a')} × ${c.vivos('b')}`
  if (c.fim) {
    return (
      <div className="w-28">
        <PlacarFinal venceu={c.batalha.vencedor === 'a'} vivosA={c.vivos('a')} vivosB={c.vivos('b')} destaque={c.batalha.destaque} />
      </div>
    )
  }
  return <>{children ? children(texto) : <div className="px-3 py-1 rounded-lg bg-slate-950/80 text-white font-black">{texto}</div>}</>
}

// ---------- Estilos ----------

function Indigo({ c }: { c: Cena }) {
  const tema = { borda: '#334155', ativo: '#facc15', fundo: '#0b0b0b' }
  const coluna = (lado: Lado, cor: string) => (
    <div
      className="w-24 sm:w-32 flex flex-col items-center gap-2 pt-3 pb-6 px-2"
      style={{
        background: `repeating-linear-gradient(${lado === 'a' ? '125deg' : '55deg'}, ${cor} 0 10px, ${cor}66 10px 16px)`,
        clipPath: lado === 'a' ? 'polygon(0 0, 100% 0, 100% 30%, 60% 100%, 0 100%)' : 'polygon(0 0, 100% 0, 100% 100%, 40% 100%, 0 30%)',
      }}
    >
      <Retrato lado={c.batalha[lado]} tam={72} borda={cor} />
      <Nome fim={c.fim} lado={c.batalha[lado]} alinhar="center" />
    </div>
  )
  return (
    <div className="rounded-2xl bg-black border border-slate-800 p-3 grid grid-cols-[auto_1fr_auto] gap-2 sm:gap-4">
      {coluna('a', '#dc2626')}
      <div className="flex flex-col items-center gap-1.5">
        <Marcador c={c}>{(t) => <div className="px-4 py-1 rounded bg-neutral-900 border border-neutral-700 text-amber-100 font-black text-lg tracking-widest">{t}</div>}</Marcador>
        {SEIS.map((i) => (
          <div key={i} className="w-full grid grid-cols-[1fr_auto_1fr] items-center gap-2">
            <div className="flex items-center justify-end gap-2">
              <Slot c={c} lado="a" i={i} forma="quadrado" tam={44} tema={tema} />
              <span className="hidden sm:block flex-1 max-w-24 h-0.5 bg-neutral-300" />
            </div>
            <span className="text-lg font-black text-neutral-100 w-5 text-center">{i + 1}</span>
            <div className="flex items-center gap-2">
              <span className="hidden sm:block flex-1 max-w-24 h-0.5 bg-neutral-300" />
              <Slot c={c} lado="b" i={i} forma="quadrado" tam={44} tema={tema} />
            </div>
          </div>
        ))}
      </div>
      {coluna('b', '#16a34a')}
    </div>
  )
}

function Laranja({ c }: { c: Cena }) {
  const temaA = { borda: '#1f1b3a', ativo: '#fb923c', fundo: '#3b3561' }
  const temaB = { borda: '#8a7546', ativo: '#fb923c', fundo: '#d6c08a' }
  const lateral = (lado: Lado, cor: string) => (
    <div className="flex flex-col items-center gap-2">
      <Retrato lado={c.batalha[lado]} tam={96} borda={cor} fundo={cor} />
      <Nome fim={c.fim} lado={c.batalha[lado]} alinhar="center" className="max-w-32" />
    </div>
  )
  return (
    <div className="rounded-2xl p-4 border border-blue-900" style={{ background: 'linear-gradient(180deg, #1e40af, #172554 70%, #0b1437)' }}>
      <div className="flex justify-center mb-3">
        <Marcador c={c} />
      </div>
      <div className="flex items-start justify-center gap-3 sm:gap-8">
        {lateral('a', '#b91c1c')}
        <div className="flex gap-1.5 p-2 rounded-lg bg-slate-950/40">
          <div className="flex flex-col gap-1.5">{SEIS.map((i) => <Slot key={i} c={c} lado="a" i={i} forma="quadrado" tam={48} tema={temaA} />)}</div>
          <div className="flex flex-col gap-1.5">{SEIS.map((i) => <Slot key={i} c={c} lado="b" i={i} forma="quadrado" tam={48} tema={temaB} />)}</div>
        </div>
        {lateral('b', '#15803d')}
      </div>
    </div>
  )
}

function Hoenn({ c }: { c: Cena }) {
  const tema = { borda: '#e8dcb0', ativo: '#f97316', fundo: '#1f2937' }
  // Seis círculos de cada lado em volta da pista oval: A na metade esquerda, B na direita.
  const posicao = (lado: Lado, i: number): CSSProperties => {
    const ang = ((lado === 'a' ? 115 + i * 26 : 65 - i * 26) * Math.PI) / 180
    return { position: 'absolute', left: `${50 + 46 * Math.cos(ang)}%`, top: `${50 - 40 * Math.sin(ang)}%`, transform: 'translate(-50%, -50%)' }
  }
  return (
    <div className="rounded-2xl p-3 border border-blue-900" style={{ background: 'linear-gradient(180deg, #1e3a8a, #0f1f4d)' }}>
      <div className="relative mx-auto w-full max-w-3xl aspect-[2.1/1]">
        <div className="absolute inset-[6%_4%] rounded-[50%] border-[14px]" style={{ borderColor: '#e8dcb0', background: '#3157a8' }} />
        {SEIS.map((i) => <Slot key={`a${i}`} c={c} lado="a" i={i} forma="circulo" tam={52} tema={tema} style={posicao('a', i)} />)}
        {SEIS.map((i) => <Slot key={`b${i}`} c={c} lado="b" i={i} forma="circulo" tam={52} tema={tema} style={posicao('b', i)} />)}
        <div className="absolute inset-0 flex items-center justify-center gap-3 sm:gap-5">
          <div className="flex flex-col items-center gap-1 w-28">
            <Retrato lado={c.batalha.a} tam={76} borda="#dc2626" fundo="#7f1d1d" />
            <Nome fim={c.fim} lado={c.batalha.a} alinhar="center" className="w-full" />
          </div>
          <Pokebola tam={40} />
          <div className="flex flex-col items-center gap-1 w-28">
            <Retrato lado={c.batalha.b} tam={76} borda="#16a34a" fundo="#14532d" />
            <Nome fim={c.fim} lado={c.batalha.b} alinhar="center" className="w-full" />
          </div>
        </div>
      </div>
      <div className="flex justify-center -mt-1">
        <Marcador c={c}>{(t) => <div className="px-5 py-1 rounded-md bg-black border-2 border-slate-500 text-amber-200 font-mono font-black text-2xl tracking-widest">{t}</div>}</Marcador>
      </div>
    </div>
  )
}

function Sinnoh({ c }: { c: Cena }) {
  const tema = { borda: '#d4a017', ativo: '#fff7ae', fundo: '#3a1d0a' }
  // Cada lado abre uma asa de seis molduras em volta do próprio retrato.
  const posicao = (lado: Lado, i: number): CSSProperties => {
    const ang = ((lado === 'a' ? 100 + i * 32 : 80 - i * 32) * Math.PI) / 180
    const cx = lado === 'a' ? 37 : 63
    return { position: 'absolute', left: `${cx + 27 * Math.cos(ang)}%`, top: `${50 - 40 * Math.sin(ang)}%`, transform: 'translate(-50%, -50%)' }
  }
  return (
    <div
      className="rounded-2xl p-3 border border-orange-900 overflow-hidden"
      style={{ background: 'repeating-conic-gradient(from 0deg at 50% 50%, #f97316 0 6deg, #c2410c 6deg 12deg), radial-gradient(#fde68a, #ea580c)', backgroundBlendMode: 'overlay' }}
    >
      <div className="relative mx-auto w-full max-w-3xl aspect-[2.3/1]">
        {SEIS.map((i) => <Slot key={`a${i}`} c={c} lado="a" i={i} forma="octogono" tam={54} tema={tema} style={posicao('a', i)} />)}
        {SEIS.map((i) => <Slot key={`b${i}`} c={c} lado="b" i={i} forma="octogono" tam={54} tema={tema} style={posicao('b', i)} />)}
        <div className="absolute inset-0 flex items-center justify-center gap-2 sm:gap-4">
          <div className="flex flex-col items-center gap-1 w-28">
            <Retrato lado={c.batalha.a} tam={84} borda="linear-gradient(#fde68a, #b45309)" fundo="#451a03" />
            <Nome fim={c.fim} lado={c.batalha.a} alinhar="center" className="w-full" />
          </div>
          <Pokebola tam={36} />
          <div className="flex flex-col items-center gap-1 w-28">
            <Retrato lado={c.batalha.b} tam={84} borda="linear-gradient(#fde68a, #b45309)" fundo="#451a03" />
            <Nome fim={c.fim} lado={c.batalha.b} alinhar="center" className="w-full" />
          </div>
        </div>
      </div>
      <div className="flex justify-center">
        <Marcador c={c}>{(t) => <div className="px-4 py-1 rounded-full bg-amber-950/90 border-2 border-amber-400 text-amber-200 font-black text-lg">{t}</div>}</Marcador>
      </div>
    </div>
  )
}

function Unova({ c }: { c: Cena }) {
  const tema = { borda: '#22d3ee', ativo: '#fde047', fundo: '#0c1a3a' }
  const lado = (l: Lado) => (
    <div className={`flex items-center gap-3 ${l === 'b' ? 'flex-row-reverse' : ''}`}>
      <div className="flex flex-col gap-1.5">{SEIS.map((i) => <Slot key={i} c={c} lado={l} i={i} forma="circulo" tam={40} tema={tema} />)}</div>
      <div className="w-32 sm:w-40 rounded-xl p-[3px] shadow-[0_0_18px_#22d3ee80]" style={{ background: 'linear-gradient(#67e8f9, #0891b2)' }}>
        <div className="rounded-[9px] bg-gradient-to-b from-sky-900 to-slate-950 p-2 flex flex-col items-center gap-2">
          <img src={c.batalha[l].avatar} alt="" className="w-full aspect-[3/4] object-contain" onError={(e) => (e.currentTarget.style.visibility = 'hidden')} />
          <Nome fim={c.fim} lado={c.batalha[l]} alinhar="center" className="w-full" />
        </div>
      </div>
    </div>
  )
  return (
    <div
      className="rounded-2xl p-4 border border-cyan-900 flex flex-wrap items-center justify-center gap-4 sm:gap-6"
      style={{ background: 'repeating-linear-gradient(90deg, #0c1a3a 0 38px, #0f2350 38px 40px), #0c1a3a' }}
    >
      {lado('a')}
      <div className="flex flex-col items-center gap-3">
        <Pokebola tam={44} />
        <Marcador c={c}>{(t) => <div className="px-3 py-1 rounded-md border border-cyan-400 bg-cyan-950 text-cyan-100 font-black">{t}</div>}</Marcador>
      </div>
      {lado('b')}
    </div>
  )
}

function Kalos({ c }: { c: Cena }) {
  const tema = { borda: '#1d4ed8', ativo: '#f97316', fundo: '#e0f2fe' }
  const lado = (l: Lado) => (
    <div className={`flex items-center gap-3 ${l === 'b' ? 'flex-row-reverse' : ''}`}>
      <div className="flex flex-col items-center gap-1">
        <Retrato lado={c.batalha[l]} tam={100} forma="hexagono" borda={l === 'a' ? '#1d4ed8' : '#dc2626'} fundo="#f8fafc" />
        <Nome fim={c.fim} lado={c.batalha[l]} alinhar="center" claro={l === 'b'} className="w-28" />
      </div>
      <div className="grid grid-cols-2 gap-1">{SEIS.map((i) => <Slot key={i} c={c} lado={l} i={i} forma="hexagono" tam={46} tema={tema} />)}</div>
    </div>
  )
  return (
    <div className="rounded-2xl p-4 border border-sky-200 flex flex-wrap items-center justify-center gap-3 sm:gap-6" style={{ background: 'linear-gradient(115deg, #e0f2fe 0 47%, #f97316 47% 53%, #1e3a8a 53%)' }}>
      {lado('a')}
      <div className="flex flex-col items-center gap-2">
        <div className="text-5xl font-black italic -skew-x-12" style={{ color: '#fff', WebkitTextStroke: '2px #0f172a', textShadow: '3px 3px 0 #f97316' }}>
          VS
        </div>
        <Marcador c={c}>{(t) => <div className="px-3 py-1 bg-white text-slate-900 font-black -skew-x-12 border-2 border-slate-900">{t}</div>}</Marcador>
      </div>
      {lado('b')}
    </div>
  )
}

function Alola({ c }: { c: Cena }) {
  const tema = { borda: '#ffffff', ativo: '#facc15', fundo: '#00000040' }
  const lado = (l: Lado) => {
    const ativo = c.batalha[l].equipe[c.linha[l].ativo]
    return (
      <div className="relative flex-1 min-w-64 min-h-64 overflow-hidden p-3 flex flex-col" style={{ background: l === 'a' ? 'linear-gradient(135deg, #fbbf24, #f97316)' : 'linear-gradient(135deg, #38bdf8, #6366f1)' }}>
        {ativo && c.linha[l].hp[c.linha[l].ativo] > 0 && (
          <img src={artworkUrl(ativo.dex)} alt="" className={`absolute bottom-0 h-[78%] object-contain opacity-90 ${l === 'a' ? 'right-0 -scale-x-100' : 'left-0'}`} />
        )}
        <div className={`relative flex items-center gap-2 ${l === 'b' ? 'flex-row-reverse' : ''}`}>
          <Retrato lado={c.batalha[l]} tam={84} forma="circulo" borda="#fff" fundo="#ffffff55" />
          <Nome fim={c.fim} lado={c.batalha[l]} alinhar={l === 'a' ? 'left' : 'right'} />
        </div>
        <div className={`relative mt-auto flex gap-1.5 ${l === 'b' ? 'flex-row-reverse' : ''}`}>
          {SEIS.map((i) => <Slot key={i} c={c} lado={l} i={i} forma="circulo" tam={40} tema={tema} />)}
        </div>
      </div>
    )
  }
  return (
    <div className="relative rounded-2xl overflow-hidden border border-slate-700 flex flex-wrap">
      {lado('a')}
      {lado('b')}
      <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
        <Marcador c={c}>
          {(t) => (
            <div className="w-24 h-24 rounded-full border-[6px] border-white flex items-center justify-center text-white font-black text-xl shadow-xl" style={{ background: 'conic-gradient(#f97316, #ec4899, #8b5cf6, #38bdf8, #22c55e, #facc15, #f97316)' }}>
              <span className="px-2 rounded bg-slate-950/70">{t}</span>
            </div>
          )}
        </Marcador>
      </div>
    </div>
  )
}

const ESTILO: Record<Exclude<EstiloPartida, 'johto'>, (p: { c: Cena }) => ReactNode> = { indigo: Indigo, laranja: Laranja, hoenn: Hoenn, sinnoh: Sinnoh, unova: Unova, kalos: Kalos, alola: Alola }

/** Destaque da partida do jogador no estilo escolhido nas Configurações (ou o passado em `estilo`). */
export function Confronto({ batalha, passo, fim, estilo }: { batalha: Batalha; passo: number; fim: boolean; estilo?: EstiloPartida }) {
  const escolhido = useConfig((s) => s.estiloPartida)
  const id = estilo ?? escolhido
  const c = useCena(batalha, passo, fim)
  if (id === 'johto' || !(id in ESTILO)) return <ConfrontoJohto batalha={batalha} passo={passo} fim={fim} />
  const Estilo = ESTILO[id]
  return <Estilo c={c} />
}
