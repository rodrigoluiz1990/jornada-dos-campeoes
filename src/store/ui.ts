import { create } from 'zustand'
import type { ItemId } from '../data/itens'
import type { Batalha } from '../game/modelo'

export type TelaInicio = 'menu' | 'novo-jogo'

export type TelaJogo =
  | 'painel' | 'elenco' | 'treinamento' | 'calendario' | 'ranking' | 'ginasio'
  | 'expedicoes' | 'loja' | 'mochila' | 'financas' | 'rotom' | 'configuracoes' | 'comoJogar'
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
  /** Defesa de ginásio na pré-partida (id da defesa agendada); null = pré-partida da partida oficial. */
  preDefesa: string | null
  prepararDefesa: (id: string) => void
  /** Amistoso na pré-partida: o treinador e quantos Pokémon por lado; null = outra partida. */
  preAmistoso: { rival: string; formato: number } | null
  prepararAmistoso: (rival: string, formato: number) => void
  aviso: Aviso | null
  /** Ficha de treinador aberta: 'jogador', o id de um rival ou null. */
  ficha: string | null
  /** Item sendo usado: a barra de carregamento aparece enquanto ele não é aplicado. */
  usandoItem: { item: ItemId; texto: string } | null
  definirUsandoItem: (u: { item: ItemId; texto: string } | null) => void
  abrirFicha: (id: string) => void
  fecharFicha: () => void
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
  preDefesa: null,
  prepararDefesa: (preDefesa) => set({ tela: 'partida', batalha: null, preDefesa, preAmistoso: null }),
  preAmistoso: null,
  prepararAmistoso: (rival, formato) => set({ tela: 'partida', batalha: null, preDefesa: null, preAmistoso: { rival, formato }, ficha: null }),
  aviso: null,
  ficha: null,
  usandoItem: null,
  definirUsandoItem: (usandoItem) => set({ usandoItem }),
  abrirFicha: (ficha) => set({ ficha }),
  fecharFicha: () => set({ ficha: null }),
  entrarNoJogo: () => set({ emJogo: true, tela: 'painel', batalha: null, ficha: null }),
  sairDoJogo: () => set({ emJogo: false, telaInicio: 'menu', ficha: null }),
  irInicio: (telaInicio) => set({ telaInicio }),
  ir: (tela) => set({ tela, batalha: null, preDefesa: null, preAmistoso: null }),
  assistir: (batalha) => set({ tela: 'partida', batalha, preDefesa: null, preAmistoso: null }),
  avisar: (texto, tipo = 'ok') => {
    const id = Date.now()
    set({ aviso: { id, texto, tipo } })
    setTimeout(() => set((s) => (s.aviso?.id === id ? { aviso: null } : s)), 3500)
  },
}))
