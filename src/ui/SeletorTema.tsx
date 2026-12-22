import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { avatarJogador, AVATAR_PADRAO } from '../data/avatares'
import { adversarioDaSemana, titulares } from '../game/acoes'
import type { Batalha, EstadoJogo } from '../game/modelo'
import { criarPokemon, deResumo } from '../game/pokemon'
import { formatoDaSemana } from '../game/rodada'
import { ESTILOS_CARTAO, useConfig, VELOCIDADES_PARTIDA, type EstiloPartida, type Tema } from '../store/config'
import CartaoPokemon from './CartaoPokemon'
import { ESTILOS_ICONE, itemInfo, ITENS, temIconeProprio } from '../data/itens'
import { ItemIcone } from './itens'
import { useJogo } from '../store/jogo'
import { Modal } from './componentes'
import { Confronto, ESTILOS_PARTIDA } from './placares'

const OPCOES: { id: Exclude<Tema, 'personalizado'>; rotulo: string; icone: string; amostra: string }[] = [
  { id: 'escuro', rotulo: 'Escuro', icone: '🌙', amostra: 'linear-gradient(135deg, #0f172a, #020617)' },
  { id: 'claro', rotulo: 'Claro', icone: '☀️', amostra: 'linear-gradient(135deg, #ffffff, #e2e8f0)' },
]

export default function SeletorTema() {
  const { tema, definirTema, corTema, definirCorTema } = useConfig()
  return (
    <div className="grid grid-cols-3 gap-3">
      {OPCOES.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => definirTema(o.id)}
          className={`p-3 rounded-2xl border-2 text-left transition ${tema === o.id ? 'border-rose-500' : 'border-slate-800 hover:border-slate-600'}`}
        >
          <div className="h-14 rounded-xl border border-slate-700 mb-2" style={{ background: o.amostra }} />
          <div className="text-sm font-extrabold text-forte">
            {o.icone} {o.rotulo}
          </div>
        </button>
      ))}
      {/* Personalizado: a amostra é o próprio seletor de cor. */}
      <label
        className={`cursor-pointer p-3 rounded-2xl border-2 text-left transition ${tema === 'personalizado' ? 'border-rose-500' : 'border-slate-800 hover:border-slate-600'}`}
        onClick={() => definirTema('personalizado')}
      >
        <div className="relative h-14 rounded-xl border border-slate-700 mb-2 overflow-hidden" style={{ background: corTema }}>
          <input type="color" value={corTema} onChange={(e) => definirCorTema(e.target.value)} className="absolute inset-0 w-full h-full opacity-0 cursor-pointer" />
        </div>
        <div className="text-sm font-extrabold text-forte">🎨 Personalizado</div>
      </label>
    </div>
  )
}

export function SeletorVelocidade() {
  const { velocidadePartida, definirVelocidadePartida } = useConfig()
  return (
    <div className="grid grid-cols-3 gap-2">
      {VELOCIDADES_PARTIDA.map((v, i) => (
        <button
          key={v.rotulo}
          type="button"
          onClick={() => definirVelocidadePartida(i)}
          className={`py-2 rounded-xl border-2 text-sm font-extrabold text-forte transition ${velocidadePartida === i ? 'border-rose-500' : 'border-slate-800 hover:border-slate-600'}`}
        >
          {v.rotulo}
        </button>
      ))}
    </div>
  )
}

const AMOSTRA_ICONES = (['pocao', 'pokebola', 'ultraBall', 'restos'] as const).map(itemInfo)

