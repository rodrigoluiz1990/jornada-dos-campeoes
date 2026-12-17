import type { InstalacaoId } from '../game/modelo'

// Catálogo da planta do ginásio: instalações (vêm das obras), decorações (compradas no próprio ginásio) e pisos.
// O desenho de cada peça fica em src/ui/planta/pecas.tsx.

export interface Peca {
  /** 'inst:<instalação>' ou 'deco:<decoração>'. */
  ref: string
  nome: string
  /** Tamanho em células, sem girar. */
  largura: number
  altura: number
  /** Preço da decoração (instalações vêm das obras). */
  preco: number
  /** Ocupa o chão: ninguém passa por cima (tapetes não bloqueiam). */
  bloqueia: boolean
}

export const PECAS_INSTALACAO: Record<InstalacaoId, Peca> = {
  arena: { ref: 'inst:arena', nome: 'Arena de Batalha', largura: 6, altura: 4, preco: 0, bloqueia: true },
  arquibancada: { ref: 'inst:arquibancada', nome: 'Arquibancada', largura: 6, altura: 2, preco: 0, bloqueia: true },
  treino: { ref: 'inst:treino', nome: 'Centro de Treinamento', largura: 3, altura: 3, preco: 0, bloqueia: true },
  centroPokemon: { ref: 'inst:centroPokemon', nome: 'Centro Pokémon', largura: 3, altura: 2, preco: 0, bloqueia: true },
}

const deco = (id: string, nome: string, largura: number, altura: number, preco: number, bloqueia = true): Peca => ({
  ref: `deco:${id}`,
  nome,
  largura,
  altura,
  preco,
  bloqueia,
})

export const DECORACOES: Peca[] = [
  deco('vaso', 'Vaso de planta', 1, 1, 150),
  deco('arbusto', 'Arbusto', 1, 1, 200),
  deco('arvore', 'Árvore', 2, 2, 600),
  deco('pedra', 'Rocha', 1, 1, 150),
  deco('cristal', 'Cristal', 1, 1, 450),
  deco('poste', 'Poste de luz', 1, 1, 300),
  deco('tocha', 'Tocha', 1, 1, 250),
  deco('bandeira', 'Bandeira da insígnia', 1, 1, 350),
  deco('estatua', 'Estátua do tipo', 1, 1, 1200),
  deco('banco', 'Banco', 2, 1, 300),
  deco('trofeus', 'Estante de troféus', 2, 1, 1500),
  deco('maquina', 'Máquina de bebidas', 1, 1, 500),
  deco('fonte', 'Fonte', 2, 2, 2000),
  deco('tapete', 'Tapete da insígnia', 3, 1, 400, false),
  deco('tapeteLongo', 'Passarela', 2, 4, 900, false),
]

const PECAS = new Map([...Object.values(PECAS_INSTALACAO), ...DECORACOES].map((p) => [p.ref, p]))

export function peca(ref: string): Peca {
  return PECAS.get(ref) ?? DECORACOES[0]
}

export const decoracaoExiste = (ref: string) => PECAS.has(ref) && ref.startsWith('deco:')

export interface Piso {
  id: string
  nome: string
}

/** Pisos para pintar a planta. O piso padrão de cada campo vem de PISO_DO_CAMPO. */
export const PISOS: Piso[] = [
  { id: 'madeira', nome: 'Madeira' },
  { id: 'azulejo', nome: 'Azulejo' },
  { id: 'pedra', nome: 'Pedra' },
  { id: 'grama', nome: 'Grama' },
  { id: 'areia', nome: 'Areia' },
  { id: 'agua', nome: 'Água rasa' },
  { id: 'lava', nome: 'Rocha vulcânica' },
  { id: 'gelo', nome: 'Gelo' },
  { id: 'metal', nome: 'Metal' },
  { id: 'nuvem', nome: 'Nuvem' },
  { id: 'templo', nome: 'Mármore' },
  { id: 'sombra', nome: 'Pedra escura' },
  { id: 'insignia', nome: 'Cor da insígnia' },
]

export const PISO_DO_CAMPO: Record<string, string> = {
  padrao: 'madeira',
  vulcanico: 'lava',
  aquatico: 'azulejo',
  floresta: 'grama',
  rochoso: 'pedra',
  glacial: 'gelo',
  usina: 'metal',
  ceu: 'nuvem',
  templo: 'templo',
  sombras: 'sombra',
}

/** Tamanho da planta pelo porte da cidade. */
export const TAMANHO_PLANTA = {
  pequena: { largura: 14, altura: 10 },
  media: { largura: 18, altura: 12 },
  grande: { largura: 22, altura: 14 },
} as const
