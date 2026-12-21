import { useState, type ReactNode } from 'react'
import { especie, spriteHdUrl } from '../data/especies'
import { espacosDeGolpe, golpe, NIVEIS_ESPACO } from '../data/golpes'
import { itemInfo, ITENS, tmDoGolpe } from '../data/itens'
import { equiparAdorno, equiparGolpe, removerGolpe, removerItemSegurado, retirarDoTreino } from '../game/acoes'
import type { Pokemon } from '../game/modelo'
import { golpesAprendidos, xpParaProximoNivel } from '../game/pokemon'
import { formatarData, formatarDinheiro } from '../game/util'
import { useEstado } from '../store/jogo'
import { useUi } from '../store/ui'
import { BarraHp, Botao, Modal, TipoTag, Vazio } from './componentes'
import { CabecalhoGolpes, GolpesPorNivel, LinhaGolpe, TmsCompativeis } from './golpes'
import { ItemIcone } from './itens'
import { TabelaStats } from './stats'
import { useAcao } from './useAcao'
import { useUsarItem } from './usarItem'
import { CadeiaEvolutiva } from './evolucao'
import { SimboloGenero } from '../telas/Treinamento'
import { adornoInfo, adornosDaEspecie, imagemAdorno } from '../data/adornos'

function Secao({ titulo, acoes, children }: { titulo: ReactNode; acoes?: ReactNode; children: ReactNode }) {
  return (
    <section>
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
        <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">{titulo}</h4>
        {acoes}
      </div>
      {children}
    </section>
  )
}

