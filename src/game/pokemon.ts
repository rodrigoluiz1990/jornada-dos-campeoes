import { generoAleatorio } from '../data/generos'
import { EVOLUCOES } from '../data/evolucoes'
import { especie } from '../data/especies'
import type { StatsBase } from '../data/especies'
import { aprendizado, espacosDeGolpe, golpe, golpesAteNivel, PODER_VARIAVEL, type Golpe } from '../data/golpes'
import { efeitoDoGolpe } from '../data/efeitos'
import type { Tipo } from '../data/tipos'
import type { Pokemon, PokemonResumo, Stats } from './modelo'
import { novoId } from './util'

// Não há nível máximo: as fórmulas de stats dos jogos são lineares no nível e continuam valendo acima do 100.
const statNoNivel = (base: number, nivel: number) => Math.floor((2 * base * nivel) / 100) + 5
const hpNoNivel = (base: number, nivel: number) => Math.floor((2 * base * nivel) / 100) + nivel + 10

/** Fórmula dos jogos (sem IVs, EVs e natureza por enquanto). */
export function calcularStats(dex: number, nivel: number): Stats {
  return calcularStatsBase(especie(dex).base, nivel)
}

/** Stats no nível a partir de stats base (usado também pelas formas Mega na batalha). */
export function calcularStatsBase(b: StatsBase, nivel: number): Stats {
  return {
    hp: hpNoNivel(b.hp, nivel),
    atk: statNoNivel(b.atk, nivel),
    def: statNoNivel(b.def, nivel),
    atkEsp: statNoNivel(b.atkEsp, nivel),
    defEsp: statNoNivel(b.defEsp, nivel),
    vel: statNoNivel(b.vel, nivel),
  }
}

export function criarPokemon(dex: number, nivel: number): Pokemon {
  const s = especie(dex)
  const stats = calcularStats(dex, nivel)
  const p: Pokemon = { uid: novoId('pkm'), dex, nome: s.nome, tipos: [...s.tipos], nivel, xp: 0, hpAtual: stats.hp, stats, item: null, golpes: [], tms: [] }
  preencherGolpes(p)
  p.genero = generoAleatorio(dex)
  return p
}

/** Primeiro estágio da cadeia evolutiva (o que nasce do ovo). */
export function raizEvolutiva(dex: number): number {
  for (let atual = dex; ; ) {
    const anterior = EVOLUCOES.find(([, para]) => para === atual)
    if (!anterior) return atual
    atual = anterior[0]
  }
}

/** Espécie em que evolui por nível, se já chegou ao nível de evoluir (a primeira, quando há mais de uma). */
export function evolucaoPorNivel(p: Pokemon): number | null {
  const e = EVOLUCOES.find(([de, , c]) => de === p.dex && typeof c === 'number' && p.nivel >= c)
  return e ? e[1] : null
}

/** Troca a espécie pela evolução: nome, tipos e stats novos, mantendo nível, golpes e a fração de HP. */
export function evoluir(p: Pokemon, dex: number): void {
  const e = especie(dex)
  const fracao = p.stats.hp ? p.hpAtual / p.stats.hp : 1
  p.dex = dex
  p.nome = e.nome
  p.tipos = [...e.tipos]
  p.stats = calcularStats(dex, p.nivel)
  p.hpAtual = p.hpAtual > 0 ? Math.max(1, Math.round(p.stats.hp * fracao)) : 0
}

export function deResumo(r: PokemonResumo): Pokemon {
  return criarPokemon(r.dex, r.nivel)
}

export function xpParaProximoNivel(nivel: number): number {
  return 10 + nivel * 6 + Math.floor((nivel * nivel) / 8)
}

/** Soma XP e sobe de nível quantas vezes for preciso. Retorna quantos níveis subiu. */
export function ganharXp(p: Pokemon, xp: number): number {
  let subiu = 0
  p.xp += xp
  while (p.xp >= xpParaProximoNivel(p.nivel)) {
    p.xp -= xpParaProximoNivel(p.nivel)
    subirNivel(p)
    subiu += 1
  }
  return subiu
}

/** Sobe um nível; os golpes aprendidos nesse nível entram nos espaços livres. */
export function subirNivel(p: Pokemon): void {
  const hpAntes = p.stats.hp
  p.nivel += 1
  p.stats = calcularStats(p.dex, p.nivel)
  p.hpAtual = Math.min(p.stats.hp, p.hpAtual + (p.stats.hp - hpAntes))
  const espacos = espacosDeGolpe(p.nivel)
  for (const x of aprendizado(p.dex).nivel) {
    if (x.nivel === p.nivel && !p.golpes.includes(x.golpe) && p.golpes.length < espacos) p.golpes.push(x.golpe)
  }
  preencherGolpes(p)
}

