import { enviarMensagem, falha, registrarEvento, titulares, type Resultado } from './acoes'
import type { Batalha, EstadoJogo, LinhaBatalha, Pokemon, Rival, TorneioMundial } from './modelo'
import { recuperarHp } from './pokemon'
import { jogarPartida, ordenarPorPontos, RANK_FINAL_MUNDIAL, registrarPartidaRival } from './rodada'
import { novoId, somarDias } from './util'

// Torneio dos Mestres Oito: na última semana de cada ano, os 8 melhores do ranking jogam um mata-mata 6x6 (quartas,
// semifinal e final). Nessa semana não há mais nenhuma partida oficial: os sete confrontos acontecem um por vez, e o
// jogador joga os dele e assiste aos outros. O campeão mundial do ano ganha a Master Ball.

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

/** Os pares da fase atual, na ordem da chave. */
const paresDaFase = (m: TorneioMundial): [string, string][] => m.vivos.filter((_, i) => i % 2 === 0).map((a, k) => [a, m.vivos[k * 2 + 1]])

/** O próximo confronto do torneio desta semana, ou null se não houver torneio ou ele já tiver acabado. */
export function proximoConfronto(s: EstadoJogo): { a: string; b: string; numero: number; total: number; fase: number } | null {
  const m = mundialDaSemana(s)
  if (!m || m.campeao) return null
  const pares = paresDaFase(m)
  const faltam = pares.filter(([a]) => !m.partidas.some((p) => p.fase === m.fase && p.a === a))
  // Com a partida do jogador já marcada, ela é a próxima.
  const par = (s.adversarioSemanaId && faltam.find((p) => p.includes('jogador'))) || faltam[0]
  return { a: par[0], b: par[1], numero: pares.indexOf(par) + 1, total: pares.length, fase: m.fase }
}

/** O que falta fazer no domingo antes de a semana andar (a partida oficial ou o torneio); null = nada. */
export function pendenciaDeDomingo(s: EstadoJogo): string | null {
  if (s.adversarioSemanaId) return 'Jogue a partida oficial da semana antes.'
  return proximoConfronto(s) ? 'O Torneio dos Mestres Oito ainda não terminou: acompanhe as partidas até a final antes.' : null
}

/** O jogador segue vivo no torneio e tem a próxima partida dele. */
export function jogadorNoMundial(s: EstadoJogo): boolean {
  const m = mundialDaSemana(s)
  return !!m && !m.campeao && m.vivos.includes('jogador')
}

export const nomeDe = (s: EstadoJogo, id: string) => (id === 'jogador' ? s.jogador.nome : (s.rivais.find((r) => r.id === id)?.nome ?? id))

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
      `Nesta semana não há outras partidas oficiais. O campeão leva a Master Ball, a Pokébola que nunca falha. Quartas de final: ${[0, 2, 4, 6].map((i) => `${nomes[i]} x ${nomes[i + 1]}`).join(', ')}.` +
      (chave.includes('jogador') ? ' Você está na chave: a sua equipe chega descansada a cada partida.' : ''),
  )
  registrarEvento(s, `🏆 Torneio dos Mestres Oito ${ano}`, 'oficial')
}

