import { createContext, useContext } from 'react'
import type { EstadoJogo } from '../game/modelo'
import { useEstado } from '../store/jogo'

/** Estado mostrado pelas telas da ficha (Insígnias, Hall da Fama, Carreira, Conquistas): o seu ou o de um rival. */
const EstadoFicha = createContext<EstadoJogo | null>(null)

export const EstadoFichaProvider = EstadoFicha.Provider

/** O estado da ficha aberta: o de um rival (estadoDoRival) dentro da ficha dele; senão, o do jogo. */
export function useEstadoFicha(): EstadoJogo {
  const ficha = useContext(EstadoFicha)
  const s = useEstado()
  return ficha ?? s
}
