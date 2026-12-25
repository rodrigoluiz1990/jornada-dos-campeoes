import { LADOS, VAGAS, type Cena, type Lado } from './cena'
import { FiltroTons, NomeSvg, PokemonSvg, Quadro, RetratoSvg } from './pecas'
import { useIds } from './useIds'

const RETRATO = { a: { x: 12, cor: '#c5141c' }, b: { x: 668, cor: '#1c7a50' } }
const COLUNA = { a: 307, b: 469 }

/**
 * Liga Laranja, como no placar do anime: fundo preto com os painéis azuis embaixo, retratos nos cantos de cima e duas
 * colunas de quadros: creme com o Pokémon em cores de pé, azul-acinzentado com ele a traço no nocaute.
 */
export default function Laranja({ c }: { c: Cena }) {
  const [uid, url] = useIds()
  const quadro = (l: Lado, i: number) => {
    const estado = c.estado(l, i)
    const [x, y] = [COLUNA[l], 10 + i * 89]
    const vivo = estado === 'ativo' || estado === 'normal'
    return (
      <g key={`${l}${i}`}>
        <clipPath id={`${uid}-${l}${i}`}>
          <rect x={x} y={y} width="124" height="82" rx="9" />
        </clipPath>
        {estado === 'ativo' && <rect x={x} y={y} width="124" height="82" rx="9" fill="#ffd36b" filter={url('brilho')} />}
        <rect x={x} y={y} width="124" height="82" rx="9" fill={vivo ? url(estado === 'ativo' ? 'aceso' : 'creme') : estado === 'vazio' ? '#23243a' : '#3d3e60'} />
        {(vivo || estado === 'ko') && (
          <g clipPath={url(`${l}${i}`)}>
            <PokemonSvg c={c} lado={l} i={i} x={x + 62} y={y + 41} l={116} a={76} filtro={vivo ? undefined : url('traco')} />
          </g>
        )}
        <rect x={x} y={y} width="124" height="82" rx="9" fill="none" stroke={estado === 'ativo' ? '#ff9d2b' : '#0d0f16'} strokeWidth={estado === 'ativo' ? 5 : 2} />
      </g>
    )
  }
  return (
    <Quadro c={c} caixa="0 0 900 553" fundo="#15181c" resultado="82%">
      <defs>
        <FiltroTons id={`${uid}-traco`} tons={['#1b1b33', '#3c3d62', '#51537e', '#696c9a']} contorno="#15152a" />
        <linearGradient id={`${uid}-azul`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0a2590" />
          <stop offset="1" stopColor="#1236b4" />
        </linearGradient>
        <radialGradient id={`${uid}-creme`} cx=".5" cy=".45" r=".75">
          <stop offset="0" stopColor="#fbf3d2" />
          <stop offset="1" stopColor="#ecd9a0" />
        </radialGradient>
        <radialGradient id={`${uid}-aceso`} cx=".5" cy=".45" r=".75">
          <stop offset="0" stopColor="#fffbe6" />
          <stop offset="1" stopColor="#ffdf8a" />
        </radialGradient>
        <filter id={`${uid}-brilho`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
      </defs>
      {LADOS.map((l) => (
        <g key={l}>
          <path
            transform={l === 'b' ? 'translate(900 0) scale(-1 1)' : undefined}
            d="M-600 150L0 252L190 292Q238 303 241 345L262 640H-600z"
            fill={url('azul')}
            stroke="#07124a"
            strokeWidth={4}
          />
          <rect x={RETRATO[l].x} y="10" width="220" height="177" fill={RETRATO[l].cor} />
          <RetratoSvg lado={c.batalha[l]} x={RETRATO[l].x} y={10} l={220} a={177} />
          <rect x={RETRATO[l].x} y="10" width="220" height="177" fill="none" stroke="#e6dcc0" strokeWidth={5} />
          <NomeSvg lado={c.batalha[l]} fim={c.fim} x={RETRATO[l].x + 110} y={220} largura={215} tam={22} />
        </g>
      ))}
      {[[287, 230], [614, 142], [290, 500], [612, 320], [613, 500]].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2.5" fill="#6fa4d8" opacity=".8" />
      ))}
      {VAGAS.flatMap((i) => LADOS.map((l) => quadro(l, i)))}
    </Quadro>
  )
}
