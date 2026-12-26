import type { EstiloIcone } from './itens'

/**
 * HUD: o visual do jogo todo (o layout não muda). As cores geram a escala de cinzas da interface (a escala slate do
 * Tailwind, que todas as telas usam) e o destaque; a moldura desenha os painéis, botões, abas e o menu; a fonte, o fundo
 * da tela, os sprites e os ícones completam. Os estilos prontos são HUDs fixos; os do jogador são cópias editáveis.
 */
export interface Hud {
  id: string
  nome: string
  /** Base da escala: 'escuro' (fundo escuro, texto claro) ou 'claro' (fundo claro, texto escuro). */
  base: 'escuro' | 'claro'
  cores: {
    /** Cor de fundo dos painéis (pode ter transparência). */
    painel: string
    /** Borda dos painéis. */
    borda: string
    /** Linha fina por dentro da moldura (GBA, papel). */
    linha: string
    /** Texto principal. */
    texto: string
    /** Destaque: item escolhido, abas, botão principal. */
    destaque: string
    /** Texto em cima do destaque. */
    destaqueTexto: string
  }
  /** Fundo da tela: um degradê pronto, uma cor ou a imagem do jogador (em `imagemFundo`). */
  fundo: { tipo: 'cor' | 'degrade' | 'imagem'; cor: string; cor2: string }
  /** Chave da imagem de fundo guardada no navegador (store/hudImagens). */
  imagemFundo?: string
  /** Desenho de cartão do fundo pronto (os estilos de jogo têm o deles). */
  fundoCss?: string
  moldura: Moldura
  fonte: string
  /** Fonte dos títulos (vazio: a mesma). */
  fonteTitulo?: string
  sprites: EstiloSprite
  icones: EstiloIcone
  /** Ícones do menu e das abas enviados pelo jogador: id → chave da imagem guardada no navegador. */
  iconesProprios?: Record<string, string>
}

export type Moldura = 'simples' | 'arena' | 'gba' | 'ds' | 'vidro' | 'papel'
export type EstiloSprite = 'home' | 'go' | 'g5' | 'g3'

export const MOLDURAS: { id: Moldura; nome: string }[] = [
  { id: 'simples', nome: 'Simples' },
  { id: 'arena', nome: 'Arena' },
  { id: 'gba', nome: 'Janela GBA' },
  { id: 'ds', nome: 'Botão do DS' },
  { id: 'vidro', nome: 'Vidro' },
  { id: 'papel', nome: 'Papel e tinta' },
]

export const SPRITES_HUD: { id: EstiloSprite; nome: string }[] = [
  { id: 'home', nome: '3D (HOME)' },
  { id: 'go', nome: '3D (GO)' },
  { id: 'g5', nome: 'Gen V' },
  { id: 'g3', nome: 'Gen III' },
]

/** Fontes do Google com acentos; `css` é o trecho do endereço do Google Fonts. */
export const FONTES_HUD: { nome: string; css: string }[] = [
  { nome: 'Inter', css: 'Inter:wght@400;500;600;700;800;900' },
  { nome: 'Asap Condensed', css: 'Asap+Condensed:wght@500;600;700;800;900' },
  { nome: 'Pixelify Sans', css: 'Pixelify+Sans:wght@400;500;600;700' },
  { nome: 'M PLUS Rounded 1c', css: 'M+PLUS+Rounded+1c:wght@500;700;800;900' },
  { nome: 'Zen Kaku Gothic New', css: 'Zen+Kaku+Gothic+New:wght@500;700;900' },
  { nome: 'Shippori Mincho', css: 'Shippori+Mincho:wght@600;700;800' },
  { nome: 'Alegreya Sans', css: 'Alegreya+Sans:wght@500;700' },
  { nome: 'Nunito', css: 'Nunito:wght@600;700;800;900' },
  { nome: 'Fredoka', css: 'Fredoka:wght@500;600;700' },
  { nome: 'Exo 2', css: 'Exo+2:ital,wght@0,600;0,800;1,800' },
  { nome: 'Barlow Condensed', css: 'Barlow+Condensed:wght@600;700;800' },
]

/** O Realista segue o Fundo do jogo (escuro, claro ou personalizado): quem desenha a tela usa `hudEmUso`. */
export const HUD_REALISTA = 'realista'

/** Fundos do Realista: o estádio azul do Champions no escuro e o mosaico lilás dos menus no claro. */
const ARENA_ESCURA = 'var(--cenario-arena) center / cover no-repeat, radial-gradient(900px 420px at 50% -6%, rgba(84,176,255,0.75), transparent 70%), radial-gradient(1100px 460px at 50% 108%, rgba(35,120,235,0.75), transparent 70%), linear-gradient(180deg, #24539c, #1d3f73 45%, #1c2c6b)'
const ARENA_CLARA = 'var(--cenario-arena) center / cover no-repeat, radial-gradient(1000px 700px at 100% 100%, rgba(120,140,235,0.6), transparent 70%), linear-gradient(120deg, #e9eaf8, #c9d0f4 55%, #b3bdf0)'

