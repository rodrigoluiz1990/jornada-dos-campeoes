import { equipeGerada } from '../data/treinadores'
import { simularBatalha } from './batalha'
import { divisaoDoRank } from './divisao'
import type { EstadoJogo, LinhaBatalha, PartidaRodada, Rival } from './modelo'
import { deResumo } from './pokemon'
import { inteiro } from './util'

// Rodada semanal do ranking: os rivais de cada classe se enfrentam aos pares (ranks próximos)
// e o resultado move os dois no ranking. A partida do jogador acontece na mesma rodada.
// O ranking é contínuo: depois de cada rodada as posições são renumeradas de #1 até o último, sem buracos.

/** Quantas partidas da rodada aparecem na tela de partida (as mais próximas do rank do jogador). */
export const PARTIDAS_EXIBIDAS = 8

/**
 * Converte um deslocamento pensado em posições da escala antiga (que tinha vagas vazias nas classes Normal
 * e Grande) para treinadores ultrapassados. Na Ultra e na Mestre cada treinador já passa por poucos.
 */
export function escalarDeslocamento(rank: number, posicoes: number): number {
  const d = divisaoDoRank(rank)
  if (d.id === 'normal' || d.id === 'grande') return Math.max(1, Math.round(posicoes * 0.6))
  return Math.max(1, Math.round(posicoes / 10))
}

/** Posições que o vencedor sobe e o perdedor desce: zebras (vitória de quem estava atrás) movem mais. */
export function deslocamentoRank(rankVencedor: number, rankPerdedor: number): number {
  const diferenca = rankVencedor - rankPerdedor
  const base = diferenca > 0 ? Math.max(10, Math.round(diferenca * 0.5)) + 10 : inteiro(6, 12)
  return escalarDeslocamento(rankVencedor, base)
}

/** Destino de cada treinador que se moveu na rodada (id do rival ou 'jogador' → rank pretendido). */
export type Alvos = Map<string, number>

/**
 * Numera o ranking de #1 até o último, sem buracos nem repetição, mantendo a ordem dos ranks atuais
 * (que podem ser provisórios, com fração). Rivais que mudam de classe ganham a equipe da classe nova;
 * com `regenerar`, todos ganham.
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
    if (regenerar || mudouClasse) r.equipe = equipeGerada(novo, r.especies)
  })
  s.rivais.sort((a, b) => a.rank - b.rank)
}

/**
 * Leva cada treinador de `alvos` para o rank pretendido e renumera. Quem sobe fica à frente de quem já estava
 * naquela posição; quem desce fica atrás. Os demais descem ou sobem uma casa para abrir espaço.
 */
export function aplicarAlvos(s: EstadoJogo, alvos: Alvos): void {
  const chave = (rank: number, alvo: number | undefined) => (alvo === undefined ? rank : alvo + (alvo < rank ? -0.5 : 0.5))
  for (const r of s.rivais) r.rank = chave(r.rank, alvos.get(r.id))
  s.jogador.rank = chave(s.jogador.rank, alvos.get('jogador'))
  numerarRanking(s)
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
    const j = livres.length > 1 && Math.random() < 0.35 ? 1 : 0
    pares.push([a, livres.splice(j, 1)[0]])
  }
  return pares
}

/** Joga a partida entre dois rivais e registra para onde cada um vai (o ranking só muda no fim da rodada). */
function jogarPartida(a: Rival, b: Rival, alvos: Alvos): PartidaRodada {
  const sim = simularBatalha(
    { nome: a.nome, avatar: a.avatar, equipe: a.equipe.map(deResumo) },
    { nome: b.nome, avatar: b.avatar, equipe: b.equipe.map(deResumo) },
  )
  const lado = (r: Rival) => ({ id: r.id, nome: r.nome, avatar: r.avatar, rank: r.rank, equipe: r.equipe.map((p) => p.dex) })
  const [venc, perd] = sim.vencedor === 'a' ? [a, b] : [b, a]
  const d = deslocamentoRank(venc.rank, perd.rank)
  alvos.set(venc.id, venc.rank - d)
  alvos.set(perd.id, perd.rank + d)
  venc.pontos += 20
  perd.pontos = Math.max(0, perd.pontos - 10)
  return { a: lado(a), b: lado(b), kos: nocautes(sim.linhas), vencedor: sim.vencedor, rankDepois: { a: a.rank, b: b.rank } }
}

/**
 * Joga a rodada da semana entre os rivais (menos os que estão fora, como o adversário do jogador) e aplica
 * todos os movimentos de uma vez, junto com os de `alvos` (a partida do jogador).
 * Retorna as partidas mais próximas do rank do jogador, para mostrar na tela de partida.
 */
export function jogarRodada(s: EstadoJogo, fora: string[] = [], alvos: Alvos = new Map()): PartidaRodada[] {
  if (s.rodadaSemana === s.semana) {
    aplicarAlvos(s, alvos)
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
  const jogos = [...porClasse.values()].flatMap((rivais) => formarPares(rivais).map(([a, b]) => ({ a, b, partida: jogarPartida(a, b, alvos) })))
  aplicarAlvos(s, alvos)
  for (const j of jogos) j.partida.rankDepois = { a: j.a.rank, b: j.b.rank }
  // Quem jogou entra em campo na semana seguinte com outra formação do elenco.
  for (const j of jogos) for (const r of [j.a, j.b]) r.equipe = equipeGerada(r.rank, r.especies)

  const partidas = jogos.map((j) => j.partida)
  const distancia = (p: PartidaRodada) => Math.min(Math.abs(p.a.rank - rankJogador), Math.abs(p.b.rank - rankJogador))
  return partidas.sort((x, y) => distancia(x) - distancia(y)).slice(0, PARTIDAS_EXIBIDAS).sort((x, y) => Math.min(x.a.rank, x.b.rank) - Math.min(y.a.rank, y.b.rank))
}
