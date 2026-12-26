import { descreverEfeito } from './efeitos'
import { especie } from './especies'
import { MEGAPEDRAS, PEDRAS_EVOLUCAO } from './evolucao'
import { golpe, NOME_CATEGORIA, PODER_VARIAVEL, TMS, type Golpe } from './golpes'
import { ICONES_DISPONIVEIS } from './iconesItens.gerado'
import { TIPO_EN, type Tipo } from './tipos'

export type CategoriaItem = 'cura' | 'pokebolas' | 'batalha' | 'bagas' | 'tm' | 'evolucao'

export const CATEGORIAS_ITEM: { id: CategoriaItem; nome: string; icone: string }[] = [
  { id: 'cura', nome: 'Cura', icone: '❤️' },
  { id: 'pokebolas', nome: 'Pokébolas', icone: '🔴' },
  { id: 'batalha', nome: 'Itens de Batalha', icone: '🎗️' },
  { id: 'bagas', nome: 'Bagas', icone: '🍓' },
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
  | 'bagaOran'
  | 'bagaFigy'
  | 'bagaEnigma'
  | 'bagaJaboca'
  | 'bagaRowap'
  /** Reduz à metade o dano de um golpe super efetivo do tipo (a Chilan, de qualquer golpe Normal). */
  | 'bagaResistencia'

export type EfeitoItem =
  | { tipo: 'cura'; fracao: number }
  | { tipo: 'reviver'; fracao: number }
  | { tipo: 'captura'; chance: number }
  | { tipo: 'segurar'; efeito: EfeitoSegurar; tipoGolpe?: Tipo }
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
  /** Só vem de prêmio (a Master Ball, do campeão mundial): não é vendido nas lojas. */
  premio?: boolean
}

/** Bagas que reduzem à metade o dano de um golpe super efetivo do tipo (a Chilan, de golpes Normal). */
const BAGAS_RESISTENCIA: [Tipo, string][] = [
  ['Fogo', 'Occa'], ['Água', 'Passho'], ['Elétrico', 'Wacan'], ['Planta', 'Rindo'], ['Gelo', 'Yache'], ['Lutador', 'Chople'],
  ['Veneno', 'Kebia'], ['Terra', 'Shuca'], ['Voador', 'Coba'], ['Psíquico', 'Payapa'], ['Inseto', 'Tanga'], ['Pedra', 'Charti'],
  ['Fantasma', 'Kasib'], ['Dragão', 'Haban'], ['Sombrio', 'Colbur'], ['Aço', 'Babiri'], ['Fada', 'Roseli'], ['Normal', 'Chilan'],
]

