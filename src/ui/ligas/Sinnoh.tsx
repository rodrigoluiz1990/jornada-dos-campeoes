import { LADOS, VAGAS, noMeio, type Cena, type Lado } from './cena'
import { NomeSvg, PokebolaSvg, PokemonSvg, Quadro, RetratoSvg } from './pecas'
import { useIds } from './useIds'

// Meio anel do lado esquerdo (o direito é o espelho): os vértices de fora e de dentro das seis placas e o centro delas.
const FORA = [[375, 43], [232, 43], [106, 140], [60, 277], [106, 412], [232, 510], [375, 510]]
const DENTRO = [[338, 142], [264, 142], [190, 195], [165, 277], [190, 358], [264, 411], [338, 411]]
const CENTROS = [[301, 92], [197, 129], [128, 214], [128, 340], [197, 424], [301, 461]]

/** Pena: uma lâmina curva da base (x, y), na direção `ang` (graus), com `t` de comprimento e `g` de largura. */
const pena = (x: number, y: number, ang: number, t: number, g: number) => {
  const r = (ang * Math.PI) / 180
  const p = (d: number, lateral: number) => `${(x + Math.cos(r) * d - Math.sin(r) * lateral).toFixed(1)} ${(y + Math.sin(r) * d + Math.cos(r) * lateral).toFixed(1)}`
  return `M${p(0, -g / 2)}Q${p(t * 0.6, -g * 0.95)} ${p(t, g * 0.5)}Q${p(t * 0.55, g * 0.75)} ${p(0, g / 2)}z`
}
/** As penas compridas que passam do anel e o leque de dentro, atrás do retrato. */
const PENAS_FORA = [[190, 90, 218, 310, 34], [170, 118, 209, 300, 34], [150, 150, 201, 270, 32], [130, 185, 193, 230, 30], [115, 215, 184, 190, 26], [105, 245, 175, 150, 22]]
const PENAS_DENTRO = Array.from({ length: 17 }, (_, k) => [300, 262, 262 - k * 11.5, 158 + Math.sin(k * 1.7) * 8 + (k > 9 ? (k - 9) * 5 : 0), 27])

// Riscos claros da grade em perspectiva do fundo e as faíscas.
const RISCOS = [
  ...Array.from({ length: 11 }, (_, k) => `M${-420 + k * 170} -40Q${-200 + k * 130} 250 ${-560 + k * 210} 620`),
  ...Array.from({ length: 8 }, (_, k) => `M-600 ${-60 + k * 95}Q450 ${k * 62 + 40} 1500 ${-190 + k * 110}`),
]

/**
 * Liga Sinnoh, como no placar do anime: fundo de fogo, as asas brancas e o anel de placas douradas em volta dos retratos;
 * o Pokémon em campo num círculo dourado, os nocauteados em silhueta preta.
 */
