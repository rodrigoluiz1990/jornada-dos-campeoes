import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { especie, spriteHdUrl } from '../data/especies'
import { ITENS, type ItemInfo } from '../data/itens'
import { adversarioDaSemana, dataAtual, definirPostura, escalarNaFrente, motivoNaoPodeUsar, moverNaEquipe, titulares } from '../game/acoes'
import { ordemContra } from '../game/elencoRival'
import { sugerirEquipe, sugerirItens } from '../game/sugestao'
import { posturaDoTreinador, type Postura } from '../game/tatica'
import { formatarData, formatarDinheiro } from '../game/util'
import type { Batalha, Decisao, LinhaBatalha, Pokemon, PokemonResumo } from '../game/modelo'
import { FASES_MUNDIAL, jogadorNoMundial, mundialDaSemana } from '../game/mundial'
import ChaveTorneio from '../ui/ChaveTorneio'
import { formatoDaSemana } from '../game/rodada'
import { useConfig, VELOCIDADES_PARTIDA } from '../store/config'
import { useEstado, useJogo } from '../store/jogo'
import { useUi } from '../store/ui'
import { Abas, Avatar, Botao, Modal, Painel, PokemonLinha, Sprite, TipoTag, TituloTela, Vazio } from '../ui/componentes'
import { ItemIcone } from '../ui/itens'
import { useAcao } from '../ui/useAcao'
import { useUsarItem } from '../ui/useUsarItem'
import FichaInicial from '../ui/FichaInicial'
import FichaPokemon from '../ui/FichaPokemon'
import ModalCompra from '../ui/ModalCompra'
import CartaoPokemon from '../ui/CartaoPokemon'
import { useGradeCartoes } from '../ui/useGradeCartoes'
import IconePintado from '../ui/IconePintado'
import { MarcaPostura, SeletorPostura } from '../ui/postura'
import DecisaoPartida from '../ui/DecisaoPartida'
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
  const { assistir, preDefesa, preAmistoso } = useUi()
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

  // Amistoso contra um treinador do ranking, no formato que o jogador escolher.
  const amigo = preAmistoso ? s.rivais.find((r) => r.id === preAmistoso.rival) : undefined
  if (preAmistoso && amigo) {
    const abre = titulares(s).find((p) => p.hpAtual > 0)
    return (
      <PreConfronto
        tipo="Amistoso"
        data={dataAtual(s)}
        n={preAmistoso.formato}
        escolherFormato
        adversario={{ nome: amigo.nome, avatar: amigo.avatar, id: amigo.id, rotulo: `Rank #${amigo.rank}`, equipe: ordemContra(amigo.equipe, abre).slice(0, preAmistoso.formato), candidatos: amigo.equipe }}
      />
    )
  }

  // Semana do torneio sem partida sua agora: a chave, com a próxima partida acesa (o botão do topo a começa).
  const torneio = mundialDaSemana(s)
  if (!rival && torneio)
    return (
      <>
        <TituloTela titulo="Partida" />
        <ChaveTorneio s={s} m={torneio} />
      </>
    )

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
  const fase = jogadorNoMundial(s) ? FASES_MUNDIAL[mundialDaSemana(s)!.fase] : undefined
  // Como na partida: ele escala os N dele escolhendo a ordem contra o seu primeiro com HP.
  const primeiro = titulares(s).find((p) => p.hpAtual > 0)
  return (
    <>
    <PreConfronto
      tipo={fase ? `Torneio dos Mestres Oito — ${fase}` : 'Partida Oficial WCS'}
      data={s.data}
      n={n}
      final={n === 6}
      mundial={fase}
      adversario={{ nome: rival.nome, avatar: rival.avatar, id: rival.id, rotulo: `Rank #${rival.rank}`, equipe: ordemContra(rival.equipe, primeiro).slice(0, n), candidatos: rival.equipe }}
    />
    {fase && torneio && (
      <div className="mt-4">
        <ChaveTorneio s={s} m={torneio} />
      </div>
    )}
    </>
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
  /** Todos que ele pode escalar (o rival escolhe contra o seu primeiro); ausente = os da `equipe`. */
  candidatos?: PokemonResumo[]
}