const ITENS_BASE: DefItem[] = [
  // Cura
  { id: 'pocao', nome: 'Poção', sprite: 'potion', preco: 300, categoria: 'cura', efeito: { tipo: 'cura', fracao: 0.3 }, descricao: 'Recupera 30% do HP de um Pokémon.' },
  { id: 'superPocao', nome: 'Super Poção', sprite: 'super-potion', preco: 700, categoria: 'cura', efeito: { tipo: 'cura', fracao: 0.6 }, descricao: 'Recupera 60% do HP de um Pokémon.' },
  { id: 'hiperPocao', nome: 'Hiper Poção', sprite: 'hyper-potion', preco: 1200, categoria: 'cura', efeito: { tipo: 'cura', fracao: 1 }, descricao: 'Recupera todo o HP de um Pokémon.' },
  { id: 'reviver', nome: 'Reviver', sprite: 'revive', preco: 1500, categoria: 'cura', efeito: { tipo: 'reviver', fracao: 0.5 }, descricao: 'Reanima um Pokémon nocauteado com 50% do HP.' },
  { id: 'reviverMax', nome: 'Reviver Máximo', sprite: 'max-revive', preco: 4000, categoria: 'cura', efeito: { tipo: 'reviver', fracao: 1 }, descricao: 'Reanima um Pokémon nocauteado com todo o HP.' },

  // Pokébolas
  { id: 'pokebola', nome: 'Pokébola', sprite: 'poke-ball', preco: 200, categoria: 'pokebolas', efeito: { tipo: 'captura', chance: 0.45 }, descricao: 'Usada nas expedições para capturar Pokémon selvagens: até 45% de chance, menos nos níveis altos.' },
  { id: 'greatBall', nome: 'Great Ball', sprite: 'great-ball', preco: 600, categoria: 'pokebolas', efeito: { tipo: 'captura', chance: 0.65 }, descricao: 'Pokébola melhor para as expedições: até 65% de chance de captura, menos nos níveis altos.' },
  { id: 'masterBall', nome: 'Master Ball', sprite: 'master-ball', preco: 0, categoria: 'pokebolas', efeito: { tipo: 'captura', chance: 1 }, premio: true, descricao: 'A Pokébola que nunca falha: captura qualquer Pokémon selvagem, em qualquer nível. Não é vendida; o campeão mundial ganha uma por ano.' },
  { id: 'ultraBall', nome: 'Ultra Ball', sprite: 'ultra-ball', preco: 1200, categoria: 'pokebolas', efeito: { tipo: 'captura', chance: 0.85 }, descricao: 'Pokébola de alto desempenho para as expedições: até 85% de chance de captura, menos nos níveis altos.' },

  // Itens de batalha (o Pokémon segura um)
  { id: 'expShare', nome: 'Exp. Share', sprite: 'exp-share', preco: 6000, categoria: 'batalha', efeito: { tipo: 'segurar', efeito: 'expShare' }, descricao: 'Quem segura ganha 30% da EXP de cada nocaute, mesmo sem estar em campo (precisa estar na equipe da partida). Um por equipe.' },
  { id: 'restos', nome: 'Restos', sprite: 'leftovers', preco: 4000, categoria: 'batalha', efeito: { tipo: 'segurar', efeito: 'restos' }, descricao: 'Recupera 1/16 do HP no fim de cada turno.' },
  { id: 'faixaEscolhida', nome: 'Faixa Escolhida', sprite: 'choice-band', preco: 5000, categoria: 'batalha', efeito: { tipo: 'segurar', efeito: 'faixaEscolhida' }, descricao: 'Golpes físicos causam 50% a mais de dano.' },
  { id: 'oculosEscolhidos', nome: 'Óculos Escolhidos', sprite: 'choice-specs', preco: 5000, categoria: 'batalha', efeito: { tipo: 'segurar', efeito: 'oculosEscolhidos' }, descricao: 'Golpes especiais causam 50% a mais de dano.' },
  { id: 'cachecolEscolhido', nome: 'Cachecol Escolhido', sprite: 'choice-scarf', preco: 5000, categoria: 'batalha', efeito: { tipo: 'segurar', efeito: 'cachecolEscolhido' }, descricao: 'Aumenta a Velocidade em 50%.' },
  { id: 'orbeDaVida', nome: 'Orbe da Vida', sprite: 'life-orb', preco: 6000, categoria: 'batalha', efeito: { tipo: 'segurar', efeito: 'orbeDaVida' }, descricao: '+30% de dano, mas perde 10% do HP a cada ataque.' },
  { id: 'faixaDeFoco', nome: 'Faixa de Foco', sprite: 'focus-sash', preco: 3000, categoria: 'batalha', efeito: { tipo: 'segurar', efeito: 'faixaDeFoco' }, descricao: 'Com o HP cheio, aguenta com 1 HP um golpe que o nocautearia (uma vez por batalha).' },
  { id: 'coleteDeAssalto', nome: 'Colete de Assalto', sprite: 'assault-vest', preco: 5000, categoria: 'batalha', efeito: { tipo: 'segurar', efeito: 'coleteDeAssalto' }, descricao: 'Aumenta a Defesa Especial em 50%.' },

  // Bagas (o Pokémon segura uma; cada baga age uma vez por batalha)
  { id: 'bagaOran', nome: 'Baga Oran', sprite: 'oran-berry', preco: 400, categoria: 'bagas', efeito: { tipo: 'segurar', efeito: 'bagaOran' }, descricao: 'Ao ficar abaixo de 50% do HP, recupera 10 HP.' },
  { id: 'frutaSitrus', nome: 'Baga Sitrus', sprite: 'sitrus-berry', preco: 1500, categoria: 'bagas', efeito: { tipo: 'segurar', efeito: 'frutaSitrus' }, descricao: 'Ao ficar abaixo de 50% do HP, recupera 25%.' },
  { id: 'bagaFigy', nome: 'Baga Figy', sprite: 'figy-berry', preco: 2500, categoria: 'bagas', efeito: { tipo: 'segurar', efeito: 'bagaFigy' }, descricao: 'Ao ficar com 25% do HP ou menos, recupera 1/3 do HP.' },
  { id: 'bagaEnigma', nome: 'Baga Enigma', sprite: 'enigma-berry', preco: 3000, categoria: 'bagas', efeito: { tipo: 'segurar', efeito: 'bagaEnigma' }, descricao: 'Ao levar um golpe super efetivo, recupera 25% do HP.' },
  { id: 'bagaJaboca', nome: 'Baga Jaboca', sprite: 'jaboca-berry', preco: 3000, categoria: 'bagas', efeito: { tipo: 'segurar', efeito: 'bagaJaboca' }, descricao: 'Ao levar um golpe físico, quem atacou perde 1/8 do HP dele.' },
  { id: 'bagaRowap', nome: 'Baga Rowap', sprite: 'rowap-berry', preco: 3000, categoria: 'bagas', efeito: { tipo: 'segurar', efeito: 'bagaRowap' }, descricao: 'Ao levar um golpe especial, quem atacou perde 1/8 do HP dele.' },

]

