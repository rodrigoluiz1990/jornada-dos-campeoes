import { especie, totalBase } from '../data/especies'
import { golpe } from '../data/golpes'
import { ITENS, type ItemInfo } from '../data/itens'
import { efetividade, type Tipo } from '../data/tipos'
import type { Pokemon, PokemonResumo } from './modelo'
import { vigor } from './tatica'

/**
 * Sugestões da pré-partida: quais Pokémon do elenco escalar contra a equipe adversária e que item cada um deve segurar.
 * Olha só os tipos, o nível e os stats base (como a análise de tipos), sem simular a batalha.
 */

/** Multiplicador do melhor tipo de quem ataca contra os tipos de quem defende. */
const melhorContra = (ataque: Tipo[], defesa: Tipo[]) => Math.max(...ataque.map((t) => efetividade(t, defesa)))
/** Em "vantagens": 4x = +2, 2x = +1, normal = 0, ½ = −1, imune = −2. */
const escala = (m: number) => Math.log2(Math.max(m, 0.25))

export interface SugestaoPokemon {
  p: Pokemon
  nota: number
  /** Adversários em que o tipo dele é super efetivo. */
  forteContra: PokemonResumo[]
  /** Adversários com tipo super efetivo contra ele. */
  fracoContra: PokemonResumo[]
}

export function avaliarContra(p: Pokemon, adversarios: PokemonResumo[]): SugestaoPokemon {
  const forteContra: PokemonResumo[] = []
  const fracoContra: PokemonResumo[] = []
  let tipos = 0
  for (const a of adversarios) {
    const deles = especie(a.dex).tipos
    const ataque = escala(melhorContra(p.tipos, deles))
    const defesa = escala(melhorContra(deles, p.tipos))
    tipos += ataque - defesa
    if (ataque > 0) forteContra.push(a)
    if (defesa > 0) fracoContra.push(a)
  }
  const n = Math.max(1, adversarios.length)
  const nivelDeles = adversarios.reduce((t, a) => t + a.nivel, 0) / n
  // Os tipos pesam mais: 5 níveis de diferença ou 100 de stats base valem uma vantagem de tipo.
  // O cansaço também conta: um exausto rende como se tivesse uns níveis a menos.
  const nota = (vigor(p) - 1) * 10 + tipos / n + (p.nivel - nivelDeles) / 5 + (totalBase(especie(p.dex).base) - 500) / 100
  return { p, nota, forteContra, fracoContra }
}

/** Os N do elenco que mais rendem contra a equipe adversária (com HP e fora do treino), do melhor ao pior. */
export function sugerirEquipe(elenco: Pokemon[], adversarios: PokemonResumo[], n: number): SugestaoPokemon[] {
  return elenco
    .filter((p) => p.hpAtual > 0 && !p.treino)
    .map((p) => avaliarContra(p, adversarios))
    .sort((a, b) => b.nota - a.nota)
    .slice(0, n)
}

export interface SugestaoItem {
  item: ItemInfo
  motivo: string
}

const segurar = (efeito: string, tipoGolpe?: Tipo) =>
  ITENS.find((i) => i.efeito.tipo === 'segurar' && i.efeito.efeito === efeito && (tipoGolpe === undefined || i.efeito.tipoGolpe === tipoGolpe))

/**
 * Até dois itens para o Pokémon segurar nesta partida, do mais útil ao menos: a megapedra dele, a baga que segura o tipo
 * que mais ameaça, o item de dano do tipo de golpe que ele mais usa e, se ele for mais lento que a maioria, o Cachecol.
 */
export function sugerirItens(p: Pokemon, adversarios: PokemonResumo[]): SugestaoItem[] {
  const lista: SugestaoItem[] = []
  const mega = ITENS.find((i) => i.efeito.tipo === 'mega' && i.efeito.dex === p.dex)
  if (mega) lista.push({ item: mega, motivo: 'Megaevolui na batalha' })

  // O tipo que é super efetivo contra ele em mais adversários.
  const ameacas = new Map<Tipo, string[]>()
  for (const a of adversarios) {
    const e = especie(a.dex)
    for (const t of e.tipos) if (efetividade(t, p.tipos) > 1) ameacas.set(t, [...(ameacas.get(t) ?? []), e.nome])
  }
  const [tipoAmeaca, quem] = [...ameacas].sort((a, b) => b[1].length - a[1].length)[0] ?? []
  const baga = tipoAmeaca && segurar('bagaResistencia', tipoAmeaca)
  if (baga && quem) lista.push({ item: baga, motivo: `Segura o 1º golpe de ${tipoAmeaca} (${[...new Set(quem)].join(', ')})` })

  // Dano: pelo tipo de golpe equipado que ele mais tem (empate: pelo stat de ataque maior).
  const golpes = p.golpes.map(golpe)
  const fisicos = golpes.filter((g) => g.categoria === 'fisico').length
  const especiais = golpes.filter((g) => g.categoria === 'especial').length
  const fisico = fisicos !== especiais ? fisicos > especiais : p.stats.atk >= p.stats.atkEsp
  const dano = segurar(fisico ? 'faixaEscolhida' : 'oculosEscolhidos')
  if (dano) lista.push({ item: dano, motivo: `Mais dano nos golpes ${fisico ? 'físicos' : 'especiais'}` })

  const maisRapidos = adversarios.filter((a) => especie(a.dex).base.vel > especie(p.dex).base.vel).length
  const cachecol = segurar('cachecolEscolhido')
  if (cachecol && maisRapidos > adversarios.length / 2) lista.push({ item: cachecol, motivo: `Mais lento que ${maisRapidos} de ${adversarios.length}` })

  return lista.filter((x) => x.item.id !== p.item).slice(0, 2)
}
