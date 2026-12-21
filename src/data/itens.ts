import { especie } from './especies'
import { MEGAPEDRAS, PEDRAS_EVOLUCAO } from './evolucao'
import { golpe, NOME_CATEGORIA, PODER_VARIAVEL, TMS, type Golpe } from './golpes'
import { TIPO_EN } from './tipos'

export type CategoriaItem = 'cura' | 'pokebolas' | 'batalha' | 'tm' | 'evolucao'

export const CATEGORIAS_ITEM: { id: CategoriaItem; nome: string; icone: string }[] = [
  { id: 'cura', nome: 'Cura', icone: '❤️' },
  { id: 'pokebolas', nome: 'Pokébolas', icone: '🔴' },
  { id: 'batalha', nome: 'Itens de Batalha', icone: '🎗️' },
  { id: 'tm', nome: 'TMs', icone: '💿' },
  { id: 'evolucao', nome: 'Evolução', icone: '💎' },
]

/** Efeitos dos itens que o Pokémon segura durante a batalha (aplicados em game/batalha.ts). */
export type EfeitoSegurar =
  | 'expShare'
  | 'restos'
  | 'faixaEscolhida'
  | 'oculosEscolhidos'
  | 'cachecolEscolhido'
  | 'orbeDaVida'
  | 'faixaDeFoco'
  | 'frutaSitrus'
  | 'coleteDeAssalto'

export type EfeitoItem =
  | { tipo: 'cura'; fracao: number }
  | { tipo: 'reviver'; fracao: number }
  | { tipo: 'captura'; chance: number }
  | { tipo: 'segurar'; efeito: EfeitoSegurar }
  | { tipo: 'tm'; golpe: string }
  /** Pares [dex de origem, dex da evolução]. */
  | { tipo: 'evolucao'; evolucoes: [number, number][] }
  | { tipo: 'mega'; dex: number; forma: string }

interface DefItem {
  id: string
  nome: string
  sprite: string
  preco: number
  categoria: CategoriaItem
  efeito: EfeitoItem
  descricao: string
}

