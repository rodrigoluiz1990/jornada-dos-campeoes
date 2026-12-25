import type { EstiloIcone } from './itens'

export const TIPOS = [
  'Normal', 'Fogo', 'Água', 'Planta', 'Elétrico', 'Gelo', 'Lutador', 'Veneno', 'Terra',
  'Voador', 'Psíquico', 'Inseto', 'Pedra', 'Fantasma', 'Dragão', 'Sombrio', 'Aço', 'Fada',
] as const

export type Tipo = (typeof TIPOS)[number]

/** Nome do tipo em inglês (arquivos de ícone e sprites de TM). */
export const TIPO_EN: Record<Tipo, string> = {
  Normal: 'normal', Fogo: 'fire', Água: 'water', Planta: 'grass', Elétrico: 'electric', Gelo: 'ice', Lutador: 'fighting', Veneno: 'poison',
  Terra: 'ground', Voador: 'flying', Psíquico: 'psychic', Inseto: 'bug', Pedra: 'rock', Fantasma: 'ghost', Dragão: 'dragon', Sombrio: 'dark',
  Aço: 'steel', Fada: 'fairy',
}

/** Ícone do tipo no estilo de tela: Pixel no formato do Black/White, 2D do Sword/Shield, 3D com os mesmos símbolos em relevo, Hisui num selo de laca (símbolos do Legends: Arceus) e Realista numa esfera de vidro com a matéria do tipo por dentro. */
export function tipoIconeUrl(tipo: Tipo, estilo: EstiloIcone): string {
  return `${import.meta.env.BASE_URL}tipos/${estilo}/${TIPO_EN[tipo]}.webp`
}

/** Cor da etiqueta de cada tipo, tirada dos ícones do mesmo estilo. */
export const TIPO_COR_ESTILO: Record<EstiloIcone, Record<Tipo, string>> = {
  pixel: {
    Normal: '#ada594', Lutador: '#a55239', Voador: '#9cadf7', Veneno: '#b55aa5', Terra: '#d6b55a', Pedra: '#bda55a',
    Inseto: '#adbd21', Fantasma: '#6363b5', Aço: '#adadc6', Fogo: '#f75231', Água: '#399cff', Planta: '#7bce52',
    Elétrico: '#ffc631', Psíquico: '#ff73a5', Gelo: '#5acee7', Dragão: '#7b63e7', Sombrio: '#735a4a', Fada: '#e899e8',
  },
  '2d': {
    Normal: '#9099a1', Lutador: '#ce4069', Voador: '#8fa8dd', Veneno: '#ab6ac8', Terra: '#d97746', Pedra: '#c7b78b',
    Inseto: '#90c12c', Fantasma: '#5269ac', Aço: '#5a8ea1', Fogo: '#ff9c54', Água: '#4d90d5', Planta: '#63bb5b',
    Elétrico: '#f3d23b', Psíquico: '#f97176', Gelo: '#74cec0', Dragão: '#0a6dc4', Sombrio: '#5a5366', Fada: '#ec8fe6',
  },
  '3d': {
    Normal: '#9099a1', Lutador: '#ce4069', Voador: '#8fa8dd', Veneno: '#ab6ac8', Terra: '#d97746', Pedra: '#c7b78b',
    Inseto: '#90c12c', Fantasma: '#5269ac', Aço: '#5a8ea1', Fogo: '#ff9c54', Água: '#4d90d5', Planta: '#63bb5b',
    Elétrico: '#f3d23b', Psíquico: '#f97176', Gelo: '#74cec0', Dragão: '#0a6dc4', Sombrio: '#5a5366', Fada: '#ec8fe6',
  },
  hisui: {
    Normal: '#828282', Lutador: '#e59121', Voador: '#74abd1', Veneno: '#9454cc', Terra: '#a5733c', Pedra: '#aaa581',
    Inseto: '#a0a028', Fantasma: '#6f4570', Aço: '#6badc9', Fogo: '#e5613e', Água: '#309ae2', Planta: '#439937',
    Elétrico: '#e0bd28', Psíquico: '#ea6c8d', Gelo: '#47c9c9', Dragão: '#576fbd', Sombrio: '#4f4747', Fada: '#e28de2',
  },
  realista: {
    Normal: '#9fa19f', Lutador: '#ff8000', Voador: '#81b9ef', Veneno: '#9141cb', Terra: '#915121', Pedra: '#afa981',
    Inseto: '#91a119', Fantasma: '#704170', Aço: '#60a1b8', Fogo: '#e62829', Água: '#2980ef', Planta: '#3fa129',
    Elétrico: '#fac000', Psíquico: '#ef4179', Gelo: '#3fd8ff', Dragão: '#5060e1', Sombrio: '#50413f', Fada: '#ef70ef',
  },
}

