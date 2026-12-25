import { LADOS, VAGAS, noMeio, type Cena, type Lado } from './cena'
import { FiltroTons, NomeSvg, PokebolaSvg, PokemonSvg, Quadro, RetratoSvg } from './pecas'
import { useIds } from './useIds'

const CARTAO = { a: 176, b: 512 }
/** Feixes de luz do fundo: caminho, cor e largura. */
const FEIXES: [string, string, number][] = [
  ['M-600 250C-100 330 150 120 460 210S900 90 1500 190', '#1fb8cf', 16],
  ['M-600 330C0 200 220 340 460 260S950 330 1500 210', '#e2622a', 9],
  ['M-600 300C-50 360 250 210 470 250S820 360 1500 300', '#37d6e6', 7],
  ['M-600 210C50 140 260 300 480 230S900 220 1500 330', '#f08a4a', 5],
  ['M-600 370C0 300 300 380 520 310S980 280 1500 390', '#1593b0', 12],
  ['M-600 400C80 380 300 260 520 340S900 390 1500 260', '#d2491c', 6],
]

/**
 * Liga Unova, como no placar do anime: moldura metálica, fundo escuro com feixes de luz, os retratos em cartões altos de
 * luz ciano com reflexo e uma coluna de círculos por lado: azuis de pé, o em campo maior e dourado, cinza no nocaute.
 */
