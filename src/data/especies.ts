import { FORMAS_DADOS } from './formas-dados'
import { DEX_HISUI } from './hisui'
import { POKEDEX, type LinhaPokedex } from './pokedex'
import { SPRITES_GO } from './spritesGo.gerado'
import type { Tipo } from './tipos'

export interface StatsBase {
  hp: number
  atk: number
  def: number
  atkEsp: number
  defEsp: number
  vel: number
}

export interface Especie {
  dex: number
  nome: string
  tipos: Tipo[]
  /** Stats base oficiais dos jogos. */
  base: StatsBase
  /** Força para montar equipes geradas: 1 = básico, 2 = intermediário, 3 = forte. */
  tier: 1 | 2 | 3
  /** Lendários e míticos não aparecem em equipes sorteadas. */
  lendario: boolean
  /** Número na Pokédex Nacional: nas formas regionais, o da espécie base (o `dex` delas é o id da forma no PokéAPI). */
  nacional: number
  /** Região da forma regional (Rattata de Alola: 'Alola'); vazio nas formas normais. */
  regional?: string
}

const especieDaLinha = ([dex, nome, tipos, hp, atk, def, atkEsp, defEsp, vel, tier, lendario]: LinhaPokedex, nacional: number, regional?: string): Especie => ({
  dex,
  nome,
  tipos: tipos.split('/') as Tipo[],
  base: { hp, atk, def, atkEsp, defEsp, vel },
  tier,
  lendario: lendario === 1,
  nacional,
  regional,
})

/** As espécies da Pokédex e as formas regionais (de Alola, Galar, Hisui e Paldea), que contam como espécies próprias. */
export const ESPECIES: Especie[] = [
  ...POKEDEX.map((l) => especieDaLinha(l, l[0])),
  ...FORMAS_DADOS.map(([l, nacional, regiao]) => especieDaLinha(l, nacional, regiao)),
]

/** Maior stat base de cada atributo entre todas as espécies (ex.: HP 255 do Blissey, Velocidade 200 do Regieleki). */
export const BASE_MAXIMA: StatsBase = {
  hp: Math.max(...ESPECIES.map((e) => e.base.hp)),
  atk: Math.max(...ESPECIES.map((e) => e.base.atk)),
  def: Math.max(...ESPECIES.map((e) => e.base.def)),
  atkEsp: Math.max(...ESPECIES.map((e) => e.base.atkEsp)),
  defEsp: Math.max(...ESPECIES.map((e) => e.base.defEsp)),
  vel: Math.max(...ESPECIES.map((e) => e.base.vel)),
}

export const totalBase = (b: StatsBase) => b.hp + b.atk + b.def + b.atkEsp + b.defEsp + b.vel

/** Maior soma de stats base (720, do Arceus). */
export const TOTAL_BASE_MAXIMO = Math.max(...ESPECIES.map((e) => totalBase(e.base)))

/** Espécies que podem aparecer em equipes sorteadas e capturas. */
export const ESPECIES_COMUNS = ESPECIES.filter((e) => !e.lendario)

/** Faixa da Pokédex Nacional de cada região (a de Hisui é a lista da Pokédex do Legends: Arceus). */
const DEX_DA_REGIAO: Record<string, [number, number][]> = {
  Kanto: [[1, 151]],
  Johto: [[152, 251]],
  Hoenn: [[252, 386]],
  Sinnoh: [[387, 493]],
  Hisui: DEX_HISUI.map((d): [number, number] => [d, d]),
  Unova: [[494, 649]],
  Kalos: [[650, 721]],
  Alola: [[722, 809]],
  Galar: [[810, 898]],
  Paldea: [[906, 1025]],
}

/** Espécies nativas da região que aparecem na natureza (sem lendários), com as formas regionais dela. */
export function especiesDaRegiao(regiao: string): Especie[] {
  const faixas = DEX_DA_REGIAO[regiao] ?? []
  return ESPECIES_COMUNS.filter((e) => (e.regional ? e.regional === regiao : faixas.some(([a, b]) => e.dex >= a && e.dex <= b)))
}

/** A forma regional da espécie nessa região, se houver (Typhlosion em Hisui: o de Hisui); senão, a própria espécie. */
export function formaNaRegiao(dex: number, regiao: string): number {
  return ESPECIES.find((e) => e.regional === regiao && e.nacional === dex)?.dex ?? dex
}