/** Se o próximo confronto é o do jogador, marca a partida dele (a equipe chega com o HP cheio). */
export function marcarPartidaDoMundial(s: EstadoJogo): Rival | null {
  const m = mundialDaSemana(s)
  const proximo = proximoConfronto(s)
  if (!m || !proximo || s.adversarioSemanaId || ![proximo.a, proximo.b].includes('jogador')) return null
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

/** Guarda o resultado de um confronto; com a fase completa, os vencedores passam para a próxima (ou sai o campeão). */
export function registrarConfronto(s: EstadoJogo, a: string, b: string, vencedor: string, placar?: [number, number]): void {
  const m = mundialDaSemana(s)
  if (!m || m.campeao) return
  m.partidas.push({ fase: m.fase, a, b, vencedor, placar })
  const pares = paresDaFase(m)
  const vencedores = pares.map(([x]) => m.partidas.find((p) => p.fase === m.fase && p.a === x)?.vencedor)
  if (vencedores.every((v) => v !== undefined)) {
    m.vivos = vencedores
    m.fase += 1
    if (m.vivos.length === 1) coroar(s, m)
  }
  marcarPartidaDoMundial(s)
}

/** O que o jogador ganhou ou perdeu no confronto da fase dele. */
export function registrarConfrontoDoJogador(s: EstadoJogo, venceu: boolean, placar?: [number, number]): void {
  const m = mundialDaSemana(s)
  const par = m && paresDaFase(m).find((p) => p.includes('jogador'))
  if (!par) return
  const rival = par.find((x) => x !== 'jogador')!
  registrarConfronto(s, par[0], par[1], venceu ? 'jogador' : rival, placar && par[0] !== 'jogador' ? [placar[1], placar[0]] : placar)
}

/** A narração de uma partida assistida: sem as linhas de EXP (só o lado A as teria) nem a parada nas evoluções. */
function narracaoAssistida(linhas: LinhaBatalha[], equipe: Pokemon[]): LinhaBatalha[] {
  const fica = linhas.map((l) => l.destaque !== 'xp')
  // As formas mudam numa linha da narração: a contagem acompanha as linhas tiradas.
  const nova = (linha: number) => fica.slice(0, linha).filter(Boolean).length
  for (const p of equipe) {
    if (p.mega) p.mega = { ...p.mega, linha: nova(p.mega.linha) }
    if (p.evoluiuNaBatalha) p.evoluiuNaBatalha = { ...p.evoluiuNaBatalha, linha: nova(p.evoluiuNaBatalha.linha) }
  }
  return linhas.filter((_, i) => fica[i]).map((l) => ({ ...l, evolucao: undefined }))
}

/** Joga o próximo confronto do torneio, entre dois rivais, e devolve a batalha para o jogador assistir. */
export function jogarConfrontoDoMundial(s: EstadoJogo): Batalha | Resultado {
  const m = mundialDaSemana(s)
  const proximo = proximoConfronto(s)
  if (!m || !proximo) return falha('O torneio já terminou.')
  if (proximo.a === 'jogador' || proximo.b === 'jogador') return falha('A próxima partida do torneio é a sua.')
  const ra = s.rivais.find((r) => r.id === proximo.a)!
  const rb = s.rivais.find((r) => r.id === proximo.b)!
  const { sim, ladoA, ladoB, xpA, xpB } = jogarPartida(ra, rb, 6)
  const venceuA = sim.vencedor === 'a'
  registrarPartidaRival(ra, { data: s.data, semana: s.semana, adversarioId: rb.id, venceu: venceuA, rankAntes: ra.rank, rank: ra.rank, xp: xpA })
  registrarPartidaRival(rb, { data: s.data, semana: s.semana, adversarioId: ra.id, venceu: !venceuA, rankAntes: rb.rank, rank: rb.rank, xp: xpB })
  const batalha: Batalha = {
    id: novoId('bat'),
    contexto: 'oficial',
    titulo: tituloDoConfronto(m, proximo),
    data: s.data,
    a: ladoA,
    b: ladoB,
    linhas: narracaoAssistida(sim.linhas, [...ladoA.equipe, ...ladoB.equipe]),
    vencedor: sim.vencedor,
    resumo: [],
    rodada: s.semana,
    destaque: ['Vai à semifinal', 'Vai à final', 'Campeão mundial'][proximo.fase],
    torneio: true,
    assistida: true,
  }
  registrarConfronto(s, ra.id, rb.id, venceuA ? ra.id : rb.id, placarDaBatalha(batalha))
  return batalha
}

/** Título da tela da partida: a fase e, fora da final, qual confronto dela. */
export const tituloDoConfronto = (m: TorneioMundial, p: { numero: number; total: number; fase: number }) =>
  `Torneio dos Mestres Oito ${m.ano} — ${FASES_MUNDIAL[p.fase]}${p.total > 1 ? ` ${p.numero}/${p.total}` : ''} • 6x6`

/** Nocautes que cada lado fez na batalha. */
export function placarDaBatalha(b: Batalha): [number, number] {
  const ultima = b.linhas[b.linhas.length - 1]
  const caidos = (l: 'a' | 'b') => ultima[l].hp.filter((h) => h === 0).length
  return [caidos('b'), caidos('a')]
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
  // Os pontos do torneio entram no ranking só agora, para ninguém mudar de classe (e de equipe) no meio dele.
  ordenarPorPontos(s)
}
