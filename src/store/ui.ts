import { create } from 'zustand'
import type { Batalha } from '../game/modelo'

export type TelaInicio = 'menu' | 'novo-jogo'

export type TelaJogo =
  | 'painel' | 'elenco' | 'treinamento' | 'estrategia' | 'calendario' | 'ranking' | 'ginasio'
  | 'expedicoes' | 'insignias' | 'loja' | 'mochila' | 'financas' | 'rotom' | 'trofeus' | 'halldafama' | 'carreira' | 'configuracoes'
  | 'partida'

interface Aviso {
  id: number
  texto: string
  tipo: 'ok' | 'erro'
}

interface StoreUi {
  emJogo: boolean
  telaInicio: TelaInicio
  tela: TelaJogo
  /** Batalha sendo assistida na tela de Partida (null = pré-partida da semana). */
  batalha: Batalha | null
  aviso: Aviso | null
  entrarNoJogo: () => void
  sairDoJogo: () => void
  irInicio: (t: TelaInicio) => void
  ir: (t: TelaJogo) => void
  assistir: (b: Batalha) => void
  avisar: (texto: string, tipo?: 'ok' | 'erro') => void
}

export const useUi = create<StoreUi>()((set) => ({
  emJogo: false,
  telaInicio: 'menu',
  tela: 'painel',
  batalha: null,
  aviso: null,
  entrarNoJogo: () => set({ emJogo: true, tela: 'painel', batalha: null }),
  sairDoJogo: () => set({ emJogo: false, telaInicio: 'menu' }),
  irInicio: (telaInicio) => set({ telaInicio }),
  ir: (tela) => set({ tela, batalha: null }),
  assistir: (batalha) => set({ tela: 'partida', batalha }),
  avisar: (texto, tipo = 'ok') => {
    const id = Date.now()
    set({ aviso: { id, texto, tipo } })
    setTimeout(() => set((s) => (s.aviso?.id === id ? { aviso: null } : s)), 3500)
  },
}))
