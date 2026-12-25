import { adornoInfo, imagemAdorno } from '../../data/adornos'
import { corpoInteiro } from '../../data/avatares'
import { artworkUrl } from '../../data/especies'
import { useIdTreinador } from '../idTreinador'
import { formaNoPasso } from '../pokemonNoPasso'
import { useCaixaVisivel } from '../useCaixaVisivel'
import { LADOS, VAGAS, noMeio, type Cena, type Lado } from './cena'
import { NomeSvg, PokebolaSvg, PokemonSvg, Quadro } from './pecas'
import { useIds } from './useIds'

/** Emblema da Liga Alola, centrado em (0, 0): arco-íris, palmeiras, frutas, chamas e a Pokébola no meio. */
function Emblema() {
  const folhas = [-165, -130, -95, -60, -25, 10]
  const chama = 'M0 30C-20 26 -24 6 -12 -8C-10 2 -4 2 -4 -6C-4 -18 4 -24 8 -30C8 -16 22 -8 20 10C19 22 12 30 0 30z'
  return (
    <g strokeLinejoin="round">
      <circle r="78" fill="#2a2320" />
      <circle r="72" fill="#7fd3f2" />
      {['#e8505b', '#f79a3e', '#f9e04c', '#5cc46a', '#4a8fe0', '#8c62c9'].map((cor, k) => (
        <path key={cor} d={`M${-64 + k * 6} 6A${64 - k * 6} ${64 - k * 6} 0 0 1 ${64 - k * 6} 6`} fill="none" stroke={cor} strokeWidth={6.5} />
      ))}
      {/* Lua roxa no alto e cacho amarelo à esquerda. */}
      <path d="M14 -88C34 -82 42 -58 24 -42C52 -46 58 -82 14 -88z" fill="#9d86d6" stroke="#2a2320" strokeWidth={4} />
      <path d="M-74 -14C-86 16 -74 46 -46 60C-52 36 -58 14 -74 -14z" fill="#f7d23c" stroke="#2a2320" strokeWidth={4} />
      <path d="M74 -14C86 16 74 46 46 60C52 36 58 14 74 -14z" fill="#f7d23c" stroke="#2a2320" strokeWidth={4} />
      {[-1, 1].map((s) => (
        <g key={s} transform={`translate(${s * 56} ${s < 0 ? -58 : -34}) scale(${s} 1)`}>
          <path d="M-4 0C2 22 0 40 -10 62L4 62C12 40 10 20 4 0z" fill="#a5673a" stroke="#2a2320" strokeWidth={3.5} />
          {folhas.map((a) => (
            <path key={a} d="M0 0C10 -13 28 -13 42 2C28 0 14 5 0 0z" transform={`rotate(${a})`} fill="#3fa648" stroke="#1d4a22" strokeWidth={3} />
          ))}
        </g>
      ))}
      <path d="M-62 34Q0 92 62 34L52 66Q0 100 -52 66z" fill="#8a5a34" stroke="#2a2320" strokeWidth={4} />
      <PokebolaSvg x={0} y={4} r={38} />
      {[[-44, 40, 1.05], [44, 40, 1.05], [-20, 54, 0.85], [20, 54, 0.85]].map(([x, y, e], k) => (
        <g key={k} transform={`translate(${x} ${y}) scale(${x < 0 ? -e : e} ${e})`}>
          <path d={chama} fill="#ee4b2b" stroke="#2a2320" strokeWidth={3.5} />
          <path d={chama} fill="#fbc53a" transform="translate(1 10) scale(.55)" />
        </g>
      ))}
    </g>
  )
}

/** O treinador em destaque, da cintura para cima quando há arte de corpo inteiro; senão a foto dele. */
function Treinador({ c, lado, uid }: { c: Cena; lado: Lado; uid: string }) {
  const idTreinador = useIdTreinador()
  const { avatar, nome } = c.batalha[lado]
  const corpo = corpoInteiro(avatar, idTreinador(nome) ?? undefined)
  const x = lado === 'a' ? 215 : 685
  if (corpo) return <image href={corpo} x={x - 420} y="34" width="840" height="1050" preserveAspectRatio="xMidYMin meet" />
  return <image href={avatar} x={x - 210} y="24" width="420" height="420" preserveAspectRatio="xMidYMin meet" mask={`url(#${uid}-foto-${lado})`} />
}

