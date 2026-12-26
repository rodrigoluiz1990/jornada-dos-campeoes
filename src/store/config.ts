import { useMemo } from 'react'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { HUD_REALISTA, hudPorId, hudRealista, type Hud } from '../data/huds'
import type { EstiloIcone } from '../data/itens'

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
  /** Nos nocautes da sua partida: parar para você decidir (quem entra, postura, item) ou seguir sozinha. */
  decisoesPartida: DecisoesPartida
  definirDecisoesPartida: (d: DecisoesPartida) => void
  /** No Realista, insígnias, mega pedras e tipos abertos em destaque viram modelos 3D que giram. */
  giro360: boolean
  definirGiro360: (g: boolean) => void
  /** No Realista, os Pokémon da Equipe titular e da pré-partida se mexem. */
  animados: boolean
  definirAnimados: (a: boolean) => void
  estiloPartida: EstiloPartida
  definirEstiloPartida: (e: EstiloPartida) => void
  /** Cor de fundo do placar da partida (hex); vazio segue o tema. */
  fundoPartida: string
  definirFundoPartida: (cor: string) => void
  /** Estilo dos ícones de itens (Loja, Mochila, item segurado etc.). */
  iconesItens: EstiloIcone
  definirIconesItens: (e: EstiloIcone) => void
  /** Estilo do cartão dos Pokémon nas equipes (pré-partida, partida, Home e expedição). */
  cartaoPokemon: EstiloCartao
  definirCartaoPokemon: (e: EstiloCartao) => void
  /** HUD em uso (data/huds): um dos prontos ou um do jogador. */
  hud: string
  /** HUDs criados pelo jogador. */
  hudsProprios: Hud[]
  /** Troca o HUD (os ícones dos itens passam a ser os dele). */
  definirHud: (id: string) => void
  /** Cria ou atualiza um HUD do jogador e o deixa em uso. */
  salvarHud: (h: Hud) => void
  removerHud: (id: string) => void
}

export type DecisoesPartida = 'parar' | 'continuar'

export const DECISOES_PARTIDA: { id: DecisoesPartida; nome: string }[] = [
  { id: 'parar', nome: 'Parar' },
  { id: 'continuar', nome: 'Sempre continuar' },
]

/** Cartão do Pokémon: completo (tipos, barras de HP e EXP lado a lado) ou compacto (anel de EXP na foto e a barra de HP). */
export type EstiloCartao = 'completo' | 'compacto'

export const ESTILOS_CARTAO: { id: EstiloCartao; nome: string; descricao: string }[] = [
  { id: 'completo', nome: 'Completo', descricao: 'Tipos, HP e EXP em barras, item ao lado' },
  { id: 'compacto', nome: 'Compacto', descricao: 'EXP no anel da foto, item no canto e a barra de HP' },
]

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
      decisoesPartida: 'parar',
      definirDecisoesPartida: (decisoesPartida) => set({ decisoesPartida }),
      giro360: true,
      definirGiro360: (giro360) => set({ giro360 }),
      animados: true,
      definirAnimados: (animados) => set({ animados }),
      estiloPartida: 'johto',
      definirEstiloPartida: (estiloPartida) => set({ estiloPartida }),
      fundoPartida: '',
      definirFundoPartida: (fundoPartida) => set({ fundoPartida }),
      iconesItens: 'realista',
      definirIconesItens: (iconesItens) => set({ iconesItens }),
      cartaoPokemon: 'completo',
      definirCartaoPokemon: (cartaoPokemon) => set({ cartaoPokemon }),
      hud: HUD_REALISTA,
      hudsProprios: [],
      definirHud: (hud) => set((c) => ({ hud, iconesItens: hudPorId(hud, c.hudsProprios).icones })),
      salvarHud: (h) =>
        set((c) => ({
          hudsProprios: c.hudsProprios.some((x) => x.id === h.id) ? c.hudsProprios.map((x) => (x.id === h.id ? h : x)) : [...c.hudsProprios, h],
          hud: h.id,
          iconesItens: h.icones,
        })),
      removerHud: (id) =>
        set((c) => ({ hudsProprios: c.hudsProprios.filter((x) => x.id !== id), ...(c.hud === id ? { hud: HUD_REALISTA, iconesItens: hudPorId(HUD_REALISTA, []).icones } : {}) })),
    }),
    {
      name: 'jornada-dos-campeoes:config',
      storage: createJSONStorage(() => localStorage),
      // 1: o estilo de ícones "realista" (Legends: Arceus) virou "hisui", e o "rustico" virou "realista".
      version: 1,
      migrate: (salvo, versao) => {
        const c = salvo as { iconesItens?: string }
        if (versao < 1 && c?.iconesItens) c.iconesItens = { realista: 'hisui', rustico: 'realista' }[c.iconesItens] ?? c.iconesItens
        return c as StoreConfig
      },
    },
  ),
)

/** O HUD em uso, com o Realista já no Fundo do jogo escolhido. */
export function useHud(): Hud {
  const id = useConfig((c) => c.hud)
  const proprios = useConfig((c) => c.hudsProprios)
  const tema = useConfig((c) => c.tema)
  const cor = useConfig((c) => c.corTema)
  return useMemo(() => {
    const h = hudPorId(id, proprios)
    return h.id === HUD_REALISTA ? hudRealista(tema, cor, ehClara(cor)) : h
  }, [id, proprios, tema, cor])
}