const POR_DEX = new Map(ESPECIES.map((s) => [s.dex, s]))
const POR_NOME = new Map(ESPECIES.map((s) => [s.nome.toLowerCase(), s]))

export function especie(dex: number): Especie {
  const s = POR_DEX.get(dex)
  if (!s) throw new Error(`Espécie desconhecida: #${dex}`)
  return s
}

export function dexPorNome(nome: string): number {
  const s = POR_NOME.get(nome.toLowerCase())
  if (!s) throw new Error(`Espécie desconhecida: ${nome}`)
  return s.dex
}

export const INICIAIS_DEX = [25, 1, 4, 7, 152, 155, 158, 252, 255, 258, 387, 390, 393, 495, 498, 501, 650, 653, 656, 722, 725, 728, 810, 813, 816, 906, 909, 912]

const SPRITES = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon'

/** Chance de um Pokémon novo (o inicial ou um encontro de expedição) ser shiny. */
export const CHANCE_SHINY = 0.01

export function spriteUrl(dex: number, shiny = false): string {
  return `${SPRITES}/${shiny ? 'shiny/' : ''}${dex}.png`
}

/** Sprites do HUD em uso (data/huds): 3D do HOME, 3D do GO, Gen V (Black/White) ou Gen III (Emerald). */
let estiloSprite: 'home' | 'go' | 'g5' | 'g3' = 'home'
export function definirEstiloSprite(e: typeof estiloSprite): void {
  estiloSprite = e
}

/** Imagens do Pokémon GO (256×256), com a área que o desenho ocupa: cada espécie tem uma margem diferente. */
export const GO_BASE = 'https://raw.githubusercontent.com/PokeMiners/pogo_assets/master/Images/Pokemon%20-%20256x256/Addressable%20Assets/'
const GO = new Map(
  SPRITES_GO.split('\n').map((linha) => {
    const [id, x, y, lado, dex, forma, semShiny] = linha.split(',')
    return [+id, { x: +x / 256, y: +y / 256, lado: +lado / 256, arquivo: `pm${dex || id}${forma ? `.f${forma}` : ''}`, semShiny: semShiny === '-' }]
  }),
)

/** Imagem do GO e o CSS que aproxima o desenho (as margens somem); undefined fora do estilo GO ou se o GO não tem o Pokémon. */
export function spriteGo(dex: number, shiny = false): { url: string; transform: string } | undefined {
  const g = estiloSprite === 'go' ? GO.get(dex) : undefined
  if (!g || (shiny && g.semShiny)) return undefined
  const zoom = 1 / g.lado
  return {
    url: `${GO_BASE}${g.arquivo}${shiny ? '.s' : ''}.icon.png`,
    transform: `translate(${((0.5 - g.x) * zoom * 100).toFixed(1)}%, ${((0.5 - g.y) * zoom * 100).toFixed(1)}%) scale(${zoom.toFixed(3)})`,
  }
}

/**
 * Imagem principal do Pokémon, no estilo do HUD: na Gen III, o sprite do Emerald (até o #386; depois, o do Black/White);
 * na Gen V, o do Black/White (até o #649); no GO, a do Pokémon GO. O que não existe na geração (os de depois e as formas regionais) usa o HOME.
 */
export function spriteHdUrl(dex: number, shiny = false): string {
  const s = shiny ? 'shiny/' : ''
  const go = spriteGo(dex, shiny)
  if (go) return go.url
  if (estiloSprite === 'g3' && dex <= 386) return `${SPRITES}/versions/generation-iii/emerald/${s}${dex}.png`
  if ((estiloSprite === 'g3' || estiloSprite === 'g5') && dex <= 649) return `${SPRITES}/versions/generation-v/black-white/${s}${dex}.png`
  return `${SPRITES}/other/home/${s}${dex}.png`
}

/** Animação do Pokémon (as do Pokémon HOME, em public/animados): todas as espécies e formas regionais, sem as shiny. */
export function animadoUrl(dex: number): string {
  return `${import.meta.env?.BASE_URL ?? '/'}animados/${dex}.webp`
}

export function artworkUrl(dex: number, shiny = false): string {
  return `${SPRITES}/other/official-artwork/${shiny ? 'shiny/' : ''}${dex}.png`
}