function precoTm(g: Golpe): number {
  if (g.categoria === 'status') return 2000
  return Math.round((1000 + (g.poder || PODER_VARIAVEL) * 30) / 100) * 100
}

export function descreverGolpe(g: Golpe): string {
  const partes = [g.tipo, NOME_CATEGORIA[g.categoria]]
  if (g.categoria !== 'status') partes.push(`poder ${g.poder || 'variável'}`)
  partes.push(g.precisao ? `precisão ${g.precisao}%` : 'não erra')
  const efeito = descreverEfeito(g.id)
  if (efeito) partes.push(efeito)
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

const ITENS_BAGA_RESISTENCIA: DefItem[] = BAGAS_RESISTENCIA.map(([tipo, nome]) => ({
  id: `baga${nome}`,
  nome: `Baga ${nome}`,
  sprite: `${nome.toLowerCase()}-berry`,
  preco: 2000,
  categoria: 'bagas',
  efeito: { tipo: 'segurar', efeito: 'bagaResistencia', tipoGolpe: tipo },
  descricao: tipo === 'Normal' ? 'Reduz à metade o dano do primeiro golpe Normal que levar.' : `Reduz à metade o dano do primeiro golpe super efetivo do tipo ${tipo} que levar.`,
}))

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

/** Limite de itens na mochila, somando todos (os itens que os Pokémon seguram não contam). */
export const LIMITE_MOCHILA = 50

/** Quantos itens estão na mochila, somando todos. */
export function totalNaMochila(mochila: Record<string, number>): number {
  return ITENS.reduce((t, i) => t + (mochila[i.id] ?? 0), 0)
}

export interface ItemInfo {
  id: ItemId
  nome: string
  sprite: string
  preco: number
  categoria: CategoriaItem
  efeito: EfeitoItem
  descricao: string
  premio?: boolean
}

export const ITENS: ItemInfo[] = [...ITENS_BASE, ...ITENS_BAGA_RESISTENCIA, ...ITENS_TM, ...ITENS_PEDRA, ...ITENS_MEGA]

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
  const de = (f: (i: ItemInfo) => boolean) => ITENS.filter((i) => !fixos.includes(i) && !i.premio && f(i))
  return [
    ...fixos,
    ...sortear(de((i) => i.categoria === 'cura'), 2, 1),
    ...sortear(de((i) => i.categoria === 'pokebolas'), 1, 2),
    ...sortear(de((i) => i.categoria === 'batalha'), 2, 3),
    ...sortear(de((i) => i.categoria === 'bagas'), 2, 6),
    ...sortear(de((i) => i.efeito.tipo === 'evolucao'), 1, 4),
    ...sortear(de((i) => i.categoria === 'tm'), 3, 5),
  ]
}

