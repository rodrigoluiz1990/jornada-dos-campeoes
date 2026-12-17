const BASE = 'https://play.pokemonshowdown.com/sprites/trainers/'

export function avatarUrl(id: string): string {
  return `${BASE}${id}.png`
}

export const AVATARES_JOGADOR = [
  'ash', 'red', 'leaf-gen3', 'ethan', 'lyra', 'brendan', 'may', 'lucas', 'dawn', 'hilbert',
  'hilda', 'calem', 'serena', 'leon', 'cynthia', 'steven', 'lance', 'diantha', 'iris-gen5bw2', 'alain',
].map(avatarUrl)

/** Sprites genéricos para treinadores gerados e desafiantes. */
export const AVATARES_GENERICOS = [
  'youngster', 'lass', 'hiker', 'camper', 'picnicker', 'acetrainer', 'acetrainerf', 'bugcatcher',
  'fisherman', 'blackbelt', 'battlegirl', 'beauty', 'psychic', 'gentleman', 'schoolkid',
].map(avatarUrl)

export const AVATAR_PADRAO = avatarUrl('ash')
