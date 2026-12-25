import type { ReactNode } from 'react'
import type { Cena, Lado } from './cena'
import { NomeSvg, PokebolaSvg, PokemonSvg, Quadro } from './pecas'
import { useIds } from './useIds'

/** Abertura da moldura (o painel branco), na folha de 890×612. */
const ABERTURA = '250,62 695,62 850,232 814,287 850,354 695,548 234,548 78,362 118,288 88,208'
/** Hexágonos: o grande é do Pokémon em campo; os pequenos, em zigue-zague, dos outros da equipe. */
const GRANDE = { a: { x: 228, y: 380, rx: 142, ry: 115 }, b: { x: 697, y: 207, rx: 143, ry: 109 } }
const PEQUENOS = {
  a: [[356, 492], [431, 452], [508, 491], [584, 452], [660, 491]],
  b: [[567, 100], [493, 134], [419, 100], [345, 134], [271, 100]],
}
const COR = { a: { borda: '#c8324a', clara: '#ffd9de', escura: '#e0798a' }, b: { borda: '#2f55b4', clara: '#cfdcff', escura: '#7391e2' } }

const hexagono = (x: number, y: number, rx: number, ry: number) =>
  [[-1, 0], [-0.52, -1], [0.52, -1], [1, 0], [0.52, 1], [-0.52, 1]].map(([a, b]) => `${x + a * rx},${y + b * ry}`).join(' ')

/** Um Pokémon no hexágono: em cinza se nocauteado, Pokébola se ainda não entrou em campo. */
function Hexagono({ c, lado, i, x, y, rx, ry, uid, grande = false }: { c: Cena; lado: Lado; i: number; x: number; y: number; rx: number; ry: number; uid: string; grande?: boolean }) {
  const estado = c.estado(lado, i)
  const oculto = estado === 'oculto'
  // A parte visível do sprite preenche o hexágono (no grande, passa um pouco da borda e é cortada, como um busto).
  const folga = grande ? 1.04 : 0.98
  const pontos = hexagono(x, y, rx, ry)
  const recorte = `${uid}-${lado}${i}`
  const ko = estado === 'ko'
  return (
    <g>
      <clipPath id={recorte}>
        <polygon points={pontos} />
      </clipPath>
      <polygon points={pontos} fill={`url(#${uid}-${ko && !grande ? 'cinza' : `fundo-${lado}`})`} />
      <polygon points={pontos} fill={`url(#${uid}-colmeia)`} opacity={0.5} />
      {oculto ? (
        <PokebolaSvg x={x} y={y} r={ry * 0.64} />
      ) : (
        <g clipPath={`url(#${recorte})`}>
          <PokemonSvg c={c} lado={lado} i={i} x={x} y={y + (grande ? ry * 0.04 : 0)} l={rx * 1.72 * folga} a={ry * 1.9 * folga} filtro={ko ? 'grayscale(1)' : undefined} opacidade={ko ? 0.6 : 1} />
        </g>
      )}
      <polygon points={pontos} fill="none" stroke="#fff" strokeOpacity={0.75} strokeWidth={grande ? 11 : 7} strokeLinejoin="round" />
      <polygon points={pontos} fill="none" stroke={COR[lado].borda} strokeWidth={grande ? 6 : 3.5} strokeLinejoin="round" />
    </g>
  )
}

/**
 * Liga Kalos, como no placar do anime: moldura metálica com painel branco; o adversário em cima, em azul, e o jogador
 * embaixo, em vermelho, cada um com o retrato, o Pokémon em campo no hexágono grande e os outros nos pequenos.
 */
