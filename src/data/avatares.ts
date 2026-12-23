import { CORPOS } from './corpos'
import { MASTERS_JOGADOR } from './masters'

const BASE = 'https://play.pokemonshowdown.com/sprites/trainers/'

export function avatarUrl(id: string): string {
  return `${BASE}${id}.png`
}

/** Ícone do Pokémon Masters EX (public/masters); o corpo inteiro tem o mesmo nome com `-corpo`. */
export function mastersIcone(slug: string): string {
  // Fora do Vite (testes no Node) não há import.meta.env.
  return `${import.meta.env?.BASE_URL ?? '/'}masters/${slug}-icone.webp`
}

/**
 * Corpo inteiro do treinador: o do Pokémon Masters, quando o avatar é um ícone dele; senão a arte do anime
 * (public/corpo/<id>.webp, CORPOS), pelo id do treinador; senão null (usa o próprio avatar).
 */
export function corpoInteiro(avatar: string, id?: string): string | null {
  if (/\/masters\/[a-z0-9-]+-icone\.webp$/.test(avatar)) return avatar.replace(/-icone\.webp$/, '-corpo.webp')
  return id && CORPOS.has(id) ? `${import.meta.env?.BASE_URL ?? '/'}corpo/${id}.webp` : null
}

/** Sprite em pixel (Showdown): desenhado sem suavizar ao ampliar. */
export function ehPixelArt(avatar: string): boolean {
  return avatar.startsWith(BASE)
}

/** Avatar do jogador: o ícone do Masters quando existe; senão o sprite do Showdown. */
export function avatarJogador(id: string): string {
  return MASTERS_JOGADOR[id] ? mastersIcone(MASTERS_JOGADOR[id]) : avatarUrl(id)
}

export const AVATARES_JOGADOR = [
  'ash', 'red', 'leaf-gen3', 'ethan', 'lyra', 'brendan', 'may', 'lucas', 'dawn', 'hilbert',
  'hilda', 'calem', 'serena', 'leon', 'cynthia', 'steven', 'lance', 'diantha', 'iris-gen5bw2', 'alain',
].map(avatarJogador)

/** Sprites genéricos para treinadores gerados e desafiantes. */
export const AVATARES_GENERICOS = [
  'youngster', 'lass', 'hiker', 'camper', 'picnicker', 'acetrainer', 'acetrainerf', 'bugcatcher',
  'fisherman', 'blackbelt', 'battlegirl', 'beauty', 'psychic', 'gentleman', 'schoolkid',
].map(avatarUrl)

export const AVATAR_PADRAO = avatarJogador('ash')
