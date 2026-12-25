import { useMemo, type CSSProperties, type ReactNode } from 'react'
import { spriteHdUrl } from '../data/especies'
import type { Batalha, LadoBatalha, PartidaRodada } from '../game/modelo'
import { adornoInfo, imagemAdorno } from '../data/adornos'
import { ehClara, useConfig } from '../store/config'
import { useUi } from '../store/ui'
import { ImagemPreenchida } from './caixaVisivel'
import { Avatar, Painel, Sprite } from './componentes'
import { useIdTreinador } from './idTreinador'
import { formaNoPasso } from './pokemonNoPasso'

export const COR_A = '#10b981'
export const COR_B = '#f43f5e'

// ---------- Destaque da partida do jogador (estilo do placar do anime) ----------

export type EstadoMoldura = 'vazio' | 'oculto' | 'normal' | 'ativo' | 'ko'

/** Placar redondo: os nocautes que cada lado fez, com um anel de uma fatia por Pokémon (meia volta por lado) que apagam a cada nocaute sofrido. */
export function Placar({ vivosA, totalA, vivosB, totalB }: { vivosA: number; totalA: number; vivosB: number; totalB: number }) {
  const raio = 70
  const centro = 74
  const fatia = (inicio: number, fim: number) => {
    const ponto = (ang: number, r: number) => [centro + r * Math.cos((ang * Math.PI) / 180), centro + r * Math.sin((ang * Math.PI) / 180)]
    const [x1, y1] = ponto(inicio, raio)
    const [x2, y2] = ponto(fim, raio)
    const [x3, y3] = ponto(fim, raio - 18)
    const [x4, y4] = ponto(inicio, raio - 18)
    return `M${x1},${y1} A${raio},${raio} 0 0 1 ${x2},${y2} L${x3},${y3} A${raio - 18},${raio - 18} 0 0 0 ${x4},${y4} Z`
  }
  // Lado A ocupa a metade esquerda (de baixo para cima), lado B a direita (de cima para baixo); uma fatia por Pokémon.
  const n = Math.max(1, totalA, totalB)
  const passo = 180 / n
  const fatias = Array.from({ length: n * 2 }, (_, k) => {
    const ladoA = k < n
    const i = ladoA ? k : k - n
    const inicio = ladoA ? 90 + i * passo : 270 + i * passo
    const [vivos, total, cor] = ladoA ? [vivosA, totalA, COR_A] : [vivosB, totalB, COR_B]
    const preenchimento = i < vivos ? cor : i < total ? '#334155' : '#1e293b'
    return <path key={k} d={fatia(inicio + 1.5, inicio + passo - 1.5)} fill={preenchimento} />
  })
  return (
    <svg viewBox="0 0 148 148" className="w-[60px] h-[60px] shrink-0 drop-shadow-lg">
      <circle cx={centro} cy={centro} r={raio + 3} fill="#0f172a" stroke="#475569" strokeWidth="2" />
      {fatias}
      <circle cx={centro} cy={centro} r={raio - 22} fill="#f8f3d4" />
      <text x={centro} y={centro + 12} textAnchor="middle" fontSize="34" fontWeight="900" fill="#0f172a">
        {totalB - vivosB} × {totalA - vivosA}
      </text>
    </svg>
  )
}

/** Resultado no lugar do placar quando a batalha termina. O placar é de nocautes: quantos Pokémon cada lado derrubou. */
export function PlacarFinal({ venceu, pontosA, pontosB, destaque }: { venceu: boolean; pontosA: number; pontosB: number; destaque?: string }) {
  return (
    <div className={`h-[60px] w-full rounded-xl border-2 flex flex-col items-center justify-center leading-tight ${venceu ? 'border-emerald-500 bg-emerald-500/15' : 'border-rose-500 bg-rose-500/15'}`}>
      <div className={`text-sm font-black uppercase ${venceu ? 'text-emerald-400' : 'text-rose-400'}`}>{venceu ? 'Vitória' : 'Derrota'}</div>
      <div className="text-xs font-black text-forte">
        {pontosA} × {pontosB}
      </div>
      {destaque && <div className="text-[10px] font-bold text-slate-300">{destaque}</div>}
    </div>
  )
}

