import { darXpAoRival, ordemContra, pokemonDoResumo, refazerEquipe, XP_OFICIAL, xpDosEventos } from './elencoRival'
import { simularBatalha, type ResultadoSimulacao } from './batalha'
import { sorteio } from './util'
import { divisaoDoRank, nivelParaRank } from './divisao'
import { posturaDoTreinador } from './tatica'
import type { EstadoJogo, LadoBatalha, LinhaBatalha, PartidaRival, PartidaRodada, Rival } from './modelo'

// Rodada semanal do ranking: os rivais de cada classe se enfrentam aos pares (ranks próximos)
// e o vencedor tira pontos do perdedor. A partida do jogador acontece na mesma rodada.
// O ranking é a ordem dos pontos: depois de cada rodada as posições são renumeradas de #1 até o último.

/** Quantas partidas da rodada aparecem na tela de partida (as mais próximas do rank do jogador). */
export const PARTIDAS_EXIBIDAS = 8

/** Peso de cada partida (como o K do Elo), o mesmo para o jogador e para os rivais. */
const K = 32

/**
 * Pontos que o vencedor ganha e o perdedor perde, como no Elo: vencer quem tem bem mais pontos rende muito,
 * vencer quem tem bem menos rende pouco.
 */
export function variacaoPontos(vencedor: number, perdedor: number): number {
  const esperado = 1 / (1 + 10 ** ((perdedor - vencedor) / 400))
  return Math.max(1, Math.round(K * (1 - esperado)))
}

/** Passa os pontos da partida do perdedor para o vencedor e devolve quantos foram. */
export function aplicarPontos(vencedor: { pontos: number }, perdedor: { pontos: number }): number {
  const v = variacaoPontos(vencedor.pontos, perdedor.pontos)
  vencedor.pontos += v
  perdedor.pontos = Math.max(0, perdedor.pontos - v)
  return v
}

/**
 * Ordena o ranking pelos pontos (no empate, fica na frente quem já estava) e numera de #1 até o último.
 * Rivais que mudam de classe ganham a equipe da classe nova.
 */
export function ordenarPorPontos(s: EstadoJogo): void {
  const todos = [
    ...s.rivais.map((r) => ({ rank: r.rank, pontos: r.pontos, rival: r as Rival | null })),
    { rank: s.jogador.rank, pontos: s.jogador.pontos, rival: null },
  ].sort((a, b) => b.pontos - a.pontos || a.rank - b.rank)
  todos.forEach((t, i) => {
    const novo = i + 1
    if (!t.rival) {
      s.jogador.rank = novo
      return
    }
    const r = t.rival
    const mudouClasse = divisaoDoRank(Math.round(r.rank)).id !== divisaoDoRank(novo).id
    r.rank = novo
    if (mudouClasse) refazerEquipe(r)
  })
  s.rivais.sort((a, b) => a.rank - b.rank)
}

/**
 * Numera o ranking de #1 até o último, sem buracos nem repetição, mantendo a ordem dos ranks atuais
 * (que podem ser provisórios, com fração). Rivais que mudam de classe refazem a equipe (o tamanho muda com a classe);
 * com `regenerar`, todos refazem.
 */
export function numerarRanking(s: EstadoJogo, regenerar = false): void {
  const todos = [
    ...s.rivais.map((r) => ({ rank: r.rank, rival: r as Rival | null })),
    { rank: s.jogador.rank, rival: null },
  ].sort((a, b) => a.rank - b.rank)
  todos.forEach((t, i) => {
    const novo = i + 1
    if (!t.rival) {
      s.jogador.rank = novo
      return
    }
    const r = t.rival
    const mudouClasse = divisaoDoRank(Math.round(r.rank)).id !== divisaoDoRank(novo).id
    r.rank = novo
    if (regenerar || mudouClasse) refazerEquipe(r)
  })
  s.rivais.sort((a, b) => a.rank - b.rank)
}

/** Prêmio da partida oficial, o mesmo para o jogador e os rivais: a vitória paga pela força do adversário. */
export function premioPartida(venceu: boolean, rankAdversario: number): number {
  return venceu ? 400 + nivelParaRank(rankAdversario) * 30 : 150
}

/**
 * Quantas partidas oficiais cada rival guarda no save. São centenas de treinadores, e o save inteiro precisa caber no
 * navegador (cerca de 5 MB): o histórico completo vai para o banco do navegador (store/historico).
 */
const OFICIAIS_NO_SAVE = 5

const ehOficial = (x: PartidaRival) => !x.contexto || x.contexto === 'oficial'

/**
 * Acerta o histórico de um treinador de saves antigos: sem as batalhas contra selvagens (não ficam mais no histórico),
 * a EXP como [espécie, EXP] (saves de antes guardavam objetos) e as batalhas numeradas.
 */
