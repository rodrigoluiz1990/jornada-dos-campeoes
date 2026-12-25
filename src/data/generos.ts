import { sorteio } from '../game/util'
import { especie } from './especies'
import { FEMEAS_EM_OITAVOS } from './generos-dados'

/** Gênero de um Pokémon: macho, fêmea ou null (espécies sem gênero, como Magnemite e Ditto). */
export type Genero = 'M' | 'F' | null

export const DITTO = 132

/** Sorteia o gênero pela proporção da espécie (a maioria é metade machos e metade fêmeas; a forma regional é como a base). */
export function generoAleatorio(dex: number, sorteado = sorteio()): Genero {
  const oitavos = FEMEAS_EM_OITAVOS[especie(dex).nacional] ?? 4
  if (oitavos < 0) return null
  return sorteado < oitavos / 8 ? 'F' : 'M'
}

/** Gênero do Pokémon; os de saves antigos (sem o campo) ganham um gênero fixo, tirado do próprio uid. */
export function generoDe(p: { dex: number; uid: string; genero?: Genero }): Genero {
  if (p.genero !== undefined) return p.genero
  let h = 2166136261
  for (const c of p.uid) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  return generoAleatorio(p.dex, h / 4294967296)
}

export const SIMBOLO_GENERO: Record<'M' | 'F', { simbolo: string; classe: string }> = {
  M: { simbolo: '♂', classe: 'text-sky-400' },
  F: { simbolo: '♀', classe: 'text-pink-400' },
}
