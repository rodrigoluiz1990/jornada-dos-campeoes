import { useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { ESTILOS_CARTAO, useConfig, VELOCIDADES_PARTIDA, type EstiloPartida, type Tema } from '../store/config'
import CartaoPokemon from './CartaoPokemon'
import { ESTILOS_ICONE, itemInfo } from '../data/itens'
import { ItemIcone } from './itens'
import { useJogo } from '../store/jogo'
import { Modal } from './componentes'
import { Confronto } from './placares'
import { ESTILOS_PARTIDA } from './estilosPartida'
import { usePokemonDeAmostra, batalhaDeAmostra, FUNDOS_PARTIDA } from './amostras'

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
          className={`p-3 rounded-2xl border-2 text-left transition ${tema === o.id ? 'escolhido border-rose-500' : 'border-slate-800 hover:border-slate-600'}`}
        >
          <div className="h-14 rounded-xl border border-slate-700 mb-2" style={{ background: o.amostra }} />
          <div className="text-sm font-extrabold text-forte">
            {o.icone} {o.rotulo}
          </div>
        </button>
      ))}
      {/* Personalizado: a amostra é o próprio seletor de cor. */}
      <label
        className={`cursor-pointer p-3 rounded-2xl border-2 text-left transition ${tema === 'personalizado' ? 'escolhido border-rose-500' : 'border-slate-800 hover:border-slate-600'}`}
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
          className={`py-2 rounded-xl border-2 text-sm font-extrabold text-forte transition ${velocidadePartida === i ? 'escolhido border-rose-500' : 'border-slate-800 hover:border-slate-600'}`}
        >
          {v.rotulo}
        </button>
      ))}
    </div>
  )
}

const AMOSTRA_ICONES = (['pocao', 'pokebola', 'ultraBall', 'restos'] as const).map(itemInfo)

/** Estilo de tela (ícones dos itens, do menu e das abas, prédios), com a prévia de alguns itens em cada um. */
export function SeletorEstiloTela() {
  const { iconesItens, definirIconesItens } = useConfig()
  return (
    <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
      {ESTILOS_ICONE.map((e) => (
          <button
            key={e.id}
            type="button"
            onClick={() => definirIconesItens(e.id)}
            title={e.nome}
            className={`p-1.5 rounded-xl border-2 text-center transition ${iconesItens === e.id ? 'escolhido border-rose-500' : 'border-slate-800 hover:border-slate-600'}`}
          >
            <div className="grid grid-cols-2 place-items-center gap-0.5 py-0.5">
              {AMOSTRA_ICONES.map((i) => (
                <ItemIcone key={i.id} item={i} tamanho={22} estilo={e.id} />
              ))}
            </div>
            <p className="mt-1 text-xs font-extrabold text-forte">{e.nome}</p>
          </button>
      ))}
    </div>
  )
}

/** Estilo do cartão dos Pokémon nas equipes, com a prévia de um Pokémon (o primeiro titular, ou um de amostra). */
export function SeletorCartaoPokemon() {
  const { cartaoPokemon, definirCartaoPokemon } = useConfig()
  const amostra = usePokemonDeAmostra()
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
      {ESTILOS_CARTAO.map((e) => (
        <button
          key={e.id}
          type="button"
          onClick={() => definirCartaoPokemon(e.id)}
          className={`p-2 rounded-xl border-2 text-left transition ${cartaoPokemon === e.id ? 'escolhido border-rose-500' : 'border-slate-800 hover:border-slate-600'}`}
        >
          <div className="cartao-linha p-1.5 pr-2 rounded-2xl bg-slate-900/60 border border-slate-800 pointer-events-none">
            <CartaoPokemon p={amostra} estilo={e.id} />
          </div>
          <p className="mt-1.5 text-sm font-extrabold text-forte">{e.nome}</p>
        </button>
      ))}
    </div>
  )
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
            className={`cursor-pointer px-3 py-2.5 rounded-xl border-2 text-xs font-extrabold text-forte transition ${estiloPartida === e.id ? 'escolhido border-rose-500 bg-rose-500/10' : 'border-slate-800 hover:border-slate-600'}`}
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

/** Cor de fundo do placar da partida: as sugestões ou qualquer cor. */
export function SeletorFundoPartida() {
  const { fundoPartida, definirFundoPartida } = useConfig()
  const livre = fundoPartida !== '' && !FUNDOS_PARTIDA.some((f) => f.cor === fundoPartida)
  return (
    <div className="flex flex-wrap items-center gap-2">
      {FUNDOS_PARTIDA.map((f) => (
        <button
          key={f.rotulo}
          type="button"
          onClick={() => definirFundoPartida(f.cor)}
          className={`cursor-pointer flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-xl border-2 text-xs font-extrabold text-forte transition ${fundoPartida === f.cor ? 'escolhido border-rose-500' : 'border-slate-800 hover:border-slate-600'}`}
        >
          <span className="w-5 h-5 rounded-md border border-slate-600" style={{ background: f.cor || '#33353b' }} />
          {f.rotulo}
        </button>
      ))}
      <label
        className={`cursor-pointer flex items-center gap-2 pl-1.5 pr-3 py-1.5 rounded-xl border-2 text-xs font-extrabold text-forte transition ${livre ? 'escolhido border-rose-500' : 'border-slate-800 hover:border-slate-600'}`}
      >
        <input type="color" value={fundoPartida || '#3b3550'} onChange={(e) => definirFundoPartida(e.target.value)} className="w-5 h-5 rounded-md cursor-pointer bg-transparent" />
        Outra cor
      </label>
    </div>
  )
}