export function compactarHistorico(r: Rival): void {
  let n = r.batalhas ?? 0
  const antigas = (r.partidas ?? []) as (Omit<PartidaRival, 'contexto'> & { contexto?: string; adversario?: unknown })[]
  r.partidas = antigas
    .filter((x) => x.contexto !== 'selvagem')
    .map((antiga) => {
      const x = { ...antiga }
      delete x.adversario
      const xp = x.xp as unknown as ({ dex: number; xp: number } | [number, number])[] | undefined
      return {
        ...x,
        contexto: x.contexto as PartidaRival['contexto'],
        n: x.n ?? ++n,
        xp: xp?.map((g) => (Array.isArray(g) ? g : ([g.dex, g.xp] as [number, number]))),
      }
    })
  r.batalhas = Math.max(n, ...r.partidas.map((x) => x.n!))
}

/** Registra a partida na ficha do rival: as recentes, as vitórias e derrotas e o melhor rank. */
export function registrarPartidaRival(r: Rival, p: PartidaRival): void {
  r.batalhas = (r.batalhas ?? 0) + 1
  const nova = { ...p, n: r.batalhas }
  // No save ficam as últimas oficiais e as de ginásio e Elite 4 da semana (eles aceitam um desafio por dia:
  // desafiadoNoDia). As anteriores já foram para o banco do navegador.
  const todas = [...(r.partidas ?? []), nova]
  const oficiais = todas.filter(ehOficial).slice(-OFICIAIS_NO_SAVE)
  r.partidas = todas.filter((x) => oficiais.includes(x) || (!ehOficial(x) && x.semana === p.semana))
  // Vitórias, derrotas e melhor rank contam só as partidas oficiais.
  if (p.contexto && p.contexto !== 'oficial') return
  if (p.venceu) r.vitorias = (r.vitorias ?? 0) + 1
  else r.derrotas = (r.derrotas ?? 0) + 1
  r.melhorRank = Math.min(r.melhorRank ?? p.rankAntes, p.rank)
}

/** Nocautes de cada lado ao longo da batalha, com o momento (0 a 1) em que aconteceram. */
function nocautes(linhas: LinhaBatalha[]): PartidaRodada['kos'] {
  const kos: PartidaRodada['kos'] = []
  const total = Math.max(1, linhas.length - 1)
  linhas.forEach((l, k) => {
    if (k === 0) return
    const antes = linhas[k - 1]
    for (const lado of ['a', 'b'] as const) {
      l[lado].hp.forEach((hp, i) => {
        if (hp === 0 && antes[lado].hp[i] > 0) kos.push({ t: k / total, lado, i })
      })
    }
  })
  return kos
}

/** Forma os pares da classe: ordena por rank e junta cada treinador com um dos dois seguintes. */
function formarPares(rivais: Rival[]): [Rival, Rival][] {
  const livres = [...rivais].sort((a, b) => a.rank - b.rank)
  const pares: [Rival, Rival][] = []
  while (livres.length >= 2) {
    const a = livres.shift()!
    const j = livres.length > 1 && sorteio() < 0.35 ? 1 : 0
    pares.push([a, livres.splice(j, 1)[0]])
  }
  return pares
}

/** Os 8 melhores do ranking (Classe Mestre): entre eles a partida é a final do mundial, 6x6. */
export const RANK_FINAL_MUNDIAL = 8

/** Formato da rodada: 1x1, 2x2 ou 3x3, sorteado uma vez por semana e o mesmo em todas as partidas dela. */
export function formatoDaRodada(s: EstadoJogo): number {
  // Saves de antes do formato por rodada: vale o da partida da semana já marcada (se não for o 6x6 dos 8 melhores).
  const marcado = s.formatoSemana && s.formatoSemana <= 3 ? s.formatoSemana : null
  if (s.formatoRodada?.semana !== s.semana) s.formatoRodada = { semana: s.semana, n: marcado ?? 1 + Math.floor(sorteio() * 3) }
  return s.formatoRodada.n
}

/** Pokémon por lado numa partida oficial: 6x6 entre dois dos 8 melhores; senão o formato da rodada. */
export function formatoPartida(rankA: number, rankB: number, rodada: number): number {
  return rankA <= RANK_FINAL_MUNDIAL && rankB <= RANK_FINAL_MUNDIAL ? 6 : rodada
}

/** Formato da partida oficial do jogador nesta semana (saves antigos: 3x3, ou 6x6 entre os 8 melhores). */
export function formatoDaSemana(s: EstadoJogo, rankRival: number): number {
  return s.formatoSemana ?? (s.jogador.rank <= RANK_FINAL_MUNDIAL && rankRival <= RANK_FINAL_MUNDIAL ? 6 : 3)
}

