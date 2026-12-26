import { useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { artworkUrl, especie } from '../data/especies'
import { espacosDeGolpe, golpe, NIVEIS_ESPACO } from '../data/golpes'
import { itemInfo, tmDoGolpe } from '../data/itens'
import { efetividade, TIPOS } from '../data/tipos'
import { equiparAdorno, equiparGolpe, removerGolpe, removerItemSegurado, retirarDoTreino } from '../game/acoes'
import type { Pokemon } from '../game/modelo'
import { CANSACO_LIVRE } from '../game/tatica'
import { golpesAprendidos, xpParaProximoNivel } from '../game/pokemon'
import { formatarData, formatarDinheiro } from '../game/util'
import { useEstado } from '../store/jogo'
import { Botao, Modal, TipoTag, Vazio } from './componentes'
import { TipoComModelo } from './Modelo3D'
import { ImagemRecortada } from './caixaVisivel'
import { FUNDO_DESTAQUE, FUNDO_PARTE_BAIXA } from './FichaComum'
import { HexagonoStats } from './FichaInicial'
import { CabecalhoGolpes, GolpesPorNivel, LinhaGolpe, TmsCompativeis } from './golpes'
import { ItemIcone } from './itens'
import { EscolherItem } from './EscolherItem'
import { useAcao } from './useAcao'
import { useUsarItem } from './useUsarItem'
import { CadeiaEvolutiva } from './evolucao'
import { SimboloGenero } from '../telas/Treinamento'
import { adornoInfo, adornosDaEspecie, imagemAdorno } from '../data/adornos'

function Titulo({ children, cor = 'text-slate-300', acoes }: { children: ReactNode; cor?: string; acoes?: ReactNode }) {
  return (
    <div className="subtitulo-ficha flex flex-wrap items-center justify-between gap-2 mb-1.5">
      <h4 className={`text-[11px] font-extrabold uppercase tracking-wider ${cor}`}>{children}</h4>
      {acoes}
    </div>
  )
}

type Lista = 'nivel' | 'tms' | 'batalhas' | 'adornos'

/** Atalhos em cima do hexágono, como os da ficha do treinador (o de adornos só com algum comprado da espécie). */
const ATALHOS: { id: Lista; icone: string; rotulo: string }[] = [
  { id: 'nivel', icone: '📖', rotulo: 'Golpes por nível' },
  { id: 'tms', icone: '💿', rotulo: 'Golpes por TM' },
  { id: 'batalhas', icone: '⚔️', rotulo: 'Batalhas' },
  { id: 'adornos', icone: '🎀', rotulo: 'Adornos' },
]

/**
 * Ficha de um Pokémon seu, no formato da ficha da espécie: em cima a arte (com HP e EXP), o hexágono dos stats e as
 * informações; embaixo, os golpes em uso e os aprendidos guardados. Golpes por nível, por TM e as batalhas ficam nos
 * atalhos do alto.
 */
export default function FichaPokemon({ uid, aoFechar }: { uid: string; aoFechar: () => void }) {
  const s = useEstado()
  const acao = useAcao()
  const [lista, setLista] = useState<Lista | null>(null)
  const p = s.equipe.find((x) => x.uid === uid)
  if (!p) return null

  const e = especie(p.dex)
  const xpProx = xpParaProximoNivel(p.nivel)
  const adorno = p.adorno ? adornoInfo(p.adorno) : undefined
  const imagem = adorno ? imagemAdorno(adorno, p.shiny) : artworkUrl(p.dex, p.shiny)
  const temAdornos = adornosDaEspecie(p.dex).some((a) => s.adornos?.includes(a.id))
  const fraquezas = TIPOS.filter((t) => efetividade(t, p.tipos) > 1)
  const resistencias = TIPOS.filter((t) => efetividade(t, p.tipos) < 1)
  const pctHp = p.stats.hp > 0 ? (p.hpAtual / p.stats.hp) * 100 : 0
  const corHp = pctHp > 50 ? 'bg-emerald-400' : pctHp > 25 ? 'bg-amber-400' : 'bg-rose-500'

  const titulos: Record<Lista, string> = {
    nivel: `${p.nome} — golpes por nível`,
    tms: `${p.nome} — TMs que aceita`,
    batalhas: `${p.nome} — batalhas`,
    adornos: `${p.nome} — adornos`,
  }

  return (
    <Modal titulo={p.nome} aoFechar={aoFechar} largura="max-w-6xl" semCabecalho>
      {/* Janela larga: as colunas da arte e das informações com folga dos dois lados do hexágono. */}
      <div className="ficha-escura relative overflow-hidden grid grid-cols-1 lg:grid-cols-[1fr_270px_1fr] gap-3 lg:gap-x-12 text-white p-4 lg:px-6" style={{ background: FUNDO_DESTAQUE }}>
        {/* A arte (ou o adorno) enquadrada pela parte visível; embaixo, o HP, a EXP e a captura (Pokébola e data). */}
        <div className="flex flex-col items-center justify-center gap-3">
          <ImagemRecortada src={imagem} largura={290} altura={290} ocupa={0.96} className={`drop-shadow-[0_14px_22px_#0008] ${p.hpAtual === 0 ? 'grayscale opacity-50' : ''}`} />
          <div className="w-full max-w-[290px] space-y-2 text-[11px] font-bold">
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">HP {p.hpAtual === 0 && <span className="text-rose-300">• Nocauteado</span>}</span>
                <span className="tabular-nums">
                  {p.hpAtual}/{p.stats.hp}
                </span>
              </div>
              <div className="h-2 rounded-full bg-black/40 overflow-hidden">
                <div className={`h-full ${corHp}`} style={{ width: `${pctHp}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">EXP</span>
                <span className="tabular-nums" title="EXP que falta para o próximo nível">
                  {p.xp}/{xpProx} • ↑ {xpProx - p.xp}
                </span>
              </div>
              <div className="h-2 rounded-full bg-black/40 overflow-hidden">
                <div className="h-full bg-sky-400" style={{ width: `${Math.min(100, (p.xp / xpProx) * 100)}%` }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between mb-1">
                <span className="text-slate-300">Cansaço</span>
                <span className="tabular-nums">{p.cansaco ?? 0}%</span>
              </div>
              <div className="h-2 rounded-full bg-black/40 overflow-hidden">
                <div className={`h-full ${(p.cansaco ?? 0) > 70 ? 'bg-rose-500' : (p.cansaco ?? 0) > CANSACO_LIVRE ? 'bg-orange-400' : 'bg-slate-400'}`} style={{ width: `${p.cansaco ?? 0}%` }} />
              </div>
            </div>
            {/* Embaixo da EXP: a captura (Pokébola e data) à esquerda e o item segurado à direita. */}
            <div className="flex items-center justify-between gap-2 min-h-8">
              {p.captura ? (
                <div className="flex items-center gap-1.5 text-xs text-slate-200" title={`Capturado em ${formatarData(p.captura.data)} com ${itemInfo(p.captura.bola).nome}`}>
                  <ItemIcone item={itemInfo(p.captura.bola)} tamanho={20} />
                  {formatarData(p.captura.data)}
                </div>
              ) : p.trocadoCom ? (
                <div className="flex items-center gap-1.5 text-xs text-slate-200" title={`Recebido numa troca com ${p.trocadoCom.nome}`}>
                  <ItemIcone item={itemInfo('pokebola')} tamanho={20} />
                  {p.trocadoCom.nome} • {formatarData(p.trocadoCom.data)}
                </div>
              ) : (
                <span />
              )}
              <SecaoItem p={p} />
            </div>
            {p.treino && (
              <div className="p-2 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-200 flex items-center justify-between gap-2 font-semibold">
                <span>🏋️ Treinando (+{p.treino.xp} XP). Não luta enquanto treina.</span>
                <Botao className="px-2 py-1" onClick={() => acao((ev) => retirarDoTreino(ev, p.uid))}>
                  Retirar
                </Botao>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col items-center gap-2">
          <div className="flex gap-2">
            {ATALHOS.filter((a) => a.id !== 'adornos' || temAdornos).map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setLista(a.id)}
                title={a.id === 'batalhas' ? `Batalhas: as que ele lutou (${p.batalhas?.length ?? 0})` : a.rotulo}
                aria-label={a.rotulo}
                className="cursor-pointer w-10 h-10 grid place-items-center rounded-xl text-lg border bg-white/10 border-white/15 hover:bg-white/25 transition"
              >
                {a.icone}
              </button>
            ))}
          </div>
          <div className="flex-1 w-full grid place-items-center py-2">
            <HexagonoStats base={e.base} noNivel={p.stats} />
          </div>
        </div>

        <div className="space-y-3 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <span className="text-5xl font-black tracking-tight leading-none text-white/50 whitespace-nowrap">#{String(especie(p.dex).nacional).padStart(3, '0')}</span>
            <button type="button" onClick={aoFechar} className="w-8 h-8 rounded-xl bg-white/10 hover:bg-rose-600 text-slate-200 font-bold transition" aria-label="Fechar">
              ✕
            </button>
          </div>
          <div className="!-mt-2.5">
            <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1 min-w-0">
              <span className="text-[44px] font-black leading-none">
                {p.shiny && '✨'}
                {p.nome}
              </span>
              <span className="shrink-0 text-base font-black text-amber-300">Lv. {p.nivel}</span>
              <span className="text-2xl">
                <SimboloGenero p={p} className="inline-block !w-7 !h-7 align-[-2px]" />
              </span>
            </div>
            <div className="flex items-center gap-1.5 mt-1.5">{p.tipos.map((t) => <TipoComModelo key={t} tipo={t} />)}</div>
          </div>
          <section>
            <Titulo>Evolução</Titulo>
            <CadeiaEvolutiva dex={p.dex} />
          </section>
          <section className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <Titulo cor="text-rose-300">Fraqueza</Titulo>
              <div className="flex flex-wrap gap-1">{fraquezas.map((t) => <TipoTag key={t} tipo={t} />)}</div>
            </div>
            <div>
              <Titulo cor="text-emerald-300">Resistência</Titulo>
              <div className="flex flex-wrap gap-1">{resistencias.map((t) => <TipoTag key={t} tipo={t} />)}</div>
            </div>
          </section>
        </div>
      </div>

      {/* Embaixo, no mesmo degradê: os golpes em uso e os aprendidos guardados, para trocar sem abrir outra janela. */}
      <div className="ficha-escura grid grid-cols-1 md:grid-cols-2 gap-5 p-5" style={{ background: FUNDO_PARTE_BAIXA }}>
        <GolpesEmUso p={p} />
        <GolpesGuardados p={p} />
      </div>

      {lista &&
        createPortal(
          <Modal titulo={titulos[lista]} aoFechar={() => setLista(null)} largura="max-w-3xl">
            {lista === 'nivel' && <ListaPorNivel p={p} />}
            {lista === 'tms' && <ListaTms p={p} />}
            {lista === 'batalhas' && <ListaBatalhas p={p} />}
            {lista === 'adornos' && <ListaAdornos p={p} />}
          </Modal>,
          document.body,
        )}
    </Modal>
  )
}

/** Adornos comprados da espécie (atalho do alto): um clique põe, outro tira. */
function ListaAdornos({ p }: { p: Pokemon }) {
  const s = useEstado()
  const acao = useAcao()
  const meus = adornosDaEspecie(p.dex).filter((a) => s.adornos?.includes(a.id))
  return (
    <div className="grid grid-cols-[repeat(auto-fill,minmax(120px,1fr))] gap-2.5">
      {meus.map((a) => (
        <button
          key={a.id}
          type="button"
          title={p.adorno === a.id ? 'Clique para tirar' : `Usar em ${p.nome}`}
          onClick={() => acao((e) => equiparAdorno(e, p.uid, p.adorno === a.id ? null : a.id))}
          className={`cursor-pointer flex flex-col items-center p-2 rounded-xl border-2 bg-black/25 transition ${p.adorno === a.id ? 'border-emerald-400' : 'border-white/15 hover:border-white/40'}`}
        >
          <img src={imagemAdorno(a, p.shiny)} alt="" className="h-20 w-full object-contain" />
          <span className="block mt-1 text-xs font-extrabold text-forte leading-tight">{a.nome}</span>
          <span className={`block text-[10px] font-bold ${p.adorno === a.id ? 'text-emerald-400' : 'text-slate-400'}`}>{p.adorno === a.id ? '✓ Em uso' : 'Usar'}</span>
        </button>
      ))}
    </div>
  )
}

function SecaoItem({ p }: { p: Pokemon }) {
  const acao = useAcao()
  const [escolhendo, setEscolhendo] = useState(false)
  return (
    <div className="min-w-0 max-w-[60%]">
      {p.item ? (
        <div className="flex items-center gap-1.5 p-1 pl-1.5 rounded-xl bg-black/25 border border-white/10">
          <ItemIcone item={itemInfo(p.item)} tamanho={26} />
          <div className="flex-1 min-w-0 text-xs font-bold text-forte truncate" title={itemInfo(p.item).descricao}>
            {itemInfo(p.item).nome}
          </div>
          <button type="button" onClick={() => acao((e) => removerItemSegurado(e, p.uid))} title="Remover item" className="cursor-pointer w-6 h-6 rounded-lg bg-white/10 hover:bg-rose-600 text-xs font-bold transition">
            ✕
          </button>
        </div>
      ) : (
        <Botao variante="primario" className="px-3 py-1.5 text-xs" onClick={() => setEscolhendo(true)}>
          🎗️ Equipar item
        </Botao>
      )}
      {escolhendo &&
        createPortal(
          <Modal titulo="Equipar Item" aoFechar={() => setEscolhendo(false)} largura="max-w-lg">
            <EscolherItem p={p} aoEquipar={() => setEscolhendo(false)} />
          </Modal>,
          document.body,
        )}
    </div>
  )
}


const CONTEXTO_BATALHA: Record<NonNullable<Pokemon['batalhas']>[number]['contexto'], string> = {
  oficial: 'Partida oficial',
  ginasio: 'Defesa do ginásio',
  liga: 'Liga (ginásio/Elite 4)',
  selvagem: 'Selvagem', amistoso: 'Amistoso',
}

/** Batalhas em que o Pokémon lutou: data, adversário, tipo, resultado da equipe e o que ele fez (nocautes, se caiu). */
function ListaBatalhas({ p }: { p: Pokemon }) {
  const lista = p.batalhas ?? []
  if (lista.length === 0) return <Vazio>Nenhuma batalha registrada ainda. As próximas em que ele lutar aparecem aqui.</Vazio>
  const vitorias = lista.filter((b) => b.venceu).length
  const nocautes = lista.reduce((t, b) => t + b.nocautes, 0)
  return (
    <>
      <p className="text-xs text-slate-400 mb-3">
        {lista.length} batalha(s) • {vitorias} vitória(s) • {nocautes} nocaute(s) feito(s)
      </p>
      <table className="w-full text-xs border-separate border-spacing-y-1.5">
        <thead>
          <tr className="text-[10px] uppercase tracking-wider text-slate-500">
            <th className="px-3 text-left font-extrabold">Data</th>
            <th className="px-3 text-left font-extrabold">Adversário</th>
            <th className="px-3 text-left font-extrabold">Tipo</th>
            <th className="px-3 text-left font-extrabold">Resultado</th>
            <th className="px-3 text-right font-extrabold">Nocautes</th>
          </tr>
        </thead>
        <tbody>
          {lista.map((b, i) => (
            <tr key={i} className="[&>td]:bg-slate-900 [&>td]:py-2 [&>td]:px-3 [&>td:first-child]:rounded-l-xl [&>td:last-child]:rounded-r-xl">
              <td className="font-bold text-slate-300 whitespace-nowrap">{formatarData(b.data)}</td>
              <td className="font-extrabold text-forte">{b.adversario}</td>
              <td className="text-slate-400">{CONTEXTO_BATALHA[b.contexto]}</td>
              <td>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${b.venceu ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                  {b.venceu ? 'Vitória' : 'Derrota'}
                </span>
                {b.caiu && <span className="ml-1.5 text-[10px] text-slate-500">(nocauteado)</span>}
              </td>
              <td className="text-right font-black text-amber-300">{b.nocautes}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

/** Os espaços de golpe: os golpes em uso (com Remover), os espaços livres e os que ainda vão abrir. */
function GolpesEmUso({ p }: { p: Pokemon }) {
  const acao = useAcao()
  const espacos = espacosDeGolpe(p.nivel)
  return (
    <section className="min-w-0">
      <Titulo>
        Golpes em uso ({p.golpes.length}/{espacos} espaços)
      </Titulo>
      <div className="max-h-64 overflow-y-auto pr-1 rounded-xl bg-black/15 p-2">
        <CabecalhoGolpes antes="#" />
        <ul>
          {NIVEIS_ESPACO.map((nivel, i) => {
            const id = p.golpes[i]
            const numero = <span className="w-7 shrink-0 text-center font-black text-slate-500">{i + 1}</span>
            if (id) {
              return (
                <LinhaGolpe
                  key={id}
                  g={golpe(id)}
                  antes={numero}
                  depois={
                    <Botao variante="fantasma" className="px-2 py-1" disabled={p.golpes.length <= 1} onClick={() => acao((e) => removerGolpe(e, p.uid, id))}>
                      Remover
                    </Botao>
                  }
                />
              )
            }
            return (
              <li key={`espaco${i}`} className="flex items-center gap-2 text-xs py-1">
                {numero}
                {i < espacos ? (
                  <span className="flex-1 p-1.5 rounded-lg border border-dashed border-emerald-700/60 text-[11px] text-emerald-400 text-center">Espaço livre: ensine um golpe guardado (ao lado)</span>
                ) : (
                  <span className="flex-1 p-1.5 rounded-lg border border-dashed border-white/10 text-[11px] text-slate-500 text-center">🔒 Desbloqueia no Lv. {nivel}</span>
                )}
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}

/** Golpes que ele já aprendeu (por nível ou TM) e não estão em uso: um clique em Ensinar põe num espaço livre. */
function GolpesGuardados({ p }: { p: Pokemon }) {
  const acao = useAcao()
  const cheio = p.golpes.length >= espacosDeGolpe(p.nivel)
  const guardados = golpesAprendidos(p).filter((id) => !p.golpes.includes(id))
  return (
    <section className="min-w-0">
      <Titulo>Golpes aprendidos ({guardados.length} guardados)</Titulo>
      <div className="max-h-64 overflow-y-auto pr-1 rounded-xl bg-black/15 p-2">
        {guardados.length === 0 ? (
          <p className="text-xs text-slate-400 p-2">Nenhum golpe guardado: todos os que ele aprendeu estão em uso.</p>
        ) : (
          <>
            <CabecalhoGolpes />
            <ul>
              {guardados.map((id) => (
                <LinhaGolpe
                  key={id}
                  g={golpe(id)}
                  depois={
                    <Botao variante="sucesso" className="px-2 py-1" disabled={cheio} title={cheio ? 'Todos os espaços estão ocupados: remova um golpe antes.' : undefined} onClick={() => acao((e) => equiparGolpe(e, p.uid, id))}>
                      Ensinar
                    </Botao>
                  }
                />
              ))}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}

function ListaPorNivel({ p }: { p: Pokemon }) {
  return (
    <GolpesPorNivel
      dex={p.dex}
      situacao={(id, nivel) =>
        p.golpes.includes(id) ? (
          <span className="text-emerald-400 font-bold">Equipado</span>
        ) : nivel <= p.nivel ? (
          <span className="text-sky-400">Aprendido</span>
        ) : (
          <span className="text-slate-500">Lv. {nivel}</span>
        )
      }
    />
  )
}

function ListaTms({ p }: { p: Pokemon }) {
  const s = useEstado()
  const usar = useUsarItem()
  return (
    <TmsCompativeis
      dex={p.dex}
      primeiro={(id) => (s.mochila[tmDoGolpe(id)] ?? 0) > 0 && !golpesAprendidos(p).includes(id)}
      situacao={(id, item) =>
        golpesAprendidos(p).includes(id) ? (
          <span className="text-emerald-400 font-bold">Aprendido</span>
        ) : (s.mochila[item] ?? 0) > 0 ? (
          <Botao variante="sucesso" className="px-2 py-1" onClick={() => usar(item, p.uid)}>
            Ensinar ×{s.mochila[item]}
          </Botao>
        ) : (
          <span className="text-slate-500">{formatarDinheiro(itemInfo(item).preco)}</span>
        )
      }
    />
  )
}
