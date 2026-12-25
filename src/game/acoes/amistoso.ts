import { ordemContra, pokemonDoResumo } from '../elencoRival'
import { simularDoJogador } from '../lance'
import { divisaoDoRank } from '../divisao'
import type { Batalha, EstadoJogo, LadoBatalha } from '../modelo'
import { posturaDoTreinador, type Postura } from '../tatica'
import { novoId } from '../util'
import { type Resultado, falha, registrarEvento } from './base'
import { titulares } from './elenco'
import { ladoEscalado, aplicarResultadoEquipe, comResumo, xpPorNivel } from './partida'
import { dataAtual } from './semana'

/** Como os seus Pokémon lutam nas próximas batalhas. */
export function definirPostura(s: EstadoJogo, postura: Postura): void {
  s.postura = postura
}

/** Por que o amistoso contra ele não pode ser jogado agora (null = pode). */
export function motivoSemAmistoso(s: EstadoJogo, rivalId: string): string | null {
  const rival = s.rivais.find((r) => r.id === rivalId)
  if (!rival) return 'Treinador não encontrado.'
  if (s.expedicao) return `Você está em expedição em ${s.expedicao.regiao}.`
  if (s.amistosoSemana === s.semana) return 'Você já jogou o amistoso desta semana.'
  if (s.adversarioSemanaId === rivalId) return 'Ele é o seu adversário da partida oficial desta semana.'
  const ordem = ['normal', 'grande', 'ultra', 'mestre']
  if (ordem.indexOf(divisaoDoRank(rival.rank).id) > ordem.indexOf(divisaoDoRank(s.jogador.rank).id)) return `${rival.nome} só aceita amistosos de treinadores da ${divisaoDoRank(rival.rank).nome} para cima.`
  return null
}

/**
 * Amistoso contra um treinador do ranking, no formato escolhido: um por semana, sem valer pontos nem dinheiro. Dá menos
 * EXP que a oficial, cansa quem luta e o HP volta ao que era.
 */
export function jogarAmistoso(s: EstadoJogo, rivalId: string, formato: number): Batalha | Resultado {
  const motivo = motivoSemAmistoso(s, rivalId)
  if (motivo) return falha(motivo)
  if (!titulares(s).some((p) => p.hpAtual > 0)) return falha('Nenhum Pokémon titular em condições de lutar.')
  const rival = s.rivais.find((r) => r.id === rivalId)!
  const { lado: ladoA, devolver } = ladoEscalado(s, formato)
  const lutam = ordemContra(rival.equipe, ladoA.equipe[0]).slice(0, formato)
  const ladoB: LadoBatalha = { nome: rival.nome, avatar: rival.avatar, rank: rival.rank, postura: posturaDoTreinador(rival.id), equipe: lutam.map(pokemonDoResumo) }
  const sim = simularDoJogador(s, ladoA, ladoB, { xpPorNocaute: xpPorNivel(4), semItens: true })
  const data = dataAtual(s)
  const { eventosFinal, historico } = devolver(sim.hpFinalA, sim.eventosA, sim, { data, adversario: rival.nome, contexto: 'amistoso' })
  const venceu = sim.vencedor === 'a'
  // Ninguém sai machucado: cada um volta com o HP que tinha (mais o que ganhou subindo de nível).
  const antes = titulares(s).map((p) => ({ hp: p.hpAtual, max: p.stats.hp }))
  const resumo = [`Amistoso ${venceu ? 'vencido' : 'perdido'}: não vale pontos.`, ...aplicarResultadoEquipe(s, antes.map((a) => a.hp), eventosFinal, historico)]
  titulares(s).forEach((p, i) => {
    p.hpAtual = antes[i].hp > 0 ? Math.min(p.stats.hp, antes[i].hp + Math.max(0, p.stats.hp - antes[i].max)) : 0
  })
  s.amistosoSemana = s.semana
  registrarEvento(s, `Amistoso ${venceu ? 'vencido' : 'perdido'} vs ${rival.nome}`, 'oficial', data)
  const batalha: Batalha = {
    id: novoId('bat'),
    contexto: 'amistoso',
    titulo: `Amistoso contra ${rival.nome} • ${formato}x${formato}`,
    data,
    a: ladoA,
    b: ladoB,
    linhas: comResumo(sim.linhas, resumo),
    vencedor: sim.vencedor,
    resumo,
    destaque: 'Amistoso',
  }
  s.ultimaBatalha = batalha
  return batalha
}