function PainelTreinador({ lado, cor, espelhado = false, fim }: { lado: LadoBatalha; cor: string; espelhado?: boolean; fim: boolean }) {
  const idTreinador = useIdTreinador()
  const mudou = fim && lado.rank !== undefined && lado.rankDepois !== undefined ? lado.rankDepois - lado.rank : 0
  return (
    <div
      className={`min-w-0 flex items-center gap-2 p-2 rounded-xl ${espelhado ? 'flex-row-reverse text-right' : ''}`}
      style={{ background: `linear-gradient(${espelhado ? '270deg' : '90deg'}, ${cor}d0, ${cor}30)` }}
    >
      <Avatar src={lado.avatar} tamanho={44} className="bg-slate-950/40 shrink-0" treinador={idTreinador(lado.nome)} />
      <div className="min-w-0">
        <div className="text-sm font-black text-white truncate">{lado.nome}</div>
        <div className="text-[10px] font-bold text-white/80 truncate">
          {lado.detalhe}
          {lado.detalhe && lado.rank !== undefined && ' • '}
          {lado.rank !== undefined && `#${lado.rank}`}
          {mudou !== 0 && (
            <span className={`ml-1 px-1 rounded bg-slate-950/50 font-black ${mudou < 0 ? 'text-emerald-400' : 'text-rose-400'}`}>{mudou < 0 ? `▲${-mudou}` : `▼${mudou}`}</span>
          )}
        </div>
      </div>
    </div>
  )
}

// Um canto cortado por moldura, encaixando as linhas em pares (1-2, 3-4, 5-6): a de fora corta o canto de baixo do
// lado do centro; a de dentro, o canto de cima do lado de fora. Com os mesmos 25% × 30%, os dois cortes ficam paralelos.
const CORTES = {
  a: { externa: 'polygon(0 0, 100% 0, 100% 70%, 75% 100%, 0 100%)', interna: 'polygon(25% 0, 100% 0, 100% 100%, 0 100%, 0 30%)' },
  b: { externa: 'polygon(0 0, 100% 0, 100% 100%, 25% 100%, 0 70%)', interna: 'polygon(0 0, 75% 0, 100% 30%, 100% 100%, 0 100%)' },
}

/**
 * Moldura de um Pokémon na grade 1–6, como no placar da Liga Johto do anime: caixas escuras em duas colunas
 * desencontradas, encaixadas pelos cantos cortados; o Pokémon em campo fica em laranja, como em chamas.
 * `externa`: a moldura afastada do centro (linhas ímpares).
 */
function Moldura({ dex, shiny, adorno, estado, espelhado, externa }: { dex?: number; shiny?: boolean; adorno?: string; estado: EstadoMoldura; espelhado: boolean; externa: boolean }) {
  const forma = CORTES[espelhado ? 'b' : 'a'][externa ? 'externa' : 'interna']
  const filtro = estado === 'ko' ? 'grayscale(1)' : undefined
  const ativo = estado === 'ativo'
  return (
    <div
      className={`w-[66px] sm:w-24 h-11 sm:h-12 p-[3px] ${ativo ? 'drop-shadow-[0_0_10px_rgba(251,146,60,0.8)]' : ''}`}
      style={{ clipPath: forma, background: ativo ? '#fdba74' : '#1c1a26' }}
    >
      <div
        className="relative w-full h-full"
        style={{ clipPath: forma, background: ativo ? 'linear-gradient(0deg, #c2410c, #f97316 45%, #fb923c 75%, #fed7aa)' : 'linear-gradient(180deg, #57536e, #46425a)' }}
      >
        {/* O adversário não aparece antes de entrar em campo: fica só o espaço vazio. */}
        {dex !== undefined && estado !== 'vazio' && estado !== 'oculto' && (
          // Preenche a moldura pela parte visível do sprite (os do HOME têm margens diferentes: um Krabby ficava pequeno).
          <ImagemPreenchida
            src={adorno && adornoInfo(adorno) ? imagemAdorno(adornoInfo(adorno)!, shiny) : spriteHdUrl(dex, shiny)}
            ocupa={0.92}
            espelhado={!espelhado}
            className={estado === 'ko' ? 'opacity-40' : ''}
            style={{ filter: filtro }}
          />
        )}
      </div>
    </div>
  )
}

