import { adornoInfo } from '../../data/adornos'
import { darXpAoRival, ordemContra, pokemonDoResumo } from '../elencoRival'
import { simularBatalha } from '../batalha'
import { divisaoDoRank, RANK_LICENCA } from '../divisao'
import { CUSTO_LICENCA } from '../ginasio'
import type { Batalha, BatalhaDoPokemon, EstadoJogo, EventoBatalha, LadoBatalha, LinhaBatalha, Pokemon } from '../modelo'
import { cansar, CANSACO_POR_BATALHA, posturaDoTreinador } from '../tatica'
import { evoluir, ganharXp } from '../pokemon'
import { abrirMundial, confrontosDoMundial, FASES_MUNDIAL, jogadorNoMundial, marcarPartidaDoMundial, mundialDaSemana, participantesDoMundial, seguirMundial } from '../mundial'
import { aplicarPontos, formatoDaRodada, formatoDaSemana, formatoPartida, jogarRodada, ordenarPorPontos, premioPartida, registrarPartidaRival } from '../rodada'
import { formatarDinheiro, novoId, sortear } from '../util'
import { type Resultado, falha, enviarMensagem, movimentar, registrarEvento } from './base'
import { titulares } from './elenco'
import { agendarEvolucao } from './evolucao'

/** Toda semana a Liga marca a partida oficial (obrigatória) contra um treinador de rank próximo. */
export function marcarPartidaSemanal(s: EstadoJogo): void {
  // Na última semana do ano, os 8 melhores jogam o Torneio dos Mestres Oito no lugar da partida da semana.
  abrirMundial(s)
  if (marcarPartidaDoMundial(s)) return
  const noMundial = participantesDoMundial(s)
  const minha = divisaoDoRank(s.jogador.rank).id
  const mesmos = s.rivais.filter((r) => divisaoDoRank(r.rank).id === minha && !noMundial.includes(r.id))
  // Prefere adversários próximos no ranking dentro da mesma divisão.
  const perto = [...mesmos].sort((a, b) => Math.abs(a.rank - s.jogador.rank) - Math.abs(b.rank - s.jogador.rank)).slice(0, 8)
  const rival = sortear(perto.length > 0 ? perto : s.rivais.filter((r) => !noMundial.includes(r.id)))
  s.adversarioSemanaId = rival.id
  s.formatoSemana = formatoPartida(s.jogador.rank, rival.rank, formatoDaRodada(s))
  registrarEvento(s, `WCS vs ${rival.nome}`, 'oficial')
  enviarMensagem(
    s,
    'Organização WCS',
    `Partida oficial da semana: ${rival.nome}`,
    `Sua partida oficial desta semana é contra ${rival.nome} (${rival.titulo}, rank #${rival.rank}), no formato ${s.formatoSemana}x${s.formatoSemana}: entram os ${s.formatoSemana === 1 ? 'seu primeiro titular' : `seus ${s.formatoSemana} primeiros titulares`} com HP. Ela é obrigatória: monte a equipe e jogue antes de avançar a semana.`,
  )
}

export function adversarioDaSemana(s: EstadoJogo) {
  return s.rivais.find((r) => r.id === s.adversarioSemanaId) ?? null
}

/** Índices (entre os titulares) dos N primeiros com HP: quem entra em campo numa partida NxN. */
export function escalados(s: EstadoJogo, n: number): number[] {
  const todos = titulares(s)
  return todos.map((_, i) => i).filter((i) => todos[i].hpAtual > 0).slice(0, n)
}

/** Lado do jogador só com os escalados, e como devolver HP e EXP da simulação para a equipe toda. */
export function ladoEscalado(s: EstadoJogo, n: number) {
  const todos = titulares(s)
  const indices = escalados(s, n)
  const lado = { ...ladoJogador(s), equipe: indices.map((i) => structuredClone(todos[i])) }
  const devolver = (hp: number[], eventos: EventoBatalha[][], sim?: { vencedor: 'a' | 'b'; participantesA: number[]; nocautesA: number[] }, info?: Pick<HistoricoDaBatalha, 'data' | 'adversario' | 'contexto'>) => {
    const hpFinal = todos.map((p) => p.hpAtual)
    const eventosFinal: EventoBatalha[][] = todos.map(() => [])
    const nocautes = todos.map(() => 0)
    indices.forEach((t, i) => {
      hpFinal[t] = hp[i]
      eventosFinal[t] = eventos[i]
      nocautes[t] = sim?.nocautesA[i] ?? 0
    })
    const historico: HistoricoDaBatalha | undefined =
      sim && info ? { ...info, venceu: sim.vencedor === 'a', participantes: sim.participantesA.map((i) => indices[i]), nocautes } : undefined
    return { hpFinal, eventosFinal, historico }
  }
  return { lado, devolver }
}

export function ladoJogador(s: EstadoJogo): LadoBatalha {
  return { nome: s.jogador.nome, avatar: s.jogador.avatar, rank: s.jogador.rank, postura: s.postura, equipe: structuredClone(titulares(s)) }
}