export default function Sinnoh({ c }: { c: Cena }) {
  const [uid, url] = useIds()
  const espelho = (l: Lado) => (l === 'b' ? 'translate(900 0) scale(-1 1)' : undefined)
  const circulo = (l: Lado, vaga: number) => {
    const i = noMeio(c, vaga)
    const estado = i < 0 ? 'vazio' : c.estado(l, i)
    const [x0, y] = CENTROS[vaga]
    const x = l === 'a' ? x0 : 900 - x0
    const visivel = estado === 'ativo' || estado === 'normal' || estado === 'ko'
    return (
      <g key={`${l}${vaga}`}>
        <clipPath id={`${uid}-${l}${vaga}`}>
          <circle cx={x} cy={y} r="38" />
        </clipPath>
        {estado === 'ativo' && <circle cx={x} cy={y} r="42" fill="#ffe14a" filter={url('brilho')} />}
        <circle cx={x} cy={y} r="38" fill={{ ativo: url('sol'), normal: url('prata'), ko: '#77756f', oculto: '#080706', vazio: '#080706' }[estado]} stroke="#4a3517" strokeWidth={2.5} />
        {visivel && (
          <g clipPath={url(`${l}${vaga}`)}>
            <PokemonSvg c={c} lado={l} i={i} x={x} y={y + 1} l={68} a={66} filtro={estado === 'ko' ? 'brightness(0)' : undefined} />
          </g>
        )}
      </g>
    )
  }
  return (
    <Quadro c={c} caixa="0 0 900 563" fundo="#5a1604" resultado="49%">
      <defs>
        <radialGradient id={`${uid}-fogo`} gradientUnits="userSpaceOnUse" cx="450" cy="275" r="620">
          <stop offset="0" stopColor="#ffb43c" />
          <stop offset=".22" stopColor="#f4720f" />
          <stop offset=".55" stopColor="#a83306" />
          <stop offset="1" stopColor="#3a0c02" />
        </radialGradient>
        <linearGradient id={`${uid}-ouro`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e3c98d" />
          <stop offset=".5" stopColor="#b98f4c" />
          <stop offset="1" stopColor="#8a6128" />
        </linearGradient>
        <linearGradient id={`${uid}-filete`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff6cf" />
          <stop offset=".5" stopColor="#e6bd66" />
          <stop offset="1" stopColor="#fff0b8" />
        </linearGradient>
        <linearGradient id={`${uid}-pena`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#cfccd0" />
        </linearGradient>
        <radialGradient id={`${uid}-sol`}>
          <stop offset="0" stopColor="#fff7a8" />
          <stop offset="1" stopColor="#f2bd17" />
        </radialGradient>
        <radialGradient id={`${uid}-prata`}>
          <stop offset="0" stopColor="#e8e6e0" />
          <stop offset="1" stopColor="#98958c" />
        </radialGradient>
        <radialGradient id={`${uid}-retrato`}>
          <stop offset="0" stopColor="#ffe27a" />
          <stop offset="1" stopColor="#f08a12" />
        </radialGradient>
        <filter id={`${uid}-brilho`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <filter id={`${uid}-leve`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.5" />
        </filter>
      </defs>
      <rect x="-700" y="-60" width="2300" height="700" fill={url('fogo')} />
      <g fill="none" stroke="#ffc65a">
        {RISCOS.map((d, k) => (
          <g key={d}>
            <path d={d} strokeWidth={5} strokeOpacity={0.22} filter={url('leve')} />
            <path d={d} strokeWidth={1.4} strokeOpacity={0.35 + (k % 3) * 0.12} />
          </g>
        ))}
      </g>
      {LADOS.map((l) => (
        <g key={l}>
          <g transform={espelho(l)} strokeLinejoin="round">
            {[...PENAS_FORA, ...PENAS_DENTRO].map(([x, y, ang, t, g]) => (
              <path key={`${y}-${ang}`} d={pena(x, y, ang, t, g)} fill={url('pena')} stroke="#a8a2a6" strokeWidth={1.6} />
            ))}
            {VAGAS.map((k) => {
              const pontos = [FORA[k], FORA[k + 1], DENTRO[k + 1], DENTRO[k]].join(' ')
              return (
                <g key={k}>
                  <polygon points={pontos} fill={url('ouro')} stroke="#5b3a10" strokeWidth={9} />
                  <polygon points={pontos} fill="none" stroke={url('filete')} strokeWidth={5.5} />
                </g>
              )
            })}
          </g>
          <rect x={l === 'a' ? 238 : 534} y="194" width="128" height="166" fill={url('retrato')} />
          <RetratoSvg lado={c.batalha[l]} x={l === 'a' ? 238 : 534} y={194} l={128} a={166} />
          <rect x={l === 'a' ? 238 : 534} y="194" width="128" height="166" fill="none" stroke="#5b3a10" strokeWidth={9} />
          <rect x={l === 'a' ? 238 : 534} y="194" width="128" height="166" fill="none" stroke={url('filete')} strokeWidth={5} />
          <NomeSvg lado={c.batalha[l]} fim={c.fim} x={l === 'a' ? 302 : 598} y={391} largura={150} tam={18} contorno="#4a1604" />
        </g>
      ))}
      <circle cx="450" cy="277" r="60" fill="#ffe7a8" opacity=".55" filter={url('brilho')} />
      <PokebolaSvg x={450} y={277} r={50} opacidade={0.82} />
      <ellipse cx="432" cy="250" rx="20" ry="11" fill="#fff" opacity=".55" transform="rotate(-32 432 250)" />
      {VAGAS.flatMap((v) => LADOS.map((l) => circulo(l, v)))}
    </Quadro>
  )
}
