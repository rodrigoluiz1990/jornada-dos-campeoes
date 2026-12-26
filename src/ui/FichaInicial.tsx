import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { artworkUrl, especie, totalBase, type StatsBase } from '../data/especies'
import { golpe } from '../data/golpes'
import { efetividade, TIPOS } from '../data/tipos'
import type { Rival } from '../game/modelo'
import { calcularStats, criarPokemon, golpesAprendidos } from '../game/pokemon'
import { useEstado } from '../store/jogo'
import { Botao, Modal, TipoTag } from './componentes'
import { ImagemRecortada } from './caixaVisivel'
import { FUNDO_DESTAQUE, FUNDO_PARTE_BAIXA, TabelaPartidas, type LinhaPartida } from './FichaComum'
import { CadeiaEvolutiva } from './evolucao'
import { CabecalhoGolpes, GolpesPorNivel, LinhaGolpe, TmsCompativeis } from './golpes'
import { useHistoricoRival } from './useHistoricoRival'

const NIVEL_INICIAL = 5


/** Eixos do hexágono, no sentido horário a partir do topo. */
const EIXOS: { id: keyof StatsBase; rotulo: string }[] = [
  { id: 'hp', rotulo: 'HP' },
  { id: 'atk', rotulo: 'Ataque' },
  { id: 'def', rotulo: 'Defesa' },
  { id: 'vel', rotulo: 'Velocidade' },
  { id: 'defEsp', rotulo: 'Def. Esp.' },
  { id: 'atkEsp', rotulo: 'Atq. Esp.' },
]

/** Maior stat base dos jogos (escala do hexágono). */
const BASE_MAXIMA = 255

/**
 * Hexágono dos stats base: a área preenchida mostra o perfil da espécie e, ao fundo, o total base em número grande. Nas
 * pontas, o stat base grande e transparente com o valor real (no nível) na frente.
 */
export function HexagonoStats({ base, noNivel }: { base: StatsBase; noNivel: StatsBase }) {
  const R = 36
  const ponto = (i: number, r: number) => {
    const a = -Math.PI / 2 + (i * Math.PI) / 3
    return [50 + Math.cos(a) * r, 50 + Math.sin(a) * r]
  }
  const poligono = (r: (i: number) => number) => EIXOS.map((_, i) => ponto(i, r(i)).join(',')).join(' ')
  // Raiz quadrada: stats baixos não somem no centro e os altos não estouram a borda.
  const raio = (i: number) => R * Math.max(0.08, Math.sqrt(base[EIXOS[i].id] / BASE_MAXIMA))

  return (
    <div className="relative w-full max-w-[270px] aspect-square mx-auto">
      <div className="absolute inset-0 grid place-items-center select-none pointer-events-none" title="Total base">
        <span className="text-[64px] font-black tracking-tighter text-white/[0.12]">{totalBase(base)}</span>
      </div>
      <svg viewBox="0 0 100 100" className="absolute inset-0 w-full h-full">
        {[0.25, 0.5, 0.75, 1].map((f) => (
          <polygon key={f} points={poligono(() => R * f)} fill="none" stroke="#ffffff1f" strokeWidth={0.3} />
        ))}
        {EIXOS.map((_, i) => {
          const [x, y] = ponto(i, R)
          return <line key={i} x1={50} y1={50} x2={x} y2={y} stroke="#ffffff18" strokeWidth={0.3} />
        })}
        <polygon points={poligono(raio)} fill="#fb718555" stroke="#fb7185" strokeWidth={0.8} strokeLinejoin="round" />
        {EIXOS.map((_, i) => {
          const [x, y] = ponto(i, raio(i))
          return <circle key={i} cx={x} cy={y} r={1.1} fill="#fda4af" />
        })}
      </svg>
      {EIXOS.map((eixo, i) => {
        const [x, y] = ponto(i, R + 9)
        return (
          <div key={eixo.id} className="absolute -translate-x-1/2 -translate-y-1/2 text-center leading-tight" style={{ left: `${x}%`, top: `${y}%` }}>
            <div className="text-[10px] font-extrabold uppercase text-slate-300 whitespace-nowrap">{eixo.rotulo}</div>
            <div className="relative grid place-items-center h-8">
              <span className="absolute text-3xl font-black text-white/20" title="Stat base">
                {base[eixo.id]}
              </span>
              <span className="relative text-base font-black text-amber-300 drop-shadow-[0_1px_2px_#000a]" title="Valor no nível">
                {noNivel[eixo.id]}
              </span>
            </div>
          </div>
        )
      })}
    </div>
  )
}

