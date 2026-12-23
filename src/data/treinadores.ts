import { divisaoDoRank, nivelParaRank } from '../game/divisao'
import type { PokemonResumo, Rival } from '../game/modelo'
import { embaralhar, inteiro, limitar } from '../game/util'
import { AVATARES_GENERICOS, avatarUrl, mastersIcone } from './avatares'
import { dexPorNome, especie, formaNaRegiao, totalBase } from './especies'
import { EVOLUCOES } from './evolucoes'
import { PERSONAGENS, type Personagem } from './personagens'
import { ESPECIES_ANIME_CURADOS, PERSONAGENS_ANIME } from './personagens-anime'
import { LIGAS } from './ligas'
import { CIDADES } from './regioes'
import { MASTERS } from './masters'
import { ROSTOS, SEM_RETRATO } from './rostos'

export interface PersonagemAnime {
  id: string
  nome: string
  titulo: string
  regiao: string
  avatar: string
  /** Todos os Pokémon que o personagem mostrou no anime (dex), na versão final; o mais visto primeiro (o parceiro). */
  especies: number[]
  /** Aparece em mais de um episódio. */
  recorrente: boolean
}

/** Sprite genérico fixo por nome, para o personagem ter o mesmo rosto em todo jogo. */
function avatarFixo(nome: string): string {
  let h = 0
  for (const c of nome) h = (h * 31 + c.charCodeAt(0)) >>> 0
  return AVATARES_GENERICOS[h % AVATARES_GENERICOS.length]
}

/**
 * Personagens do anime que usam o sprite do Showdown no lugar do retrato (o recorte não mostrava o personagem ou ele
 * estava com um genérico).
 */
export const SPRITE_SHOWDOWN_ANIME: Record<string, string> = {
  t_an_mr_briney: 'mrbriney',
  t_an_xerosic: 'xerosic',
}

/**
 * Ícone do Pokémon Masters EX (public/masters), quando o personagem tem ícone e corpo inteiro lá; senão o sprite do
 * Showdown escolhido (SPRITE_SHOWDOWN_ANIME); a silhueta genérica para quem não tem imagem própria (SEM_RETRATO); senão
 * a foto recortada (public/treinadores); senão o sprite do Showdown ou um genérico.
 */
function avatarDe(id: string, nome: string, sprite: string | null = null): string {
  if (MASTERS[id]) return mastersIcone(MASTERS[id])
  if (SPRITE_SHOWDOWN_ANIME[id]) return avatarUrl(SPRITE_SHOWDOWN_ANIME[id])
  // Fora do Vite (testes no Node) não há import.meta.env.
  const base = `${import.meta.env?.BASE_URL ?? '/'}treinadores/`
  if (SEM_RETRATO.has(id)) return `${base}desconhecido.webp`
  if (ROSTOS.has(id)) return `${base}${id}.webp`
  return sprite ? avatarUrl(sprite) : avatarFixo(nome)
}

export const idAnime = (nome: string) => `t_an_${nome.normalize('NFD').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/_$/, '')}`

/** Espécie pelo nome, na forma da região do personagem quando ela tem uma (o Ninetales do Kukui é o de Alola). */
const especieDoPersonagem = (regiao: string) => (nome: string) => formaNaRegiao(dexPorNome(nome), regiao)

/** Por enquanto os treinadores não usam lendários nem míticos: eles saem do elenco dos personagens. */
const semLendarios = (dexes: number[]) => dexes.filter((d) => !especie(d).lendario)

/** Personagens do anime fora de personagens.ts: todos estão no ranking e também chegam como desafiantes do ginásio. */
export const ANIME: PersonagemAnime[] = PERSONAGENS_ANIME.map(([nome, titulo, regiao, especies, recorrente]) => {
  const id = idAnime(nome)
  return { id, nome, titulo, regiao, avatar: avatarDe(id, nome), especies: semLendarios(especies.split('/').map(especieDoPersonagem(regiao))), recorrente: recorrente === 1 }
})

/** Elenco de um personagem curado: a equipe escolhida em personagens.ts e depois o resto do que mostrou no anime. */
export function especiesCurado(p: Personagem): number[] {
  const anime = ESPECIES_ANIME_CURADOS[p.id]?.split('/') ?? []
  return semLendarios([...new Set([...p.equipe, ...anime].map(especieDoPersonagem(p.regiao)))])
}

/** Avatar atual de um rival (para atualizar saves antigos). */
export function avatarDoRival(id: string, nome: string): string {
  const curado = PERSONAGENS.find((p) => p.id === id)
  return avatarDe(id, nome, curado?.sprite ?? null)
}

/**
 * Equipe de um personagem para a batalha: o parceiro (o primeiro do elenco) e outros sorteados do próprio elenco,
 * até `tamanho`. Só espécies do personagem; nunca uma sorteada de fora.
 */
export function montarEquipe(especies: number[], tamanho: number): number[] {
  if (especies.length <= tamanho) return [...especies]
  return [especies[0], ...embaralhar(especies.slice(1)).slice(0, tamanho - 1)]
}