/** Estilo Liga Johto: grade 1–6 com molduras inclinadas e placar redondo. Ao terminar, o resultado ocupa o lugar do placar. */
export function ConfrontoJohto({ batalha, passo, fim }: { batalha: Batalha; passo: number; fim: boolean }) {
  const linha = batalha.linhas[passo]
  // O adversário só é revelado quando entra em campo (com as trocas, a ordem pode mudar).
  const reveladosB = useMemo(() => new Set(batalha.linhas.slice(0, passo + 1).map((l) => l.b.ativo)), [batalha, passo])
  const vivos = (hp: number[]) => hp.filter((h) => h > 0).length

  const estado = (lado: 'a' | 'b', i: number): EstadoMoldura => {
    const equipe = batalha[lado].equipe
    if (i >= equipe.length) return 'vazio'
    if (linha[lado].hp[i] === 0) return 'ko'
    if (lado === 'b' && !reveladosB.has(i)) return 'oculto'
    return linha[lado].ativo === i ? 'ativo' : 'normal'
  }

  const moldura = (lado: 'a' | 'b', i: number) => {
    const p = batalha[lado].equipe[i]
    // A forma daquele passo: antes de evoluir na batalha, a anterior; megaevoluído, a Mega (sem adorno).
    const forma = p ? formaNoPasso(p, passo) : undefined
    return <Moldura dex={forma?.dex} shiny={p?.shiny} adorno={forma?.adorno} estado={estado(lado, i)} espelhado={lado === 'b'} externa={i % 2 === 0} />
  }

  return (
    <FundoJohto>
      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <PainelTreinador lado={batalha.a} cor={COR_A} fim={fim} />
        <div className="w-28 flex justify-center">
          {fim ? (
            <PlacarFinal
              venceu={batalha.vencedor === 'a'}
              pontosA={batalha.b.equipe.length - vivos(linha.b.hp)}
              pontosB={batalha.a.equipe.length - vivos(linha.a.hp)}
              destaque={batalha.destaque}
            />
          ) : (
            <Placar vivosA={vivos(linha.a.hp)} totalA={batalha.a.equipe.length} vivosB={vivos(linha.b.hp)} totalB={batalha.b.equipe.length} />
          )}
        </div>
        <PainelTreinador lado={batalha.b} cor={COR_B} espelhado fim={fim} />
      </div>

      {/* A segunda linha de cada par sobe 30% da altura (menos uma folga) para o corte dela encaixar no da de cima; a
          moldura externa recua 75% da largura, até onde começa o corte da interna. Entre os pares, um espaço normal. */}
      <div className="mt-2">
        {/* Pelo menos 3 linhas (as que sobram ficam vazias), para o placar não ficar baixo nas partidas 1x1 e 2x2. */}
        {Array.from({ length: Math.max(batalha.a.equipe.length, batalha.b.equipe.length, 3) }, (_, i) => (
          <div key={i} className={`grid grid-cols-[1fr_auto_1fr] items-center gap-2 ${i % 2 ? '-mt-[9px] sm:-mt-[10px]' : i > 0 ? 'mt-1.5' : ''}`}>
            <div className={`flex justify-end ${i % 2 ? '' : 'mr-[50px] sm:mr-[72px]'}`}>{moldura('a', i)}</div>
            <div className="flex items-center gap-1.5">
              <span className="w-4 sm:w-6 h-0.5" style={{ background: 'var(--linha-johto)' }} />
              <span className="text-base font-black w-4 text-center" style={{ color: 'var(--numero-johto)' }}>
                {i + 1}
              </span>
              <span className="w-4 sm:w-6 h-0.5" style={{ background: 'var(--linha-johto)' }} />
            </div>
            <div className={`flex justify-start ${i % 2 ? '' : 'ml-[50px] sm:ml-[72px]'}`}>{moldura('b', i)}</div>
          </div>
        ))}
      </div>
    </FundoJohto>
  )
}

/** Caixa do placar Johto: o painel do tema ou a cor escolhida nas Configurações (números e linhas acompanham o contraste). */
function FundoJohto({ children }: { children: ReactNode }) {
  const cor = useConfig((c) => c.fundoPartida)
  const tema = useConfig((c) => c.tema)
  const corTema = useConfig((c) => c.corTema)
  const claro = cor ? ehClara(cor) : tema === 'personalizado' ? ehClara(corTema) : tema === 'claro'
  const vars = { '--numero-johto': claro ? '#334155' : '#fef3c7', '--linha-johto': claro ? '#94a3b8' : '#64748b' } as CSSProperties
  return (
    <section className="painel rounded-2xl p-4" style={{ ...vars, ...(cor ? { background: cor, borderColor: cor } : {}) }}>
      {children}
    </section>
  )
}

// ---------- Outras partidas da rodada ----------