/** Cor do tipo fora das etiquetas (fundos, gráficos), igual em todos os estilos. */
export const TIPO_COR: Record<Tipo, string> = {
  Normal: '#828282', Fogo: '#e4613e', Água: '#3a9de2', Planta: '#439837', Elétrico: '#dfbc28',
  Gelo: '#47c8c8', Lutador: '#e49021', Veneno: '#9354cb', Terra: '#a4733c', Voador: '#74aad0',
  Psíquico: '#e96c8c', Inseto: '#9f9f28', Pedra: '#a9a481', Fantasma: '#6f4570', Dragão: '#576fbc',
  Sombrio: '#4f4747', Aço: '#77b2cb', Fada: '#e18ce1',
}

// Multiplicadores diferentes de 1: atacante -> defensor -> multiplicador
const TABELA: Partial<Record<Tipo, Partial<Record<Tipo, number>>>> = {
  Normal: { Pedra: 0.5, Aço: 0.5, Fantasma: 0 },
  Fogo: { Fogo: 0.5, Água: 0.5, Pedra: 0.5, Dragão: 0.5, Planta: 2, Gelo: 2, Inseto: 2, Aço: 2 },
  Água: { Água: 0.5, Planta: 0.5, Dragão: 0.5, Fogo: 2, Terra: 2, Pedra: 2 },
  Planta: { Fogo: 0.5, Planta: 0.5, Veneno: 0.5, Voador: 0.5, Inseto: 0.5, Dragão: 0.5, Aço: 0.5, Água: 2, Terra: 2, Pedra: 2 },
  Elétrico: { Elétrico: 0.5, Planta: 0.5, Dragão: 0.5, Terra: 0, Água: 2, Voador: 2 },
  Gelo: { Fogo: 0.5, Água: 0.5, Gelo: 0.5, Aço: 0.5, Planta: 2, Terra: 2, Voador: 2, Dragão: 2 },
  Lutador: { Veneno: 0.5, Voador: 0.5, Psíquico: 0.5, Inseto: 0.5, Fada: 0.5, Fantasma: 0, Normal: 2, Gelo: 2, Pedra: 2, Sombrio: 2, Aço: 2 },
  Veneno: { Veneno: 0.5, Terra: 0.5, Pedra: 0.5, Fantasma: 0.5, Aço: 0, Planta: 2, Fada: 2 },
  Terra: { Planta: 0.5, Inseto: 0.5, Voador: 0, Fogo: 2, Elétrico: 2, Veneno: 2, Pedra: 2, Aço: 2 },
  Voador: { Elétrico: 0.5, Pedra: 0.5, Aço: 0.5, Planta: 2, Lutador: 2, Inseto: 2 },
  Psíquico: { Psíquico: 0.5, Aço: 0.5, Sombrio: 0, Lutador: 2, Veneno: 2 },
  Inseto: { Fogo: 0.5, Lutador: 0.5, Veneno: 0.5, Voador: 0.5, Fantasma: 0.5, Aço: 0.5, Fada: 0.5, Planta: 2, Psíquico: 2, Sombrio: 2 },
  Pedra: { Lutador: 0.5, Terra: 0.5, Aço: 0.5, Fogo: 2, Gelo: 2, Voador: 2, Inseto: 2 },
  Fantasma: { Sombrio: 0.5, Normal: 0, Psíquico: 2, Fantasma: 2 },
  Dragão: { Aço: 0.5, Fada: 0, Dragão: 2 },
  Sombrio: { Lutador: 0.5, Sombrio: 0.5, Fada: 0.5, Psíquico: 2, Fantasma: 2 },
  Aço: { Fogo: 0.5, Água: 0.5, Elétrico: 0.5, Aço: 0.5, Gelo: 2, Pedra: 2, Fada: 2 },
  Fada: { Fogo: 0.5, Veneno: 0.5, Aço: 0.5, Lutador: 2, Dragão: 2, Sombrio: 2 },
}

export function efetividade(ataque: Tipo, defensor: Tipo[]): number {
  return defensor.reduce((mult, d) => mult * (TABELA[ataque]?.[d] ?? 1), 1)
}
