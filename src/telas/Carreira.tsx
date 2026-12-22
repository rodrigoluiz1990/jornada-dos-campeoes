import { useState, type ReactNode } from 'react'
import { ligaDaRegiao } from '../data/ligas'
import type { EstadoJogo, FotoPokemon, ResultadoOficial } from '../game/modelo'
import { formatarData, formatarDinheiro, somarDias } from '../game/util'
import { useEstadoFicha } from '../ui/estadoFicha'
import { Avatar, Estatistica, Insignia, PainelAbas, Sprite, Vazio } from '../ui/componentes'

type AbaCarreira = 'resumo' | 'partidas' | 'rank' | 'jornada'

const ABAS: { id: AbaCarreira; rotulo: string }[] = [
  { id: 'resumo', rotulo: '📊 Resumo' },
  { id: 'partidas', rotulo: '⚔️ Partidas oficiais' },
  { id: 'rank', rotulo: '📈 Evolução do rank' },
  { id: 'jornada', rotulo: '🧭 Jornada' },
]

export default function Carreira() {
  const [aba, setAba] = useState<AbaCarreira>('resumo')
  return (
    <PainelAbas abas={ABAS} atual={aba} aoMudar={setAba}>
      {aba === 'resumo' && <Resumo />}
      {aba === 'partidas' && <Partidas />}
      {aba === 'rank' && <EvolucaoRank />}
      {aba === 'jornada' && <Jornada />}
    </PainelAbas>
  )
}

function nomeRival(s: EstadoJogo, id: string) {
  return s.rivais.find((r) => r.id === id)
}

/** Maior sequência de vitórias e a sequência atual (vitórias ou derrotas seguidas no fim). */
export function sequencias(hist: ResultadoOficial[]) {
  let maior = 0
  let corrida = 0
  for (const h of hist) {
    corrida = h.venceu ? corrida + 1 : 0
    maior = Math.max(maior, corrida)
  }
  let atual = 0
  const ultimo = hist.at(-1)
  for (let i = hist.length - 1; i >= 0 && hist[i].venceu === ultimo?.venceu; i--) atual++
  return { maior, atual, venceuUltima: ultimo?.venceu ?? false }
}

/** Rival com mais vitórias (ou derrotas) suas contra ele. */
function maisFrequente(s: EstadoJogo, venceu: boolean) {
  const cont = new Map<string, number>()
  for (const h of s.historicoOficial) if (h.venceu === venceu) cont.set(h.rivalId, (cont.get(h.rivalId) ?? 0) + 1)
  const [id, n] = [...cont].sort((a, b) => b[1] - a[1])[0] ?? []
  const r = id ? nomeRival(s, id) : undefined
  return r && n ? `${r.nome} (${n}×)` : '—'
}