export default function FichaPokemon({ uid, aoFechar }: { uid: string; aoFechar: () => void }) {
  const s = useEstado()
  const acao = useAcao()
  const [lista, setLista] = useState<Lista | null>(null)
  const p = s.equipe.find((x) => x.uid === uid)
  if (!p) return null

  const xpProx = xpParaProximoNivel(p.nivel)

  return (
    <Modal titulo={`${p.shiny ? '✨ ' : ''}${p.nome} — Nv. ${p.nivel}`} aoFechar={aoFechar} largura="max-w-4xl">
      {/* Atalhos, como os da ficha do treinador: golpes aprendidos e as batalhas em que ele lutou. */}
      <div className="flex gap-2 mb-4">
        {[
          { id: 'aprendidos' as const, icone: '📖', rotulo: 'Golpes aprendidos', descricao: 'os golpes que ele conhece (por nível e por TM)' },
          { id: 'batalhas' as const, icone: '⚔️', rotulo: 'Batalhas', descricao: `as batalhas em que lutou (${p.batalhas?.length ?? 0})` },
        ].map((a) => (
          <button
            key={a.id}
            type="button"
            onClick={() => setLista(a.id)}
            title={`${a.rotulo}: ${a.descricao}`}
            aria-label={a.rotulo}
            className="cursor-pointer flex items-center gap-2 px-3 h-10 rounded-xl border bg-white/5 border-white/15 hover:bg-white/15 text-sm font-bold text-forte transition"
          >
            <span className="text-lg">{a.icone}</span>
            {a.rotulo}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-7 gap-5">
        <div className="md:col-span-2 space-y-3">
          <div className="aspect-square rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center">
            <img src={p.adorno && adornoInfo(p.adorno) ? imagemAdorno(adornoInfo(p.adorno)!, p.shiny) : spriteHdUrl(p.dex, p.shiny)} alt={p.nome} className={`w-4/5 h-4/5 object-contain ${p.hpAtual === 0 ? 'grayscale opacity-50' : ''}`} />
          </div>
          <div className="flex gap-1.5 justify-center">{p.tipos.map((t) => <TipoTag key={t} tipo={t} />)}</div>
          {/* Gênero e, nos capturados, o dia e a Pokébola da captura. */}
          <div className="text-center text-[11px] text-slate-400">
            <SimboloGenero p={p} />
            {p.captura && (
              <span className="ml-1">
                Capturado em {formatarData(p.captura.data)} com {itemInfo(p.captura.bola).nome}
              </span>
            )}
          </div>
          <div>
            <div className="flex justify-between text-[11px] text-slate-400 mb-1">
              <span>HP</span>
              {p.hpAtual === 0 && <span className="text-rose-400 font-bold">Nocauteado</span>}
            </div>
            <BarraHp atual={p.hpAtual} max={p.stats.hp} />
          </div>
          <div>
            <div className="flex justify-between text-[11px] text-slate-400 mb-1">
              <span>XP</span>
              <span>
                {p.xp}/{xpProx}
              </span>
            </div>
            <div className="h-2 rounded bg-slate-800 overflow-hidden">
              <div className="h-full bg-sky-500" style={{ width: `${Math.min(100, (p.xp / xpProx) * 100)}%` }} />
            </div>
            {p.treino && (
              <div className="mt-2 p-2 rounded-lg bg-sky-500/10 border border-sky-500/30 text-[11px] text-sky-300 flex items-center justify-between gap-2">
                <span>🏋️ No Centro de Treinamento (+{p.treino.xp} XP até agora). Não luta enquanto treina.</span>
                <Botao onClick={() => acao((e) => retirarDoTreino(e, p.uid))}>Retirar</Botao>
              </div>
            )}
          </div>
          <SecaoItem p={p} />
          <SecaoAdorno p={p} />
        </div>

        <div className="md:col-span-5 min-w-0 space-y-5">
          <SecaoStats p={p} />
          <Secao titulo="Evolução">
            <CadeiaEvolutiva dex={p.dex} />
          </Secao>
          <SecaoGolpes p={p} aoVerLista={setLista} />
        </div>
      </div>

      {lista === 'aprendidos' && (
        <Modal titulo="Golpes Aprendidos" aoFechar={() => setLista(null)} largura="max-w-3xl">
          <ListaAprendidos p={p} />
        </Modal>
      )}
      {lista === 'nivel' && (
        <Modal titulo={`${p.nome} — golpes por nível`} aoFechar={() => setLista(null)} largura="max-w-3xl">
          <ListaPorNivel p={p} />
        </Modal>
      )}
      {lista === 'batalhas' && (
        <Modal titulo={`${p.nome} — batalhas`} aoFechar={() => setLista(null)} largura="max-w-3xl">
          <ListaBatalhas p={p} />
        </Modal>
      )}
      {lista === 'tms' && (
        <Modal titulo={`${p.nome} — TMs que aceita`} aoFechar={() => setLista(null)} largura="max-w-3xl">
          <ListaTms p={p} />
        </Modal>
      )}
    </Modal>
  )
}

function SecaoStats({ p }: { p: Pokemon }) {
  return (
    <Secao titulo="Stats">
      <TabelaStats base={especie(p.dex).base} noNivel={p.stats} nivel={p.nivel} />
    </Secao>
  )
}

/** Adornos comprados da espécie: um clique põe, outro tira. Sem nenhum comprado, indica a Loja. */
function SecaoAdorno({ p }: { p: Pokemon }) {
  const s = useEstado()
  const acao = useAcao()
  const ir = useUi((u) => u.ir)
  const todos = adornosDaEspecie(p.dex)
  if (todos.length === 0) return null
  const meus = todos.filter((a) => s.adornos?.includes(a.id))
  return (
    <Secao titulo="Adorno">
      {meus.length === 0 ? (
        <p className="text-[11px] text-slate-400">
          {todos.length} adorno(s) de {p.nome} na{' '}
          <button type="button" className="cursor-pointer font-bold text-rose-400 hover:text-rose-300" onClick={() => ir('loja')}>
            Loja
          </button>
          .
        </p>
      ) : (
        <div className="grid grid-cols-3 gap-1.5">
          {meus.map((a) => (
            <button
              key={a.id}
              type="button"
              title={a.nome}
              onClick={() => acao((e) => equiparAdorno(e, p.uid, p.adorno === a.id ? null : a.id))}
              className={`cursor-pointer aspect-square rounded-xl border-2 grid place-items-center bg-slate-900 transition ${p.adorno === a.id ? 'border-emerald-500' : 'border-slate-800 hover:border-slate-600'}`}
            >
              <img src={imagemAdorno(a, p.shiny)} alt="" className="max-h-[86%] max-w-[86%] object-contain" />
            </button>
          ))}
        </div>
      )}
    </Secao>
  )
}

function SecaoItem({ p }: { p: Pokemon }) {
  const acao = useAcao()
  const [escolhendo, setEscolhendo] = useState(false)
  return (
    <Secao titulo="Item equipado">
      {p.item ? (
        <div className="flex items-center gap-2 p-2 rounded-xl bg-slate-900 border border-slate-800">
          <ItemIcone item={itemInfo(p.item)} tamanho={30} />
          <div className="flex-1 min-w-0 text-sm font-bold text-forte" title={itemInfo(p.item).descricao}>
            {itemInfo(p.item).nome}
          </div>
          <Botao className="px-2 py-1" onClick={() => acao((e) => removerItemSegurado(e, p.uid))}>
            Remover item
          </Botao>
        </div>
      ) : (
        <Botao variante="primario" className="w-full" onClick={() => setEscolhendo(true)}>
          🎗️ Equipar item
        </Botao>
      )}
      {escolhendo && (
        <Modal titulo="Equipar Item" aoFechar={() => setEscolhendo(false)} largura="max-w-lg">
          <EscolherItem p={p} aoEquipar={() => setEscolhendo(false)} />
        </Modal>
      )}
    </Secao>
  )
}

/** Itens de batalha da mochila para o Pokémon segurar. */
function EscolherItem({ p, aoEquipar }: { p: Pokemon; aoEquipar: () => void }) {
  const s = useEstado()
  const usar = useUsarItem()
  // Itens de batalha e a megapedra da espécie (que também é segurada).
  const itens = ITENS.filter((i) => (i.categoria === 'batalha' || (i.efeito.tipo === 'mega' && i.efeito.dex === p.dex)) && (s.mochila[i.id] ?? 0) > 0)
  if (itens.length === 0) return <Vazio>Nenhum item na mochila.</Vazio>
  return (
    <div className="space-y-2">
      {itens.map((i) => (
        <div key={i.id} className="p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
          <ItemIcone item={i} />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-extrabold text-forte">
              {i.nome} <span className="text-sky-400 text-xs">×{s.mochila[i.id]}</span>
            </div>
            <div className="text-[11px] text-slate-400">{i.descricao}</div>
          </div>
          <Botao
            variante="sucesso"
            onClick={() => {
              usar(i.id, p.uid)
              aoEquipar()
            }}
          >
            Equipar
          </Botao>
        </div>
      ))}
    </div>
  )
}

type Lista = 'aprendidos' | 'nivel' | 'tms' | 'batalhas'

const CONTEXTO_BATALHA: Record<NonNullable<Pokemon['batalhas']>[number]['contexto'], string> = {
  oficial: 'Partida oficial',
  ginasio: 'Defesa do ginásio',
  liga: 'Liga (ginásio/Elite 4)',
  selvagem: 'Selvagem',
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

function SecaoGolpes({ p, aoVerLista }: { p: Pokemon; aoVerLista: (l: Lista) => void }) {
  const acao = useAcao()
  const espacos = espacosDeGolpe(p.nivel)

  return (
    <Secao
      titulo={`Golpes (${p.golpes.length}/${espacos} espaços)`}
      acoes={
        <div className="flex flex-wrap gap-1.5">
          <Botao className="px-2.5 py-1" onClick={() => aoVerLista('aprendidos')}>🧠 Aprendidos</Botao>
          <Botao className="px-2.5 py-1" onClick={() => aoVerLista('nivel')}>📖 Por nível</Botao>
          <Botao className="px-2.5 py-1" onClick={() => aoVerLista('tms')}>💿 TMs</Botao>
        </div>
      }
    >
      <CabecalhoGolpes antes="#" />
      <ul>
        {NIVEIS_ESPACO.map((nivel, i) => {
          const id = p.golpes[i]
          const numero = <span className="w-9 shrink-0 text-center font-black text-slate-500">{i + 1}</span>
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
          const liberado = i < espacos
          return (
            <li key={`espaco${i}`} className="flex items-center gap-2 text-xs py-1">
              {numero}
              {liberado ? (
                <button
                  type="button"
                  onClick={() => aoVerLista('aprendidos')}
                  className="flex-1 p-1.5 rounded-lg border border-dashed border-emerald-700/60 text-[11px] text-emerald-400 text-center hover:bg-emerald-500/10"
                >
                  Espaço livre: clique para equipar um golpe aprendido
                </button>
              ) : (
                <span className="flex-1 p-1.5 rounded-lg border border-dashed border-slate-800 text-[11px] text-slate-500 text-center">🔒 Desbloqueia no Nv. {nivel}</span>
              )}
            </li>
          )
        })}
      </ul>
    </Secao>
  )
}

/** Todos os golpes que o Pokémon já aprendeu (por nível ou TM): equipados primeiro, depois os guardados. */
function ListaAprendidos({ p }: { p: Pokemon }) {
  const acao = useAcao()
  const espacos = espacosDeGolpe(p.nivel)
  const cheio = p.golpes.length >= espacos
  const guardados = golpesAprendidos(p).filter((id) => !p.golpes.includes(id))

  return (
    <>
      <CabecalhoGolpes />
      <ul>
        {[...p.golpes, ...guardados].map((id) => {
          const equipado = p.golpes.includes(id)
          return (
            <LinhaGolpe
              key={id}
              g={golpe(id)}
              depois={
                equipado ? (
                  <Botao variante="fantasma" className="px-2 py-1" disabled={p.golpes.length <= 1} onClick={() => acao((e) => removerGolpe(e, p.uid, id))}>
                    ✓ Remover
                  </Botao>
                ) : (
                  <Botao variante="sucesso" className="px-2 py-1" disabled={cheio} title={cheio ? 'Todos os espaços estão ocupados: remova um golpe antes.' : undefined} onClick={() => acao((e) => equiparGolpe(e, p.uid, id))}>
                    Ensinar
                  </Botao>
                )
              }
            />
          )
        })}
      </ul>
    </>
  )
}

function ListaPorNivel({ p }: { p: Pokemon }) {
  return (
    <>
      <GolpesPorNivel
        dex={p.dex}
        situacao={(id, nivel) =>
          p.golpes.includes(id) ? (
            <span className="text-emerald-400 font-bold">Equipado</span>
          ) : nivel <= p.nivel ? (
            <span className="text-sky-400">Aprendido</span>
          ) : (
            <span className="text-slate-500">Nv. {nivel}</span>
          )
        }
      />
    </>
  )
}

function ListaTms({ p }: { p: Pokemon }) {
  const s = useEstado()
  const usar = useUsarItem()
  return (
    <>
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
    </>
  )
}
