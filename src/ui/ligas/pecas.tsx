import type { ReactNode } from 'react'
import { adornoInfo, imagemAdorno } from '../../data/adornos'
import { spriteHdUrl } from '../../data/especies'
import type { LadoBatalha } from '../../game/modelo'
import { PlacarFinal } from '../confronto'
import { formaNoPasso } from '../pokemonNoPasso'
import { useCaixaVisivel } from '../useCaixaVisivel'
import type { Cena, Lado } from './cena'

// Peças comuns dos placares das ligas (desenhos em SVG, em src/ui/ligas).

/** Caixa do placar: o desenho centralizado (o que passa das bordas dele preenche a caixa) e, no fim, o resultado por cima. `pontas`: o que fica preso às laterais da caixa. */
export function Quadro({ c, caixa, fundo, className = '', resultado = '50%', pontas, children }: { c: Cena; caixa: string; fundo: string; className?: string; resultado?: string; pontas?: ReactNode; children: ReactNode }) {
  return (
    <div className={`relative rounded-2xl overflow-hidden ${className}`} style={{ background: fundo }}>
      <svg viewBox={caixa} className="block w-full max-w-[720px] mx-auto overflow-visible" role="img" aria-label={`${c.batalha.a.nome} × ${c.batalha.b.nome}`}>
        {children}
      </svg>
      {pontas}
      {c.fim && (
        <div className="absolute left-1/2 -translate-x-1/2 -translate-y-1/2 w-32 max-sm:scale-[.65] rounded-xl bg-slate-950 shadow-lg" style={{ top: resultado }}>
          <PlacarFinal venceu={c.batalha.vencedor === 'a'} vencedor={c.batalha.assistida ? c.batalha[c.batalha.vencedor].nome : undefined} pontosA={c.pontos('a')} pontosB={c.pontos('b')} destaque={c.batalha.destaque} />
        </div>
      )}
    </div>
  )
}

export function PokebolaSvg({ x, y, r, opacidade = 1 }: { x: number; y: number; r: number; opacidade?: number }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke="#111" strokeWidth={r * 0.13} opacity={opacidade}>
      <circle r={r} fill="#fff" />
      <path d={`M${-r} 0A${r} ${r} 0 0 1 ${r} 0z`} fill="#ee1c25" />
      <path d={`M${-r} 0H${r}`} strokeWidth={r * 0.2} />
      <circle r={r * 0.32} fill="#fff" />
      <circle r={r * 0.14} fill="#fff" strokeWidth={r * 0.07} />
    </g>
  )
}

/**
 * Pokémon da equipe centralizado em (x, y), com a parte visível cabendo em `l` × `a`. O lado A olha para a direita.
 * `filtro`: filtro CSS ou `url(#...)`.
 */
export function PokemonSvg({ c, lado, i, x, y, l, a, filtro, opacidade }: { c: Cena; lado: Lado; i: number; x: number; y: number; l: number; a: number; filtro?: string; opacidade?: number }) {
  const p = c.batalha[lado].equipe[i]
  // A forma daquele passo: antes de evoluir na batalha, a anterior; megaevoluído, a Mega.
  const forma = formaNoPasso(p, c.passo)
  const adorno = forma.adorno ? adornoInfo(forma.adorno) : undefined
  const url = adorno ? imagemAdorno(adorno, p.shiny) : spriteHdUrl(forma.dex, p.shiny)
  const cx = useCaixaVisivel(url, true) ?? { x: 0, y: 0, l: 1, a: 1 }
  const d = Math.min(l / cx.l, a / cx.a)
  return (
    <image
      href={url}
      x={-(cx.x + cx.l / 2) * d}
      y={-(cx.y + cx.a / 2) * d}
      width={d}
      height={d}
      transform={`translate(${x} ${y})${lado === 'a' ? ' scale(-1 1)' : ''}`}
      style={{ filter: filtro, opacity: opacidade }}
    />
  )
}

/** Filtro que redesenha a imagem em poucos tons (do mais escuro ao mais claro), com contorno, como um desenho a traço. */
export function FiltroTons({ id, tons, contorno }: { id: string; tons: string[]; contorno: string }) {
  const canal = (k: number) => tons.map((t) => (parseInt(t.slice(1 + k * 2, 3 + k * 2), 16) / 255).toFixed(3)).join(' ')
  return (
    <filter id={id} x="-5%" y="-5%" width="110%" height="110%" colorInterpolationFilters="sRGB">
      <feColorMatrix in="SourceGraphic" type="matrix" values=".3 .59 .11 0 0 .3 .59 .11 0 0 .3 .59 .11 0 0 0 0 0 1 0" result="cinza" />
      <feComponentTransfer in="cinza" result="tons">
        <feFuncR type="table" tableValues={canal(0)} />
        <feFuncG type="table" tableValues={canal(1)} />
        <feFuncB type="table" tableValues={canal(2)} />
      </feComponentTransfer>
      <feMorphology in="SourceAlpha" operator="dilate" radius="1.4" result="borda" />
      <feFlood floodColor={contorno} />
      <feComposite in2="borda" operator="in" result="traco" />
      <feMerge>
        <feMergeNode in="traco" />
        <feMergeNode in="tons" />
      </feMerge>
    </filter>
  )
}

/** Foto do treinador preenchendo um retângulo (o recorte em outra forma fica por conta de quem usa). */
export function RetratoSvg({ lado, x, y, l, a }: { lado: LadoBatalha; x: number; y: number; l: number; a: number }) {
  return <image href={lado.avatar} x={x} y={y} width={l} height={a} preserveAspectRatio="xMidYMin slice" />
}

/** Nome e rank do treinador, com o quanto subiu ou desceu no fim. Nomes longos são apertados para caber em `largura`. */
export function NomeSvg({ lado, fim, x, y, largura = 400, tam = 21, cor = '#fff', contorno = '#000' }: { lado: LadoBatalha; fim: boolean; x: number; y: number; largura?: number; tam?: number; cor?: string; contorno?: string }) {
  const mudou = fim && lado.rank !== undefined && lado.rankDepois !== undefined ? lado.rankDepois - lado.rank : 0
  const rank = lado.rank !== undefined ? `  #${lado.rank}` : ''
  const mudanca = mudou !== 0 ? `  ${mudou < 0 ? '▲' : '▼'}${Math.abs(mudou)}` : ''
  const estimada = (lado.nome.length + (rank.length + mudanca.length) * 0.8) * tam * 0.6
  const aperto = estimada > largura ? { textLength: largura, lengthAdjust: 'spacingAndGlyphs' as const } : {}
  return (
    <text x={x} y={y} textAnchor="middle" fontSize={tam} fontWeight={900} fill={cor} stroke={contorno} strokeWidth={4} paintOrder="stroke" strokeLinejoin="round" {...aperto}>
      {lado.nome}
      {rank && <tspan fontSize={tam * 0.8} fillOpacity={0.8}>{rank}</tspan>}
      {mudanca && <tspan fontSize={tam * 0.8} fill={mudou < 0 ? '#6ee7a0' : '#ff9aa6'}>{mudanca}</tspan>}
    </text>
  )
}