function Resumo() {
  const s = useEstadoFicha()
  const hist = s.historicoOficial
  const v = hist.filter((h) => h.venceu).length
  const wo = hist.filter((h) => h.wo).length
  const seq = sequencias(hist)
  const melhorRank = Math.min(s.jogador.rank, ...hist.flatMap((h) => [h.rank, h.rankAntes].filter((x): x is number => x != null)))
  const ganhos = s.financas.filter((f) => f.valor > 0).reduce((t, f) => t + f.valor, 0)
  const gastos = s.financas.filter((f) => f.valor < 0).reduce((t, f) => t - f.valor, 0)
  const forte = [...s.equipe].sort((a, b) => b.nivel - a.nivel)[0]
  const estojos = new Set(s.insignias.map((i) => i.regiao).filter((r) => s.insignias.filter((i) => i.regiao === r).length >= 8)).size
  const g = s.ginasio

  return (
    <div className="space-y-4">
      <Grupo titulo="Treinador">
        <Estatistica rotulo="Na estrada desde" valor={formatarData(somarDias(s.data, -7 * (s.semana - 1)))} />
        <Estatistica rotulo="Semanas" valor={s.semana} />
        <Estatistica rotulo="Rank atual" valor={`#${s.jogador.rank}`} cor="text-sky-400" />
        <Estatistica rotulo="Melhor rank" valor={`#${melhorRank}`} cor="text-sky-400" />
      </Grupo>

      <Grupo titulo="Partidas oficiais">
        <Estatistica rotulo="Jogos" valor={hist.length} />
        <Estatistica rotulo="Vitórias / Derrotas" valor={`${v} / ${hist.length - v}`} cor="text-emerald-400" />
        <Estatistica rotulo="Aproveitamento" valor={hist.length ? `${Math.round((v / hist.length) * 100)}%` : '—'} />
        <Estatistica rotulo="Derrotas por W.O." valor={wo} cor={wo ? 'text-rose-400' : 'text-forte'} />
        <Estatistica rotulo="Maior sequência de vitórias" valor={seq.maior} cor="text-amber-300" />
        <Estatistica
          rotulo="Sequência atual"
          valor={hist.length ? `${seq.atual} ${seq.venceuUltima ? (seq.atual === 1 ? 'vitória' : 'vitórias') : seq.atual === 1 ? 'derrota' : 'derrotas'}` : '—'}
          cor={seq.venceuUltima ? 'text-emerald-400' : 'text-rose-400'}
        />
        <Estatistica rotulo="Freguês" valor={maisFrequente(s, true)} />
        <Estatistica rotulo="Carrasco" valor={maisFrequente(s, false)} />
      </Grupo>

      <Grupo titulo="Ligas e ginásio">
        <Estatistica rotulo="Insígnias" valor={s.insignias.length} cor="text-amber-300" />
        <Estatistica rotulo="Estojos completos" valor={estojos} cor="text-amber-300" />
        <Estatistica rotulo="Títulos de liga" valor={s.hallDaFama.length} cor="text-amber-300" />
        <Estatistica rotulo="Defesas do ginásio" valor={g.fundado ? `${g.defesasVencidas}V / ${g.defesasPerdidas}D` : '—'} />
      </Grupo>

      <Grupo titulo="Elenco e finanças">
        <Estatistica rotulo="Pokémon no elenco" valor={s.equipe.length} />
        <Estatistica rotulo="Mais forte" valor={forte ? `${forte.nome} (Lv. ${forte.nivel})` : '—'} />
        <Estatistica rotulo="Total ganho" valor={formatarDinheiro(ganhos)} cor="text-emerald-400" />
        <Estatistica rotulo="Total gasto" valor={formatarDinheiro(gastos)} cor="text-rose-400" />
      </Grupo>
    </div>
  )
}

function Grupo({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div>
      <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">{titulo}</h4>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">{children}</div>
    </div>
  )
}

