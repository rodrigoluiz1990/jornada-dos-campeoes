import { useConfig, type EstiloCartao } from '../store/config'
import { useTelaPequena } from './telaPequena'

/** O estilo das Configurações; no celular é sempre o compacto (no completo o nome não cabe). */
export function useEstiloCartao(): EstiloCartao {
  const escolhido = useConfig((c) => c.cartaoPokemon)
  return useTelaPequena() ? 'compacto' : escolhido
}

/**
 * Classe da lista de cartões: no estilo compacto, dois por linha onde couber (`onde`: a largura do lugar; na partida, a
 * coluna fica estreita nas telas largas); no completo, um embaixo do outro.
 */
export function useGradeCartoes(onde: 'largo' | 'prepartida' | 'partida' = 'largo'): string {
  const compacto = useEstiloCartao() === 'compacto'
  if (!compacto) return 'space-y-1.5'
  return { largo: 'grid grid-cols-1 sm:grid-cols-2 gap-1.5', prepartida: 'grid grid-cols-1 xl:grid-cols-2 gap-1.5', partida: 'grid grid-cols-1 sm:grid-cols-2 2xl:grid-cols-1 gap-1.5' }[onde]
}
