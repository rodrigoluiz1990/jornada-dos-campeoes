import { EVOLUCOES_DADOS } from './evolucoes-dados'
import { EVOLUCOES_SO_DA_FORMA, FORMAS_EVOLUCOES } from './formas-dados'

/**
 * Todas as evoluções, no formato de EVOLUCOES_DADOS: as da Pokédex e as das formas regionais. As que só a forma
 * regional faz (Meowth de Galar → Perrserker) saem da espécie base.
 */
export const EVOLUCOES: [number, number, number | string][] = [
  ...EVOLUCOES_DADOS.filter(([de, para]) => !EVOLUCOES_SO_DA_FORMA.some(([a, b]) => a === de && b === para)),
  ...FORMAS_EVOLUCOES,
]