/** O Pokémon em campo, grande, na frente do treinador. */
function EmCampo({ c, lado }: { c: Cena; lado: Lado }) {
  const p = c.batalha[lado].equipe[c.linha[lado].ativo]
  const forma = formaNoPasso(p, c.passo)
  const adorno = forma.adorno ? adornoInfo(forma.adorno) : undefined
  const url = adorno ? imagemAdorno(adorno, p.shiny) : artworkUrl(forma.dex, p.shiny)
  const cx = useCaixaVisivel(url, true) ?? { x: 0, y: 0, l: 1, a: 1 }
  const d = Math.min(330 / cx.l, 310 / cx.a)
  const ko = c.linha[lado].hp[c.linha[lado].ativo] <= 0
  // Apoiado um pouco abaixo da borda, como em close.
  return (
    <image
      href={url}
      x={-(cx.x + cx.l / 2) * d}
      y={-(cx.y + cx.a) * d}
      width={d}
      height={d}
      transform={`translate(${lado === 'a' ? 268 : 632} 566)${lado === 'a' ? ' scale(-1 1)' : ''}`}
      style={{ filter: ko ? 'grayscale(1) brightness(.7)' : undefined, transition: 'filter .3s' }}
    />
  )
}

/**
 * Liga Alola, como no placar do anime: a tela dividida ao meio, cada treinador em destaque com o Pokémon em campo na
 * frente, o emblema da liga no centro e a equipe nas faixas das pontas (silhueta preta no nocaute, Pokébola antes de entrar).
 */
export default function Alola({ c }: { c: Cena }) {
  const [uid, url] = useIds()
  const icone = (l: Lado, vaga: number) => {
    const i = noMeio(c, vaga)
    const estado = i < 0 ? 'vazio' : c.estado(l, i)
    const [x, y] = [38, 104 + vaga * 78]
    if (estado === 'vazio') return null
    if (estado === 'oculto') return <PokebolaSvg key={`${l}${vaga}`} x={x} y={y} r={24} />
    return (
      <g key={`${l}${vaga}`}>
        {estado === 'ativo' && <circle cx={x} cy={y} r="36" fill="#fff" fillOpacity=".55" />}
        <PokemonSvg c={c} lado={l} i={i} x={x} y={y} l={64} a={64} filtro={estado === 'ko' ? 'brightness(0)' : undefined} opacidade={estado === 'ko' ? 0.85 : 1} />
      </g>
    )
  }
  // As faixas ficam presas às laterais da caixa, em qualquer largura.
  const faixas = LADOS.map((l) => (
    <svg key={l} viewBox="0 12 80 541" className={`absolute inset-y-0 h-full ${l === 'a' ? 'left-0' : 'right-0'}`} aria-hidden>
      <path transform={l === 'b' ? 'translate(76 0) scale(-1 1)' : undefined} d="M-20 54H58Q78 54 78 74V640H-20z" fill={l === 'a' ? '#e24a58' : '#1c5fdc'} stroke={l === 'a' ? '#a82a38' : '#0f3c9c'} strokeWidth={3} />
      {VAGAS.map((v) => icone(l, v))}
    </svg>
  ))
  return (
    <Quadro c={c} caixa="0 12 900 541" fundo="#fff" className="border-[6px] border-white" resultado="78%" pontas={faixas}>
      <defs>
        <linearGradient id={`${uid}-a`} x1="0" y1="0" x2=".25" y2="1">
          <stop offset="0" stopColor="#f4713a" />
          <stop offset=".55" stopColor="#f89a3c" />
          <stop offset="1" stopColor="#fbd84e" />
        </linearGradient>
        <linearGradient id={`${uid}-b`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5aa6ee" />
          <stop offset=".6" stopColor="#7cc8f6" />
          <stop offset="1" stopColor="#8fe0f2" />
        </linearGradient>
        <filter id={`${uid}-suave`} x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="16" />
        </filter>
        <filter id={`${uid}-sombra`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="4" stdDeviation="5" floodOpacity=".35" />
        </filter>
        {/* As fotos de fundo opaco se misturam à cor do lado. */}
        {LADOS.map((l) => (
          <mask key={l} id={`${uid}-foto-${l}`} maskUnits="userSpaceOnUse" x={l === 'a' ? -20 : 450} y="0" width="470" height="470">
            <rect x={l === 'a' ? 45 : 515} y="-30" width="340" height="440" rx="60" fill="#fff" filter={url('suave')} />
          </mask>
        ))}
        {LADOS.map((l) => (
          <clipPath key={l} id={`${uid}-meio-${l}`}>
            <rect x={l === 'a' ? -700 : 450} y="-40" width="1150" height="680" />
          </clipPath>
        ))}
      </defs>
      {LADOS.map((l) => (
        <g key={l} clipPath={url(`meio-${l}`)}>
          <rect x={l === 'a' ? -700 : 450} y="-40" width="1150" height="680" fill={url(l)} />
          <Treinador c={c} lado={l} uid={uid} />
          <g filter={url('sombra')}>
            <EmCampo c={c} lado={l} />
          </g>
        </g>
      ))}
      <rect x="445" y="-40" width="10" height="680" fill="#fff" />
      <g transform="translate(450 226)">
        <Emblema />
      </g>
      {LADOS.map((l) => (
        <NomeSvg key={l} lado={c.batalha[l]} fim={c.fim} x={l === 'a' ? 266 : 634} y={540} largura={340} tam={25} contorno={l === 'a' ? '#7a2a10' : '#123f86'} />
      ))}
    </Quadro>
  )
}