/**
 * Pré-partida de qualquer confronto NxN (partida oficial ou defesa do ginásio): o formato, os seus titulares (entram os N
 * primeiros com HP; dá para mudar a ordem e usar itens), a equipe do adversário e a sugestão para a partida.
 */
function PreConfronto({ tipo, data, n, final = false, mundial, adversario, escolherFormato = false }: { tipo: string; data: string; n: number; escolherFormato?: boolean; final?: boolean; mundial?: string; adversario: Adversario }) {
  const s = useEstado()
  const acao = useAcao()
  const [meuAberto, setMeuAberto] = useState<string | null>(null)
  const grade = useGradeCartoes('prepartida')
  const [deleAberto, setDeleAberto] = useState<number | null>(null)
  const [usandoEm, setUsandoEm] = useState<string | null>(null)

  const todos = titulares(s)
  const emCampo = new Set(todos.filter((p) => p.hpAtual > 0).slice(0, n).map((p) => p.uid))
  const meus = todos.filter((p) => emCampo.has(p.uid))
  const pokemonUsando = s.equipe.find((p) => p.uid === usandoEm)
  const semana = s.semana + Math.floor((Date.parse(data) - Date.parse(s.data)) / (7 * 86400000))

  // Formatos possíveis no amistoso: até o tamanho da menor equipe.
  const formatos = escolherFormato ? [1, 2, 3, 6].filter((f) => f <= Math.min(todos.length, adversario.candidatos?.length ?? 6)) : []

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
            {/* Do lado esquerdo: o canto direito é do Rotom. */}
            {formatos.length > 1 && adversario.id && (
              <Abas className="mt-2" abas={formatos.map((f) => ({ id: String(f), rotulo: `${f}x${f}` }))} atual={String(n)} aoMudar={(f) => useUi.getState().prepararAmistoso(adversario.id!, Number(f))} />
            )}
          </>
        }
      />
      {/* Sem nenhum titular com HP: a partida oficial vira derrota por W.O. (a defesa do ginásio não começa). */}
      {meus.length === 0 && (
        <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/50 text-sm text-rose-200 font-bold">
          ⚠️ Nenhum dos seus titulares tem HP para lutar.{' '}
          {tipo === 'Partida Oficial WCS'
            ? 'Se iniciar assim, a partida é perdida por W.O. Use itens de cura (botão da Mochila em cada Pokémon) ou mude os titulares antes.'
            : 'Use itens de cura ou mude os titulares antes de iniciar.'}
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Painel titulo={<TituloTreinador avatar={s.jogador.avatar} id="jogador" nome={s.jogador.nome} rotulo={`Rank #${s.jogador.rank}`} />} acoes={<MinhaPostura />}>
          <div className={grade}>
            {todos.map((p, i) => (
              <div key={p.uid} className={`min-h-[84px] flex items-center gap-2 cartao-linha p-1.5 pr-2 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-600 transition ${emCampo.has(p.uid) ? '' : 'opacity-45'}`}>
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
                    animado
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
        <Painel titulo={<TituloTreinador avatar={adversario.avatar} id={adversario.id} nome={adversario.nome} rotulo={adversario.rotulo} postura={posturaDoTreinador(adversario.id ?? adversario.nome)} />}>
          <div className={grade}>
            {adversario.equipe.map((r, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setDeleAberto(i)}
                title="Ver a ficha do Pokémon"
                className="cursor-pointer w-full min-h-[84px] flex items-center gap-2 cartao-linha p-1.5 pr-2 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-600 text-left transition"
              >
                <span className="w-4 text-xs font-black text-slate-500 text-center">{i + 1}</span>
                <span className="flex-1 min-w-0">
                  <CartaoPokemon p={r} animado />
                </span>
              </button>
            ))}
          </div>
        </Painel>
        <SugestaoPartida n={n} adversarios={adversario.candidatos ?? adversario.equipe} emCampo={meus} />
      </div>

      <RotomPrePartida tipo={tipo} n={n} final={final} mundial={mundial} jogador={{ nome: s.jogador.nome, avatar: s.jogador.avatar }} adversario={adversario} />
      {meuAberto && <FichaPokemon uid={meuAberto} aoFechar={() => setMeuAberto(null)} />}
      {deleAberto !== null && adversario.equipe[deleAberto] && (
        <FichaInicial dex={adversario.equipe[deleAberto].dex} nivel={adversario.equipe[deleAberto].nivel} aoFechar={() => setDeleAberto(null)} />
      )}
      {pokemonUsando && <ItensParaPokemon p={pokemonUsando} aoFechar={() => setUsandoEm(null)} />}
    </>
  )
}

/** Postura da sua equipe na batalha. */
function MinhaPostura() {
  const executar = useJogo((j) => j.executar)
  return <SeletorPostura atual={useEstado().postura ?? 'equilibrada'} aoMudar={(p) => executar((e) => definirPostura(e, p))} />
}

/**
 * Sugestão para a partida: os N do elenco que mais rendem contra a equipe do adversário (pelos tipos, nível e stats),
 * com contra quem cada um é forte ou fraco e até dois itens para segurar (Equipar, se estiver na mochila).
 */
function SugestaoPartida({ n, adversarios, emCampo }: { n: number; adversarios: PokemonResumo[]; emCampo: Pokemon[] }) {
  const s = useEstado()
  const acao = useAcao()
  const usar = useUsarItem()
  /** Item sugerido aberto no modal de compra (o mesmo da Loja). */
  const [comprando, setComprando] = useState<ItemInfo | null>(null)
  const sugeridos = sugerirEquipe(s.equipe, adversarios, n)
  if (sugeridos.length === 0) return null
  const jaEscalada = sugeridos.every((x, i) => emCampo[i]?.uid === x.p.uid)
  const sprites = (lista: PokemonResumo[]) => [...new Map(lista.map((a) => [a.dex, a])).values()].map((a) => <Sprite key={a.dex} dex={a.dex} tamanho={26} />)
  return (
    <Painel
      titulo="Sugestão para esta partida"
      className="lg:col-span-2"
      acoes={
        <Botao variante="sucesso" disabled={jaEscalada} title={jaEscalada ? 'Sua equipe em campo já é a sugerida' : 'Põe os sugeridos na frente dos titulares, nesta ordem'} onClick={() => acao((e) => escalarNaFrente(e, sugeridos.map((x) => x.p.uid)))}>
          {jaEscalada ? '✓ Equipe escalada' : 'Escalar sugestão'}
        </Botao>
      }
    >
      <div className="grid grid-cols-1 md:grid-cols-2 2xl:grid-cols-3 gap-2.5">
        {sugeridos.map(({ p, forteContra, fracoContra }, i) => {
          const naFrente = emCampo.some((x) => x.uid === p.uid)
          return (
            <div key={p.uid} className="cartao-simples p-2.5 rounded-2xl bg-slate-900/60 border border-slate-800 space-y-2">
              <div className="flex items-center gap-2">
                <span className="w-4 text-xs font-black text-slate-500 text-center">{i + 1}</span>
                <Sprite dex={p.dex} shiny={p.shiny} tamanho={40} />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-extrabold text-forte truncate">
                    {p.nome} <span className="text-amber-300 text-xs">Lv. {p.nivel}</span>
                  </div>
                  <div className="flex gap-1">{p.tipos.map((t) => <TipoTag key={t} tipo={t} />)}</div>
                </div>
                <span className={`shrink-0 px-1.5 py-0.5 rounded-md text-[10px] font-black ${naFrente ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>{naFrente ? 'Em campo' : 'Fora'}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-[10px] font-extrabold">
                <div>
                  <div className="text-emerald-400 mb-0.5">Forte contra</div>
                  <div className="flex flex-wrap items-center gap-0.5 min-h-[26px]">{forteContra.length ? sprites(forteContra) : <span className="text-slate-500 font-bold">—</span>}</div>
                </div>
                <div>
                  <div className="text-rose-400 mb-0.5">Cuidado com</div>
                  <div className="flex flex-wrap items-center gap-0.5 min-h-[26px]">{fracoContra.length ? sprites(fracoContra) : <span className="text-slate-500 font-bold">—</span>}</div>
                </div>
              </div>
              {sugerirItens(p, adversarios).map(({ item, motivo }) => {
                const tem = s.mochila[item.id] ?? 0
                return (
                  <div key={item.id} className="flex items-center gap-2 p-1.5 rounded-xl bg-black/25">
                    <ItemIcone item={item} tamanho={26} />
                    <div className="flex-1 min-w-0 leading-tight">
                      <div className="text-[11px] font-extrabold text-forte truncate">{item.nome}</div>
                      <div className="text-[10px] text-slate-400 truncate" title={motivo}>{motivo}</div>
                    </div>
                    {/* Na mochila: equipa; senão, abre a compra (o modal da Loja) e depois aparece o Equipar. */}
                    {tem > 0 ? (
                      <Botao className="px-2! py-1! text-[11px]!" onClick={() => usar(item.id, p.uid)}>
                        Equipar
                      </Botao>
                    ) : (
                      <>
                        <span className="shrink-0 text-[11px] font-black text-emerald-400 tabular-nums">{formatarDinheiro(item.preco)}</span>
                        <Botao variante="primario" className="px-2! py-1! text-[11px]!" title={`Comprar ${item.nome}`} onClick={() => setComprando(item)}>
                          Comprar
                        </Botao>
                      </>
                    )}
                  </div>
                )
              })}
            </div>
          )
        })}
      </div>
      {/* No body: dentro do painel o modal ficava fora do centro da tela. */}
      {comprando && createPortal(<ModalCompra item={comprando} aoFechar={() => setComprando(null)} />, document.body)}
    </Painel>
  )
}

/** Rotom Drone (public/personagens/rotom-drone.webp; sem o arquivo, o sprite do Rotom). */
const ROTOM_DRONE = `${import.meta.env.BASE_URL}personagens/rotom-drone.webp`

/**
 * O Rotom Drone por cima da pré-partida (só nesta tela), no canto de cima à direita, com um balão explicando a partida:
 * o tipo e o formato, quem enfrenta quem e quantos Pokémon cada um usa. O ✕ fecha o balão; tocar no Rotom abre de novo.
 */
function RotomPrePartida({ tipo, n, final, mundial, jogador, adversario }: { tipo: string; n: number; final: boolean; mundial?: string; jogador: { nome: string; avatar: string }; adversario: { nome: string; avatar: string } }) {
  // No celular o balão cobriria a equipe: começa fechado.
  const [aberto, setAberto] = useState(() => window.innerWidth >= 768)
  const lado = (t: { nome: string; avatar: string }) => (
    <span className="flex-1 min-w-0 flex flex-col items-center gap-1">
      <Avatar src={t.avatar} tamanho={44} />
      <b className="text-xs leading-tight text-center truncate max-w-full">{t.nome}</b>
    </span>
  )
  return (
    <div className="fixed right-2 md:right-4 max-md:bottom-3 md:top-20 z-40 flex items-start gap-1 pointer-events-none">
      {aberto && (
        <div className="relative mt-6 w-72 pointer-events-auto rounded-3xl p-[2px] bg-gradient-to-br from-yellow-300 via-amber-300 to-sky-400 shadow-[0_12px_30px_-6px_#000c]">
          <div className="rounded-[22px] bg-gradient-to-b from-white to-sky-50 px-4 pt-3 pb-3.5 text-[#1e293b]">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-black uppercase tracking-wider text-sky-700 truncate">{tipo}</span>
              <span className="ml-auto shrink-0 px-2 py-0.5 rounded-full bg-sky-600 text-white text-[11px] font-black">{n}x{n}</span>
              <button type="button" onClick={() => setAberto(false)} aria-label="Fechar o balão" className="cursor-pointer shrink-0 w-5 h-5 grid place-items-center rounded-full text-[#94a3b8] hover:bg-black/10 text-xs font-black">
                ✕
              </button>
            </div>
            <div className="flex items-center gap-2 mt-2.5">
              {lado(jogador)}
              <span className="shrink-0 text-lg font-black italic text-rose-500">VS</span>
              {lado(adversario)}
            </div>
            <p className="mt-2.5 text-xs leading-snug text-center">
              {mundial ? (
                <>É o <b>Torneio dos Mestres Oito</b> ({mundial.toLowerCase()}): cada um usa os <b>6 Pokémon</b>, e o campeão leva a <b>Master Ball</b>!</>
              ) : final ? (
                <>É a <b>final do mundial</b>: cada um usa os <b>6 Pokémon</b>!</>
              ) : (
                <>Cada um usa <b>{n === 1 ? '1 Pokémon' : `${n} Pokémon`}</b>.</>
              )}{' '}
              <span className="text-[#64748b]">Lutam {n === 1 ? 'o seu primeiro titular' : `os seus ${n} primeiros titulares`} com HP, nesta ordem.</span>
            </p>
          </div>
          {/* A ponta do balão, virada para o Rotom. */}
          <span className="absolute top-9 -right-[9px] w-4 h-4 rotate-45 bg-sky-50 border-t-2 border-r-2 border-sky-400" />
        </div>
      )}
      <button type="button" onClick={() => setAberto((a) => !a)} title={aberto ? 'Rotom' : 'Ver os detalhes da partida'} className="cursor-pointer pointer-events-auto shrink-0">
        <img
          src={ROTOM_DRONE}
          alt="Rotom"
          className="w-16 h-16 md:w-32 md:h-32 object-contain drop-shadow-[0_10px_14px_#000a] animate-[flutuar_3s_ease-in-out_infinite]"
          onError={(e) => {
            if (!e.currentTarget.src.includes('/479.png')) e.currentTarget.src = spriteHdUrl(479)
          }}
        />
      </button>
    </div>
  )
}

/** Avatar (abre a ficha do treinador, se houver), nome e rank (ou insígnias) no título dos painéis da pré-partida. */
function TituloTreinador({ avatar, id, nome, rotulo, postura }: { avatar: string; id: string | null; nome: string; rotulo: string; postura?: Postura }) {
  return (
    <span className="flex items-center gap-2">
      <Avatar src={avatar} tamanho={30} treinador={id} />
      {nome} ({rotulo})
      {postura && <MarcaPostura postura={postura} />}
    </span>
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
              <div key={i.id} className="cartao-simples p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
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
  const nomes = useMemo(() => nomesPorLado(batalha), [batalha])
  const fim = passo >= batalha.linhas.length - 1
  // Evolução no meio da batalha: a narração para na linha dela até o jogador fechar a animação.
  const [evolucoesVistas, setEvolucoesVistas] = useState<number[]>([])
  const evolucao = batalha.linhas[passo]?.evolucao
  const evoluindo = evolucao && !evolucoesVistas.includes(passo) ? evolucao : null

  // Pausa num nocaute: a narração espera o jogador decidir (só na partida que acabou de ser jogada, não ao rever).
  const aberto = useJogo((j) => (j.lance?.batalha === batalha.id ? j.lance : null))
  const { decidir, fecharLance } = useJogo.getState()
  const [semParar, setSemParar] = useState(false)
  const pausa = batalha.linhas[passo]?.pausa
  const decidindo = aberto && pausa && !semParar && !evoluindo && batalha.linhas.slice(0, passo + 1).filter((l) => l.pausa).length > aberto.lance.decisoes.length ? pausa : null

  function decidiu(d: Decisao | null, seguir: boolean) {
    setSemParar(seguir)
    decidir(d).then(
      (b) => b && useUi.getState().assistir(b),
      (e) => {
        console.error(e)
        useUi.getState().avisar('Não foi possível aplicar a decisão: a partida segue como estava.', 'erro')
        setSemParar(true)
      },
    )
  }
  useEffect(() => {
    if (fim) fecharLance()
  }, [fim, fecharLance])

  useEffect(() => {
    if (fim || evoluindo || decidindo) return
    const t = setTimeout(() => setPasso((p) => p + 1), ms)
    return () => clearTimeout(t)
  }, [passo, ms, fim, evoluindo, decidindo])

  useEffect(() => {
    caixa.current?.scrollTo({ top: caixa.current.scrollHeight, behavior: 'smooth' })
  }, [passo])

  return (
    <div className="min-h-screen p-4 sm:p-6">
      <TituloTela
        titulo={batalha.titulo}
        acoes={
          <div className="flex items-center gap-2">
          {batalha.assistida && !fim && (
            <Botao className="px-4 py-2.5 text-sm" onClick={() => setPasso(batalha.linhas.length - 1)}>
              Pular
            </Botao>
          )}
          <Botao
            variante="sucesso"
            className="px-6 py-2.5 text-sm"
            disabled={!fim}
            title={fim ? undefined : 'A partida ainda está em andamento'}
            onClick={() => ir(batalha.torneio ? 'partida' : batalha.contexto === 'ginasio' ? 'ginasio' : batalha.contexto === 'liga' || batalha.contexto === 'selvagem' ? 'expedicoes' : 'painel')}
          >
            CONTINUAR ▶
          </Botao>
          </div>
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
              <LinhaNarrada key={i} linha={l} nomes={nomes} />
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

      {decidindo && aberto && <DecisaoPartida key={passo} batalha={batalha} passo={passo} pausa={decidindo} decisoes={aberto.lance.decisoes} aoDecidir={decidiu} />}

      {batalha.outras && batalha.outras.length > 0 && <OutrasPartidas partidas={batalha.outras} rodada={batalha.rodada} progresso={fim ? 1 : passo / Math.max(1, batalha.linhas.length - 1)} />}
    </div>
  )
}

/**
 * Narração: o texto fica neutro e só o que importa ganha cor, cada coisa a sua (para achar rápido): treinadores, Pokémon
 * (os seus em verde e os do adversário em vermelho, as cores dos lados no placar), golpes, EXP, nível, nocaute, prêmios e
 * pontos.
 */
const COR = {
  treinador: 'text-sky-300 font-extrabold',
  a: 'text-emerald-300 font-extrabold',
  b: 'text-rose-300 font-extrabold',
  golpe: 'text-amber-300 font-black',
  xp: 'text-violet-300 font-bold',
  nivel: 'text-fuchsia-300 font-bold',
  nocaute: 'text-red-400 font-black',
  premio: 'text-yellow-300 font-extrabold',
  pontos: 'text-cyan-300 font-extrabold',
} as const

type Realce = keyof typeof COR

/**
 * Nome de cada treinador e Pokémon da batalha → cor; a mesma espécie dos dois lados fica sem cor (não dá para saber qual
 * é). Cada Pokémon entra com todos os nomes que teve na batalha: o de agora (a Mega, se megaevoluiu), o da espécie e o de
 * antes de evoluir.
 */
function nomesPorLado(batalha: Batalha): Map<string, Realce | null> {
  const mapa = new Map<string, Realce | null>()
  for (const lado of ['a', 'b'] as const)
    for (const p of batalha[lado].equipe)
      for (const nome of [p.nome, especie(p.dex).nome, p.evoluiuNaBatalha?.nomeAntes])
        if (nome) mapa.set(nome, mapa.has(nome) && mapa.get(nome) !== lado ? null : lado)
  for (const lado of ['a', 'b'] as const) mapa.set(batalha[lado].nome, 'treinador')
  return mapa
}

/** Trechos com valor: EXP, nível, nocaute, prêmios (em ₽) e pontos. */
const VALORES: [RegExp, Realce][] = [
  [/\d+ de EXP/, 'xp'],
  [/nível \d+/, 'nivel'],
  [/nocauteado|nocaute/, 'nocaute'],
  [/[+−-]?₽\s?[\d.,]+/, 'premio'],
  [/Pontos: [+−-]\d+ \(\d+\)/, 'pontos'],
]

/** O texto com os nomes (treinadores e Pokémon) e os valores destacados, cada um na sua cor. */
function realcar(texto: string, nomes: Map<string, Realce | null>): ReactNode {
  const escapar = (n: string) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const lista = [...nomes.keys()].sort((x, y) => y.length - x.length).map(escapar)
  const partesNomes = lista.length ? `(?<![\\p{L}])(?:${lista.join('|')})(?![\\p{L}])` : null
  const padrao = new RegExp([partesNomes, ...VALORES.map(([r]) => r.source)].filter(Boolean).map((x) => `(${x})`).join('|'), 'gu')
  const saida: ReactNode[] = []
  let ultimo = 0
  for (const m of texto.matchAll(padrao)) {
    const grupo = m.slice(1).findIndex((g) => g !== undefined)
    const realce = partesNomes && grupo === 0 ? nomes.get(m[0]) : VALORES[grupo - (partesNomes ? 1 : 0)]?.[1]
    if (!realce) continue
    saida.push(texto.slice(ultimo, m.index))
    saida.push(
      <span key={m.index} className={COR[realce]}>
        {m[0]}
      </span>,
    )
    ultimo = m.index! + m[0].length
  }
  saida.push(texto.slice(ultimo))
  return saida
}

/** Ícone de cada evento da narração, para ver de relance o que aconteceu (as linhas do resumo já começam com o dela). */
const ICONES_EVENTO: [RegExp, string][] = [
  [/ dá .+ a .+: \+\d+ HP/, '🎒'],
  [/ muda a postura /, '🛡️'],
  [/ usou /, '⚔️'],
  [/ troca .* por /, '🚶'],
  [/paralisado/, '⚡'],
  [/dormindo|adormeceu|acordou/, '🌙'],
  [/congel/, '🧊'],
  [/veneno|envenenado/, '🧪'],
  [/queimado|queimadura/, '☀️'],
  [/recuperou \d+ de HP|drenou/, '❤️'],
  [/recuou/, '🛡️'],
  [/ de .+ subiu( muito)?!/, '💪'],
  [/ de .+ caiu( muito)?!/, '🌑'],
  [/foi nocauteado/, '❌'],
  [/subiu para o nível/, '⬆️'],
  [/ de EXP/, '⬆️'],
  [/megaevoluiu/, '💎'],
  [/está evoluindo|evoluiu para/, '🌟'],
  [/vence a batalha/, '🏆'],
  [/não tem Pokémon em condições/, '🚫'],
  [/Faixa de Foco|comeu a|com os Restos|diminuiu o dano|feriu|perdeu HP por causa/, '🎒'],
]

/** Pokébola simples (metade vermelha, metade branca, com a faixa e o botão), do tamanho do texto. */
function PokebolaSimples() {
  return (
    <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 mt-px" aria-hidden>
      <path d="M1 8a7 7 0 0 1 14 0z" fill="#ef4444" />
      <path d="M1 8a7 7 0 0 0 14 0z" fill="#f8fafc" />
      <circle cx="8" cy="8" r="7" fill="none" stroke="#0f172a" strokeWidth="1.4" />
      <path d="M1 8h14" stroke="#0f172a" strokeWidth="1.4" />
      <circle cx="8" cy="8" r="2.2" fill="#f8fafc" stroke="#0f172a" strokeWidth="1.4" />
    </svg>
  )
}

function IconeDoEvento({ texto }: { texto: string }) {
  // Escolher o Pokémon (os saves antigos dizem "chama" e "manda"): a Pokébola.
  if (/ (escolhe|chama|manda) /.test(texto)) return <PokebolaSimples />
  return <span>{ICONES_EVENTO.find(([r]) => r.test(texto))?.[1]}</span>
}

function LinhaNarrada({ linha, nomes }: { linha: LinhaBatalha; nomes: Map<string, Realce | null> }) {
  // A linha que já começa com o ícone dela (💰 Prêmio, 📈 Pontos) usa esse na coluna dos ícones.
  const proprio = /^(\p{Extended_Pictographic}\uFE0F?)\s*/u.exec(linha.texto)
  const texto = proprio ? linha.texto.slice(proprio[0].length) : linha.texto
  // O golpe usado: o que vem depois de "usou", até o "!" ou a vírgula ("X usou Golpe!", "X usou Golpe, mas errou!").
  const golpe = /^(.*? usou )([^!,]+)(.*)$/.exec(texto)
  // Separa as linhas do resumo do fim da partida (prêmio, pontos, níveis) das da batalha.
  return (
    <p className={`flex gap-1.5 ${linha.destaque === 'resumo' || linha.destaque === 'fim' ? 'text-slate-200 font-semibold' : 'text-slate-400'}`}>
      <span className="w-4 shrink-0 flex justify-center leading-4">{proprio ? proprio[1] : <IconeDoEvento texto={texto} />}</span>
      <span className="min-w-0">
        {golpe ? (
          <>
            {realcar(golpe[1], nomes)}
            <span className={COR.golpe}>{golpe[2]}</span>
            {realcar(golpe[3], nomes)}
          </>
        ) : (
          realcar(texto, nomes)
        )}
      </span>
    </p>
  )
}
