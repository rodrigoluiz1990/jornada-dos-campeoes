import { LADOS, VAGAS, type Cena, type Lado } from './cena'
import { Quadro, RetratoSvg } from './pecas'
import { useIds } from './useIds'

const CREME = '#cbc3ac'
/** Desenho do lado esquerdo (na folha de 900 de largura); o direito é o espelho. */
const MOLDURA = '70,-20 268,-20 335,98 335,210 196,206 70,130'
const LUZ = '282,-20 446,-20 446,101 351,101'
const CORES = {
  a: { fundo: '#8c0a10', barra: '#650a0c', acesa: '#f3151c', luz: '#ff3138' },
  b: { fundo: '#0b4a1d', barra: '#06300f', acesa: '#5fe3c8', luz: '#74ecd4' },
}

/**
 * Liga Indigo, como no placar do anime: fundo preto com contornos creme, retratos em painéis de cantos cortados, as duas
 * luzes no alto (com os pontos) e uma barra inclinada por Pokémon: acesa em campo, escura de pé e apagada no nocaute.
 */
export default function Indigo({ c }: { c: Cena }) {
  const [uid, url] = useIds()
  const espelho = (lado: Lado) => (lado === 'b' ? 'translate(945 0) scale(-1 1)' : undefined)
  return (
    <Quadro c={c} caixa="40 -10 865 600" fundo="#050505" resultado="21%">
      <defs>
        <filter id={`${uid}-luz`} x="-60%" y="-60%" width="220%" height="220%">
          <feGaussianBlur stdDeviation="13" />
        </filter>
        <clipPath id={`${uid}-moldura`}>
          <polygon points={MOLDURA} />
        </clipPath>
        <radialGradient id={`${uid}-sombra`} cx=".5" cy=".45" r=".7">
          <stop offset=".45" stopOpacity="0" />
          <stop offset="1" stopOpacity=".55" />
        </radialGradient>
      </defs>
      {LADOS.map((l) => (
        <g key={l}>
          <g transform={espelho(l)} strokeLinejoin="round">
            {/* Luz do alto: brilho em volta e o vidro aceso. */}
            <polygon points={LUZ} fill={CORES[l].luz} filter={url('luz')} opacity=".7" />
            <polygon points={LUZ} fill={CORES[l].luz} stroke={l === 'a' ? '#ff9a92' : '#c9fff2'} strokeWidth={5} />
            <polygon points={MOLDURA} fill={CORES[l].fundo} />
          </g>
          <g clipPath={url(`moldura`)} transform={espelho(l)}>
            <g transform={l === 'b' ? 'translate(405 0) scale(-1 1)' : undefined}>
              <RetratoSvg lado={c.batalha[l]} x={92} y={-2} l={222} a={222} />
            </g>
          </g>
          <g transform={espelho(l)} strokeLinejoin="round">
            <polygon points={MOLDURA} fill={url('sombra')} stroke={CREME} strokeWidth={8} />
            {VAGAS.map((i) => {
              const y = 152 + i * 58
              const estado = c.estado(l, i)
              const pontos = `74,${y} 198,${y + 76} 198,${y + 122} 74,${y + 46}`
              const apagada = estado === 'ko' || estado === 'vazio'
              return (
                <g key={i}>
                  {estado === 'ativo' && <polygon points={pontos} fill={CORES[l].acesa} filter={url('luz')} opacity=".8" />}
                  <polygon points={pontos} fill={estado === 'ativo' ? CORES[l].acesa : apagada ? '#0c0b0a' : CORES[l].barra} stroke={CREME} strokeOpacity={apagada ? 0.32 : 1} strokeWidth={7} />
                </g>
              )
            })}
          </g>
          {!c.fim && (
            <text x={l === 'a' ? 402 : 543} y={74} textAnchor="middle" fontSize={62} fontWeight={900} fill="#fff" stroke={l === 'a' ? '#7d0a0e' : '#0c5a49'} strokeWidth={7} paintOrder="stroke">
              {c.pontos(l)}
            </text>
          )}
        </g>
      ))}
      {VAGAS.map((i) => {
        const y = 268 + i * 57
        const traco = (l: Lado) => (['ko', 'vazio'].includes(c.estado(l, i)) ? 0.35 : 1)
        return (
          <g key={i} stroke={CREME} strokeWidth={7}>
            <path d={`M236 ${y}H432`} strokeOpacity={traco('a')} />
            <path d={`M513 ${y}H709`} strokeOpacity={traco('b')} />
            <text x={472.5} y={y + 13} textAnchor="middle" fontSize={38} fontWeight={700} fill={CREME} fillOpacity={i < c.posicoes.length ? 1 : 0.35} stroke="none">
              {i + 1}
            </text>
          </g>
        )
      })}
    </Quadro>
  )
}
