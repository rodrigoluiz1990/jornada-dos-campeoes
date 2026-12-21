import { especie, type StatsBase } from './especies'
import { MEGAS_DADOS } from './megas-dados'
import type { Tipo } from './tipos'

/** Forma Mega de uma espécie: o id da forma no PokéAPI (para a imagem), o nome, os tipos e os stats base. */
export interface FormaMega {
  id: number
  nome: string
  tipos: Tipo[]
  base: StatsBase
}

/** Forma Mega da espécie (forma 'X'/'Y' para quem tem duas, vazia para as outras), ou null se não existir. */
export function formaMega(dex: number, forma: string): FormaMega | null {
  const m = MEGAS_DADOS.find(([d, f]) => d === dex && f === forma)
  if (!m) return null
  const [, , id, tipos, hp, atk, def, atkEsp, defEsp, vel] = m
  return {
    id,
    nome: `Mega ${especie(dex).nome}${forma ? ` ${forma}` : ''}`,
    tipos: tipos.split('/') as Tipo[],
    base: { hp, atk, def, atkEsp, defEsp, vel },
  }
}
