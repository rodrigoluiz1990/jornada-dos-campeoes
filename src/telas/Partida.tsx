import { useEffect, useRef, useState } from 'react'
import { especie } from '../data/especies'
import { efetividade } from '../data/tipos'
import { adversarioDaSemana, titulares } from '../game/acoes'
import type { Batalha, LinhaBatalha } from '../game/modelo'
import { formatoDaSemana } from '../game/rodada'
import { useConfig, VELOCIDADES_PARTIDA } from '../store/config'
import { useEstado } from '../store/jogo'
import { useUi } from '../store/ui'
import { Botao, Modal, Painel, PokemonLinha, Sprite, TipoTag, TituloTela, Vazio } from '../ui/componentes'
import FichaInicial from '../ui/FichaInicial'
import FichaPokemon from '../ui/FichaPokemon'
import Mochila from './Mochila'
import { OutrasPartidas } from '../ui/confronto'
import { Confronto } from '../ui/placares'

export default function Partida() {
  const batalha = useUi((u) => u.batalha)
  return batalha ? <Narracao key={batalha.id} batalha={batalha} /> : <PrePartida />
}

// ---------- Pré-partida ----------

function PrePartida() {
  const s = useEstado()
  const { ir, assistir } = useUi()
  const rival = adversarioDaSemana(s)
  const [meuAberto, setMeuAberto] = useState<string | null>(null)
  const [deleAberto, setDeleAberto] = useState<number | null>(null)
  const [mochila, setMochila] = useState(false)

  if (!rival) {
    return (
      <>
        <TituloTela titulo="Partida" />
        <Painel>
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

  // Formato da semana: entram os N primeiros titulares com HP e os N primeiros da equipe do rival.
  const n = formatoDaSemana(s, rival.rank)
  const todos = titulares(s)
  const emCampo = new Set(todos.filter((p) => p.hpAtual > 0).slice(0, n).map((p) => p.uid))
  const meus = todos.filter((p) => emCampo.has(p.uid))
  const equipeDele = rival.equipe.slice(0, n)
  const deles = equipeDele.map((r) => especie(r.dex))
  // Vantagem simples: algum tipo meu é super efetivo contra algum Pokémon dele, e vice-versa.
  const vantagens = meus.flatMap((p) =>
    deles.filter((d) => p.tipos.some((t) => efetividade(t, d.tipos) > 1)).map((d) => `${p.nome} → ${d.nome}`),
  )
  const ameacas = deles.flatMap((d) =>
    meus.filter((p) => d.tipos.some((t) => efetividade(t, p.tipos) > 1)).map((p) => `${d.nome} → ${p.nome}`),
  )

  return (
    <>
      <TituloTela
        titulo="Pré-Partida"
        subtitulo={`Partida Oficial WCS — Semana ${s.semana}`}
        acoes={
          <span className="px-4 py-2 rounded-xl bg-sky-500/15 border border-sky-500/40 text-sky-300 font-black text-lg" title="Pokémon por lado">
            {n}x{n}
            {n === 6 && <span className="ml-2 text-xs font-extrabold">Final do mundial</span>}
          </span>
        }
      />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Painel
          titulo={`${s.jogador.nome} (Rank #${s.jogador.rank})`}
          acoes={
            <div className="flex gap-2">
              <Botao onClick={() => setMochila(true)}>🎒 Usar item</Botao>
              <Botao onClick={() => ir('elenco')}>Mudar ordem</Botao>
            </div>
          }
        >
          <div className="space-y-1">
            {todos.map((p, i) => (
              <button
                key={p.uid}
                type="button"
                onClick={() => setMeuAberto(p.uid)}
                title="Ver a ficha do Pokémon"
                className={`cursor-pointer w-full flex items-center gap-2 p-1 rounded-xl text-left hover:bg-slate-800/70 transition ${emCampo.has(p.uid) ? '' : 'opacity-40'}`}
              >
                <span className="w-4 text-xs font-black text-slate-500">{i + 1}</span>
                <div className="flex-1">
                  <PokemonLinha p={p} />
                </div>
                {emCampo.has(p.uid) && <span className="text-[10px] font-black text-sky-300 uppercase">Em campo</span>}
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 mt-3">
            Partida {n}x{n}: {n === 1 ? 'entra o primeiro titular' : `entram os ${n} primeiros titulares`} com HP, nessa ordem. Comece no botão ⚔️ Iniciar partida, no topo.
          </p>
        </Painel>
        <Painel titulo={`${rival.nome} (Rank #${rival.rank})`}>
          <div className="space-y-1">
            {equipeDele.map((r, i) => {
              const e = especie(r.dex)
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => setDeleAberto(i)}
                  title="Ver a ficha do Pokémon"
                  className="cursor-pointer w-full flex items-center gap-2 p-1 rounded-xl text-left hover:bg-slate-800/70 transition"
                >
                  <span className="w-4 text-xs font-black text-slate-500">{i + 1}</span>
                  <Sprite dex={r.dex} tamanho={36} />
                  <span className="text-xs font-extrabold text-forte">{e.nome}</span>
                  <span className="text-xs text-amber-300 font-bold">Nv. {r.nivel}</span>
                  <div className="flex gap-1">{e.tipos.map((t) => <TipoTag key={t} tipo={t} />)}</div>
                </button>
              )
            })}
          </div>
        </Painel>
        <Painel titulo="Análise de tipos" className="lg:col-span-2">
          <div className="grid grid-cols-2 gap-3 text-xs">
            <div>
              <div className="font-extrabold text-emerald-400 mb-1">Suas vantagens</div>
              {vantagens.length ? vantagens.map((v) => <div key={v} className="text-slate-300">{v}</div>) : <div className="text-slate-500">Nenhuma</div>}
            </div>
            <div>
              <div className="font-extrabold text-rose-400 mb-1">Ameaças</div>
              {ameacas.length ? ameacas.map((v) => <div key={v} className="text-slate-300">{v}</div>) : <div className="text-slate-500">Nenhuma</div>}
            </div>
          </div>
        </Painel>
      </div>

      {meuAberto && <FichaPokemon uid={meuAberto} aoFechar={() => setMeuAberto(null)} />}
      {deleAberto !== null && rival.equipe[deleAberto] && (
        <FichaInicial dex={rival.equipe[deleAberto].dex} nivel={rival.equipe[deleAberto].nivel} aoFechar={() => setDeleAberto(null)} />
      )}
      {mochila && (
        <Modal titulo="🎒 Mochila" aoFechar={() => setMochila(false)} largura="max-w-3xl">
          <Mochila />
        </Modal>
      )}
    </>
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

  useEffect(() => {
    if (fim) return
    const t = setTimeout(() => setPasso((p) => p + 1), ms)
    return () => clearTimeout(t)
  }, [passo, ms, fim])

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
            onClick={() => ir(batalha.contexto === 'ginasio' ? 'ginasio' : batalha.contexto === 'liga' ? 'expedicoes' : 'painel')}
          >
            CONTINUAR ▶
          </Botao>
        }
      />

      <div className="grid grid-cols-1 xl:grid-cols-[3fr_1fr] gap-4">
        <Confronto batalha={batalha} passo={passo} fim={fim} />
        <Painel titulo="Narração">
          <div ref={caixa} className="h-80 xl:h-[400px] overflow-y-auto space-y-1 text-xs">
            {batalha.linhas.slice(0, passo + 1).map((l, i) => (
              <LinhaNarrada key={i} linha={l} />
            ))}
          </div>
        </Painel>
      </div>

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