/**
 * Ficha de uma espécie num nível: a do Pokémon inicial (com o botão de escolher) e a dos Pokémon de outros treinadores
 * (sem `aoEscolher`, só consulta).
 */
export default function FichaInicial({ dex, nivel = NIVEL_INICIAL, escolhido = false, aoEscolher, rival, aoFechar }: {
  dex: number
  nivel?: number
  escolhido?: boolean
  aoEscolher?: () => void
  /** Treinador dono do Pokémon: com ele, o atalho Batalhas mostra as partidas oficiais dele. */
  rival?: Rival
  aoFechar: () => void
}) {
  const [lista, setLista] = useState<'aprendidos' | 'batalhas' | null>(null)
  const e = especie(dex)
  const noNivel = calcularStats(dex, nivel)
  const fraquezas = TIPOS.filter((t) => efetividade(t, e.tipos) > 1)
  const resistencias = TIPOS.filter((t) => efetividade(t, e.tipos) < 1)

  // No estilo da ficha do treinador: em cima, a arte, o hexágono dos stats no centro e as informações à direita; embaixo,
  // no mesmo degradê, os golpes por nível e por TM.
  return (
    <Modal titulo={e.nome} aoFechar={aoFechar} largura="max-w-5xl" semCabecalho>
      <div className="ficha-escura relative overflow-hidden grid grid-cols-1 lg:grid-cols-[1fr_270px_1fr] gap-3 text-white p-4" style={{ background: FUNDO_DESTAQUE }}>
        {/* A arte enquadrada pela parte visível (sem a margem transparente), ocupando a coluna da esquerda sem esticar a ficha. */}
        <div className="grid place-items-center">
          <ImagemRecortada src={artworkUrl(dex)} largura={330} altura={330} ocupa={0.96} className="drop-shadow-[0_14px_22px_#0008]" />
        </div>

        <div className="flex flex-col items-center gap-2">
          {/* Atalhos, como os da ficha do treinador (fora da escolha do inicial). */}
          {!aoEscolher && (
            <div className="flex gap-2">
              {[
                { id: 'aprendidos' as const, icone: '📖', rotulo: 'Golpes aprendidos', descricao: 'os golpes que ele conhece neste nível' },
                ...(rival ? [{ id: 'batalhas' as const, icone: '⚔️', rotulo: 'Batalhas', descricao: `as partidas oficiais de ${rival.nome}` }] : []),
              ].map((a) => (
                <button
                  key={a.id}
                  type="button"
                  onClick={() => setLista(a.id)}
                  title={`${a.rotulo}: ${a.descricao}`}
                  aria-label={a.rotulo}
                  className="cursor-pointer w-10 h-10 grid place-items-center rounded-xl text-lg border bg-white/10 border-white/15 hover:bg-white/25 transition"
                >
                  {a.icone}
                </button>
              ))}
            </div>
          )}
          <div className="flex-1 w-full grid place-items-center py-2">
            <HexagonoStats base={e.base} noNivel={noNivel} />
          </div>
        </div>

        <div className="space-y-3 min-w-0">
          {/* Os botões ficam sempre no alto, com a margem do destaque, qualquer que seja a altura do número. */}
          <div className="flex items-start justify-between gap-2">
            <span className="text-5xl font-black tracking-tight leading-none text-white/50 whitespace-nowrap">#{String(especie(dex).nacional).padStart(3, '0')}</span>
            {/* No inicial, Escolher e Voltar ficam no lugar do botão de fechar. */}
            {aoEscolher ? (
              <div className="flex gap-2">
                <Botao variante="sucesso" className="px-3 py-1.5 text-xs whitespace-nowrap" onClick={aoEscolher}>
                  {escolhido ? '✓ Escolhido' : 'Escolher'}
                </Botao>
                <Botao className="px-3 py-1.5 text-xs" onClick={aoFechar}>
                  Voltar
                </Botao>
              </div>
            ) : (
              <button type="button" onClick={aoFechar} className="w-8 h-8 rounded-xl bg-white/10 hover:bg-rose-600 text-slate-200 font-bold transition" aria-label="Fechar">
                ✕
              </button>
            )}
          </div>
          <div className="!-mt-2.5">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 min-w-0">
              <span className="text-[44px] font-black leading-none">{e.nome}</span>
              <span className="shrink-0 text-base font-black text-amber-300">Lv. {nivel}</span>
            </div>
            <div className="flex items-center gap-1.5 mt-1.5">
              {e.tipos.map((t) => <TipoTag key={t} tipo={t} />)}
            </div>
          </div>
          <section>
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-300 mb-1.5">Evolução</h4>
            <CadeiaEvolutiva dex={dex} />
          </section>
          <section className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-rose-300 mb-1.5">Fraqueza</h4>
              <div className="flex flex-wrap gap-1">{fraquezas.map((t) => <TipoTag key={t} tipo={t} />)}</div>
            </div>
            <div>
              <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-300 mb-1.5">Resistência</h4>
              <div className="flex flex-wrap gap-1">{resistencias.map((t) => <TipoTag key={t} tipo={t} />)}</div>
            </div>
          </section>
        </div>
      </div>

      <div className="ficha-escura grid grid-cols-1 md:grid-cols-2 gap-5 p-5" style={{ background: FUNDO_PARTE_BAIXA }}>
        <section className="min-w-0">
          <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-300 mb-2">Golpes por nível</h4>
          <div className="max-h-64 overflow-y-auto pr-1 rounded-xl bg-black/15 p-2">
            <GolpesPorNivel dex={dex} />
          </div>
        </section>
        <section className="min-w-0">
          <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-300 mb-2">Golpes por TM</h4>
          <div className="max-h-64 overflow-y-auto pr-1 rounded-xl bg-black/15 p-2">
            <TmsCompativeis dex={dex} />
          </div>
        </section>
      </div>
      {/* No corpo da página: o desfoque do fundo da ficha prenderia um modal aninhado. */}
      {lista === 'aprendidos' &&
        createPortal(
          <Modal titulo={`${e.nome} Lv. ${nivel} — golpes aprendidos`} aoFechar={() => setLista(null)} largura="max-w-3xl">
            <ListaAprendidos dex={dex} nivel={nivel} />
          </Modal>,
          document.body,
        )}
      {lista === 'batalhas' &&
        rival &&
        createPortal(
          <Modal titulo={`${e.nome} — batalhas de ${rival.nome}`} aoFechar={() => setLista(null)} largura="max-w-3xl">
            <ListaBatalhasDoRival rival={rival} />
          </Modal>,
          document.body,
        )}
    </Modal>
  )
}