export default function Unova({ c }: { c: Cena }) {
  const [uid, url] = useIds()
  const circulo = (l: Lado, vaga: number) => {
    const i = noMeio(c, vaga)
    const estado = i < 0 ? 'vazio' : c.estado(l, i)
    const ativo = estado === 'ativo'
    const [x, y, r] = [l === 'a' ? 92 : 808, 92 + vaga * 76, ativo ? 46 : 31]
    const visivel = ativo || estado === 'normal' || estado === 'ko'
    const luz = ativo ? '#ffc02e' : estado === 'ko' || estado === 'vazio' ? '#5d7382' : '#2f9df0'
    return (
      <g key={`${l}${vaga}`} opacity={estado === 'vazio' ? 0.4 : 1}>
        <clipPath id={`${uid}-${l}${vaga}`}>
          <circle cx={x} cy={y} r={r} />
        </clipPath>
        <circle cx={x} cy={y} r={r + 1} fill="none" stroke={luz} strokeWidth={9} filter={url('brilho')} />
        <circle cx={x} cy={y} r={r} fill={{ ativo: url('sol'), normal: url('orbe'), ko: '#2b3238', oculto: url('orbe'), vazio: '#10161d' }[estado]} />
        {estado === 'oculto' && <PokebolaSvg x={x} y={y} r={19} />}
        {visivel && (
          <g clipPath={url(`${l}${vaga}`)}>
            <PokemonSvg c={c} lado={l} i={i} x={x} y={y} l={r * 1.66} a={r * 1.62} filtro={estado === 'ko' ? 'grayscale(1)' : estado === 'normal' ? url('azulado') : undefined} opacidade={estado === 'ko' ? 0.45 : 1} />
          </g>
        )}
        <circle cx={x} cy={y} r={r} fill="none" stroke={luz} strokeWidth={ativo ? 5 : 3.5} />
        <circle cx={x} cy={y} r={r - 1} fill="none" stroke="#fff" strokeOpacity={ativo ? 0.7 : 0.4} strokeWidth={1.4} />
      </g>
    )
  }
  return (
    <Quadro c={c} caixa="0 24 900 530" fundo="#1b1620" resultado="50%">
      <defs>
        <FiltroTons id={`${uid}-azulado`} tons={['#0a2a66', '#1d6fc4', '#59baf5', '#c8f1ff']} contorno="#08204e" />
        <radialGradient id={`${uid}-orbe`}>
          <stop offset="0" stopColor="#1c62b0" />
          <stop offset="1" stopColor="#0a2350" />
        </radialGradient>
        <radialGradient id={`${uid}-sol`}>
          <stop offset="0" stopColor="#ffd98c" />
          <stop offset="1" stopColor="#ee7f16" />
        </radialGradient>
        <linearGradient id={`${uid}-fundo`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a1822" />
          <stop offset=".45" stopColor="#33202c" />
          <stop offset="1" stopColor="#0d0f16" />
        </linearGradient>
        <linearGradient id={`${uid}-cartao`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0c4f86" />
          <stop offset=".5" stopColor="#1883b4" />
          <stop offset="1" stopColor="#0a3f6d" />
        </linearGradient>
        <linearGradient id={`${uid}-some`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".38" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <mask id={`${uid}-reflexo`} maskUnits="userSpaceOnUse" x="150" y="456" width="600" height="70">
          <rect x="150" y="456" width="600" height="64" fill={url('some')} />
        </mask>
        <filter id={`${uid}-brilho`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="6" />
        </filter>
        <filter id={`${uid}-feixe`} x="-5%" y="-80%" width="110%" height="260%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
      </defs>
      <rect x="-700" y="-60" width="2300" height="700" fill={url('fundo')} />
      <g fill="none">
        {FEIXES.map(([d, cor, g]) => (
          <g key={d}>
            <path d={d} stroke={cor} strokeWidth={g * 2} strokeOpacity={0.55} filter={url('feixe')} />
            <path d={d} stroke={cor} strokeWidth={g * 0.35} strokeOpacity={0.9} />
          </g>
        ))}
        {[56, 64, 128, 836, 846].map((x, k) => (
          <path key={x} d={`M${x} ${k % 2 ? 30 : -40}V620`} stroke="#e8743a" strokeWidth={k % 2 ? 1.5 : 3} strokeOpacity={0.55} />
        ))}
        <path d="M510 -10L404 600" stroke="#fff" strokeOpacity={0.35} strokeWidth={11} filter={url('brilho')} />
        <path d="M510 -10L404 600" stroke="#e9ecef" strokeOpacity={0.85} strokeWidth={5} />
      </g>
      {LADOS.map((l) => {
        const x = CARTAO[l]
        return (
          <g key={l}>
            <rect x={x} y="126" width="212" height="322" fill="none" stroke="#38dff2" strokeWidth={14} filter={url('brilho')} opacity=".75" />
            <rect x={x} y="126" width="212" height="322" fill={url('cartao')} />
            <rect x={x + 26} y="154" width="160" height="294" fill="#0b2f5c" fillOpacity=".55" stroke="#4fe3f5" strokeOpacity=".7" strokeWidth={5} />
            <RetratoSvg lado={c.batalha[l]} x={x + 6} y={150} l={200} a={294} />
            <rect x={x} y="126" width="212" height="322" fill="none" stroke="#7ff0fb" strokeWidth={6} />
            <path d={`M${x} 146V126H${x + 20}M${x + 192} 126H${x + 212}V146M${x} 428V448H${x + 20}M${x + 192} 448H${x + 212}V428`} fill="none" stroke="#e8feff" strokeWidth={9} />
            {/* Reflexo do cartão no chão. */}
            <g mask={url('reflexo')}>
              <g transform="translate(0 908) scale(1 -1)">
                <rect x={x} y="126" width="212" height="322" fill={url('cartao')} stroke="#7ff0fb" strokeWidth={6} />
                <RetratoSvg lado={c.batalha[l]} x={x + 6} y={150} l={200} a={294} />
              </g>
            </g>
            <NomeSvg lado={c.batalha[l]} fim={c.fim} x={x + 106} y={492} largura={235} tam={23} cor="#eafcff" contorno="#0b2236" />
          </g>
        )
      })}
      <circle cx="450" cy="292" r="52" fill="#dff7ff" opacity=".5" filter={url('brilho')} />
      <PokebolaSvg x={450} y={292} r={47} opacidade={0.95} />
      {VAGAS.flatMap((v) => LADOS.map((l) => circulo(l, v)))}
    </Quadro>
  )
}
