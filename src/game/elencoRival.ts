import { elencoInicial, equipeDoElenco, evoluidoNoNivel, forcaNoElenco, nivelMinimoDe } from '../data/treinadores'
import { efetividade } from '../data/tipos'
import { especie } from '../data/especies'
import type { EventoBatalha, PartidaRival, Pokemon, PokemonResumo, Rival } from './modelo'
import { deResumo, xpParaProximoNivel } from './pokemon'

// Cada treinador tem uma equipe só: os mais fortes do elenco dele. É a que o modal mostra e a que entra nas batalhas
// (a ordem de cada batalha ele escolhe conforme o adversário). Os Pokémon sobem de nível só pela EXP das batalhas e do
// Exp. Share, como os seus.

/** EXP por nocaute nas partidas oficiais (a mesma da sua partida oficial). */
export const XP_OFICIAL = 9

/** Elenco do treinador (em saves antigos, montado da equipe e das espécies na primeira vez). */
export function elencoDe(r: Rival): PokemonResumo[] {
  if (!r.elenco) r.elenco = elencoInicial(r.especies, r.equipe ?? [], r.rank, nivelMinimoDe(r.titulo))
  return r.elenco
}

/** O treinador escolhe a equipe de novo: os mais fortes do elenco (depois de subir de nível, capturar ou mudar de classe). */
export function refazerEquipe(r: Rival): void {
  r.equipe = equipeDoElenco(elencoDe(r), r.rank)
}

/** Pokémon de batalha a partir do resumo do treinador (com o item que ele segura). */
export function pokemonDoResumo(p: PokemonResumo): Pokemon {
  const x = deResumo(p)
  x.item = p.item ?? null
  return x
}

/**
 * Ordem que o treinador escolhe para enfrentar quem abre do outro lado: na frente, quem tem mais vantagem de tipo contra
 * ele (o golpe do tipo dele contra os tipos do outro, menos o contrário); depois os outros, do mais forte ao mais fraco.
 */
export function ordemContra(equipe: PokemonResumo[], primeiroAdversario?: { dex: number }): PokemonResumo[] {
  const fortes = [...equipe].sort((a, b) => forcaNoElenco(b) - forcaNoElenco(a))
  if (!primeiroAdversario || fortes.length < 2) return fortes
  const deles = especie(primeiroAdversario.dex).tipos
  const vantagem = (p: PokemonResumo) => {
    const meus = especie(p.dex).tipos
    return Math.max(...meus.map((t) => efetividade(t, deles))) - Math.max(...deles.map((t) => efetividade(t, meus)))
  }
  const abre = fortes.reduce((melhor, p) => (vantagem(p) > vantagem(melhor) ? p : melhor))
  return [abre, ...fortes.filter((p) => p !== abre)]
}

/** O treinador captura um Pokémon: entra no elenco com o nível em que foi pego. */
export function rivalCaptura(r: Rival, dex: number, nivel: number): void {
  elencoDe(r).push({ dex, nivel, xp: 0 })
  if (!r.especies.includes(dex)) r.especies = [...r.especies, dex]
}

/** Soma EXP a um Pokémon do treinador: sobe de nível pela mesma tabela dos seus e evolui pelo nível. */
export function ganharXpResumo(p: PokemonResumo, xp: number): void {
  p.xp = (p.xp ?? 0) + xp
  while (p.nivel < 100 && p.xp >= xpParaProximoNivel(p.nivel)) {
    p.xp -= xpParaProximoNivel(p.nivel)
    p.nivel += 1
  }
  p.dex = evoluidoNoNivel(p.dex, p.nivel)
}

/** EXP total de cada Pokémon numa simulação em que o treinador era o lado A. */
export const xpDosEventos = (eventos: EventoBatalha[][]) => eventos.map((l) => l.reduce((t, e) => t + ('xp' in e ? e.xp : 0), 0))

/**
 * EXP da batalha para os Pokémon que o treinador levou (`lutaram`, na ordem em que entraram; `xp` na mesma ordem): sobe no
 * elenco e a equipe é escolhida de novo. Devolve o que vai para o histórico.
 */
export function darXpAoRival(r: Rival, lutaram: PokemonResumo[], xp: number[]): NonNullable<PartidaRival['xp']> {
  const elenco = elencoDe(r)
  const usados = new Set<PokemonResumo>()
  const ganhos: NonNullable<PartidaRival['xp']> = []
  lutaram.forEach((p, i) => {
    const ganho = xp[i] ?? 0
    // O Pokémon no elenco: o próprio objeto (expedição) ou o de mesma espécie e nível (a equipe é uma cópia do elenco).
    const noElenco = elenco.includes(p) ? p : elenco.find((x) => !usados.has(x) && x.dex === p.dex && x.nivel === p.nivel)
    if (noElenco) usados.add(noElenco)
    if (ganho <= 0) return
    ganhos.push({ dex: p.dex, nivel: p.nivel, xp: ganho })
    if (noElenco) ganharXpResumo(noElenco, ganho)
  })
  if (ganhos.length) refazerEquipe(r)
  return ganhos
}
