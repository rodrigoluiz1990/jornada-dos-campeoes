import { useMemo } from 'react'
import { avatarJogador, AVATAR_PADRAO } from '../data/avatares'
import { adversarioDaSemana, titulares } from '../game/acoes'
import type { Batalha, EstadoJogo } from '../game/modelo'
import { criarPokemon, deResumo } from '../game/pokemon'
import { formatoDaSemana } from '../game/rodada'
import { useJogo } from '../store/jogo'

/** Pokémon para as prévias: o primeiro titular, ou um de amostra. */
export function usePokemonDeAmostra() {
  const jogo = useJogo((j) => j.jogo)
  return useMemo(() => {
    const p = jogo ? titulares(jogo)[0] : undefined
    if (p) return p
    const x = criarPokemon(3, 62)
    x.xp = Math.round(x.xp + 120)
    x.item = 'restos'
    return x
  }, [jogo])
}

/**
 * Batalha de amostra para a prévia: a última jogada (no meio), a equipe atual contra o adversário da semana ou uma
 * partida fixa. Com `formato`, sempre nesse número de Pokémon por lado (completando com Pokémon de amostra).
 */
export function batalhaDeAmostra(s: EstadoJogo | null, formato?: number): { batalha: Batalha; passo: number } {
  // A última partida, se já foi no formato atual (até 3x3); senão uma amostra no formato da semana (3x3 sem jogo).
  const ultima = s?.ultimaBatalha
  if (!formato && ultima && Math.max(ultima.a.equipe.length, ultima.b.equipe.length) <= 3) return { batalha: ultima, passo: Math.floor(ultima.linhas.length / 2) }
  const rival = s ? (adversarioDaSemana(s) ?? s.rivais.find((r) => r.rank === s.jogador.rank - 1)) : undefined
  const n = formato ?? (s && rival ? formatoDaSemana(s, rival.rank) : 3)
  const completar = (equipe: ReturnType<typeof criarPokemon>[], reserva: number[]) =>
    [...equipe, ...reserva.filter((dex) => !equipe.some((p) => p.dex === dex)).map((dex) => criarPokemon(dex, 40))].slice(0, n)
  const equipeA = completar(s ? titulares(s) : [], [25, 6, 9, 3, 143, 131])
  const equipeB = completar(rival ? rival.equipe.map(deResumo) : [], [94, 149, 130, 65, 68, 248])
  const lado = (equipe: typeof equipeA, ativo = 0) => ({ ativo, hp: equipe.map((p) => p.stats.hp) })
  // O placar só mostra o adversário que já entrou: uma linha para cada um entrar e a última com o primeiro em campo,
  // para a prévia mostrar a equipe toda.
  const linhas = [...equipeB.map((_, i) => ({ texto: '', a: lado(equipeA), b: lado(equipeB, i) })), { texto: '', a: lado(equipeA), b: lado(equipeB) }]
  return {
    passo: linhas.length - 1,
    batalha: {
      id: 'amostra', contexto: 'oficial', titulo: '', data: s?.data ?? '', vencedor: 'a', resumo: [],
      a: { nome: s?.jogador.nome ?? 'Você', avatar: s?.jogador.avatar ?? AVATAR_PADRAO, rank: s?.jogador.rank, equipe: equipeA },
      b: rival
        ? { nome: rival.nome, avatar: rival.avatar, detalhe: rival.titulo, rank: rival.rank, equipe: equipeB }
        : { nome: 'Rival', avatar: avatarJogador('red'), detalhe: 'Treinador', equipe: equipeB },
      linhas,
    },
  }
}

export const FUNDOS_PARTIDA: { cor: string; rotulo: string }[] = [
  { cor: '', rotulo: 'Do anime' },
  { cor: '#3b3550', rotulo: 'Roxo' },
  { cor: '#0f1f4d', rotulo: 'Azul' },
  { cor: '#123524', rotulo: 'Verde' },
  { cor: '#3b0a1e', rotulo: 'Vinho' },
  { cor: '#0b0b0f', rotulo: 'Preto' },
]
