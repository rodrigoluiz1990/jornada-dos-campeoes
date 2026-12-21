import { ADORNOS_GO, ADORNOS_UNITE } from './adornos-dados'

/**
 * Adorno: só muda o visual do Pokémon (sem efeito na batalha). Cada um é de uma espécie: as fantasias do Pokémon GO e
 * as Holowear do Pokémon UNITE. Comprado uma vez na Loja, fica guardado e pode ser posto ou tirado na ficha.
 */
export interface Adorno {
  id: string
  dex: number
  nome: string
  origem: 'go' | 'unite'
  preco: number
  /** Código da fantasia (GO) ou arquivo da imagem (UNITE). */
  ref: string
}

export const PRECO_ADORNO = { go: 3000, unite: 6000 } as const

const GO_BASE = 'https://raw.githubusercontent.com/PokeMiners/pogo_assets/master/Images/Pokemon%20-%20256x256/Addressable%20Assets/'

export const ADORNOS: Adorno[] = [
  ...ADORNOS_GO.map(([dex, ref, nome]): Adorno => ({ id: `go-${dex}-${ref}`, dex, nome, origem: 'go', preco: PRECO_ADORNO.go, ref })),
  ...ADORNOS_UNITE.map(([dex, ref, nome]): Adorno => ({ id: `unite-${ref}`, dex, nome, origem: 'unite', preco: PRECO_ADORNO.unite, ref })),
]

const POR_ID = new Map(ADORNOS.map((a) => [a.id, a]))

export function adornoInfo(id: string): Adorno | undefined {
  return POR_ID.get(id)
}

export function adornosDaEspecie(dex: number): Adorno[] {
  return ADORNOS.filter((a) => a.dex === dex)
}

/** Imagem do Pokémon com o adorno. As fantasias do GO têm versão shiny; as Holowear do UNITE, não. */
export function imagemAdorno(a: Adorno, shiny = false): string {
  if (a.origem === 'go') return `${GO_BASE}pm${a.dex}.c${a.ref}${shiny ? '.s' : ''}.icon.png`
  return `${import.meta.env?.BASE_URL ?? '/'}adornos/unite/${a.ref}.webp`
}