/** Estilo dos ícones de itens, com a prévia de alguns itens e quantos ícones próprios cada estilo já tem. */
export function SeletorIconesItens() {
  const { iconesItens, definirIconesItens } = useConfig()
  const sprites = [...new Map(ITENS.map((i) => [i.sprite, i])).values()]
  return (
    <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
      {ESTILOS_ICONE.map((e) => {
        const proprios = sprites.filter((i) => temIconeProprio(i, e.id)).length
        return (
          <button
            key={e.id}
            type="button"
            onClick={() => definirIconesItens(e.id)}
            title={`${e.nome}: ${e.descricao}. ${proprios}/${sprites.length} ícones próprios; os que faltam usam o ícone de outro estilo.`}
            className={`p-1.5 rounded-xl border-2 text-center transition ${iconesItens === e.id ? 'border-rose-500' : 'border-slate-800 hover:border-slate-600'}`}
          >
            <div className="grid grid-cols-2 place-items-center gap-0.5 py-0.5">
              {AMOSTRA_ICONES.map((i) => (
                <ItemIcone key={i.id} item={i} tamanho={22} estilo={e.id} />
              ))}
            </div>
            <p className="mt-1 text-xs font-extrabold text-forte">{e.nome}</p>
            <p className="text-[9px] text-slate-500">
              {proprios}/{sprites.length}
            </p>
          </button>
        )
      })}
    </div>
  )
}

/** Estilo do cartão dos Pokémon nas equipes, com a prévia de um Pokémon (o primeiro titular, ou um de amostra). */
export function SeletorCartaoPokemon() {
  const { cartaoPokemon, definirCartaoPokemon } = useConfig()
  const jogo = useJogo((j) => j.jogo)
  const amostra = useMemo(() => {
    const p = jogo ? titulares(jogo)[0] : undefined
    if (p) return p
    const x = criarPokemon(3, 62)
    x.xp = Math.round(x.xp + 120)
    x.item = 'restos'
    return x
  }, [jogo])
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {ESTILOS_CARTAO.map((e) => (
        <button
          key={e.id}
          type="button"
          onClick={() => definirCartaoPokemon(e.id)}
          className={`p-2 rounded-xl border-2 text-left transition ${cartaoPokemon === e.id ? 'border-rose-500' : 'border-slate-800 hover:border-slate-600'}`}
        >
          <div className="p-1.5 pr-2 rounded-2xl bg-slate-900/60 border border-slate-800 pointer-events-none">
            <CartaoPokemon p={amostra} estilo={e.id} />
          </div>
          <p className="mt-1.5 text-sm font-extrabold text-forte">{e.nome}</p>
        </button>
      ))}
    </div>
  )
}

/** Batalha de amostra para a prévia: a última jogada (no meio), a equipe atual contra o adversário da semana ou uma partida fixa. */
function batalhaDeAmostra(s: EstadoJogo | null): { batalha: Batalha; passo: number } {
  // A última partida, se já foi no formato atual (até 3x3); senão uma amostra no formato da semana (3x3 sem jogo).
  const ultima = s?.ultimaBatalha
  if (ultima && Math.max(ultima.a.equipe.length, ultima.b.equipe.length) <= 3) return { batalha: ultima, passo: Math.floor(ultima.linhas.length / 2) }
  const rival = s ? (adversarioDaSemana(s) ?? s.rivais.find((r) => r.rank === s.jogador.rank - 1)) : undefined
  const n = s && rival ? formatoDaSemana(s, rival.rank) : 3
  const equipeA = (s && titulares(s).length > 0 ? titulares(s) : [25, 6, 9, 3, 143, 131].map((dex) => criarPokemon(dex, 40))).slice(0, n)
  const equipeB = (rival ? rival.equipe.map(deResumo) : [94, 149, 130, 65, 68, 248].map((dex) => criarPokemon(dex, 40))).slice(0, n)
  const lado = (equipe: typeof equipeA) => ({ ativo: 0, hp: equipe.map((p) => p.stats.hp) })
  return {
    passo: 0,
    batalha: {
      id: 'amostra', contexto: 'oficial', titulo: '', data: s?.data ?? '', vencedor: 'a', resumo: [],
      a: { nome: s?.jogador.nome ?? 'Você', avatar: s?.jogador.avatar ?? AVATAR_PADRAO, rank: s?.jogador.rank, equipe: equipeA },
      b: rival
        ? { nome: rival.nome, avatar: rival.avatar, detalhe: rival.titulo, rank: rival.rank, equipe: equipeB }
        : { nome: 'Rival', avatar: avatarJogador('red'), detalhe: 'Treinador', equipe: equipeB },
      linhas: [{ texto: '', a: lado(equipeA), b: lado(equipeB) }],
    },
  }
}

