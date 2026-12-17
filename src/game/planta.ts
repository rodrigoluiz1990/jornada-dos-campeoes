import { peca, PECAS_INSTALACAO, TAMANHO_PLANTA } from '../data/decoracoes'
import { insigniaPorCor } from './ginasio'
import type { Ginasio, InstalacaoId, ObjetoPlanta, Planta } from './modelo'
import { novoId } from './util'

// Regras da planta do ginásio: tamanho, colisão, caminho da entrada até a arena e posição automática
// das instalações. A tela (src/ui/planta) só desenha e chama estas funções.

export interface Celula {
  x: number
  y: number
}

/** A entrada fica no meio da parede de baixo e tem duas células de largura. */
export function entrada(p: Planta): Celula[] {
  const x = Math.floor((p.largura - 2) / 2)
  return [
    { x, y: p.altura - 1 },
    { x: x + 1, y: p.altura - 1 },
  ]
}

/** Tamanho que o objeto ocupa no mapa (girado 90° ou 270°, largura e altura trocam). */
export function tamanhoNoMapa(o: Pick<ObjetoPlanta, 'ref' | 'rot'>): { largura: number; altura: number } {
  const p = peca(o.ref)
  return o.rot === 90 || o.rot === 270 ? { largura: p.altura, altura: p.largura } : { largura: p.largura, altura: p.altura }
}

export function celulasDo(o: ObjetoPlanta): Celula[] {
  const { largura, altura } = tamanhoNoMapa(o)
  const cel: Celula[] = []
  for (let y = o.y; y < o.y + altura; y++) for (let x = o.x; x < o.x + largura; x++) cel.push({ x, y })
  return cel
}

const chave = (c: Celula) => `${c.x},${c.y}`

/** Mapa célula → objeto que a ocupa. */
export function ocupacao(p: Planta, ignorar?: string): Map<string, ObjetoPlanta> {
  const m = new Map<string, ObjetoPlanta>()
  for (const o of p.objetos) if (o.uid !== ignorar) for (const c of celulasDo(o)) m.set(chave(c), o)
  return m
}

/** Motivo para o objeto não caber onde está (fora do mapa, em cima de outro ou tapando a entrada); null se cabe. */
export function problemaPosicao(p: Planta, o: ObjetoPlanta): string | null {
  const { largura, altura } = tamanhoNoMapa(o)
  if (o.x < 0 || o.y < 0 || o.x + largura > p.largura || o.y + altura > p.altura) return 'Fora do ginásio.'
  const ocupado = ocupacao(p, o.uid)
  const celulas = celulasDo(o)
  if (celulas.some((c) => ocupado.has(chave(c)))) return 'Em cima de outra peça.'
  if (peca(o.ref).bloqueia) {
    const porta = new Set(entrada(p).map(chave))
    if (celulas.some((c) => porta.has(chave(c)))) return 'Tapa a entrada.'
  }
  return null
}

/** Há caminho livre (sem peças que bloqueiam) da entrada até um lado da arena. */
export function caminhoAteArena(p: Planta): boolean {
  const arena = p.objetos.find((o) => o.ref === PECAS_INSTALACAO.arena.ref)
  if (!arena) return false
  const bloqueado = new Set<string>()
  for (const o of p.objetos) if (peca(o.ref).bloqueia) for (const c of celulasDo(o)) bloqueado.add(chave(c))
  const daArena = new Set(celulasDo(arena).map(chave))
  const fila = entrada(p).filter((c) => !bloqueado.has(chave(c)))
  const visto = new Set(fila.map(chave))
  while (fila.length) {
    const c = fila.shift()!
    for (const v of [
      { x: c.x + 1, y: c.y },
      { x: c.x - 1, y: c.y },
      { x: c.x, y: c.y + 1 },
      { x: c.x, y: c.y - 1 },
    ]) {
      if (daArena.has(chave(v))) return true
      if (v.x < 0 || v.y < 0 || v.x >= p.largura || v.y >= p.altura) continue
      const k = chave(v)
      if (visto.has(k) || bloqueado.has(k)) continue
      visto.add(k)
      fila.push(v)
    }
  }
  return false
}

/** Problemas que impedem salvar a planta. */
export function problemasPlanta(p: Planta): string[] {
  const problemas: string[] = []
  for (const o of p.objetos) {
    const motivo = problemaPosicao(p, o)
    if (motivo) problemas.push(`${peca(o.ref).nome}: ${motivo.toLowerCase()}`)
  }
  if (!p.objetos.some((o) => o.ref === PECAS_INSTALACAO.arena.ref)) problemas.push('A Arena de Batalha precisa estar no mapa.')
  else if (!caminhoAteArena(p)) problemas.push('Os desafiantes precisam de um caminho livre da entrada até a arena.')
  return problemas
}

