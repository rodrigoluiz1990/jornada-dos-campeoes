import type { Batalha, LinhaBatalha } from '../../game/modelo'

export type Lado = 'a' | 'b'

export type EstadoMoldura = 'vazio' | 'oculto' | 'normal' | 'ativo' | 'ko'

/** O que um placar precisa saber da batalha no passo atual. */
export interface Cena {
  batalha: Batalha
  linha: LinhaBatalha
  fim: boolean
  estado: (lado: Lado, i: number) => EstadoMoldura
  vivos: (lado: Lado) => number
  /** Linha da narração mostrada agora (a forma Mega aparece a partir da linha em que o Pokémon megaevoluiu). */
  passo: number
  /** Pontos do lado: quantos Pokémon do adversário ele já nocauteou. */
  pontos: (lado: Lado) => number
  /** Posições de Pokémon por lado: o tamanho da maior equipe da partida (1, 2, 3 ou 6). */
  posicoes: number[]
}

export const LADOS: Lado[] = ['a', 'b']

/** As seis vagas de um lado do placar. */
export const VAGAS = [0, 1, 2, 3, 4, 5]

/** Nos placares em anel ou coluna, as equipes menores que 6 ficam nas vagas do meio: o índice do Pokémon em cada vaga. */
export const noMeio = (c: Cena, vaga: number) => vaga - Math.floor((6 - c.posicoes.length) / 2)
