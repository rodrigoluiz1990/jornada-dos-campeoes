import { useEffect, useRef } from 'react'

/** As setas ← e → do teclado chamam `mudar(-1)` e `mudar(1)` enquanto o componente estiver na tela. */
export function useSetasTeclado(mudar: (delta: number) => void) {
  const ref = useRef(mudar)
  useEffect(() => {
    ref.current = mudar
  })
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => {
      if (e.key === 'ArrowLeft') ref.current(-1)
      if (e.key === 'ArrowRight') ref.current(1)
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [])
}