const ITENS_BASE: DefItem[] = [
  // Cura
  { id: 'pocao', nome: 'Poção', sprite: 'potion', preco: 300, categoria: 'cura', efeito: { tipo: 'cura', fracao: 0.3 }, descricao: 'Recupera 30% do HP de um Pokémon.' },
  { id: 'superPocao', nome: 'Super Poção', sprite: 'super-potion', preco: 700, categoria: 'cura', efeito: { tipo: 'cura', fracao: 0.6 }, descricao: 'Recupera 60% do HP de um Pokémon.' },
  { id: 'hiperPocao', nome: 'Hiper Poção', sprite: 'hyper-potion', preco: 1200, categoria: 'cura', efeito: { tipo: 'cura', fracao: 1 }, descricao: 'Recupera todo o HP de um Pokémon.' },
  { id: 'reviver', nome: 'Reviver', sprite: 'revive', preco: 1500, categoria: 'cura', efeito: { tipo: 'reviver', fracao: 0.5 }, descricao: 'Reanima um Pokémon nocauteado com 50% do HP.' },

  // Pokébolas
  { id: 'pokebola', nome: 'Pokébola', sprite: 'poke-ball', preco: 200, categoria: 'pokebolas', efeito: { tipo: 'captura', chance: 0.45 }, descricao: 'Usada nas expedições para capturar Pokémon selvagens: até 45% de chance, menos nos níveis altos.' },
  { id: 'greatBall', nome: 'Great Ball', sprite: 'great-ball', preco: 600, categoria: 'pokebolas', efeito: { tipo: 'captura', chance: 0.65 }, descricao: 'Pokébola melhor para as expedições: até 65% de chance de captura, menos nos níveis altos.' },
  { id: 'ultraBall', nome: 'Ultra Ball', sprite: 'ultra-ball', preco: 1200, categoria: 'pokebolas', efeito: { tipo: 'captura', chance: 0.85 }, descricao: 'Pokébola de alto desempenho para as expedições: até 85% de chance de captura, menos nos níveis altos.' },

  // Itens de batalha (o Pokémon segura um)
  { id: 'expShare', nome: 'Exp. Share', sprite: 'exp-share', preco: 6000, categoria: 'batalha', efeito: { tipo: 'segurar', efeito: 'expShare' }, descricao: 'Quem segura ganha 30% da EXP das batalhas mesmo sem lutar (precisa estar entre os titulares). Um por equipe.' },
  { id: 'restos', nome: 'Restos', sprite: 'leftovers', preco: 4000, categoria: 'batalha', efeito: { tipo: 'segurar', efeito: 'restos' }, descricao: 'Recupera 1/16 do HP no fim de cada turno.' },
  { id: 'faixaEscolhida', nome: 'Faixa Escolhida', sprite: 'choice-band', preco: 5000, categoria: 'batalha', efeito: { tipo: 'segurar', efeito: 'faixaEscolhida' }, descricao: 'Golpes físicos causam 50% a mais de dano.' },
  { id: 'oculosEscolhidos', nome: 'Óculos Escolhidos', sprite: 'choice-specs', preco: 5000, categoria: 'batalha', efeito: { tipo: 'segurar', efeito: 'oculosEscolhidos' }, descricao: 'Golpes especiais causam 50% a mais de dano.' },
  { id: 'cachecolEscolhido', nome: 'Cachecol Escolhido', sprite: 'choice-scarf', preco: 5000, categoria: 'batalha', efeito: { tipo: 'segurar', efeito: 'cachecolEscolhido' }, descricao: 'Aumenta a Velocidade em 50%.' },
  { id: 'orbeDaVida', nome: 'Orbe da Vida', sprite: 'life-orb', preco: 6000, categoria: 'batalha', efeito: { tipo: 'segurar', efeito: 'orbeDaVida' }, descricao: '+30% de dano, mas perde 10% do HP a cada ataque.' },
  { id: 'faixaDeFoco', nome: 'Faixa de Foco', sprite: 'focus-sash', preco: 3000, categoria: 'batalha', efeito: { tipo: 'segurar', efeito: 'faixaDeFoco' }, descricao: 'Com o HP cheio, aguenta com 1 HP um golpe que o nocautearia (uma vez por batalha).' },
  { id: 'frutaSitrus', nome: 'Fruta Sitrus', sprite: 'sitrus-berry', preco: 1500, categoria: 'batalha', efeito: { tipo: 'segurar', efeito: 'frutaSitrus' }, descricao: 'Ao ficar abaixo de 50% do HP, recupera 25% (uma vez por batalha).' },
  { id: 'coleteDeAssalto', nome: 'Colete de Assalto', sprite: 'assault-vest', preco: 5000, categoria: 'batalha', efeito: { tipo: 'segurar', efeito: 'coleteDeAssalto' }, descricao: 'Aumenta a Defesa Especial em 50%.' },

]

function precoTm(g: Golpe): number {
  if (g.categoria === 'status') return 2000
  return Math.round((1000 + (g.poder || PODER_VARIAVEL) * 30) / 100) * 100
}

export function descreverGolpe(g: Golpe): string {
  const partes = [g.tipo, NOME_CATEGORIA[g.categoria]]
  if (g.categoria !== 'status') partes.push(`poder ${g.poder || 'variável'}`)
  partes.push(g.precisao ? `precisão ${g.precisao}%` : 'não erra')
  return partes.join(', ')
}

/** Um TM para cada golpe que existe como TM nos jogos (id "tm_<golpe>"). */
const ITENS_TM: DefItem[] = TMS.map((id): DefItem => {
  const g = golpe(id)
  return {
    id: `tm_${id}`,
    nome: `TM ${g.nome}`,
    sprite: `tm-${TIPO_EN[g.tipo]}`,
    preco: precoTm(g),
    categoria: 'tm',
    efeito: { tipo: 'tm', golpe: id },
    descricao: `Ensina ${g.nome} (${descreverGolpe(g)}).`,
  }
}).sort((a, b) => a.nome.localeCompare(b.nome))

/** Pedras de evolução: usadas na Mochila, evoluem o Pokémon na hora. */
const ITENS_PEDRA: DefItem[] = PEDRAS_EVOLUCAO.map((p) => ({
  id: p.id,
  nome: p.nome,
  sprite: p.sprite,
  preco: 3000,
  categoria: 'evolucao',
  efeito: { tipo: 'evolucao', evolucoes: p.evolucoes },
  descricao: `Faz evoluir: ${p.evolucoes.map(([de, para]) => `${especie(de).nome} → ${especie(para).nome}`).join(', ')}.`,
}))