export function recuperarHp(p: Pokemon, fracao: number): void {
  p.hpAtual = Math.min(p.stats.hp, p.hpAtual + Math.ceil(p.stats.hp * fracao))
}

export function percentualHp(p: Pokemon): number {
  return Math.round((p.hpAtual / p.stats.hp) * 100)
}

// ---------- Golpes ----------

/** Golpes que o Pokémon pode colocar nos espaços: os aprendidos por nível até agora e os de TM. */
export function golpesAprendidos(p: Pokemon): string[] {
  return [...new Set([...golpesAteNivel(p.dex, p.nivel), ...p.tms])]
}

/** Golpes equipados, usados na batalha. */
export function golpesDoPokemon(p: Pokemon): Golpe[] {
  return p.golpes.map(golpe)
}

/** Valor de um golpe para o Pokémon: poder × precisão, com bônus de mesmo tipo. Golpes de status valem pouco. */
function valorGolpe(g: Golpe, tipos: Tipo[]): number {
  if (g.categoria === 'status') return 1
  const precisao = (g.precisao || 100) / 100
  return (g.poder || PODER_VARIAVEL) * precisao * (tipos.includes(g.tipo) ? 1.5 : 1)
}

/** Quanto o golpe de status ajuda na batalha (0 = sem efeito); usado para escolher um para o Pokémon levar. */
function utilidadeDoStatus(g: Golpe, p: Pokemon): number {
  const e = efeitoDoGolpe(g.id)
  if (!e) return 0
  let v = e.cura ? 0.6 : 0
  if (e.condicao) v += { dormindo: 0.7, congelado: 0.7, intoxicado: 0.55, paralisado: 0.5, queimado: 0.5, envenenado: 0.35 }[e.condicao.qual]
  for (const x of e.stats) {
    const doStat = x.stat === 'atk' ? p.stats.atk >= p.stats.atkEsp : x.stat === 'atkEsp' ? p.stats.atkEsp > p.stats.atk : true
    v += (x.proprio ? 0.22 : -0.14) * x.estagios * (doStat ? 1 : 0.2)
  }
  return (v * (g.precisao || 100)) / 100
}

/** Golpes de status que ele leva: um a partir de 3 espaços, dois a partir de 6. */
const vagasDeStatus = (espacos: number) => Math.min(2, Math.floor(espacos / 3))

/** Ocupa os espaços livres com os melhores golpes aprendidos, variando os tipos, e guarda lugar para os de status. */
export function preencherGolpes(p: Pokemon): void {
  const espacos = espacosDeGolpe(p.nivel)
  const candidatos = golpesAprendidos(p).filter((id) => !p.golpes.includes(id)).map(golpe)
  const statusLevados = p.golpes.filter((id) => golpe(id).categoria === 'status').length
  const status = candidatos
    .map((g) => ({ g, v: g.categoria === 'status' ? utilidadeDoStatus(g, p) : 0 }))
    .filter((x) => x.v >= 0.3)
    .sort((a, b) => b.v - a.v)
    .slice(0, Math.max(0, vagasDeStatus(espacos) - statusLevados))
    .map((x) => x.g)
  const ataques = candidatos.filter((g) => g.categoria !== 'status')
  const resto = candidatos.filter((g) => g.categoria === 'status' && !status.includes(g))
  const encher = (lista: Golpe[], ate: number) => {
    while (p.golpes.length < ate && lista.length > 0) {
      const tiposUsados = p.golpes.map((id) => golpe(id).tipo)
      const valor = (g: Golpe) => valorGolpe(g, p.tipos) * (tiposUsados.includes(g.tipo) && g.categoria !== 'status' ? 0.6 : 1)
      const i = lista.reduce((melhor, g, j) => (valor(g) > valor(lista[melhor]) ? j : melhor), 0)
      p.golpes.push(lista[i].id)
      lista.splice(i, 1)
    }
  }
  encher(ataques, espacos - status.length)
  p.golpes.push(...status.slice(0, espacos - p.golpes.length).map((g) => g.id))
  encher(ataques, espacos)
  encher(resto, espacos)
}