const objeto = (ref: string, x: number, y: number): ObjetoPlanta => ({ uid: novoId('obj'), ref, x, y, rot: 0 })

/**
 * Primeiro lugar livre para a peça, varrendo de cima para baixo, sem tapar a entrada nem
 * fechar o caminho até a arena.
 */
export function lugarLivre(p: Planta, ref: string): ObjetoPlanta | null {
  for (const rot of [0, 90] as const) {
    const o = { ...objeto(ref, 0, 0), rot }
    for (o.y = 0; o.y < p.altura; o.y++) {
      for (o.x = 0; o.x < p.largura; o.x++) {
        if (problemaPosicao(p, o)) continue
        const teste = { ...p, objetos: [...p.objetos, o] }
        if (ref === PECAS_INSTALACAO.arena.ref || caminhoAteArena(teste)) return { ...o }
      }
    }
  }
  return null
}

/** Planta inicial do ginásio: arena no meio, arquibancada atrás dela, instalações nos cantos e passarela até a porta. */
export function gerarPlanta(g: Ginasio): Planta {
  const { largura, altura } = TAMANHO_PLANTA[g.porte]
  const p: Planta = { largura, altura, piso: Array(largura * altura).fill(''), objetos: [] }
  const ax = Math.floor((largura - 6) / 2)
  const ay = 3
  p.objetos.push(objeto('inst:arena', ax, ay), objeto('inst:arquibancada', ax, ay - 2))
  // Passarela da cor da insígnia da porta até a arena.
  const [porta] = entrada(p)
  for (let y = ay + 4; y < altura; y++) for (const x of [porta.x, porta.x + 1]) p.piso[y * largura + x] = 'insignia'
  p.objetos.push(
    objeto('deco:bandeira', ax - 1, ay),
    objeto('deco:bandeira', ax + 6, ay),
    objeto('deco:vaso', porta.x - 1, altura - 1),
    objeto('deco:vaso', porta.x + 2, altura - 1),
  )
  for (const id of ['treino', 'centroPokemon'] as InstalacaoId[]) if (g.instalacoes[id] > 0) posicionarInstalacao(p, id)
  return p
}

/** Coloca a instalação no mapa, se ainda não estiver nele (quando a obra de construção começa). */
export function posicionarInstalacao(p: Planta, id: InstalacaoId): void {
  const ref = PECAS_INSTALACAO[id].ref
  if (p.objetos.some((o) => o.ref === ref)) return
  // Treino à esquerda e Centro Pokémon à direita, embaixo; senão o primeiro lugar livre.
  const { largura, altura } = PECAS_INSTALACAO[id]
  const preferido = id === 'treino' ? objeto(ref, 1, p.altura - altura - 1) : id === 'centroPokemon' ? objeto(ref, p.largura - largura - 1, p.altura - altura - 1) : null
  if (preferido && !problemaPosicao(p, preferido) && caminhoAteArena({ ...p, objetos: [...p.objetos, preferido] })) {
    p.objetos.push(preferido)
    return
  }
  const livre = lugarLivre(p, ref)
  if (livre) p.objetos.push(livre)
}

/** Saves sem planta (ginásios fundados antes dela) ganham a planta inicial; instalações construídas entram no mapa. */
export function garantirPlanta(g: Ginasio): void {
  g.decoracoes ??= {}
  // Ginásios fundados antes das insígnias oficiais ficam com a de cor mais parecida.
  if (g.insignia === undefined) g.insignia = g.fundado ? insigniaPorCor(g.insigniaCor).id : null
  if (g.planta === undefined) g.planta = null
  if (!g.fundado) return
  g.planta ??= gerarPlanta(g)
  for (const id of Object.keys(g.instalacoes) as InstalacaoId[]) if (g.instalacoes[id] > 0 || g.obra?.alvo === id) posicionarInstalacao(g.planta, id)
}

/** Quantas decorações de cada tipo estão no mapa. */
export function decoracoesNoMapa(p: Planta | null): Record<string, number> {
  const n: Record<string, number> = {}
  for (const o of p?.objetos ?? []) if (o.ref.startsWith('deco:')) n[o.ref] = (n[o.ref] ?? 0) + 1
  return n
}