/**
 * Joga a partida entre dois rivais e passa os pontos (o ranking só é reordenado no fim da rodada). Os Pokémon dos dois
 * ganham a EXP dos nocautes que fizeram (vai para o histórico da partida).
 */
export function jogarPartida(a: Rival, b: Rival, n: number): { partida: PartidaRodada; sim: ResultadoSimulacao; ladoA: LadoBatalha; ladoB: LadoBatalha; xpA: NonNullable<PartidaRival['xp']>; xpB: NonNullable<PartidaRival['xp']> } {
  // Cada um escolhe a ordem contra quem o outro costuma abrir (o mais forte dele).
  const lutamA = ordemContra(a.equipe, ordemContra(b.equipe)[0]).slice(0, n)
  const lutamB = ordemContra(b.equipe, ordemContra(a.equipe)[0]).slice(0, n)
  const ladoBatalha = (r: Rival, lutam: typeof lutamA): LadoBatalha => ({ nome: r.nome, avatar: r.avatar, rank: r.rank, postura: posturaDoTreinador(r.id), equipe: lutam.map(pokemonDoResumo) })
  const [ladoA, ladoB] = [ladoBatalha(a, lutamA), ladoBatalha(b, lutamB)]
  const sim = simularBatalha(ladoA, ladoB, { xpPorNocaute: (d) => d.nivel * XP_OFICIAL })
  const lado = (r: Rival, lutam: typeof lutamA) => ({ id: r.id, nome: r.nome, avatar: r.avatar, rank: r.rank, equipe: lutam.map((p) => p.dex) })
  const partida = { a: lado(a, lutamA), b: lado(b, lutamB), kos: nocautes(sim.linhas), vencedor: sim.vencedor, rankDepois: { a: a.rank, b: b.rank } }
  const [venc, perd] = sim.vencedor === 'a' ? [a, b] : [b, a]
  aplicarPontos(venc, perd)
  venc.dinheiro += premioPartida(true, perd.rank)
  perd.dinheiro += premioPartida(false, venc.rank)
  return { partida, sim, ladoA, ladoB, xpA: darXpAoRival(a, lutamA, xpDosEventos(sim.eventosA)), xpB: darXpAoRival(b, lutamB, sim.xpB) }
}

/**
 * Joga a rodada da semana entre os rivais (menos os que estão fora, como o adversário do jogador) e reordena o ranking
 * pelos pontos de uma vez, já com os da partida do jogador. Na semana do Torneio dos Mestres Oito não há rodada: só as
 * partidas dele, e o ranking muda quando ele termina.
 * Retorna as partidas mais próximas do rank do jogador, para mostrar na tela de partida.
 */
export function jogarRodada(s: EstadoJogo, fora: string[] = []): PartidaRodada[] {
  if (s.mundial?.semana === s.semana) {
    s.rodadaSemana = s.semana
    if (s.mundial.campeao) ordenarPorPontos(s)
    return []
  }
  if (s.rodadaSemana === s.semana) {
    ordenarPorPontos(s)
    return []
  }
  s.rodadaSemana = s.semana
  const rankJogador = s.jogador.rank
  const participantes = s.rivais.filter((r) => !fora.includes(r.id))
  const porClasse = new Map<string, Rival[]>()
  for (const r of participantes) {
    const id = divisaoDoRank(r.rank).id
    porClasse.set(id, [...(porClasse.get(id) ?? []), r])
  }
  const rodada = formatoDaRodada(s)
  const jogos = [...porClasse.values()].flatMap((rivais) => formarPares(rivais).map(([a, b]) => ({ a, b, ...jogarPartida(a, b, formatoPartida(a.rank, b.rank, rodada)) })))
  ordenarPorPontos(s)
  for (const j of jogos) {
    j.partida.rankDepois = { a: j.a.rank, b: j.b.rank }
    const venceuA = j.partida.vencedor === 'a'
    registrarPartidaRival(j.a, { data: s.data, semana: s.semana, adversarioId: j.b.id, venceu: venceuA, rankAntes: j.partida.a.rank, rank: j.a.rank, xp: j.xpA })
    registrarPartidaRival(j.b, { data: s.data, semana: s.semana, adversarioId: j.a.id, venceu: !venceuA, rankAntes: j.partida.b.rank, rank: j.b.rank, xp: j.xpB })
  }

  const partidas = jogos.map((j) => j.partida)
  const distancia = (p: PartidaRodada) => Math.min(Math.abs(p.a.rank - rankJogador), Math.abs(p.b.rank - rankJogador))
  return partidas.sort((x, y) => distancia(x) - distancia(y)).slice(0, PARTIDAS_EXIBIDAS).sort((x, y) => Math.min(x.a.rank, x.b.rank) - Math.min(y.a.rank, y.b.rank))
}
