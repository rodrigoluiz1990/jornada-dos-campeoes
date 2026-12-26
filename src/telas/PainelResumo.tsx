import { useState } from 'react'
import { adversarioDaSemana, dataAtual, titulares } from '../game/acoes'
import { FASES_MUNDIAL, nomeDe, proximoConfronto } from '../game/mundial'
import { RANK_LICENCA } from '../game/divisao'
import { faixaPrestigio, ginasioAtivo, insigniasDaRegiao, instalacaoInfo } from '../game/ginasio'
import { formatarData, formatarDinheiro } from '../game/util'
import { useEstado, useJogo } from '../store/jogo'
import { useUi } from '../store/ui'
import CartaoConvite from '../ui/CartaoConvite'
import CartaoTroca from '../ui/CartaoTroca'
import FichaPokemon from '../ui/FichaPokemon'
import CartaoPokemon from '../ui/CartaoPokemon'
import { useGradeCartoes } from '../ui/useGradeCartoes'
import SpriteFicha from '../ui/SpriteFicha'
import { Avatar, Botao, DivisaoTag, Estatistica, Insignia, Modal, Painel, TituloTela } from '../ui/componentes'

/** Variação com seta e cor (positivo = melhorou); nada quando não há referência. */
function variacao(delta: number | undefined, sufixo: string) {
  if (delta === undefined) return null
  if (delta === 0) return <span className="text-[11px] font-bold text-slate-500" title="Desde a semana passada">= 0{sufixo}</span>
  return (
    <span className={`text-[11px] font-black ${delta > 0 ? 'text-emerald-400' : 'text-rose-400'}`} title="Desde a semana passada">
      {delta > 0 ? '▲' : '▼'} {Math.abs(delta)}
      {sufixo}
    </span>
  )
}

