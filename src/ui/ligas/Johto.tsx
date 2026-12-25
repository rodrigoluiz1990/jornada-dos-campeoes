import { ehClara, useConfig } from '../../store/config'
import { LADOS, VAGAS, type Cena, type Lado } from './cena'
import { FiltroTons, NomeSvg, PokemonSvg, Quadro, RetratoSvg } from './pecas'
import { useIds } from './useIds'

const CORES = { a: '#c8393f', b: '#3f9140' }
const X = { a: 447, b: 453 }
const CENTRO = 36

const ponto = (ang: number, r: number) => `${(450 + r * Math.cos(ang)).toFixed(1)},${(CENTRO + r * Math.sin(ang)).toFixed(1)}`

/** Molduras em duas colunas desencontradas, encaixadas aos pares pelos cantos cortados (lado esquerdo; o direito é o espelho). */
const moldura = (i: number) => {
  const y = 146 + Math.floor(i / 2) * 159
  return i % 2 === 0
    ? { pontos: `20,${y} 160,${y} 160,${y + 47} 119,${y + 90} 20,${y + 90}`, x: 86, y: y + 45 }
    : { pontos: `167,${y + 54} 264,${y + 54} 264,${y + 145} 126,${y + 145} 126,${y + 97}`, x: 199, y: y + 100 }
}

/**
 * Liga Johto, como no placar do anime: a roda vermelha e verde no alto entre os painéis dos treinadores (cada fatia é um
 * Pokémon e apaga no nocaute) e a grade de 1 a 6: em cores de pé, laranja em campo e a traço, em azul, os nocauteados.
 */
export default function Johto({ c }: { c: Cena }) {
  const [uid, url] = useIds()
  const cor = useConfig((s) => s.fundoPartida)
  const fundo = cor || '#33353b'
  const claro = ehClara(fundo)
  const traco = claro ? '#334155' : '#ece5b5'
  const n = c.posicoes.length

  const caixa = (l: Lado, i: number) => {
    const estado = c.estado(l, i)
    const m = moldura(i)
    const x = l === 'a' ? m.x : 900 - m.x
    const espelho = l === 'b' ? 'translate(900 0) scale(-1 1)' : undefined
    const miolo = { ativo: url('fogo'), normal: '#75767a', ko: '#4a4e68', oculto: '#464a60', vazio: '#3c3f4c' }[estado]
    return (
      <g key={`${l}${i}`}>
        <clipPath id={`${uid}-${l}${i}`}>
          <polygon points={m.pontos} transform={espelho} />
        </clipPath>
        {estado === 'ativo' && <polygon points={m.pontos} transform={espelho} fill="#ff9a2e" filter={url('brilho')} />}
        <polygon points={m.pontos} transform={espelho} fill={miolo} />
        {(estado === 'ativo' || estado === 'normal' || estado === 'ko') && (
          <g clipPath={url(`${l}${i}`)}>
            <PokemonSvg c={c} lado={l} i={i} x={x} y={m.y + 3} l={136} a={96} filtro={estado === 'ko' ? url('traco') : undefined} />
          </g>
        )}
        <polygon points={m.pontos} transform={espelho} fill="none" stroke={estado === 'ativo' ? '#ffd9a0' : '#22242c'} strokeWidth={3} />
      </g>
    )
  }

  return (
    <Quadro c={c} caixa="0 0 900 625" fundo={fundo} resultado="72%">
      <defs>
        <FiltroTons id={`${uid}-traco`} tons={['#23263a', '#4c5478', '#6d779f', '#8c97bd']} contorno="#1c1f30" />
        <linearGradient id={`${uid}-fogo`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f78a1c" />
          <stop offset="1" stopColor="#ffb648" />
        </linearGradient>
        <filter id={`${uid}-brilho`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="8" />
        </filter>
        <clipPath id={`${uid}-faixa`}>
          <rect x="-600" y="0" width="2100" height="129" />
        </clipPath>
      </defs>
      <g clipPath={url('faixa')}>
        {LADOS.map((l) => (
          <g key={l}>
            <rect x={l === 'a' ? -600 : 450} y="0" width="1050" height="129" fill={CORES[l]} />
            <RetratoSvg lado={c.batalha[l]} x={l === 'a' ? 32 : 678} y={-6} l={190} a={190} />
          </g>
        ))}
        {/* Faixas em arco em volta da roda. */}
        <circle cx="450" cy={CENTRO} r="184" fill={fundo} />
        {LADOS.map((l) => (
          <path key={l} d={`M${X[l]} ${CENTRO - 142}A142 142 0 0 ${l === 'a' ? 0 : 1} ${X[l]} ${CENTRO + 142}`} fill="none" stroke={CORES[l]} strokeWidth={46} />
        ))}
        <circle cx="450" cy={CENTRO} r="118" fill={fundo} />
        <path d={`M400 129L420 ${CENTRO}H480L500 129z`} fill={fundo} />
      </g>
      {VAGAS.flatMap((k) =>
        LADOS.map((l, j) => {
          const a0 = ((k * 2 + j) * Math.PI) / 6 - Math.PI / 2
          const caiu = c.estado(l, k % n) === 'ko' || k % n >= c.batalha[l].equipe.length
          return <path key={`${l}${k}`} d={`M450,${CENTRO}L${ponto(a0, 95)}A95 95 0 0 1 ${ponto(a0 + Math.PI / 6, 95)}z`} fill={caiu ? '#4a4e58' : CORES[l]} stroke="#1d1e22" strokeWidth={2.5} />
        }),
      )}
      <circle cx="450" cy={CENTRO} r="36" fill="#f3efc4" stroke="#1d1e22" strokeWidth={3} />
      <text x="450" y={CENTRO + 9} textAnchor="middle" fontSize={27} fontWeight={900} fill="#26272c">
        {`${c.pontos('a')}×${c.pontos('b')}`}
      </text>
      {LADOS.map((l) => (
        <NomeSvg key={l} lado={c.batalha[l]} fim={c.fim} x={l === 'a' ? 372 : 528} y={166} largura={150} tam={18} cor={traco} contorno={fundo} />
      ))}
      {VAGAS.map((i) => {
        const y = 205 + Math.floor(i / 2) * 159 + (i % 2) * 56
        return (
          <g key={i} stroke={traco} strokeWidth={3}>
            <path d={`M300 ${y}H418M482 ${y}H600`} strokeOpacity={i < n ? 0.9 : 0.35} />
            <text x="450" y={y + 13} textAnchor="middle" fontSize={36} fontWeight={600} fill={traco} fillOpacity={i < n ? 1 : 0.4} stroke="none">
              {i + 1}
            </text>
          </g>
        )
      })}
      {VAGAS.flatMap((i) => LADOS.map((l) => caixa(l, i)))}
    </Quadro>
  )
}
