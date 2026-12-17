import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export type Tema = 'escuro' | 'claro'

/** Estilo do destaque da partida, inspirado no placar de cada liga do anime. */
export type EstiloPartida = 'indigo' | 'laranja' | 'johto' | 'hoenn' | 'sinnoh' | 'unova' | 'kalos' | 'alola'

/** Intervalo entre as linhas da narração da partida. */
export const VELOCIDADES_PARTIDA = [
  { rotulo: 'Lenta', ms: 900 },
  { rotulo: 'Normal', ms: 450 },
  { rotulo: 'Rápida', ms: 180 },
]

interface StoreConfig {
  tema: Tema
  definirTema: (tema: Tema) => void
  /** Índice em VELOCIDADES_PARTIDA. */
  velocidadePartida: number
  definirVelocidadePartida: (v: number) => void
  estiloPartida: EstiloPartida
  definirEstiloPartida: (e: EstiloPartida) => void
}

/** Preferências do jogador; ficam fora do save para valer em qualquer jogo. */
export const useConfig = create<StoreConfig>()(
  persist(
    (set) => ({
      tema: 'escuro',
      definirTema: (tema) => set({ tema }),
      velocidadePartida: 1,
      definirVelocidadePartida: (velocidadePartida) => set({ velocidadePartida }),
      estiloPartida: 'johto',
      definirEstiloPartida: (estiloPartida) => set({ estiloPartida }),
    }),
    { name: 'jornada-dos-campeoes:config', storage: createJSONStorage(() => localStorage) },
  ),
)
