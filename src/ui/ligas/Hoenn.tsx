import { LADOS, VAGAS, noMeio, type Cena, type Lado } from './cena'
import { FiltroTons, NomeSvg, PokebolaSvg, PokemonSvg, Quadro, RetratoSvg } from './pecas'
import { useIds } from './useIds'

/** Meia pista do lado esquerdo (o direito é o espelho) e o centro dos seis círculos dela. */
const PISTA = 'M295 6H252C104 6 27 146 27 292C27 438 104 578 252 578H295V482H252C172 482 126 408 126 292C126 176 172 102 252 102H295z'
const CIRCULOS = [[243, 56], [131, 124], [80, 234], [80, 350], [131, 460], [243, 528]]

// Segmentos acesos de cada algarismo do relógio, na ordem a-g (de cima, no sentido horário, e o do meio).
const ALGARISMOS = ['abcdef', 'bc', 'abged', 'abgcd', 'fgbc', 'afgcd', 'afgedc', 'abc', 'abcdefg', 'abcdfg']
const SEGMENTOS: Record<string, string> = {
  a: '4,0 32,0 26,7 10,7', b: '34,2 34,28 27,24 27,9', c: '34,32 34,58 27,51 27,36', d: '10,53 26,53 32,60 4,60',
  e: '2,32 9,36 9,51 2,58', f: '2,2 9,9 9,24 2,28', g: '5,30 10,26.5 26,26.5 31,30 26,33.5 10,33.5',
}

function Algarismo({ n, x, y }: { n: number; x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      {Object.entries(SEGMENTOS).map(([s, pontos]) => (
        <polygon key={s} points={pontos} fill={ALGARISMOS[n].includes(s) ? '#f6ee6a' : '#34342a'} />
      ))}
    </g>
  )
}

/**
 * Liga Hoenn, como no placar do anime: fundo azul, a pista creme aberta em cima e embaixo com os Pokémon em círculos
 * (laranja em campo, a traço no nocaute, preto antes de entrar), os retratos no meio e o relógio, que marca os pontos.
 */
export default function Hoenn({ c }: { c: Cena }) {
  const [uid, url] = useIds()
  const circulo = (l: Lado, vaga: number) => {
    const i = noMeio(c, vaga)
    const estado = i < 0 ? 'vazio' : c.estado(l, i)
    const [x0, y] = CIRCULOS[vaga]
    const x = l === 'a' ? x0 : 900 - x0
    const vivo = estado === 'ativo' || estado === 'normal'
    return (
      <g key={`${l}${vaga}`}>
        <clipPath id={`${uid}-${l}${vaga}`}>
          <circle cx={x} cy={y} r="44" />
        </clipPath>
        <circle cx={x} cy={y} r="44" fill={{ ativo: url('fogo'), normal: '#6f6d72', ko: '#26272d', oculto: '#060606', vazio: '#060606' }[estado]} />
        {(vivo || estado === 'ko') && (
          <g clipPath={url(`${l}${vaga}`)}>
            <PokemonSvg c={c} lado={l} i={i} x={x} y={y} l={76} a={74} filtro={vivo ? undefined : url('traco')} />
          </g>
        )}
        {estado === 'ativo' && <circle cx={x} cy={y} r="44" fill="none" stroke="#ff7a12" strokeWidth={5} />}
      </g>
    )
  }
  return (
    <Quadro c={c} caixa="0 -6 900 596" fundo="#1f37a6" resultado="50%">
      <defs>
        <FiltroTons id={`${uid}-traco`} tons={['#23263a', '#4b5785', '#6675ab', '#8090c4']} contorno="#14161f" />
        <radialGradient id={`${uid}-fogo`}>
          <stop offset="0" stopColor="#ffd98a" />
          <stop offset="1" stopColor="#ff9a2e" />
        </radialGradient>
        <clipPath id={`${uid}-ra`}>
          <rect x="210" y="198" width="137" height="196" />
        </clipPath>
        <clipPath id={`${uid}-rb`}>
          <rect x="553" y="198" width="137" height="196" />
        </clipPath>
      </defs>
      {LADOS.map((l) => (
        <g key={l}>
          <g transform={l === 'b' ? 'translate(900 0) scale(-1 1)' : undefined}>
            <path d={PISTA} fill="#eee19a" stroke="#17205c" strokeWidth={3} />
            <polygon points="334,24 334,90 382,57" fill="#2a2d38" stroke="#17205c" strokeWidth={2} />
          </g>
          <rect x={l === 'a' ? 210 : 553} y="198" width="137" height="196" fill={l === 'a' ? '#d2402f' : '#4c9a34'} />
          <g clipPath={url(`r${l}`)}>
            <RetratoSvg lado={c.batalha[l]} x={l === 'a' ? 180 : 523} y={198} l={197} a={197} />
          </g>
          <rect x={l === 'a' ? 210 : 553} y="198" width="137" height="196" fill="none" stroke={l === 'a' ? '#8e2219' : '#2d6a1c'} strokeWidth={3} />
          <NomeSvg lado={c.batalha[l]} fim={c.fim} x={l === 'a' ? 278 : 622} y={424} largura={225} tam={22} contorno="#14236f" />
        </g>
      ))}
      <PokebolaSvg x={450} y={292} r={40} />
      <rect x="326" y="484" width="248" height="92" fill="#17181c" stroke="#0a0b10" strokeWidth={3} />
      {[0, c.pontos('a'), 0, c.pontos('b')].map((n, k) => (
        <Algarismo key={k} n={n} x={344 + k * 48 + (k > 1 ? 32 : 0)} y={500} />
      ))}
      <path d="M445 516h10v10h-10zM445 538h10v10h-10z" fill="#f6ee6a" />
      {VAGAS.flatMap((v) => LADOS.map((l) => circulo(l, v)))}
    </Quadro>
  )
}