/** A forma que a espécie tem nesse nível, seguindo as evoluções por nível (Charmander no 36 já é Charizard). */
export function evoluidoNoNivel(dex: number, nivel: number): number {
  for (let atual = dex; ; ) {
    const prox = EVOLUCOES.find(([de, , c]) => de === atual && typeof c === 'number' && nivel >= c)
    if (!prox) return atual
    atual = prox[1]
  }
}

/** Nível mínimo dos Pokémon dos líderes de ginásio (nos ranks baixos eles ficariam fracos demais para líderes). */
export const NIVEL_MINIMO_LIDER = 30

/** Nível mínimo da equipe pelo título do treinador: líderes de ginásio têm um piso; os outros, não. */
export function nivelMinimoDe(titulo: string): number {
  return /^Líder/.test(titulo) ? NIVEL_MINIMO_LIDER : 0
}

/**
 * Pokémon em campo de um treinador nesse rank: o que cabe na classe, tirado do elenco dele, já evoluídos pelo nível
 * (as evoluções por pedra, troca ou amizade ficam como no elenco). `nivelMinimo`: piso de nível (líderes de ginásio).
 */
export function equipeGerada(rank: number, especies: number[], nivelMinimo = 0): PokemonResumo[] {
  const nivelBase = Math.max(nivelParaRank(rank), nivelMinimo)
  return montarEquipe(especies, divisaoDoRank(rank).tamanhoEquipe[1]).map((dex, i) => {
    // O primeiro Pokémon é o parceiro, um pouco mais forte.
    const nivel = limitar(nivelBase + (i === 0 ? 1 : inteiro(-3, 0)), 3, 100)
    return { dex: evoluidoNoNivel(dex, nivel), nivel }
  })
}

/** Nível que o elenco de um treinador busca nesse rank (os líderes de ginásio têm um piso). */
export function nivelAlvo(rank: number, nivelMinimo = 0): number {
  return Math.max(nivelParaRank(rank), nivelMinimo)
}

/** Força de um Pokémon do elenco para entrar na equipe: o nível e, no empate, a soma dos stats base. */
export function forcaNoElenco(p: PokemonResumo): number {
  const b = especie(p.dex).base
  return p.nivel * 1000 + b.hp + b.atk + b.def + b.atkEsp + b.defEsp + b.vel
}

/** Equipe que o treinador escolhe do elenco: os mais fortes, até o tamanho da classe. */
export function equipeDoElenco(elenco: PokemonResumo[], rank: number): PokemonResumo[] {
  return [...elenco].sort((a, b) => forcaNoElenco(b) - forcaNoElenco(a)).slice(0, divisaoDoRank(rank).tamanhoEquipe[1]).map((p) => ({ ...p }))
}

/**
 * Elenco de quem ainda não tem (saves antigos): quem está na equipe entra com o nível dela; as outras espécies, um
 * pouco abaixo do nível da classe (já evoluídas pelo nível).
 */
export function elencoInicial(especies: number[], equipe: PokemonResumo[], rank: number, nivelMinimo = 0): PokemonResumo[] {
  const alvo = nivelAlvo(rank, nivelMinimo)
  const elenco = equipe.map((p) => ({ ...p }))
  especies.forEach((dex, i) => {
    if (equipe.some((p) => evoluidoNoNivel(dex, p.nivel) === p.dex || p.dex === dex)) return
    const nivel = limitar(alvo - 4 - (i % 4), 3, 100)
    elenco.push({ dex: evoluidoNoNivel(dex, nivel), nivel })
  })
  return elenco
}

export function pontosParaRank(rank: number): number {
  return Math.max(10, Math.round(2600 - Math.log2(rank + 1) * 230))
}

/** Número de 0 a 1 sempre igual para o mesmo texto: o perfil de cada personagem não muda entre jogos. */
function sorteioFixo(texto: string, sal: number): number {
  let h = 2166136261 ^ sal
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  return (h >>> 0) / 4294967296
}

export type PerfilRival = Pick<Rival, 'idade' | 'cidadeNatal' | 'dinheiro' | 'insignias' | 'ligas'>

/** Faixas por classe: idade, insígnias e quantas ligas (títulos) cada um costuma ter. */
const FAIXAS: Record<string, { idade: [number, number]; insignias: [number, number] }> = {
  mestre: { idade: [18, 45], insignias: [24, 64] },
  ultra: { idade: [16, 50], insignias: [12, 40] },
  grande: { idade: [14, 35], insignias: [4, 16] },
  normal: { idade: [10, 30], insignias: [0, 6] },
}

/**
 * Perfil de um personagem para a ficha: idade, cidade natal (a do ginásio para os líderes oficiais; senão uma cidade
 * da região), insígnias e ligas pela classe (campeões e Elite 4 têm ao menos uma liga) e o dinheiro inicial pelo rank.
 */