/** Estilos do placar pelo nome; o clique escolhe o estilo e abre a prévia num modal. */
export function SeletorEstiloPartida() {
  const { estiloPartida, definirEstiloPartida } = useConfig()
  const jogo = useJogo((j) => j.jogo)
  const [previa, setPrevia] = useState<EstiloPartida | null>(null)
  const amostra = useMemo(() => (previa ? batalhaDeAmostra(jogo) : null), [previa, jogo])
  const estilo = ESTILOS_PARTIDA.find((e) => e.id === previa)
  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
        {ESTILOS_PARTIDA.map((e) => (
          <button
            key={e.id}
            type="button"
            onClick={() => {
              definirEstiloPartida(e.id)
              setPrevia(e.id)
            }}
            title={e.descricao}
            className={`cursor-pointer px-3 py-2.5 rounded-xl border-2 text-xs font-extrabold text-forte transition ${estiloPartida === e.id ? 'border-rose-500 bg-rose-500/10' : 'border-slate-800 hover:border-slate-600'}`}
          >
            {e.nome}
          </button>
        ))}
      </div>
      {/* No corpo da página: dentro do painel o modal ficaria preso ao contexto de empilhamento dele. */}
      {estilo &&
        amostra &&
        createPortal(
          <Modal titulo={estilo.nome} aoFechar={() => setPrevia(null)} largura="max-w-4xl">
            <Confronto batalha={amostra.batalha} passo={amostra.passo} fim={false} estilo={estilo.id} />
            {/* A cor de fundo vale para o placar da Liga Johto: escolhida aqui, a prévia já mostra como fica. */}
            {estilo.id === 'johto' && (
              <div className="mt-4">
                <p className="text-xs text-slate-400 mb-2">Cor de fundo do placar:</p>
                <SeletorFundoPartida />
              </div>
            )}
          </Modal>,
          document.body,
        )}
    </>
  )
}

const FUNDOS: { cor: string; rotulo: string }[] = [
  { cor: '', rotulo: 'Tema' },
  { cor: '#3b3550', rotulo: 'Roxo' },
  { cor: '#0f1f4d', rotulo: 'Azul' },
  { cor: '#123524', rotulo: 'Verde' },
  { cor: '#3b0a1e', rotulo: 'Vinho' },
  { cor: '#0b0b0f', rotulo: 'Preto' },
]

/** Cor de fundo do placar da partida: as sugestões ou qualquer cor. */
export function SeletorFundoPartida() {
  const { fundoPartida, definirFundoPartida } = useConfig()
  const livre = fundoPartida !== '' && !FUNDOS.some((f) => f.cor === fundoPartida)
  return (
    <div className="flex flex-wrap items-center gap-2">
      {FUNDOS.map((f) => (
        <button
          key={f.rotulo}
          type="button"
          onClick={() => definirFundoPartida(f.cor)}
          className={`cursor-pointer flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-xl border-2 text-xs font-extrabold text-forte transition ${fundoPartida === f.cor ? 'border-rose-500' : 'border-slate-800 hover:border-slate-600'}`}
        >
          <span className="w-5 h-5 rounded-md border border-slate-600" style={{ background: f.cor || 'linear-gradient(135deg, #0f172a 50%, #ffffff 50%)' }} />
          {f.rotulo}
        </button>
      ))}
      <label
        className={`cursor-pointer flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-xl border-2 text-xs font-extrabold text-forte transition ${livre ? 'border-rose-500' : 'border-slate-800 hover:border-slate-600'}`}
      >
        <input type="color" value={fundoPartida || '#3b3550'} onChange={(e) => definirFundoPartida(e.target.value)} className="w-5 h-5 rounded-md cursor-pointer bg-transparent" />
        Outra cor
      </label>
    </div>
  )
}
