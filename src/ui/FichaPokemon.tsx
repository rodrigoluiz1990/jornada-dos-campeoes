import { useState, type ReactNode } from 'react'
import { especie, spriteHdUrl } from '../data/especies'
import { espacosDeGolpe, golpe, NIVEIS_ESPACO } from '../data/golpes'
import { itemInfo, ITENS, tmDoGolpe } from '../data/itens'
import { equiparGolpe, removerGolpe, removerItemSegurado, retirarDoTreino, usarItem } from '../game/acoes'
import type { Pokemon } from '../game/modelo'
import { golpesAprendidos, xpParaProximoNivel } from '../game/pokemon'
import { formatarDinheiro } from '../game/util'
import { useEstado } from '../store/jogo'
import { BarraHp, Botao, Modal, TipoTag, Vazio } from './componentes'
import { CabecalhoGolpes, GolpesPorNivel, LinhaGolpe, TmsCompativeis } from './golpes'
import { ItemIcone } from './itens'
import { TabelaStats } from './stats'
import { useAcao } from './useAcao'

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
    <Modal titulo={`${p.nome} — Nv. ${p.nivel}`} aoFechar={aoFechar} largura="max-w-4xl">
      <div className="grid grid-cols-1 md:grid-cols-7 gap-5">
        <div className="md:col-span-2 space-y-3">
          <div className="aspect-square rounded-2xl bg-slate-900 border border-slate-800 flex items-center justify-center">
            <img src={spriteHdUrl(p.dex)} alt={p.nome} className={`w-4/5 h-4/5 object-contain ${p.hpAtual === 0 ? 'grayscale opacity-50' : ''}`} />
          </div>
          <div className="flex gap-1.5 justify-center">{p.tipos.map((t) => <TipoTag key={t} tipo={t} />)}</div>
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
        </div>

        <div className="md:col-span-5 min-w-0 space-y-5">
          <SecaoStats p={p} />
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
  const acao = useAcao()
  const itens = ITENS.filter((i) => i.categoria === 'batalha' && (s.mochila[i.id] ?? 0) > 0)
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
              acao((e) => usarItem(e, i.id, p.uid))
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

type Lista = 'aprendidos' | 'nivel' | 'tms'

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
  const acao = useAcao()
  return (
    <>
      <TmsCompativeis
        dex={p.dex}
        primeiro={(id) => (s.mochila[tmDoGolpe(id)] ?? 0) > 0 && !golpesAprendidos(p).includes(id)}
        situacao={(id, item) =>
          golpesAprendidos(p).includes(id) ? (
            <span className="text-emerald-400 font-bold">Aprendido</span>
          ) : (s.mochila[item] ?? 0) > 0 ? (
            <Botao variante="sucesso" className="px-2 py-1" onClick={() => acao((e) => usarItem(e, item, p.uid))}>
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