export function perfilRival(r: Pick<Rival, 'id' | 'nome' | 'titulo' | 'regiao' | 'rank'>): PerfilRival {
  const sorteio = (sal: number) => sorteioFixo(r.id, sal)
  const entre = ([min, max]: [number, number], sal: number) => min + Math.floor(sorteio(sal) * (max - min + 1))
  const classe = divisaoDoRank(Math.round(r.rank)).id
  const faixa = FAIXAS[classe]
  const ginasio = LIGAS.flatMap((l) => l.ginasios).find((g) => g.lider === r.nome)
  const cidades = CIDADES.filter((c) => c.regiao === r.regiao)
  const cidadeNatal = ginasio?.cidade ?? (cidades.length ? cidades[Math.floor(sorteio(3) * cidades.length)].nome : r.regiao)
  const titulado = /Campe|Elite/.test(r.titulo)
  const ligas = classe === 'mestre' ? 1 + Math.floor(sorteio(4) * 3) : classe === 'ultra' ? (titulado ? 1 : sorteio(4) < 0.2 ? 1 : 0) : 0
  return {
    idade: entre(faixa.idade, 1),
    cidadeNatal,
    insignias: Math.max(entre(faixa.insignias, 2), ligas * 8),
    ligas,
    dinheiro: Math.round((pontosParaRank(r.rank) * (20 + sorteio(5) * 30)) / 10) * 10,
  }
}

export function rivalDoAnime(p: PersonagemAnime, rank: number): Rival {
  return {
    ...perfilRival({ id: p.id, nome: p.nome, titulo: p.titulo, regiao: p.regiao, rank }),
    id: p.id,
    nome: p.nome,
    titulo: p.titulo,
    regiao: p.regiao,
    rank,
    pontos: pontosParaRank(rank),
    avatar: p.avatar,
    equipe: equipeGerada(rank, p.especies, nivelMinimoDe(p.titulo)),
    especies: p.especies,
    nomeado: true,
  }
}

export function rivalCurado(p: Personagem, rank: number): Rival {
  const especies = especiesCurado(p)
  return {
    ...perfilRival({ id: p.id, nome: p.nome, titulo: p.titulo, regiao: p.regiao, rank }),
    id: p.id,
    nome: p.nome,
    titulo: p.titulo,
    regiao: p.regiao,
    rank,
    pontos: pontosParaRank(rank),
    avatar: avatarDe(p.id, p.nome, p.sprite),
    equipe: equipeGerada(rank, especies, nivelMinimoDe(p.titulo)),
    especies,
    nomeado: true,
  }
}

/** Força de um elenco para posicionar no ranking: soma dos stats base dos seus 6 Pokémon mais fortes. */
export function forca(especies: number[]): number {
  return especies
    .map((dex) => totalBase(especie(dex).base))
    .sort((a, b) => b - a)
    .slice(0, 6)
    .reduce((t, v) => t + v, 0)
}

/**
 * Posições provisórias (podem ter fração e se repetir) para personagens do anime que entram no ranking:
 * o mais forte mais acima, cada um numa faixa própria entre `inicio` e `fim`, com sorteio dentro da faixa.
 * Depois `numerarRanking` transforma as posições provisórias em #1, #2, #3… sem buracos.
 */
export function posicoesPorForca(personagens: PersonagemAnime[], inicio: number, fim: number): Map<string, number> {
  const ordem = [...personagens].sort((a, b) => forca(b.especies) - forca(a.especies))
  const passo = (fim - inicio) / Math.max(1, ordem.length)
  return new Map(ordem.map((p, i) => [p.id, inicio + (i + Math.random()) * passo]))
}

/**
 * Monta o ranking inicial. Os curados ficam na ordem de personagens.ts; os do anime completam a Classe Ultra
 * (os mais fortes) e se espalham pelas classes Grande e Normal por força. Retorna os rivais com posições
 * provisórias: o chamador numera tudo junto com o jogador.
 */
export function gerarRivais(): Rival[] {
  const curados = PERSONAGENS.map((p) => rivalCurado(p, p.rank))
  const ultimoUltra = Math.max(...PERSONAGENS.filter((p) => p.rank <= 99).map((p) => p.rank))
  const ordem = [...ANIME].sort((a, b) => forca(b.especies) - forca(a.especies))
  const vagasUltra = Math.max(0, 99 - PERSONAGENS.filter((p) => p.rank <= 99).length)
  const posicoes = new Map([
    ...posicoesPorForca(ordem.slice(0, vagasUltra), ultimoUltra, 99.9),
    // A escala dos curados vai até ~1500: os do anime ocupam a mesma faixa abaixo da Ultra.
    ...posicoesPorForca(ordem.slice(vagasUltra), 100, 1500),
  ])
  const anime = ANIME.map((p) => rivalDoAnime(p, posicoes.get(p.id)!))
  // Todos começam sem insígnias e vão conquistando ao longo do jogo (veja rivaisProgridem).
  return [...curados, ...anime].map((r) => ({ ...r, insignias: 0 })).sort((a, b) => a.rank - b.rank)
}