export default function PainelResumo() {
  const grade = useGradeCartoes()
  const s = useEstado()
  const ir = useUi((u) => u.ir)
  const executar = useJogo((j) => j.executar)
  const [mensagemId, setMensagemId] = useState<string | null>(null)
  const [pokemonAberto, setPokemonAberto] = useState<string | null>(null)
  const mensagem = s.mensagens.find((m) => m.id === mensagemId)

  const abrirMensagem = (id: string) => {
    setMensagemId(id)
    executar((e) => {
      const m = e.mensagens.find((x) => x.id === id)
      if (m) m.lida = true
    })
  }
  const rival = adversarioDaSemana(s)
  const doTorneio = rival ? null : proximoConfronto(s)
  const convites = s.convites.filter((c) => c.status === 'pendente')
  const exp = s.expedicao
  const g = s.ginasio
  const equipe = titulares(s)

  // Variação desde o fim da semana passada (ou, em saves antigos, desde antes da última partida oficial).
  const semanaPassada = s.historicoSemanal?.at(-1)
  const rankAntes = semanaPassada?.rank ?? s.historicoOficial.at(-1)?.rankAntes
  const pontosAntes = semanaPassada?.pontos

  const alertas: string[] = []
  const cansados = equipe.filter((p) => p.hpAtual < p.stats.hp * 0.3)
  if (cansados.length > 0) alertas.push(`${cansados.map((p) => p.nome).join(', ')} com HP baixo.`)
  if (!g.licenca && s.jogador.rank <= RANK_LICENCA) alertas.push('Licença de Líder disponível no menu Ginásio.')

  return (
    <>
      <TituloTela titulo={`Bem-vindo, ${s.jogador.nome}`} subtitulo={`${formatarData(dataAtual(s))} • Semana ${s.semana}`} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-4">
        <Estatistica rotulo="Rank Mundial" valor={`#${s.jogador.rank}`} cor="text-sky-400" extra={variacao(rankAntes === undefined ? undefined : rankAntes - s.jogador.rank, ' pos.')} />
        <Estatistica rotulo="Pontos" valor={s.jogador.pontos} extra={variacao(pontosAntes === undefined ? undefined : s.jogador.pontos - pontosAntes, ' pts')} />
        <Estatistica rotulo="Dinheiro" valor={formatarDinheiro(s.jogador.dinheiro)} cor="text-emerald-400" />
        <Estatistica rotulo="Prestígio do Ginásio" valor={ginasioAtivo(g) ? g.prestigio : '—'} cor="text-purple-300" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Painel titulo="Próxima partida oficial" acoes={rival ? <Botao onClick={() => ir('partida')}>⚔️ Iniciar partida</Botao> : doTorneio && <Botao onClick={() => ir('partida')}>🏆 Ver o torneio</Botao>}>
          {rival ? (
            // Mesmo padrão do cartão de desafiante: nome e insígnias, título, classe e rank, cidade e região; a equipe embaixo.
            <div>
              <div className="flex items-center gap-3">
                <Avatar src={rival.avatar} tamanho={84} treinador={rival.id} />
                <div className="min-w-0 space-y-0.5 text-[11px] text-slate-400">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-extrabold text-forte">{rival.nome}</span>
                    <span className="flex items-center gap-0.5" title={`${rival.insignias} insígnias`}>
                      {insigniasDaRegiao(rival.regiao).slice(0, rival.insignias).map((ins) => (
                        <span key={ins.id}>
                          <Insignia id={ins.id} tamanho={16} titulo={ins.nome} />
                        </span>
                      ))}
                    </span>
                  </div>
                  <div className="font-bold text-slate-300 truncate">{rival.titulo}</div>
                  <div className="flex items-center gap-1.5">
                    <DivisaoTag rank={rival.rank} />
                    <span className="text-sky-400 font-bold">Rank #{rival.rank}</span>
                  </div>
                  <div className="truncate">
                    {rival.cidadeNatal} • {rival.regiao}
                  </div>
                </div>
              </div>
              {/* A equipe dele, a mesma da ficha (quem luta e em que ordem ele escolhe na hora da partida). */}
              <div className="flex gap-0.5 mt-2">
                {rival.equipe.map((p, i) => (
                  <SpriteFicha key={i} p={p} rival={rival} />
                ))}
              </div>
            </div>
          ) : doTorneio ? (
            <div className="text-center">
              <div className="text-xs font-bold text-amber-300">Torneio dos Mestres Oito — {FASES_MUNDIAL[doTorneio.fase]}</div>
              <div className="flex items-start justify-center gap-4 mt-2">
                {[doTorneio.a, doTorneio.b].map((id, i) => (
                  <div key={id} className="contents">
                    {i === 1 && <span className="self-center text-lg font-black italic text-rose-500">VS</span>}
                    <div className="w-28">
                      <Avatar src={s.rivais.find((r) => r.id === id)?.avatar ?? s.jogador.avatar} tamanho={72} treinador={id} className="mx-auto" />
                      <div className="mt-1 text-sm font-extrabold text-forte truncate">{nomeDe(s, id)}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : exp ? (
            <p className="text-xs text-slate-400">
              Partida da semana jogada. Você está em expedição em <b className="text-emerald-300">{exp.regiao}</b> (dia {exp.dia}/7{exp.cidade && `, em ${exp.cidade}`}); use CONTINUAR para voltar.
            </p>
          ) : (
            <p className="text-xs text-slate-400">Partida da semana jogada. Use CONTINUAR para avançar ou parta numa expedição antes.</p>
          )}
        </Painel>

        <Painel titulo="Ginásio" acoes={<Botao onClick={() => ir('ginasio')}>Abrir</Botao>}>
          {!g.licenca ? (
            <p className="text-xs text-slate-400">Sem licença. Requisito: rank #{RANK_LICENCA} ou melhor (você está em #{s.jogador.rank}).</p>
          ) : !g.fundado ? (
            <p className="text-xs text-slate-400">Licença ativa. Funde o seu ginásio no menu Ginásio.</p>
          ) : g.obra?.alvo === 'fundacao' ? (
            <p className="text-xs text-slate-400">🏗️ {g.nome} em construção — faltam {g.obra.semanasRestantes} semana(s).</p>
          ) : (
            <div className="text-xs text-slate-300 space-y-1">
              <div className="font-extrabold text-forte">{g.nome}</div>
              <div>
                Prestígio {g.prestigio} ({faixaPrestigio(g.prestigio).nome}) • Defesas {g.defesasVencidas}V / {g.defesasPerdidas}D
              </div>
              {g.obra && (
                <div>🏗️ Obra: {instalacaoInfo(g.obra.alvo).nome} — {g.obra.semanasRestantes} semana(s)</div>
              )}
            </div>
          )}
          {(g.agendados ?? []).length > 0 && (
            <div className="mt-3 space-y-1">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-purple-300">Defesas agendadas</div>
              {(g.agendados ?? []).map((d) => (
                <div key={d.id} className="flex items-center gap-2 text-xs text-slate-300">
                  <Avatar src={d.avatar} tamanho={26} />
                  <b className="text-forte">{d.nome}</b>
                  <span className="text-slate-400">• {formatarData(d.data)}</span>
                </div>
              ))}
            </div>
          )}
          {convites.length > 0 && (
            <div className="mt-3 space-y-2">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-purple-300">Desafios de ginásio ({convites.length})</div>
              {convites.slice(0, 2).map((c) => <CartaoConvite key={c.id} convite={c} />)}
              {convites.length > 2 && <p className="text-[11px] text-slate-400">E mais {convites.length - 2} na fila do ginásio.</p>}
            </div>
          )}
        </Painel>

        <Painel titulo="Equipe titular" acoes={<Botao onClick={() => ir('elenco')}>Pokémons</Botao>}>
          <div className={grade}>
            {equipe.map((p) => (
              <button key={p.uid} type="button" onClick={() => setPokemonAberto(p.uid)} title="Ver a ficha do Pokémon" className="cursor-pointer block w-full text-left cartao-linha p-1.5 pr-2 rounded-2xl bg-slate-900/60 border border-slate-800 hover:border-slate-600 transition">
                <CartaoPokemon p={p} equipavel animado />
              </button>
            ))}
          </div>
        </Painel>

        <Painel titulo="📱 Rotom Phone" acoes={<Botao onClick={() => ir('rotom')}>Abrir</Botao>}>
          <ul className="space-y-2 text-xs">
            {alertas.map((a) => (
              <li key={a} className="text-amber-300">⚠️ {a}</li>
            ))}
            {s.mensagens.slice(0, 4).map((m) => (
              <li key={m.id}>
                <button
                  type="button"
                  onClick={() => abrirMensagem(m.id)}
                  className={`w-full text-left px-2 py-1 -mx-2 rounded-lg cursor-pointer hover:bg-slate-800 transition ${m.lida ? 'text-slate-400' : 'text-forte font-bold'}`}
                >
                  {m.lida ? '✉️' : '📩'} {m.titulo}
                </button>
              </li>
            ))}
          </ul>
        </Painel>
      </div>

      {pokemonAberto && <FichaPokemon uid={pokemonAberto} aoFechar={() => setPokemonAberto(null)} />}
      {mensagem && (
        <Modal titulo={mensagem.titulo} aoFechar={() => setMensagemId(null)} largura="max-w-lg">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-extrabold text-rose-400 uppercase">{mensagem.de}</span>
              <span className="text-[10px] text-slate-500">{formatarData(mensagem.data)}</span>
            </div>
            <p className="text-sm text-slate-300 leading-relaxed whitespace-pre-line">{mensagem.corpo}</p>
            {mensagem.conviteIds?.map((id) => {
              const c = s.convites.find((x) => x.id === id)
              return c && <CartaoConvite key={id} convite={c} />
            })}
            {mensagem.trocaId && <CartaoTroca id={mensagem.trocaId} />}
          </div>
        </Modal>
      )}
    </>
  )
}