export const HUDS_PRONTOS: Hud[] = [
  {
    id: HUD_REALISTA, nome: 'Realista', base: 'escuro',
    // Pokémon Champions: painéis roxos translúcidos com cantos desiguais, cartões lilás com letra azul-marinho e o
    // escolhido em verde-limão com contorno branco.
    cores: { painel: 'rgba(48,40,124,0.84)', borda: 'rgba(176,160,255,0.55)', linha: 'rgba(196,182,255,0.09)', texto: '#ffffff', destaque: '#a8ee12', destaqueTexto: '#1d2f6b' },
    fundo: { tipo: 'degrade', cor: '#24539c', cor2: '#1c2c6b' }, fundoCss: ARENA_ESCURA,
    moldura: 'arena', fonte: 'Asap Condensed', sprites: 'go', icones: 'realista',
  },
  {
    // Gen I a III: janelas brancas do FireRed/LeafGreen sobre o verde-azulado da tela de equipe do Emerald.
    id: 'pixel', nome: 'Pixel art', base: 'claro',
    cores: { painel: '#f8f8f8', borda: '#484858', linha: '#a0b0d0', texto: '#404048', destaque: '#e05028', destaqueTexto: '#ffffff' },
    fundo: { tipo: 'cor', cor: '#2e7f78', cor2: '#3f9890' },
    fundoCss: 'radial-gradient(circle at 16px 16px, #3f9890 6px, transparent 7px) 0 0 / 32px 32px, #2e7f78',
    moldura: 'gba', fonte: 'Pixelify Sans', sprites: 'g3', icones: 'pixel',
  },
  {
    // Gen IV e V: painéis cinza-claro com brilho do Black/White, contorno escuro e detalhe ciano, sobre fundo escuro listrado.
    id: 'hibrido', nome: 'Híbrido', base: 'claro',
    cores: { painel: '#e6ecf2', borda: '#1c222a', linha: '#ffffff', texto: '#303840', destaque: '#18a8e0', destaqueTexto: '#0c2a38' },
    fundo: { tipo: 'degrade', cor: '#3c4450', cor2: '#262b33' },
    fundoCss: 'repeating-linear-gradient(135deg, rgba(0,0,0,0.05) 0 6px, transparent 6px 12px), linear-gradient(180deg, #3c4450, #262b33)',
    moldura: 'ds', fonte: 'Pixelify Sans', sprites: 'g5', icones: '2d',
  },
  {
    // Gen VI a IX: vidro escuro do Scarlet/Violet, destaque amarelo, sobre o degradê laranja e roxo.
    id: '3d', nome: '3D', base: 'escuro',
    cores: { painel: 'rgba(20,18,36,0.74)', borda: 'rgba(255,255,255,0.14)', linha: 'rgba(255,255,255,0.25)', texto: '#ffffff', destaque: '#f8e000', destaqueTexto: '#1a1630' },
    fundo: { tipo: 'degrade', cor: '#2a2440', cor2: '#141224' },
    fundoCss: 'repeating-linear-gradient(120deg, rgba(255,255,255,0.035) 0 40px, transparent 40px 80px), radial-gradient(700px 500px at 85% 10%, rgba(255,140,40,0.5), transparent 70%), radial-gradient(800px 600px at 10% 95%, rgba(140,60,220,0.55), transparent 70%), linear-gradient(160deg, #2a2440, #141224)',
    moldura: 'vidro', fonte: 'M PLUS Rounded 1c', sprites: 'home', icones: '3d',
  },
  {
    // Legends: Arceus: faixas escuras translúcidas por cima do cenário desfocado, letra creme, a peça escolhida em creme
    // com letra azul-marinho, a marca amarelo-esverdeada e as placas azuis.
    id: 'hisui', nome: 'Hisui', base: 'escuro',
    cores: { painel: 'rgba(24,29,31,0.72)', borda: 'rgba(247,240,220,0.26)', linha: 'rgba(247,240,220,0.45)', texto: '#f7f0dc', destaque: '#dcd545', destaqueTexto: '#27405a' },
    fundo: { tipo: 'degrade', cor: '#5c7a5a', cor2: '#1d2a20' },
    fundoCss: 'linear-gradient(180deg, rgba(18,26,34,0.62), rgba(18,24,24,0.42) 45%, rgba(16,20,14,0.6)), var(--cenario-hisui) center / cover no-repeat, #3d5440',
    moldura: 'papel', fonte: 'Alegreya Sans', sprites: 'home', icones: 'hisui',
  },
]

