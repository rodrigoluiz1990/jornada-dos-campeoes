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

/** Ícone do tipo no estilo dos jogos atuais (SVG em public/tipos, de github.com/partywhale/pokemon-type-icons, licença MIT). */
export function tipoIconeUrl(tipo: Tipo): string {
  return `${import.meta.env.BASE_URL}tipos/${TIPO_EN[tipo]}.svg`
}

/** Cores dos ícones de tipo. */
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