/** Megapedras: o Pokémon certo segura a pedra e megaevolui quando entra em campo na batalha. */
const ITENS_MEGA: DefItem[] = MEGAPEDRAS.map((m) => ({
  id: m.id,
  nome: m.nome,
  sprite: m.sprite,
  preco: 25000,
  categoria: 'evolucao',
  efeito: { tipo: 'mega', dex: m.dex, forma: m.forma },
  descricao: `Mega Evolução de ${m.especie}${m.forma ? ` (Mega ${m.especie} ${m.forma})` : ''}.`,
}))

export type ItemId = string

/** Limite de itens consumíveis (cura e Pokébolas, somados) que o treinador carrega na mochila. */
export const LIMITE_CONSUMIVEIS = 50

export const ehConsumivel = (i: { categoria: string }) => i.categoria === 'cura' || i.categoria === 'pokebolas'

/** Quantos consumíveis (cura e Pokébolas) estão na mochila. */
export function totalConsumiveis(mochila: Record<string, number>): number {
  return ITENS.filter(ehConsumivel).reduce((t, i) => t + (mochila[i.id] ?? 0), 0)
}

export interface ItemInfo {
  id: ItemId
  nome: string
  sprite: string
  preco: number
  categoria: CategoriaItem
  efeito: EfeitoItem
  descricao: string
}

export const ITENS: ItemInfo[] = [...ITENS_BASE, ...ITENS_TM, ...ITENS_PEDRA, ...ITENS_MEGA]

/**
 * Loja de uma cidade da expedição: Poção e Pokébola em todas, mais uma seleção fixa de cada cidade (cura, Pokébolas
 * melhores, itens de batalha, uma pedra de evolução e TMs), escolhida pelo nome da cidade.
 */
export function itensDaLojaDaCidade(regiao: string, cidade: string): ItemInfo[] {
  let h = 2166136261
  for (const c of `loja/${regiao}/${cidade}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  const sortear = (lista: ItemInfo[], n: number, sal: number) =>
    lista
      .map((i, k) => ({ i, chave: (Math.imul(h ^ (sal * 7919 + k + 1), 2654435761) >>> 0) / 4294967296 }))
      .sort((a, b) => a.chave - b.chave)
      .slice(0, n)
      .map((x) => x.i)
  const fixos = ITENS.filter((i) => i.id === 'pocao' || i.id === 'pokebola')
  const de = (f: (i: ItemInfo) => boolean) => ITENS.filter((i) => !fixos.includes(i) && f(i))
  return [
    ...fixos,
    ...sortear(de((i) => i.categoria === 'cura'), 2, 1),
    ...sortear(de((i) => i.categoria === 'pokebolas'), 1, 2),
    ...sortear(de((i) => i.categoria === 'batalha'), 2, 3),
    ...sortear(de((i) => i.efeito.tipo === 'evolucao'), 1, 4),
    ...sortear(de((i) => i.categoria === 'tm'), 3, 5),
  ]
}

const POR_ID = new Map(ITENS.map((i) => [i.id, i]))

export function itemInfo(id: ItemId): ItemInfo {
  return POR_ID.get(id)!
}

export function itemExiste(id: string): boolean {
  return POR_ID.has(id)
}

export function itemSpriteUrl(item: ItemInfo): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${item.sprite}.png`
}

export function mochilaVazia(): Record<ItemId, number> {
  return {}
}

/** Efeito do item que o Pokémon segura, se houver. */
/** Megapedra que o Pokémon segura (espécie e forma X/Y), ou null. */
export function megapedraSegurada(id: ItemId | null): { dex: number; forma: string } | null {
  if (!id) return null
  const e = itemInfo(id).efeito
  return e.tipo === 'mega' ? { dex: e.dex, forma: e.forma } : null
}

export function efeitoSegurado(id: ItemId | null): EfeitoSegurar | null {
  if (!id) return null
  const e = itemInfo(id).efeito
  return e.tipo === 'segurar' ? e.efeito : null
}

/** Golpe que um TM ensina. */
export function golpeDoTm(id: ItemId): Golpe {
  const e = itemInfo(id).efeito
  if (e.tipo !== 'tm') throw new Error(`${id} não é um TM`)
  return golpe(e.golpe)
}

export function tmDoGolpe(golpeId: string): ItemId {
  return `tm_${golpeId}`
}
