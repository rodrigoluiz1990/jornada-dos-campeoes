import { enviarMensagem, registrarEvento, titulares } from './acoes'
import type { EstadoJogo, PartidaRodada, Rival, TorneioMundial } from './modelo'
import { recuperarHp } from './pokemon'
import { jogarPartida, RANK_FINAL_MUNDIAL, registrarPartidaRival } from './rodada'
import { somarDias } from './util'

// Torneio dos Mestres Oito: na última semana de cada ano, os 8 melhores do ranking jogam um mata-mata 6x6 (quartas,
// semifinal e final) no lugar da partida da semana. O campeão mundial do ano ganha a Master Ball.

export const FASES_MUNDIAL = ['Quartas de final', 'Semifinal', 'Final'] as const

/** Chave pelo rank: 1x8, 4x5, 2x7 e 3x6 (os dois melhores só se cruzam na final). */
const ORDEM_DA_CHAVE = [1, 8, 4, 5, 2, 7, 3, 6]

/** A semana é a última do ano: a próxima já começa no ano seguinte. */
export function semanaDoMundial(s: EstadoJogo): boolean {
  return somarDias(s.data, 7).slice(0, 4) !== s.data.slice(0, 4)
}

/** Torneio desta semana, se houver. */
export function mundialDaSemana(s: EstadoJogo): TorneioMundial | null {
  return s.mundial?.semana === s.semana ? s.mundial : null
}

/** Quem ainda joga o torneio desta semana (para ficar fora da rodada normal e da partida do jogador). */
export function participantesDoMundial(s: EstadoJogo): string[] {
  return mundialDaSemana(s)?.chave ?? []
}

/** O jogador segue vivo no torneio e tem a próxima partida dele. */
export function jogadorNoMundial(s: EstadoJogo): boolean {
  const m = mundialDaSemana(s)
  return !!m && !m.campeao && m.vivos.includes('jogador')
}

const nomeDe = (s: EstadoJogo, id: string) => (id === 'jogador' ? s.jogador.nome : (s.rivais.find((r) => r.id === id)?.nome ?? id))

/** Adversário de quem está vivo na fase atual (o vizinho dele na chave). */
function adversarioNaFase(m: TorneioMundial, id: string): string {
  const i = m.vivos.indexOf(id)
  return m.vivos[i % 2 === 0 ? i + 1 : i - 1]
}

/** Abre o torneio na última semana do ano, com os 8 melhores do ranking. */
export function abrirMundial(s: EstadoJogo): void {
  if (!semanaDoMundial(s) || mundialDaSemana(s)) return
  const ano = Number(s.data.slice(0, 4))
  const porRank = [...s.rivais.map((r) => ({ id: r.id, rank: r.rank })), { id: 'jogador', rank: s.jogador.rank }].sort((a, b) => a.rank - b.rank)
  const top = porRank.slice(0, RANK_FINAL_MUNDIAL)
  const chave = ORDEM_DA_CHAVE.map((pos) => top[pos - 1].id)
  s.mundial = { ano, semana: s.semana, chave, vivos: chave, fase: 0, partidas: [] }
  const nomes = chave.map((id) => nomeDe(s, id))
  enviarMensagem(
    s,
    'Organização WCS',
    `Torneio dos Mestres Oito ${ano}`,
    `Na última semana do ano, os 8 melhores do ranking disputam o título de campeão mundial em um mata-mata 6x6: quartas de final, semifinal e final. ` +
      `O campeão leva a Master Ball, a Pokébola que nunca falha. Quartas de final: ${[0, 2, 4, 6].map((i) => `${nomes[i]} x ${nomes[i + 1]}`).join(', ')}.` +
      (chave.includes('jogador') ? ' Você está na chave: a sua equipe chega descansada a cada partida.' : ''),
  )
  registrarEvento(s, `🏆 Torneio dos Mestres Oito ${ano}`, 'oficial')
}

/** Marca a partida do jogador na fase atual (a equipe chega com o HP cheio). */
export function marcarPartidaDoMundial(s: EstadoJogo): Rival | null {
  const m = mundialDaSemana(s)
  if (!m || !jogadorNoMundial(s)) return null
  const rival = s.rivais.find((r) => r.id === adversarioNaFase(m, 'jogador'))!
  s.adversarioSemanaId = rival.id
  s.formatoSemana = 6
  for (const p of titulares(s)) recuperarHp(p, 1)
  if (m.fase > 0) {
    enviarMensagem(s, 'Organização WCS', `Mestres Oito: ${FASES_MUNDIAL[m.fase]}`, `Você avançou! ${FASES_MUNDIAL[m.fase]} contra ${rival.nome} (rank #${rival.rank}), 6x6. A sua equipe foi recuperada para a partida.`)
  }
  registrarEvento(s, `Mestres Oito (${FASES_MUNDIAL[m.fase]}) vs ${rival.nome}`, 'oficial')
  return rival
}

