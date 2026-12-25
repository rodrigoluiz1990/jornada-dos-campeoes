import { avancarSemana, jogarPartidaOficial, type Resultado } from './acoes'
import { jogarConfrontoDoMundial } from './mundial'
import type { Batalha, EstadoJogo } from './modelo'

/** Ações que jogam a rodada do ranking ou a semana dos outros treinadores: rodam no Web Worker (game/trabalhador). */
export const ACOES_PESADAS = { avancarSemana, jogarPartidaOficial, jogarConfrontoDoMundial } satisfies Record<string, (s: EstadoJogo) => Batalha | Resultado>
export type AcaoPesada = keyof typeof ACOES_PESADAS

export interface Pedido {
  acao: AcaoPesada
  estado: EstadoJogo
}

export type Resposta = { ok: true; retorno: Batalha | Resultado; estado: EstadoJogo } | { ok: false; erro: string }
