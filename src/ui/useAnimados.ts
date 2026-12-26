import { useConfig, useHud } from '../store/config'

/** Se os Pokémon se mexem: com os sprites do Realista, ligado nas Configurações e sem o sistema pedir menos movimento. */
export function useAnimados(): boolean {
  const ligado = useConfig((c) => c.animados)
  const { sprites } = useHud()
  return ligado && sprites === 'go' && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
}