/** O que vai para o histórico de cada Pokémon que lutou (índices entre os titulares). */
export interface HistoricoDaBatalha {
  data: string
  adversario: string
  contexto: BatalhaDoPokemon['contexto']
  venceu: boolean
  participantes: number[]
  nocautes: number[]
}

/** Histórico de uma batalha em que a equipe do lado A é a dos titulares, na mesma ordem (ginásios da liga, Elite 4). */
export function historicoDosTitulares(sim: { vencedor: 'a' | 'b'; participantesA: number[]; nocautesA: number[] }, data: string, adversario: string, contexto: BatalhaDoPokemon['contexto']): HistoricoDaBatalha {
  return { data, adversario, contexto, venceu: sim.vencedor === 'a', participantes: sim.participantesA, nocautes: sim.nocautesA }
}

/**
 * Aplica a batalha à equipe real do jogador: repete, na ordem, a EXP e as evoluções de cada Pokémon (as do Exp. Share
 * já vêm da simulação) e põe o HP final. Quem chegou ao nível de evoluir sem evoluir na batalha entra na fila de evolução.
 */
export function aplicarResultadoEquipe(s: EstadoJogo, hpFinal: number[], eventos: EventoBatalha[][], historico?: HistoricoDaBatalha): string[] {
  const resumo: string[] = []
  // Cada titular que lutou ganha a batalha no histórico dele.
  if (historico) {
    titulares(s).forEach((p, i) => {
      if (!historico.participantes.includes(i)) return
      const registro = { data: historico.data, adversario: historico.adversario, contexto: historico.contexto, venceu: historico.venceu, nocautes: historico.nocautes[i] ?? 0, caiu: hpFinal[i] === 0 }
      p.batalhas = [registro, ...(p.batalhas ?? [])].slice(0, 30)
      cansar(p, CANSACO_POR_BATALHA[historico.contexto])
    })
  }
  titulares(s).forEach((p, i) => {
    const nivelAntes = p.nivel
    const nomeAntes = p.nome
    for (const e of eventos[i] ?? []) {
      if ('xp' in e) ganharXp(p, e.xp)
      else {
        evoluir(p, e.evolui)
        if (p.adorno && adornoInfo(p.adorno)?.dex !== p.dex) p.adorno = undefined
      }
    }
    p.hpAtual = hpFinal[i]
    if (p.nome !== nomeAntes) resumo.push(`${nomeAntes} evoluiu para ${p.nome} e subiu para o nível ${p.nivel}!`)
    else if (p.nivel > nivelAntes) {
      resumo.push(`${p.nome} subiu para o nível ${p.nivel}!`)
      agendarEvolucao(s, p)
    }
  })
  return resumo
}

/** Fecha a narração com o resumo da partida (dinheiro ganho, pontos, prestígio, níveis), no estado final do placar. */
export function comResumo(linhas: LinhaBatalha[], resumo: string[]): LinhaBatalha[] {
  const ultima = linhas[linhas.length - 1]
  if (!ultima) return linhas
  return [...linhas, ...resumo.map((texto): LinhaBatalha => ({ texto, destaque: 'resumo', a: ultima.a, b: ultima.b }))]
}

/** EXP por nocaute em cada tipo de batalha: o nível do Pokémon derrotado vezes o fator. */
export const xpPorNivel = (fator: number) => (derrotado: Pokemon) => derrotado.nivel * fator