function Partidas() {
  const s = useEstadoFicha()
  if (s.historicoOficial.length === 0) return <Vazio>Nenhuma partida oficial ainda. Toda semana a Liga marca uma.</Vazio>
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="text-[10px] uppercase tracking-wider text-slate-400 border-b border-slate-800">
            <th className="py-2 px-2 text-left">Semana</th>
            <th className="py-2 px-2 text-left">Data</th>
            <th className="py-2 px-2 text-left">Adversário</th>
            <th className="py-2 px-2 text-center">Resultado</th>
            <th className="py-2 px-2 text-right">Rank</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-800/70">
          {[...s.historicoOficial].reverse().map((h, i) => {
            const r = nomeRival(s, h.rivalId)
            const delta = h.rank != null && h.rankAntes != null ? h.rankAntes - h.rank : null
            return (
              <tr key={i}>
                <td className="py-2 px-2 font-bold text-slate-300">{h.semana ?? '—'}</td>
                <td className="py-2 px-2 text-slate-400">{formatarData(h.data)}</td>
                <td className="py-2 px-2">
                  <div className="flex items-center gap-2">
                    {r && <Avatar src={r.avatar} tamanho={28} treinador={r.id} />}
                    <div>
                      <div className="font-extrabold text-forte">{r?.nome ?? 'Treinador'}</div>
                      {r && <div className="text-[10px] text-slate-400">{r.titulo}</div>}
                    </div>
                  </div>
                </td>
                <td className="py-2 px-2 text-center">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${h.venceu ? 'bg-emerald-500/20 text-emerald-300' : 'bg-rose-500/20 text-rose-300'}`}>
                    {h.venceu ? 'Vitória' : h.wo ? 'Derrota (W.O.)' : 'Derrota'}
                  </span>
                </td>
                <td className="py-2 px-2 text-right whitespace-nowrap">
                  {h.rank != null ? <span className="font-bold text-sky-400">#{h.rank}</span> : <span className="text-slate-500">—</span>}
                  {delta != null && delta !== 0 && (
                    <span className={`ml-1.5 text-[10px] font-bold ${delta > 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                      {delta > 0 ? `▲${delta}` : `▼${-delta}`}
                    </span>
                  )}
                </td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** Gráfico de linha do rank depois de cada partida oficial (rank 1 no topo). */
function EvolucaoRank() {
  const s = useEstadoFicha()
  const [foco, setFoco] = useState<number | null>(null)
  const comRank = s.historicoOficial.filter((h) => h.rank != null && h.semana != null)
  if (comRank.length === 0) {
    return <Vazio>O gráfico começa na próxima partida oficial: a partir dela o rank de cada semana fica registrado aqui.</Vazio>
  }
  // Ponto de partida: o rank antes da primeira partida registrada.
  const pontos = [
    { semana: comRank[0].semana! - 1, rank: comRank[0].rankAntes ?? comRank[0].rank!, rotulo: 'Início' },
    ...comRank.map((h) => ({ semana: h.semana!, rank: h.rank!, rotulo: `${h.venceu ? 'Vitória' : 'Derrota'} vs ${nomeRival(s, h.rivalId)?.nome ?? '?'}` })),
  ]

  const L = 640
  const A = 240
  const m = { e: 52, d: 16, t: 14, b: 28 }
  const ranks = pontos.map((p) => p.rank)
  let min = Math.min(...ranks)
  let max = Math.max(...ranks)
  const folga = Math.max(5, Math.round((max - min) * 0.1))
  min = Math.max(1, min - folga)
  max = max + folga
  const x = (i: number) => m.e + (pontos.length === 1 ? (L - m.e - m.d) / 2 : (i / (pontos.length - 1)) * (L - m.e - m.d))
  const y = (r: number) => m.t + ((r - min) / (max - min)) * (A - m.t - m.b)
  const marcas = Array.from({ length: 5 }, (_, i) => Math.round(min + ((max - min) * i) / 4))
  const caminho = pontos.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.rank)}`).join(' ')
  const passo = Math.max(1, Math.ceil(pontos.length / 10))
  const f = foco != null ? pontos[foco] : null

  return (
    <div>
      <p className="text-xs text-slate-400 mb-2">Rank depois de cada partida oficial. Quanto mais alto no gráfico, melhor.</p>
      <div className="relative">
        <svg viewBox={`0 0 ${L} ${A}`} className="w-full h-auto" role="img" aria-label="Evolução do rank por semana" onMouseLeave={() => setFoco(null)}>
          {marcas.map((r) => (
            <g key={r}>
              <line x1={m.e} x2={L - m.d} y1={y(r)} y2={y(r)} className="stroke-slate-800" strokeWidth={1} />
              <text x={m.e - 8} y={y(r) + 3} textAnchor="end" className="fill-slate-500 text-[10px]">
                #{r}
              </text>
            </g>
          ))}
          {pontos.map((p, i) =>
            i % passo === 0 || i === pontos.length - 1 ? (
              <text key={i} x={x(i)} y={A - 8} textAnchor="middle" className="fill-slate-500 text-[10px]">
                {p.semana === 0 ? 'Início' : `S${p.semana}`}
              </text>
            ) : null,
          )}
          {f && <line x1={x(foco!)} x2={x(foco!)} y1={m.t} y2={A - m.b} className="stroke-slate-600" strokeWidth={1} strokeDasharray="3 3" />}
          <path d={caminho} fill="none" stroke="#38bdf8" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
          {pontos.map((p, i) => (
            <circle key={i} cx={x(i)} cy={y(p.rank)} r={foco === i ? 5 : 4} fill="#38bdf8" className="stroke-slate-950" strokeWidth={2} />
          ))}
          {/* Faixas invisíveis maiores que os pontos, para o mouse achar a semana com facilidade. */}
          {pontos.map((_, i) => {
            const meio = (L - m.e - m.d) / Math.max(1, pontos.length - 1) / 2
            return <rect key={i} x={x(i) - meio} y={m.t} width={meio * 2} height={A - m.t - m.b} fill="transparent" onMouseEnter={() => setFoco(i)} />
          })}
        </svg>
        {f && (
          <div
            className="absolute pointer-events-none -translate-x-1/2 -translate-y-full px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-[11px] shadow-lg whitespace-nowrap"
            style={{ left: `${(x(foco!) / L) * 100}%`, top: `${(y(f.rank) / A) * 100}%`, marginTop: -10 }}
          >
            <div className="font-black text-forte">#{f.rank}</div>
            <div className="text-slate-400">
              {f.semana === 0 || f.rotulo === 'Início' ? 'Antes da primeira partida' : `Semana ${f.semana} • ${f.rotulo}`}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

/** Linha do tempo das conquistas: insígnias e títulos de liga, do mais recente ao mais antigo. */
function Jornada() {
  const s = useEstadoFicha()
  const marcos: { data: string; chave: string; icone: ReactNode; titulo: string; texto: string; ouro: boolean; equipe?: FotoPokemon[] }[] = [
    ...s.insignias.map((i) => {
      const g = ligaDaRegiao(i.regiao)?.ginasios.find((x) => x.insignia.id === i.id)
      return {
        data: i.data,
        chave: i.id,
        icone: <Insignia id={i.id} tamanho={32} titulo={g?.insignia.nome ?? ''} />,
        titulo: g?.insignia.nome ?? 'Insígnia',
        texto: `Venceu ${i.lider} em ${i.cidade} (${i.regiao}).`,
        ouro: false,
      }
    }),
    ...s.hallDaFama.map((h) => ({
      data: h.data,
      chave: h.id,
      icone: <span className="text-2xl">🏆</span>,
      titulo: `${h.titulo} de ${h.regiao}`,
      texto: `Campeão na semana ${h.semana}, com ${h.equipe.map((p) => p.nome).join(', ')}.`,
      ouro: true,
      equipe: h.equipe,
    })),
  ].sort((a, b) => b.data.localeCompare(a.data) || Number(b.ouro) - Number(a.ouro))

  if (marcos.length === 0) return <Vazio>A sua jornada começa na primeira insígnia: viaje numa expedição e peça batalha a um líder de ginásio.</Vazio>
  return (
    <ol className="relative border-l border-slate-800 ml-4 space-y-3">
      {marcos.map((m) => (
        <li key={m.chave} className="ml-6">
          <span className="absolute -left-4 flex items-center justify-center w-8 h-8 rounded-full bg-slate-900 border border-slate-700">{m.icone}</span>
          <div className={`p-2.5 rounded-xl border ${m.ouro ? 'bg-amber-500/10 border-amber-400/40' : 'bg-slate-900/70 border-slate-800'}`}>
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <span className={`text-sm font-extrabold ${m.ouro ? 'text-amber-200' : 'text-forte'}`}>{m.titulo}</span>
              <span className="text-[10px] text-slate-500">{formatarData(m.data)}</span>
            </div>
            <div className="text-[11px] text-slate-400">{m.texto}</div>
            {m.equipe && (
              <div className="flex gap-1 mt-1">
                {m.equipe.map((p, i) => (
                  <Sprite key={i} dex={p.dex} tamanho={32} />
                ))}
              </div>
            )}
          </div>
        </li>
      ))}
    </ol>
  )
}