/** Pokébolas da equipe; o primeiro Pokémon fica mais perto do centro (`espelhado` no lado esquerdo). */
function Pokebolas({ equipe, kos, espelhado, n }: { equipe: number[]; kos: Set<number>; espelhado: boolean; n: number }) {
  return (
    <div className={`flex gap-1 ${espelhado ? 'flex-row-reverse' : ''}`}>
      {Array.from({ length: n }, (_, i) =>
        i < equipe.length ? (
          <span
            key={i}
            className={`w-8 h-8 rounded-full border-2 border-slate-600 border-t-rose-500 bg-slate-900 flex items-center justify-center overflow-hidden ${kos.has(i) ? 'opacity-35 grayscale' : ''}`}
          >
            <Sprite dex={equipe[i]} tamanho={28} />
          </span>
        ) : (
          // Vaga vazia: guarda o lugar dos 6, para os treinadores ficarem na mesma coluna em todas as partidas.
          <span key={i} className="w-8 h-8 rounded-full border-2 border-dashed border-slate-700/70" />
        ),
      )}
    </div>
  )
}

function Treinador({ nome, avatar, rank, rankDepois, venceu, fim, espelhado, aoAbrir }: {
  nome: string
  avatar: string
  rank: number
  rankDepois: number
  venceu: boolean
  fim: boolean
  espelhado: boolean
  aoAbrir: () => void
}) {
  const mudou = rankDepois - rank
  return (
    <button type="button" onClick={aoAbrir} className={`min-w-0 flex items-center gap-2 hover:opacity-80 ${espelhado ? '' : 'flex-row-reverse text-right'}`}>
      <Avatar src={avatar} tamanho={36} />
      <div className="min-w-0">
        <div className={`text-sm truncate ${fim && venceu ? 'font-black text-emerald-400' : 'font-bold text-forte'}`}>{nome}</div>
        <div className="text-[10px] text-slate-400">
          #{rank}
          {fim && mudou !== 0 && <span className={mudou < 0 ? 'text-emerald-400' : 'text-rose-400'}> {mudou < 0 ? `▲${-mudou}` : `▼${mudou}`}</span>}
        </div>
      </div>
    </button>
  )
}

/** Partidas da rodada com ranks próximos, que avançam junto com a partida do jogador (`progresso` de 0 a 1). */
export function OutrasPartidas({ partidas, progresso, rodada, titulo }: { partidas: PartidaRodada[]; progresso: number; rodada?: number; titulo?: string }) {
  const abrirFicha = useUi((u) => u.abrirFicha)

  return (
    <Painel titulo={titulo ?? (rodada ? `Rodada ${rodada}` : 'Rodada')} className="mt-4">
      <div className="divide-y divide-slate-800/70">
        {partidas.map((p, k) => {
          const vistos = p.kos.filter((x) => x.t <= progresso)
          const kosA = new Set(vistos.filter((x) => x.lado === 'a').map((x) => x.i))
          const kosB = new Set(vistos.filter((x) => x.lado === 'b').map((x) => x.i))
          const fim = progresso >= 1
          return (
            <div key={k} className="grid grid-cols-[1fr_auto_1fr] md:grid-cols-[1fr_auto_auto_auto_1fr] items-center gap-2 sm:gap-3 py-2">
              <div className="flex justify-end min-w-0">
                <Treinador {...p.a} rankDepois={p.rankDepois.a} venceu={p.vencedor === 'a'} fim={fim} espelhado={false} aoAbrir={() => abrirFicha(p.a.id)} />
              </div>
              {/* No celular ficam só os treinadores e o placar. */}
              <div className="max-md:hidden">
                <Pokebolas equipe={p.a.equipe} kos={kosA} espelhado n={6} />
              </div>
              <div className="w-16 text-center">
                {fim && <div className="text-[9px] font-black text-slate-500 uppercase">Fim</div>}
                <div className="font-black text-forte">
                  {kosB.size} × {kosA.size}
                </div>
              </div>
              <div className="max-md:hidden">
                <Pokebolas equipe={p.b.equipe} kos={kosB} espelhado={false} n={6} />
              </div>
              <div className="flex justify-start min-w-0">
                <Treinador {...p.b} rankDepois={p.rankDepois.b} venceu={p.vencedor === 'b'} fim={fim} espelhado aoAbrir={() => abrirFicha(p.b.id)} />
              </div>
            </div>
          )
        })}
      </div>
    </Painel>
  )
}