/** Golpes que a espécie conhece no nível: os que leva para a batalha e os outros que já aprendeu. */
function ListaAprendidos({ dex, nivel }: { dex: number; nivel: number }) {
  const p = useMemo(() => criarPokemon(dex, nivel), [dex, nivel])
  const guardados = golpesAprendidos(p).filter((id) => !p.golpes.includes(id))
  return (
    <>
      <CabecalhoGolpes />
      <ul>
        {[...p.golpes, ...guardados].map((id) => {
          const emUso = p.golpes.includes(id)
          return (
            <LinhaGolpe
              key={id}
              g={golpe(id)}
              apagado={!emUso}
              depois={emUso ? <span className="text-[10px] font-black text-emerald-300 px-2">Em uso</span> : <span className="text-[10px] text-slate-500 px-2">Guardado</span>}
            />
          )
        })}
      </ul>
    </>
  )
}

/** Partidas oficiais do treinador dono do Pokémon (o jogo não guarda quais Pokémon dele lutaram em cada uma). */
function ListaBatalhasDoRival({ rival }: { rival: Rival }) {
  const s = useEstado()
  const linhas: LinhaPartida[] = [...useHistoricoRival(rival)].reverse().map((p) => ({
    ...p,
    adversario: p.adversarioId === 'jogador' ? { ...s.jogador, id: 'jogador' } : (s.rivais.find((r) => r.id === p.adversarioId) ?? null),
  }))
  return (
    <>
      <p className="text-xs text-slate-400 mb-3">Partidas oficiais de {rival.nome}, da mais recente à mais antiga.</p>
      <TabelaPartidas partidas={linhas} vazio="Nenhuma partida registrada ainda." />
    </>
  )
}