export default function Kalos({ c }: { c: Cena }) {
  const [uid, url] = useIds()
  const equipe = (lado: Lado) => {
    const ativo = c.linha[lado].ativo
    const outros = c.batalha[lado].equipe.map((_, i) => i).filter((i) => i !== ativo)
    return (
      <>
        {outros.map((i, k) => {
          const [x, y] = PEQUENOS[lado][k]
          return <Hexagono key={i} c={c} lado={lado} i={i} x={x} y={y} rx={47} ry={37} uid={uid} />
        })}
        <Hexagono key={ativo} c={c} lado={lado} i={ativo} {...GRANDE[lado]} uid={uid} grande />
      </>
    )
  }
  const retrato = (lado: Lado, x: number, y: number, t: number): ReactNode => (
    <g mask={url(`mascara-${lado}`)}>
      <image href={c.batalha[lado].avatar} x={x} y={y} width={t} height={t} preserveAspectRatio="xMidYMax meet" />
    </g>
  )

  return (
    <Quadro c={c} caixa="0 8 890 596" fundo="linear-gradient(180deg, #38596b, #1d4149 45%, #0b2a30)">
      <defs>
        <linearGradient id={`${uid}-metal`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fb5b1" />
          <stop offset=".45" stopColor="#6d9893" />
          <stop offset="1" stopColor="#3b6462" />
        </linearGradient>
        <linearGradient id={`${uid}-verde`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0f8f74" />
          <stop offset="1" stopColor="#2fd0a2" />
        </linearGradient>
        <linearGradient id={`${uid}-azul`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0a1f8c" />
          <stop offset="1" stopColor="#1b5cf0" />
        </linearGradient>
        <linearGradient id={`${uid}-painel`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c3d2ee" />
          <stop offset=".28" stopColor="#ffffff" />
          <stop offset=".68" stopColor="#ffffff" />
          <stop offset="1" stopColor="#eeb4c2" />
        </linearGradient>
        {(['a', 'b'] as const).map((l) => (
          <linearGradient key={l} id={`${uid}-fundo-${l}`} x1="0" y1="0" x2="0.4" y2="1">
            <stop offset="0" stopColor={COR[l].clara} />
            <stop offset="1" stopColor={COR[l].escura} />
          </linearGradient>
        ))}
        <linearGradient id={`${uid}-cinza`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d5d8df" />
          <stop offset="1" stopColor="#9ba0ab" />
        </linearGradient>
        <linearGradient id={`${uid}-v`} x1="0" y1="0" x2=".5" y2="1">
          <stop offset="0" stopColor="#1689d0" />
          <stop offset=".45" stopColor="#23308f" />
          <stop offset="1" stopColor="#1fb2e4" />
        </linearGradient>
        <linearGradient id={`${uid}-s`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#f0a020" />
          <stop offset=".35" stopColor="#e0601c" />
          <stop offset=".62" stopColor="#7d0f14" />
          <stop offset="1" stopColor="#f0322c" />
        </linearGradient>
        <pattern id={`${uid}-colmeia`} width="42" height="48" patternUnits="userSpaceOnUse" patternTransform="scale(.9)">
          <path d="M14 0L0 0M14 0L21 12L14 24L0 24M21 12L35 12M14 24L21 36L14 48M21 36L35 36L42 24L35 12L42 0M42 24L42 24" fill="none" stroke="#fff" strokeOpacity=".7" strokeWidth="2.4" />
        </pattern>
        <filter id={`${uid}-suave`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="9" />
        </filter>
        <filter id={`${uid}-brilho`} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <filter id={`${uid}-sombra`} x="-20%" y="-20%" width="140%" height="150%">
          <feDropShadow dx="4" dy="7" stdDeviation="4" floodColor="#1a2233" floodOpacity=".45" />
        </filter>
        {/* Retratos com as bordas suaves: as fotos de fundo opaco se misturam ao painel. */}
        <mask id={`${uid}-mascara-b`} maskUnits="userSpaceOnUse" x="110" y="60" width="300" height="260">
          <rect x="150" y="98" width="214" height="184" rx="40" fill="#fff" filter={url('suave')} />
        </mask>
        <mask id={`${uid}-mascara-a`} maskUnits="userSpaceOnUse" x="540" y="270" width="320" height="300">
          <rect x="570" y="316" width="226" height="250" rx="40" fill="#fff" filter={url('suave')} />
        </mask>
        <clipPath id={`${uid}-abertura`}>
          <polygon points={ABERTURA} />
        </clipPath>
      </defs>

      {/* Em volta da moldura: os hexágonos verdes com luz branca em cima e os azuis dos lados. */}
      {['130,-60 250,-60 206,34 96,150 40,84', '772,150 850,82 962,82 1006,150 950,226 836,226', '-900,-60 -40,-60 24,84 -56,150 -900,150', '1100,-60 1800,-60 1800,150 1100,150 1040,60'].map((p) => (
        <g key={p}>
          <polygon points={p} fill="none" stroke="#d8fff2" strokeWidth={30} filter={url('brilho')} opacity={0.75} />
          <polygon points={p} fill={url('verde')} stroke="#f4fffb" strokeWidth={14} />
        </g>
      ))}
      {['-900,190 10,190 78,288 10,420 -900,420', '1800,240 910,240 838,300 910,430 1800,430', '-900,470 30,470 110,640 -900,640', '1800,480 860,480 780,640 1800,640'].map((p) => (
        <g key={p}>
          <polygon points={p} fill={url('azul')} stroke="#5d8a88" strokeWidth={16} />
          <polygon points={p} fill={url('colmeia')} opacity={0.22} />
        </g>
      ))}

      <polygon points={ABERTURA} fill="none" stroke="#1c3b3e" strokeWidth={82} strokeLinejoin="miter" />
      <polygon points={ABERTURA} fill="none" stroke={url('metal')} strokeWidth={74} strokeLinejoin="miter" />
      <polygon points={ABERTURA} fill="none" stroke="#b9d8d3" strokeOpacity={0.55} strokeWidth={14} strokeLinejoin="miter" />

      <g clipPath={url('abertura')}>
        <rect width="890" height="612" fill={url('painel')} />
        <path d="M60 60H890V190L560 170L330 130L60 220z" fill="#8fa9dc" opacity=".22" />
        <path d="M60 560H890V470L520 440L330 470L60 420z" fill="#d8627c" opacity=".3" />
        <rect y="60" width="890" height="130" fill={url('colmeia')} opacity=".8" />
        <rect y="430" width="890" height="130" fill={url('colmeia')} opacity=".8" />
        {[0, 1, 2, 3, 4].map((k) => (
          <path key={k} d={`M${120 + k * 34} ${268 + k * 5}L${800 - k * 22} ${322 + k * 7}`} stroke="#8a90a0" strokeOpacity={0.35 - k * 0.05} strokeWidth={7 - k} />
        ))}
        {retrato('b', 146, 92, 222)}
        {retrato('a', 566, 306, 244)}
      </g>
      <polygon points={ABERTURA} fill="none" stroke="#3a55b8" strokeWidth={3.5} />

      {equipe('b')}
      {equipe('a')}

      {!c.fim && (
        <g filter={url('sombra')} strokeLinejoin="round">
          <path d="M325 207Q362 222 399 214L432 306L457 238L482 233L452 351L414 345z" fill={url('v')} stroke="#fff" strokeWidth={9} />
          <path d="M325 207Q362 222 399 214L432 306L457 238L482 233L452 351L414 345z" fill={url('v')} stroke="#46d3f2" strokeWidth={3} />
          {['#fff', '#ffb648'].map((cor, k) => (
            <path
              key={cor}
              d="M604 209C560 200 496 214 487 258C482 294 541 288 537 311C531 336 482 345 440 349C400 352 366 341 340 317C358 350 410 368 462 364C522 358 582 336 585 294C587 262 535 264 539 245C543 229 582 233 604 209z"
              fill={url('s')}
              stroke={cor}
              strokeWidth={k ? 2.5 : 9}
            />
          ))}
        </g>
      )}
      <NomeSvg lado={c.batalha.b} fim={c.fim} x={468} y={52} cor="#f2fffb" contorno="#16343a" />
      <NomeSvg lado={c.batalha.a} fim={c.fim} x={468} y={577} cor="#f2fffb" contorno="#16343a" />
    </Quadro>
  )
}