const POR_ID = new Map(ITENS.map((i) => [i.id, i]))

/** Efeito completo do item segurado (com o tipo das bagas de resistência). */
export function efeitoSeguradoCompleto(id: ItemId | null): Extract<EfeitoItem, { tipo: 'segurar' }> | null {
  if (!id) return null
  const e = itemInfo(id).efeito
  return e.tipo === 'segurar' ? e : null
}

export function itemInfo(id: ItemId): ItemInfo {
  return POR_ID.get(id)!
}

export function itemExiste(id: string): boolean {
  return POR_ID.has(id)
}

export function itemSpriteUrl(item: ItemInfo): string {
  return `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/items/${item.sprite}.png`
}

/** Estilo de tela (ícones dos itens, do menu e das abas, prédios), escolhido nas Configurações. */
export type EstiloIcone = 'pixel' | '2d' | '3d' | 'hisui' | 'realista'

export const ESTILOS_ICONE: { id: EstiloIcone; nome: string; descricao: string }[] = [
  { id: 'pixel', nome: 'Pixel art', descricao: 'Ícones clássicos dos jogos de portátil' },
  { id: '2d', nome: '2D', descricao: 'Ilustrações com contorno (Pokémon Global Link)' },
  { id: '3d', nome: '3D', descricao: 'Ícones de Legends: Z-A e Scarlet/Violet' },
  { id: 'hisui', nome: 'Hisui', descricao: 'Ícones de Legends: Arceus' },
  { id: 'realista', nome: 'Realista', descricao: 'Objetos atuais em 3D, com vidro, metal e esmalte' },
]

/** Ordem de busca quando o estilo escolhido ainda não tem o ícone do item; o pixel art tem todos. */
const RESERVA_ICONE: Record<EstiloIcone, EstiloIcone[]> = {
  pixel: ['pixel'],
  '2d': ['2d', '3d', 'pixel'],
  '3d': ['3d', '2d', 'pixel'],
  hisui: ['hisui', '3d', '2d', 'pixel'],
  realista: ['realista', 'hisui', '3d', '2d', 'pixel'],
}

const DISPONIVEIS = Object.fromEntries(Object.entries(ICONES_DISPONIVEIS).map(([e, l]) => [e, new Set(l)]))

/** Se o estilo tem o ícone próprio deste item (sem usar o de outro estilo); o pixel art tem todos pelo PokeAPI. */
export function temIconeProprio(item: ItemInfo, estilo: EstiloIcone): boolean {
  return estilo === 'pixel' || !!DISPONIVEIS[estilo]?.has(item.sprite)
}

/** Ícone do item no estilo escolhido ou, se faltar, no próximo estilo da reserva. */
export function itemIcone(item: ItemInfo, estilo: EstiloIcone): { url: string; pixel: boolean } {
  const usado = (RESERVA_ICONE[estilo] ?? RESERVA_ICONE['3d']).find((e) => temIconeProprio(item, e)) ?? 'pixel'
  // Os ícones baixados ficam sem a margem transparente; sem o baixado, o pixel art vem direto do PokeAPI.
  if (!DISPONIVEIS[usado]?.has(item.sprite)) return { url: itemSpriteUrl(item), pixel: true }
  return { url: `${import.meta.env?.BASE_URL ?? '/'}itens/${usado}/${item.sprite}.webp`, pixel: usado === 'pixel' }
}

export function mochilaVazia(): Record<ItemId, number> {
  return {}
}

/** Efeito do item que o Pokémon segura, se houver. */
/** Em qual grupo de modelos em 360° o item está. */
export function modeloDoItem(item: ItemInfo): 'mega' | 'pedra' | 'item' {
  if (megapedraSegurada(item.id)) return 'mega'
  return item.efeito.tipo === 'evolucao' ? 'pedra' : 'item'
}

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