/** O HUD pelo id (os prontos e os do jogador); se não existir, o Realista. */
export function hudPorId(id: string, proprios: Hud[]): Hud {
  return [...HUDS_PRONTOS, ...proprios].find((h) => h.id === id) ?? HUDS_PRONTOS[0]
}

/** Mistura duas cores hex: `parte` (0 a 1) da segunda. */
function misturar(a: string, b: string, parte: number): string {
  const [x, y] = [canais(a), canais(b)]
  return paraHex(`rgb(${[0, 1, 2].map((i) => Math.round(x[i] * (1 - parte) + y[i] * parte)).join(',')})`)
}

/** O HUD Realista no Fundo do jogo escolhido: escuro, claro ou uma cor (`corClara`: ela pede letra escura). */
export function hudRealista(tema: 'escuro' | 'claro' | 'personalizado', cor: string, corClara: boolean): Hud {
  const h = HUDS_PRONTOS[0]
  if (tema === 'escuro') return h
  if (tema === 'claro')
    return {
      ...h, base: 'claro',
      cores: { ...h.cores, painel: 'rgba(241,239,251,0.88)', borda: '#a08ff0', linha: 'rgba(120,104,206,0.08)', texto: '#22336f' },
      fundo: { tipo: 'degrade', cor: '#e9eaf8', cor2: '#b3bdf0' }, fundoCss: ARENA_CLARA,
    }
  const [claro, escuro] = [misturar(cor, '#ffffff', 0.25), misturar(cor, '#000000', 0.35)]
  return {
    ...h, base: corClara ? 'claro' : 'escuro',
    cores: {
      ...h.cores,
      painel: comAlfa(corClara ? misturar(cor, '#ffffff', 0.72) : misturar(cor, '#0b0a20', 0.45), 0.86),
      borda: corClara ? misturar(cor, '#000000', 0.2) : misturar(cor, '#ffffff', 0.45),
      linha: comAlfa(corClara ? escuro : misturar(cor, '#ffffff', 0.6), 0.09),
      texto: corClara ? misturar(cor, '#0c1230', 0.86) : '#ffffff',
    },
    fundo: { tipo: 'degrade', cor: claro, cor2: escuro },
    fundoCss: `var(--cenario-arena) center / cover no-repeat, linear-gradient(170deg, ${claro}, ${cor} 45%, ${escuro})`,
  }
}

/** Cor sólida a partir de qualquer cor CSS (as de painel podem ter transparência): o canal alfa sai. */
export function solida(cor: string): string {
  const m = /^rgba?\(([^)]+)\)$/.exec(cor.trim())
  if (!m) return cor
  const [r, g, b] = m[1].split(',').map((x) => Number(x.trim()))
  return `rgb(${r}, ${g}, ${b})`
}

/**
 * Escala slate do HUD: de 950 (a cor dos painéis) a 50 (quase o texto), misturando as duas. Todas as telas usam essa
 * escala para fundos, bordas e textos secundários; trocá-la troca o visual do jogo todo de uma vez.
 */
export function escalaDoHud(h: Hud): Record<string, string> {
  const fundo = solida(h.cores.painel)
  // Na Arena os textos secundários são mais fortes: o painel roxo contrasta menos com o texto que os quase pretos.
  const pesos: [number, number][] = [[950, 0], [900, 6], [800, 14], [700, 26], [600, 40], ...((h.moldura === 'arena' ? [[500, 64], [400, 74], [300, 84]] : [[500, 52], [400, 64], [300, 76]]) as [number, number][]), [200, 88], [100, 93], [50, 97]]
  const vars: Record<string, string> = {}
  for (const [tom, peso] of pesos) vars[`--color-slate-${tom}`] = `color-mix(in oklab, ${h.cores.texto} ${peso}%, ${fundo})`
  return vars
}

/** Fundo da tela do HUD em CSS (a imagem do jogador entra pelo endereço já resolvido). */
export function fundoDoHud(h: Hud, urlImagem?: string): string {
  if (h.fundo.tipo === 'imagem' && urlImagem) return `linear-gradient(rgba(0,0,0,0.25), rgba(0,0,0,0.25)), url("${urlImagem}") center / cover no-repeat, ${h.fundo.cor}`
  if (h.fundoCss && h.fundo.tipo !== 'imagem') return h.fundoCss
  if (h.fundo.tipo === 'cor') return h.fundo.cor
  return `radial-gradient(circle at top, ${h.fundo.cor} 0%, ${h.fundo.cor2} 100%)`
}

