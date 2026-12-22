import { useEffect, useRef, useState } from 'react'
import { especie } from '../data/especies'
import { efetividade } from '../data/tipos'
import { ITENS } from '../data/itens'
import type { Tipo } from '../data/tipos'
import { adversarioDaSemana, motivoNaoPodeUsar, moverNaEquipe, titulares } from '../game/acoes'
import { formatarData } from '../game/util'
import type { Batalha, LinhaBatalha, Pokemon, PokemonResumo } from '../game/modelo'
import { formatoDaSemana } from '../game/rodada'
import { useConfig, VELOCIDADES_PARTIDA } from '../store/config'
import { useEstado } from '../store/jogo'
import { useUi } from '../store/ui'
import { Avatar, Botao, Modal, Painel, PokemonLinha, Sprite, TipoTag, TituloTela, Vazio } from '../ui/componentes'
import { ItemIcone } from '../ui/itens'
import { useAcao } from '../ui/useAcao'
import { useUsarItem } from '../ui/usarItem'
import FichaInicial from '../ui/FichaInicial'
import FichaPokemon from '../ui/FichaPokemon'
import CartaoPokemon, { useGradeCartoes } from '../ui/CartaoPokemon'
import IconePintado from '../ui/IconePintado'
import EquipePartida from '../ui/EquipePartida'
import { AnimacaoEvolucao } from '../ui/TelaEvolucao'
import { OutrasPartidas } from '../ui/confronto'
import { Confronto } from '../ui/placares'

export default function Partida() {
  const batalha = useUi((u) => u.batalha)
  return batalha ? <Narracao key={batalha.id} batalha={batalha} /> : <PrePartida />
}

// ---------- Pré-partida ----------

function PrePartida() {
  const s = useEstado()
  const { assistir, preDefesa } = useUi()
  const rival = adversarioDaSemana(s)
  const defesa = preDefesa ? s.ginasio.agendados?.find((d) => d.id === preDefesa) : undefined

  // Defesa do ginásio: formato pelo tamanho da equipe do desafiante.
  if (defesa) {
    return (
      <PreConfronto
        tipo={`Defesa do ${s.ginasio.nome}`}
        data={defesa.data}
        n={defesa.equipe.length}
        adversario={{ nome: defesa.nome, avatar: defesa.avatar, id: s.rivais.find((r) => r.nome === defesa.nome)?.id ?? null, rotulo: `${defesa.insignias} insígnias`, equipe: defesa.equipe }}
      />
    )
  }

  if (!rival) {
    // A partida desta semana já foi: se foi por W.O., diz isso (não houve batalha para assistir).
    const ultima = s.historicoOficial.at(-1)
    const wo = ultima && ultima.semana === s.semana && ultima.wo ? s.rivais.find((r) => r.id === ultima.rivalId)?.nome ?? 'o adversário' : null
    return (
      <>
        <TituloTela titulo="Partida" />
        <Painel>
          {wo && <p className="text-center text-sm font-bold text-rose-300 mb-2">A partida desta semana foi perdida por W.O. para {wo}: nenhum titular tinha HP para lutar.</p>}
          <Vazio>Nenhuma partida pendente. Use CONTINUAR para avançar a semana.</Vazio>
          {s.ultimaBatalha && (
            <div className="text-center">
              <Botao onClick={() => assistir(s.ultimaBatalha!)}>📺 Rever última batalha</Botao>
            </div>
          )}
        </Painel>
      </>
    )
  }

  const n = formatoDaSemana(s, rival.rank)
  return (
    <PreConfronto
      tipo="Partida Oficial WCS"
      data={s.data}
      n={n}
      final={n === 6}
      adversario={{ nome: rival.nome, avatar: rival.avatar, id: rival.id, rotulo: `Rank #${rival.rank}`, equipe: rival.equipe.slice(0, n) }}
    />
  )
}