export function jogarPartidaOficial(s: EstadoJogo): Batalha | Resultado {
  const rival = adversarioDaSemana(s)
  if (!rival) return falha('A partida oficial desta semana já foi jogada.')
  if (!titulares(s).some((p) => p.hpAtual > 0)) return perderPorWO(s, rival.id, rival.nome)
  const mundial = jogadorNoMundial(s) ? mundialDaSemana(s) : null

  // Formato da semana: entram os N primeiros titulares com HP (e os N primeiros da equipe do rival).
  const n = formatoDaSemana(s, rival.rank)
  const { lado: ladoA, devolver } = ladoEscalado(s, n)
  // O rival escolhe a ordem contra quem você coloca na frente.
  const lutamRival = ordemContra(rival.equipe, ladoA.equipe[0]).slice(0, n)
  const ladoB: LadoBatalha = { nome: rival.nome, avatar: rival.avatar, rank: rival.rank, postura: posturaDoTreinador(rival.id), equipe: lutamRival.map(pokemonDoResumo) }
  const sim = simularBatalha(ladoA, ladoB, { xpPorNocaute: xpPorNivel(9) })
  const { hpFinal, eventosFinal, historico } = devolver(sim.hpFinalA, sim.eventosA, sim, { data: s.data, adversario: rival.nome, contexto: 'oficial' })
  const venceu = sim.vencedor === 'a'

  const resumo: string[] = []
  const rankAntes = s.jogador.rank
  let ganho = 150
  // O vencedor tira pontos do perdedor (mais quando vence quem tem bem mais pontos).
  const pontos = venceu ? aplicarPontos(s.jogador, rival) : aplicarPontos(rival, s.jogador)
  rival.dinheiro += premioPartida(!venceu, s.jogador.rank)
  if (venceu) {
    const premio = premioPartida(true, rival.rank)
    ganho = premio
    movimentar(s, premio, `Vitória oficial vs ${rival.nome}`, 'treinador')
    resumo.push(`💰 Prêmio: +${formatarDinheiro(premio)}`)
  } else {
    movimentar(s, 150, `Cachê de participação vs ${rival.nome}`, 'treinador')
    resumo.push(`💰 Cachê de participação: +${formatarDinheiro(150)}`)
  }
  // O resto da classe joga a rodada da semana ao mesmo tempo, e o ranking é reordenado com os pontos de todos.
  const rankRivalAntes = rival.rank
  const outras = jogarRodada(s, [rival.id])
  const xpRival = darXpAoRival(rival, lutamRival, sim.xpB)
  registrarPartidaRival(rival, { data: s.data, semana: s.semana, adversarioId: 'jogador', venceu: !venceu, rankAntes: rankRivalAntes, rank: rival.rank, xp: xpRival })
  resumo.push(`📈 Pontos: ${venceu ? '+' : '−'}${pontos} (${s.jogador.pontos}) • Rank: #${rankAntes} → #${s.jogador.rank}`)
  ladoA.rankDepois = s.jogador.rank
  ladoB.rankDepois = rival.rank
  resumo.push(...aplicarResultadoEquipe(s, hpFinal, eventosFinal, historico))

  if (rankAntes > RANK_LICENCA && s.jogador.rank <= RANK_LICENCA) {
    enviarMensagem(
      s,
      'Liga Pokémon',
      'Licença de Líder de Ginásio disponível!',
      `Parabéns por chegar à Classe Grande! Você já pode comprar a Licença de Líder (${formatarDinheiro(CUSTO_LICENCA)}) no menu Ginásio.`,
    )
  }

  const batalha: Batalha = {
    id: novoId('bat'),
    contexto: 'oficial',
    titulo: mundial
      ? `Torneio dos Mestres Oito ${mundial.ano} — ${FASES_MUNDIAL[mundial.fase]} • 6x6`
      : `Partida Oficial WCS — Semana ${s.semana} • ${n}x${n}${n === 6 ? ' (final do mundial)' : ''}`,
    data: s.data,
    a: ladoA,
    b: ladoB,
    linhas: comResumo(sim.linhas, resumo),
    vencedor: sim.vencedor,
    resumo,
    outras,
    rodada: s.semana,
    destaque: `+${formatarDinheiro(ganho)}`,
  }
  registrarEvento(s, `${venceu ? 'Vitória' : 'Derrota'} vs ${rival.nome}`, 'oficial')
  s.historicoOficial.push({ data: s.data, rivalId: rival.id, venceu, wo: false, semana: s.semana, rankAntes, rank: s.jogador.rank })
  s.calendario = s.calendario.filter((e) => !(e.tipo === 'oficial' && e.data === s.data && e.titulo.startsWith('WCS vs')))
  s.adversarioSemanaId = null
  s.formatoSemana = undefined
  s.ultimaBatalha = batalha
  // No torneio, os outros confrontos da fase acontecem e, se você venceu, a próxima partida já fica marcada. Fora da
  // chave, o torneio inteiro é jogado no domingo, junto com a sua partida. A tela mostra os confrontos.
  const torneio = mundialDaSemana(s)
  if (torneio && !torneio.campeao) {
    const desde = mundial ? mundial.fase : 0
    seguirMundial(s, mundial ? { venceu } : undefined)
    batalha.mundial = confrontosDoMundial(torneio, desde)
  }
  return batalha
}

function perderPorWO(s: EstadoJogo, rivalId: string, rival: string): Resultado {
  const rankAntes = s.jogador.rank
  // W.O. conta como derrota para o adversário da semana.
  const adversario = s.rivais.find((r) => r.id === rivalId)
  const rankAdversario = adversario?.rank ?? 0
  if (adversario) aplicarPontos(adversario, s.jogador)
  ordenarPorPontos(s)
  if (adversario) registrarPartidaRival(adversario, { data: s.data, semana: s.semana, adversarioId: 'jogador', venceu: true, rankAntes: rankAdversario, rank: adversario.rank })
  s.historicoOficial.push({ data: s.data, rivalId, venceu: false, wo: true, semana: s.semana, rankAntes, rank: s.jogador.rank })
  s.calendario = s.calendario.filter((e) => !(e.tipo === 'oficial' && e.data === s.data && e.titulo.startsWith('WCS vs')))
  registrarEvento(s, `Derrota por W.O. vs ${rival}`, 'oficial')
  const noMundial = jogadorNoMundial(s)
  s.adversarioSemanaId = null
  if (noMundial) seguirMundial(s, { venceu: false })
  return falha(`Sem Pokémon em condições de lutar: derrota por W.O. para ${rival}.`)
}