/** Novo HUD do jogador, copiado de outro (com um id e um nome novos). */
export function copiarHud(base: Hud, nome: string): Hud {
  const copia: Hud = JSON.parse(JSON.stringify(base))
  copia.id = `hud_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`
  copia.nome = nome
  return copia
}

// ---------- Cores do editor ----------

/** Canais de uma cor hex ou rgb/rgba. */
function canais(cor: string): [number, number, number, number] {
  const hex = /^#([0-9a-f]{6})$/i.exec(cor.trim())
  if (hex) return [0, 2, 4].map((i) => parseInt(hex[1].slice(i, i + 2), 16)).concat(1) as [number, number, number, number]
  const m = /^rgba?\(([^)]+)\)$/.exec(cor.trim())
  if (m) {
    const [r, g, b, a = 1] = m[1].split(',').map((x) => Number(x.trim()))
    return [r, g, b, a]
  }
  return [0, 0, 0, 1]
}

/** A cor em hex (o seletor de cor só aceita hex; a transparência fica de fora). */
export function paraHex(cor: string): string {
  return '#' + canais(cor).slice(0, 3).map((x) => Math.round(x).toString(16).padStart(2, '0')).join('')
}

/** Transparência da cor, de 0 a 1. */
export const alfaDe = (cor: string) => canais(cor)[3]

/** A cor com a transparência dada (1 = opaca, em hex). */
export function comAlfa(cor: string, alfa: number): string {
  const [r, g, b] = canais(cor)
  return alfa >= 1 ? paraHex(cor) : `rgba(${r}, ${g}, ${b}, ${Math.round(alfa * 100) / 100})`
}

// ---------- HUD vindo de um arquivo ----------

const COR_VALIDA = /^(#[0-9a-f]{3,8}|rgba?\(\s*[\d.]+\s*,\s*[\d.]+\s*,\s*[\d.]+\s*(,\s*[\d.]+\s*)?\)|transparent)$/i

/**
 * HUD de um arquivo importado, só com valores conhecidos: cores no formato de cor, fontes da lista, molduras, sprites
 * e ícones das opções do jogo. O que vier diferente fica com o valor do Realista. Assim um arquivo recebido não
 * consegue carregar nada de fora nem quebrar a tela.
 */
export function hudSeguro(dados: unknown, iconesValidos: readonly string[]): Hud | null {
  if (!dados || typeof dados !== 'object') return null
  const d = dados as Partial<Hud>
  const base = HUDS_PRONTOS[0]
  const cor = (v: unknown, padrao: string) => (typeof v === 'string' && COR_VALIDA.test(v.trim()) ? v.trim() : padrao)
  const de = <T extends string>(v: unknown, opcoes: readonly T[], padrao: T) => (opcoes.includes(v as T) ? (v as T) : padrao)
  const fontes = FONTES_HUD.map((f) => f.nome)
  const c = (d.cores ?? {}) as Partial<Hud['cores']>
  const f = (d.fundo ?? {}) as Partial<Hud['fundo']>
  const fundoCss = [ARENA_CLARA, ...HUDS_PRONTOS.map((h) => h.fundoCss)].find((f) => f && f === d.fundoCss)
  return {
    id: '',
    nome: typeof d.nome === 'string' && d.nome.trim() ? d.nome.trim().slice(0, 40) : 'HUD importado',
    base: de(d.base, ['escuro', 'claro'] as const, 'escuro'),
    cores: {
      painel: cor(c.painel, base.cores.painel),
      borda: cor(c.borda, base.cores.borda),
      linha: cor(c.linha, base.cores.linha),
      texto: cor(c.texto, base.cores.texto),
      destaque: cor(c.destaque, base.cores.destaque),
      destaqueTexto: cor(c.destaqueTexto, base.cores.destaqueTexto),
    },
    fundo: { tipo: de(f.tipo, ['cor', 'degrade', 'imagem'] as const, 'degrade'), cor: cor(f.cor, base.fundo.cor), cor2: cor(f.cor2, base.fundo.cor2) },
    // O fundo desenhado só vale se for o de um estilo pronto.
    ...(fundoCss ? { fundoCss } : {}),
    moldura: de(d.moldura, MOLDURAS.map((m) => m.id), 'simples'),
    fonte: de(d.fonte, fontes, 'Inter'),
    ...(d.fonteTitulo && fontes.includes(d.fonteTitulo) ? { fonteTitulo: d.fonteTitulo } : {}),
    sprites: de(d.sprites, SPRITES_HUD.map((s) => s.id), 'home'),
    icones: de(d.icones, iconesValidos, 'realista') as Hud['icones'],
  }
}