interface Adversario {
  nome: string
  avatar: string
  /** Id da ficha (rival do ranking) ou null. */
  id: string | null
  /** Ao lado do nome: o rank (partida oficial) ou as insígnias (desafiante). */
  rotulo: string
  equipe: PokemonResumo[]
}

/**
 * Pré-partida de qualquer confronto NxN (partida oficial ou defesa do ginásio): o formato, os seus titulares (entram os N
 * primeiros com HP; dá para mudar a ordem e usar itens), a equipe do adversário e a análise de tipos.
 */
function PreConfronto({ tipo, data, n, final = false, adversario }: { tipo: string; data: string; n: number; final?: boolean; adversario: Adversario }) {
  const s = useEstado()
  const acao = useAcao()
  const [meuAberto, setMeuAberto] = useState<string | null>(null)
  const grade = useGradeCartoes('prepartida')
  const [deleAberto, setDeleAberto] = useState<number | null>(null)
  const [usandoEm, setUsandoEm] = useState<string | null>(null)

  const todos = titulares(s)
  const emCampo = new Set(todos.filter((p) => p.hpAtual > 0).slice(0, n).map((p) => p.uid))
  const meus = todos.filter((p) => emCampo.has(p.uid))
  const equipeDele = adversario.equipe.map((r) => ({ ...r, especie: especie(r.dex) }))
  // Vantagem simples: algum tipo meu é super efetivo contra algum Pokémon dele, e vice-versa.
  const vantagens = meus.flatMap((p) => equipeDele.filter((d) => p.tipos.some((t) => efetividade(t, d.especie.tipos) > 1)).map((d) => ({ de: p, para: d })))
  const ameacas = equipeDele.flatMap((d) => meus.filter((p) => d.especie.tipos.some((t) => efetividade(t, p.tipos) > 1)).map((p) => ({ de: d, para: p })))
  const pokemonUsando = s.equipe.find((p) => p.uid === usandoEm)
  const semana = s.semana + Math.floor((Date.parse(data) - Date.parse(s.data)) / (7 * 86400000))

  return (
    <>
      <TituloTela
        titulo="Pré-Partida"
        subtitulo={
          <>
            <span className="block text-sm font-extrabold text-slate-200">{tipo}</span>
            <span className="block">
              {formatarData(data)} • Semana {semana}
            </span>
          </>
        }
        acoes={
          <div className="px-4 py-2 rounded-xl bg-sky-500/15 border border-sky-500/40 text-right" title="Pokémon por lado">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-sky-300/80">Estilo de batalha</div>
            <div className="text-sky-300 font-black text-lg leading-tight">
              {n}x{n}
              <span className="ml-2 text-xs font-extrabold">{final ? 'Final do mundial' : n === 1 ? '1 Pokémon de cada lado' : `${n} Pokémon de cada lado`}</span>
            </div>
          </div>
        }
      />
      {/* Sem nenhum titular com HP: a partida oficial vira derrota por W.O. (a defesa do ginásio não começa). */}
      {meus.length === 0 && (
        <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/50 text-sm text-rose-200 font-bold">
          ⚠️ Nenhum dos seus titulares tem HP para lutar.{' '}
          {tipo === 'Partida Oficial WCS'
            ? 'Se iniciar assim, a partida é perdida por W.O. Use itens de cura (botão da Mochila em cada Pokémon) ou mude os titulares antes.'
            : 'Use itens de cura ou mude os titulares antes de iniciar a defesa.'}
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Painel titulo={<TituloTreinador avatar={s.jogador.avatar} id="jogador" nome={s.jogador.nome} rotulo={`Rank #${s.jogador.rank}`} />}>
          <div className={grade}>
            {todos.map((p, i) => (
              <div key={p.uid} className={`min-h-[84px] flex items-center gap-2 p-1.5 pr-2 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-600 transition ${emCampo.has(p.uid) ? '' : 'opacity-45'}`}>
                {/* A posição, com as setas de subir e descer em volta dela. */}
                <div className="w-5 shrink-0 flex flex-col items-center">
                  <button type="button" disabled={i === 0} onClick={() => acao((e) => moverNaEquipe(e, p.uid, -1))} title="Subir" className="cursor-pointer text-[10px] leading-none text-slate-400 hover:text-forte disabled:opacity-25 disabled:cursor-default">
                    ▲
                  </button>
                  <span className="text-xs font-black text-slate-500 leading-5">{i + 1}</span>
                  <button type="button" disabled={i === todos.length - 1} onClick={() => acao((e) => moverNaEquipe(e, p.uid, 1))} title="Descer" className="cursor-pointer text-[10px] leading-none text-slate-400 hover:text-forte disabled:opacity-25 disabled:cursor-default">
                    ▼
                  </button>
                </div>
                {/* O cartão abre a ficha; o botão de item (o ícone da Mochila) fica no canto de cima, à direita, da foto. */}
                <div role="button" tabIndex={0} onClick={() => setMeuAberto(p.uid)} title={emCampo.has(p.uid) ? 'Em campo • ver a ficha' : 'Fica de fora nesta partida • ver a ficha'} className="cursor-pointer flex-1 min-w-0 text-left">
                  <CartaoPokemon
                    p={p}
                    equipavel
                    acoes={
                      <span className="flex items-center shrink-0" onClick={(e) => e.stopPropagation()}>
                        <button
                          type="button"
                          onClick={() => setUsandoEm(p.uid)}
                          title={`Usar um item em ${p.nome}`}
                          aria-label="Usar item"
                          className="cursor-pointer w-6 h-6 grid place-items-center rounded-full bg-slate-900 border border-slate-600 hover:border-rose-400 hover:bg-slate-800 transition"
                        >
                          <IconePintado id="mochila" emoji="🎒" tamanho={18} classeEmoji="text-xs leading-none" />
                        </button>
                      </span>
                    }
                  />
                </div>
              </div>
            ))}
          </div>
        </Painel>
        <Painel titulo={<TituloTreinador avatar={adversario.avatar} id={adversario.id} nome={adversario.nome} rotulo={adversario.rotulo} />}>
          <div className={grade}>
            {adversario.equipe.map((r, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setDeleAberto(i)}
                title="Ver a ficha do Pokémon"
                className="cursor-pointer w-full min-h-[84px] flex items-center gap-2 p-1.5 pr-2 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-600 text-left transition"
              >
                <span className="w-4 text-xs font-black text-slate-500 text-center">{i + 1}</span>
                <span className="flex-1 min-w-0">
                  <CartaoPokemon p={r} />
                </span>
              </button>
            ))}
          </div>
        </Painel>
        <Painel titulo="Análise de tipos" className="lg:col-span-2">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <div className="font-extrabold text-emerald-400 mb-1.5">Suas vantagens</div>
              {vantagens.length ? (
                <div className="space-y-1.5">
                  {vantagens.map((v, k) => (
                    <LinhaVantagem key={k} de={{ dex: v.de.dex, shiny: v.de.shiny, nome: v.de.nome, tipos: v.de.tipos }} para={{ dex: v.para.dex, nome: v.para.especie.nome, tipos: v.para.especie.tipos }} />
                  ))}
                </div>
              ) : (
                <div className="text-slate-500">Nenhuma</div>
              )}
            </div>
            <div>
              <div className="font-extrabold text-rose-400 mb-1.5">Ameaças</div>
              {ameacas.length ? (
                <div className="space-y-1.5">
                  {ameacas.map((v, k) => (
                    <LinhaVantagem key={k} de={{ dex: v.de.dex, nome: v.de.especie.nome, tipos: v.de.especie.tipos }} para={{ dex: v.para.dex, shiny: v.para.shiny, nome: v.para.nome, tipos: v.para.tipos }} />
                  ))}
                </div>
              ) : (
                <div className="text-slate-500">Nenhuma</div>
              )}
            </div>
          </div>
        </Painel>
      </div>

      {meuAberto && <FichaPokemon uid={meuAberto} aoFechar={() => setMeuAberto(null)} />}
      {deleAberto !== null && adversario.equipe[deleAberto] && (
        <FichaInicial dex={adversario.equipe[deleAberto].dex} nivel={adversario.equipe[deleAberto].nivel} aoFechar={() => setDeleAberto(null)} />
      )}
      {pokemonUsando && <ItensParaPokemon p={pokemonUsando} aoFechar={() => setUsandoEm(null)} />}
    </>
  )
}

/** Avatar (abre a ficha do treinador, se houver), nome e rank (ou insígnias) no título dos painéis da pré-partida. */
function TituloTreinador({ avatar, id, nome, rotulo }: { avatar: string; id: string | null; nome: string; rotulo: string }) {
  return (
    <span className="flex items-center gap-2">
      <Avatar src={avatar} tamanho={30} treinador={id} />
      {nome} ({rotulo})
    </span>
  )
}

type LadoVantagem = { dex: number; shiny?: boolean; nome: string; tipos: Tipo[] }

/** "Pokémon (tipos) → Pokémon (tipos)" da análise de tipos. */
function LinhaVantagem({ de, para }: { de: LadoVantagem; para: LadoVantagem }) {
  const lado = (x: LadoVantagem) => (
    <span className="flex items-center gap-1.5 min-w-0">
      <Sprite dex={x.dex} shiny={x.shiny} tamanho={28} />
      <span className="font-bold text-slate-200">{x.nome}</span>
      <span className="flex gap-1">{x.tipos.map((t) => <TipoTag key={t} tipo={t} />)}</span>
    </span>
  )
  return (
    <div className="flex flex-wrap items-center gap-2">
      {lado(de)}
      <span className="text-slate-500 font-black">→</span>
      {lado(para)}
    </div>
  )
}

/** Itens da mochila que dá para usar neste Pokémon (cura, item de batalha, TM, pedra), com a barra de carregamento. */
function ItensParaPokemon({ p, aoFechar }: { p: Pokemon; aoFechar: () => void }) {
  const s = useEstado()
  const usar = useUsarItem()
  const itens = ITENS.filter((i) => i.categoria !== 'pokebolas' && (s.mochila[i.id] ?? 0) > 0)
  return (
    <Modal titulo={`🎒 Usar item em ${p.nome}`} aoFechar={aoFechar} largura="max-w-lg">
      <div className="mb-3">
        <PokemonLinha p={p} />
      </div>
      {itens.length === 0 ? (
        <Vazio>Nenhum item na mochila. Compre na Loja.</Vazio>
      ) : (
        <div className="space-y-2">
          {itens.map((i) => {
            const motivo = motivoNaoPodeUsar(i.id, p)
            return (
              <div key={i.id} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
                <ItemIcone item={i} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-extrabold text-forte">
                    {i.nome} <span className="text-sky-400 text-xs">×{s.mochila[i.id]}</span>
                  </div>
                  <div className="text-[11px] text-slate-400">{motivo ?? i.descricao}</div>
                </div>
                <Botao variante="sucesso" disabled={motivo !== null} onClick={() => usar(i.id, p.uid, aoFechar)}>
                  {i.efeito.tipo === 'mega' ? 'Equipar' : { batalha: 'Equipar', bagas: 'Equipar', tm: 'Ensinar', cura: 'Usar', evolucao: 'Usar', pokebolas: 'Usar' }[i.categoria]}
                </Botao>
              </div>
            )
          })}
        </div>
      )}
    </Modal>
  )
}

// ---------- Narração ----------

/** Partida em andamento: ocupa a janela toda (sem menus) até o fim; a velocidade vem das Configurações. */
export function Narracao({ batalha }: { batalha: Batalha }) {
  const ir = useUi((u) => u.ir)
  const ms = (VELOCIDADES_PARTIDA[useConfig((c) => c.velocidadePartida)] ?? VELOCIDADES_PARTIDA[1]).ms
  const [passo, setPasso] = useState(0)
  const caixa = useRef<HTMLDivElement>(null)
  const fim = passo >= batalha.linhas.length - 1
  // Evolução no meio da batalha: a narração para na linha dela até o jogador fechar a animação.
  const [evolucoesVistas, setEvolucoesVistas] = useState<number[]>([])
  const evolucao = batalha.linhas[passo]?.evolucao
  const evoluindo = evolucao && !evolucoesVistas.includes(passo) ? evolucao : null

  useEffect(() => {
    if (fim || evoluindo) return
    const t = setTimeout(() => setPasso((p) => p + 1), ms)
    return () => clearTimeout(t)
  }, [passo, ms, fim, evoluindo])

  useEffect(() => {
    caixa.current?.scrollTo({ top: caixa.current.scrollHeight, behavior: 'smooth' })
  }, [passo])

  return (
    <div className="min-h-screen p-4 sm:p-6">
      <TituloTela
        titulo={batalha.titulo}
        acoes={
          <Botao
            variante="sucesso"
            className="px-6 py-2.5 text-sm"
            disabled={!fim}
            title={fim ? undefined : 'A partida ainda está em andamento'}
            onClick={() => ir(batalha.contexto === 'ginasio' ? 'ginasio' : batalha.contexto === 'liga' || batalha.contexto === 'selvagem' ? 'expedicoes' : 'painel')}
          >
            CONTINUAR ▶
          </Botao>
        }
      />

      {/* Equipe de cada treinador ao lado do placar e a narração na última coluna, os quatro com a mesma altura (a da
          equipe ou do placar, o que for maior; a narração rola por dentro). */}
      <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_minmax(0,1fr)_minmax(0,0.8fr)] gap-4">
        <div className="lg:col-span-2 2xl:col-span-1 2xl:col-start-2 2xl:row-start-1 [&>*]:h-full">
          <Confronto batalha={batalha} passo={passo} fim={fim} />
        </div>
        <EquipePartida batalha={batalha} passo={passo} lado="a" className="h-full 2xl:col-start-1 2xl:row-start-1" />
        <EquipePartida batalha={batalha} passo={passo} lado="b" className="h-full 2xl:col-start-3 2xl:row-start-1" />
        <div className="relative lg:col-span-2 2xl:col-span-1 2xl:col-start-4 2xl:row-start-1">
          <Painel titulo="Narração" className="2xl:absolute 2xl:inset-0 flex flex-col [&>div]:flex-1 [&>div]:min-h-0">
            <div ref={caixa} className="h-80 2xl:h-full overflow-y-auto space-y-1 text-xs">
            {batalha.linhas.slice(0, passo + 1).map((l, i) => (
              <LinhaNarrada key={i} linha={l} />
            ))}
            </div>
          </Painel>
        </div>
      </div>

      {evoluindo && (
        <AnimacaoEvolucao
          key={passo}
          evolucao={{ de: evoluindo.nome, dexDe: evoluindo.de, para: evoluindo.para, shiny: evoluindo.shiny }}
          aoFechar={() => setEvolucoesVistas((v) => [...v, passo])}
        />
      )}

      {batalha.outras && batalha.outras.length > 0 && <OutrasPartidas partidas={batalha.outras} rodada={batalha.rodada} progresso={fim ? 1 : passo / Math.max(1, batalha.linhas.length - 1)} />}
    </div>
  )
}

const COR_DESTAQUE: Record<NonNullable<LinhaBatalha['destaque']>, string> = {
  ko: 'text-rose-400 font-extrabold',
  efetivo: 'text-amber-300',
  fraco: 'text-slate-400',
  fim: 'text-emerald-400 font-black',
  info: 'text-sky-300 font-bold',
  xp: 'text-violet-300 font-bold',
  resumo: 'text-amber-200 font-extrabold',
}

function LinhaNarrada({ linha }: { linha: LinhaBatalha }) {
  return <p className={linha.destaque ? COR_DESTAQUE[linha.destaque] : 'text-slate-200'}>{linha.texto}</p>
}
