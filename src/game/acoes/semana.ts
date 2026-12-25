import { npcsNaSemana, npcsPlanejam } from '../npc'
import { gerarDesafiante, ginasioAtivo, recuperacaoSemanal, sortearChegadas } from '../ginasio'
import type { EstadoJogo } from '../modelo'
import { descansar } from '../tatica'
import { recuperarHp } from '../pokemon'
import { seguirMundial } from '../mundial'
import { jogarRodada } from '../rodada'
import { formatarData, formatarDinheiro, novoId, somarDias } from '../util'
import { type Resultado, ok, falha, enviarMensagem } from './base'
import { marcarPartidaSemanal } from './partida'
import { processarTreino } from './treino'
import { processarObra, fecharConvite, defesasDaSemana } from './ginasio'
import { comecarExpedicao, voltarDaExpedicao } from './expedicao'

export function avancarSemana(s: EstadoJogo): Resultado {
  if (s.adversarioSemanaId) return falha('Jogue a partida oficial da semana antes de avançar.')
  const defesa = defesasDaSemana(s)[0]
  if (defesa) return falha(`Defenda o ginásio contra ${defesa.nome} (${formatarData(defesa.data)}) antes de avançar.`)
  // O Torneio dos Mestres Oito termina (sem o jogador na chave, ele é jogado agora).
  seguirMundial(s)
  // Se o jogador não jogou nesta semana, a rodada dos rivais acontece agora.
  jogarRodada(s)
  // Os outros treinadores vivem a semana deles (expedições de segunda a sábado).
  npcsNaSemana(s)

  // Quem lutou nesta semana recupera pouco do cansaço; quem descansou, quase tudo.
  for (const p of s.equipe) descansar(p, (p.batalhas ?? []).some((b) => b.data >= s.data))

  s.historicoSemanal = [...(s.historicoSemanal ?? []), { semana: s.semana, rank: s.jogador.rank, pontos: s.jogador.pontos }].slice(-52)
  s.semana += 1
  s.data = somarDias(s.data, 7)
  s.diaSemana = 0
  // Semana nova: os treinadores compram itens e decidem se vão para uma expedição.
  npcsPlanejam(s)
  const g = s.ginasio

  const recuperacao = recuperacaoSemanal(g)
  s.equipe.forEach((p) => recuperarHp(p, recuperacao))

  processarTreino(s)

  processarObra(s)

  // Com o treinador fora, a fila do ginásio fica parada e não chegam desafiantes novos.
  const fora = s.expedicao !== null
  if (fora) voltarDaExpedicao(s)
  // Expedição marcada para esta semana: começa agora.
  if (s.expedicaoAgendada) comecarExpedicao(s, s.expedicaoAgendada)

  // Com o ginásio em obra (fundação ou melhoria), também não chegam desafiantes e a fila fica parada.
  if (ginasioAtivo(g) && !fora && !g.obra) {
    g.desafiantes.forEach((d) => (d.semanasRestantes -= 1))
    const foram = g.desafiantes.filter((d) => d.semanasRestantes <= 0)
    g.desafiantes = g.desafiantes.filter((d) => d.semanasRestantes > 0)
    for (const d of foram) {
      fecharConvite(s, d.id, 'expirado')
      enviarMensagem(s, 'Recepção do Ginásio', `${d.nome} desistiu de esperar`, `${d.nome} não recebeu resposta e seguiu viagem.`)
    }

    const chegadas = sortearChegadas(g)
    for (let i = 0; i < chegadas; i++) {
      const d = gerarDesafiante(s)
      g.desafiantes.push(d)
      const convite = { id: novoId('conv'), desafianteId: d.id, nome: d.nome, avatar: d.avatar, semana: s.semana, status: 'pendente' as const }
      s.convites.push(convite)
      enviarMensagem(
        s,
        'Recepção do Ginásio',
        `Desafio de ginásio: ${d.nome} (${d.insignias} insígnias)`,
        `${d.nome} quer disputar a sua ${g.insigniaNome}. Taxa do desafio: ${formatarDinheiro(d.taxa)}. Responda em até ${d.semanasRestantes} semanas.`,
        [convite.id],
      )
    }
  }

  marcarPartidaSemanal(s)
  return ok(`Semana ${s.semana} iniciada.`)
}

/** Último dia da semana atual (a semana começa em s.data). */
export const fimDaSemana = (s: EstadoJogo) => somarDias(s.data, 6)

/** Hoje: o dia da semana em que o jogador está (a semana começa em s.data, o dia da partida oficial). */
export function dataAtual(s: EstadoJogo): string {
  return somarDias(s.data, s.diaSemana ?? 0)
}

/** Avança os dias da semana até a próxima defesa agendada (depois da partida oficial). */
export function avancarAteDefesa(s: EstadoJogo): Resultado {
  if (s.adversarioSemanaId) return falha('Jogue a partida oficial da semana antes.')
  const proxima = defesasDaSemana(s)[0]
  if (!proxima) return falha('Nenhuma defesa marcada nesta semana.')
  const dias = Math.round((Date.parse(proxima.data) - Date.parse(s.data)) / 86400000)
  s.diaSemana = Math.max(s.diaSemana ?? 0, Math.min(6, dias))
  return ok(`Hoje é ${formatarData(dataAtual(s))}: dia da defesa contra ${proxima.nome}.`)
}
