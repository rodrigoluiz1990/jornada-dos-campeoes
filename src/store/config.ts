import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

export type Tema = 'escuro' | 'claro' | 'personalizado'

/** Se a cor hex é clara (pede texto escuro por cima). */
export function ehClara(hex: string): boolean {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.55
}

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
  /** Cor do fundo do jogo no tema personalizado (hex). */
  corTema: string
  definirCorTema: (cor: string) => void
  /** Índice em VELOCIDADES_PARTIDA. */
  velocidadePartida: number
  definirVelocidadePartida: (v: number) => void
  estiloPartida: EstiloPartida
  definirEstiloPartida: (e: EstiloPartida) => void
  /** Cor de fundo do placar da partida (hex); vazio segue o tema. */
  fundoPartida: string
  definirFundoPartida: (cor: string) => void
}

/** Preferências do jogador; ficam fora do save para valer em qualquer jogo. */
export const useConfig = create<StoreConfig>()(
  persist(
    (set) => ({
      tema: 'escuro',
      definirTema: (tema) => set({ tema }),
      corTema: '#3b3550',
      definirCorTema: (corTema) => set({ corTema, tema: 'personalizado' }),
      velocidadePartida: 1,
      definirVelocidadePartida: (velocidadePartida) => set({ velocidadePartida }),
      estiloPartida: 'johto',
      definirEstiloPartida: (estiloPartida) => set({ estiloPartida }),
      fundoPartida: '',
      definirFundoPartida: (fundoPartida) => set({ fundoPartida }),
    }),
    { name: 'jornada-dos-campeoes:config', storage: createJSONStorage(() => localStorage) },
  ),
)
