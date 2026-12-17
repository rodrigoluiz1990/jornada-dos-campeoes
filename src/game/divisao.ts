import { PERSONAGENS } from '../data/personagens'
import { PERSONAGENS_ANIME } from '../data/personagens-anime'

export type DivisaoId = 'normal' | 'grande' | 'ultra' | 'mestre'

export interface Divisao {
  id: DivisaoId
  nome: string
  rankMin: number
  rankMax: number
  /** Faixa de nível dos Pokémon dos treinadores dessa divisão. */
  nivel: [number, number]
  tamanhoEquipe: [number, number]
  classe: string
}

/**
 * O ranking é contínuo: cada posição, de #1 até o último, tem exatamente um treinador
 * (todos os personagens mais o jogador). Por isso o fundo do ranking depende de quantos personagens existem.
 */
export const RANK_PISO = PERSONAGENS.length + PERSONAGENS_ANIME.length + 1

/** Fim da Classe Grande: ~64% dos treinadores abaixo da Ultra ficam na Grande, arredondado para dezena. */
const FIM_GRANDE = Math.round((99 + (RANK_PISO - 99) * 0.64) / 10) * 10

export const DIVISOES: Divisao[] = [
  { id: 'mestre', nome: 'Classe Mestre', rankMin: 1, rankMax: 8, nivel: [75, 95], tamanhoEquipe: [6, 6], classe: 'bg-rose-500/20 text-rose-300 border-rose-500/40' },
  { id: 'ultra', nome: 'Classe Ultra', rankMin: 9, rankMax: 99, nivel: [50, 75], tamanhoEquipe: [5, 6], classe: 'bg-purple-500/20 text-purple-300 border-purple-500/40' },
  { id: 'grande', nome: 'Classe Grande', rankMin: 100, rankMax: FIM_GRANDE, nivel: [18, 48], tamanhoEquipe: [3, 4], classe: 'bg-sky-500/20 text-sky-300 border-sky-500/40' },
  { id: 'normal', nome: 'Classe Normal', rankMin: FIM_GRANDE + 1, rankMax: RANK_PISO, nivel: [3, 16], tamanhoEquipe: [1, 3], classe: 'bg-amber-500/20 text-amber-300 border-amber-500/40' },
]

export function divisaoDoRank(rank: number): Divisao {
  return DIVISOES.find((d) => rank >= d.rankMin && rank <= d.rankMax) ?? DIVISOES[DIVISOES.length - 1]
}

/** Nível típico dos Pokémon de um treinador nesse rank (interpolado dentro da divisão). */
export function nivelParaRank(rank: number): number {
  const d = divisaoDoRank(rank)
  const max = Math.min(rank, d.rankMax)
  const t = d.rankMax === d.rankMin ? 1 : 1 - (max - d.rankMin) / (d.rankMax - d.rankMin)
  return Math.round(d.nivel[0] + t * (d.nivel[1] - d.nivel[0]))
}

/** Rank para comprar a Licença de Líder: chegar à Classe Grande. */
export const RANK_LICENCA = FIM_GRANDE
/** O jogador começa no fundo do ranking. */
export const RANK_INICIAL = RANK_PISO
