import { useSyncExternalStore } from 'react'

const consulta = window.matchMedia('(max-width: 639px)')

/** Se a janela tem largura de celular (acompanha a rotação e o redimensionamento). */
export function useTelaPequena(): boolean {
  return useSyncExternalStore(
    (aoMudar) => {
      consulta.addEventListener('change', aoMudar)
      return () => consulta.removeEventListener('change', aoMudar)
    },
    () => consulta.matches,
  )
}