/** Joga os confrontos da fase entre rivais (o do jogador já foi jogado e vem em `resultadoJogador`). */
function jogarFase(s: EstadoJogo, m: TorneioMundial, resultadoJogador?: { venceu: boolean }): void {
  const vencedores: string[] = []
  for (let i = 0; i < m.vivos.length; i += 2) {
    const [a, b] = [m.vivos[i], m.vivos[i + 1]]
    let vencedor: string
    let detalhe: PartidaRodada | undefined
    if (a === 'jogador' || b === 'jogador') {
      const rival = a === 'jogador' ? b : a
      vencedor = resultadoJogador?.venceu ? 'jogador' : rival
    } else {
      const ra = s.rivais.find((r) => r.id === a)!
      const rb = s.rivais.find((r) => r.id === b)!
      const { partida, xpA, xpB } = jogarPartida(ra, rb, 6)
      const venceuA = partida.vencedor === 'a'
      registrarPartidaRival(ra, { data: s.data, semana: s.semana, adversarioId: rb.id, venceu: venceuA, rankAntes: ra.rank, rank: ra.rank, xp: xpA })
      registrarPartidaRival(rb, { data: s.data, semana: s.semana, adversarioId: ra.id, venceu: !venceuA, rankAntes: rb.rank, rank: rb.rank, xp: xpB })
      vencedor = venceuA ? a : b
      detalhe = partida
    }
    m.partidas.push({ fase: m.fase, a, b, vencedor, detalhe })
    vencedores.push(vencedor)
  }
  m.vivos = vencedores
  m.fase += 1
}

/**
 * Segue o torneio depois da partida do jogador (ou sem ela, quando ele não está na chave ou já caiu): joga os outros
 * confrontos da fase e, se o jogador seguir vivo, marca a próxima partida dele; senão joga o resto até o campeão.
 */
export function seguirMundial(s: EstadoJogo, resultadoJogador?: { venceu: boolean }): void {
  const m = mundialDaSemana(s)
  if (!m || m.campeao) return
  if (resultadoJogador) jogarFase(s, m, resultadoJogador)
  while (m.vivos.length > 1 && !m.vivos.includes('jogador')) jogarFase(s, m)
  if (m.vivos.length === 1) coroar(s, m)
  else marcarPartidaDoMundial(s)
}

/** Confrontos entre rivais do torneio a partir da fase, agrupados por fase (para a tela da partida). */
export function confrontosDoMundial(m: TorneioMundial, desdeFase: number): { titulo: string; partidas: PartidaRodada[] }[] {
  return FASES_MUNDIAL.map((nome, fase) => ({
    titulo: `Mestres Oito ${m.ano} — ${nome}`,
    partidas: m.partidas.filter((p) => p.fase === fase && fase >= desdeFase && p.detalhe).map((p) => p.detalhe!),
  })).filter((f) => f.partidas.length > 0)
}

/** O campeão mundial do ano: ganha a Master Ball (os rivais guardam a deles) e entra na lista dos campeões. */
function coroar(s: EstadoJogo, m: TorneioMundial): void {
  const id = m.vivos[0]
  m.campeao = id
  const final = m.partidas.at(-1)!
  const vice = final.vencedor === final.a ? final.b : final.a
  s.campeoesMundiais = [...(s.campeoesMundiais ?? []), { ano: m.ano, id, nome: nomeDe(s, id), vice: nomeDe(s, vice) }]
  if (id === 'jogador') {
    s.mochila.masterBall = (s.mochila.masterBall ?? 0) + 1
    enviarMensagem(
      s,
      'Organização WCS',
      `Você é o campeão mundial de ${m.ano}!`,
      `Parabéns! Você venceu o Torneio dos Mestres Oito, com ${nomeDe(s, vice)} na final. O prêmio é a Master Ball, a Pokébola que nunca falha: ela já está na sua mochila.`,
    )
  } else {
    const r = s.rivais.find((x) => x.id === id)!
    r.mochila = { ...(r.mochila ?? {}), masterBall: (r.mochila?.masterBall ?? 0) + 1 }
    enviarMensagem(s, 'Organização WCS', `${r.nome} é o campeão mundial de ${m.ano}`, `${r.nome} venceu o Torneio dos Mestres Oito, contra ${nomeDe(s, vice)} na final, e levou a Master Ball.`)
  }
  registrarEvento(s, `🏆 Campeão mundial ${m.ano}: ${nomeDe(s, id)}`, 'oficial')
}
