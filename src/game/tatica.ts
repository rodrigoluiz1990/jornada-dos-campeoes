import type { Pokemon } from './modelo'

/** Como o treinador luta: escolhida antes da partida, vale para os Pokémon dele na batalha inteira. */
export type Postura = 'ofensiva' | 'equilibrada' | 'defensiva'

export interface InfoPostura {
  id: Postura
  nome: string
  resumo: string
  /** Multiplicador do dano que causa e do que sofre. */
  causa: number
  sofre: number
  /** Peso dos golpes de status na escolha do golpe. */
  status: number
  /** Trocas por vantagem de tipo (fora as de nocaute) numa partida 3x3; nas maiores, uma a mais. */
  trocas: number
}

export const POSTURAS: InfoPostura[] = [
  { id: 'ofensiva', nome: 'Ofensiva', resumo: 'Causa e sofre 10% a mais de dano, sem trocas', causa: 1.1, sofre: 1.1, status: 0.55, trocas: 0 },
  { id: 'equilibrada', nome: 'Equilibrada', resumo: 'Golpes, status e trocas na medida', causa: 1, sofre: 1, status: 1, trocas: 1 },
  { id: 'defensiva', nome: 'Defensiva', resumo: 'Causa e sofre 10% a menos de dano, com mais status, cura e trocas', causa: 0.9, sofre: 0.9, status: 1.4, trocas: 2 },
]

export const infoPostura = (p: Postura | undefined): InfoPostura => POSTURAS.find((x) => x.id === p) ?? POSTURAS[1]

/** A postura de cada treinador do ranking: sempre a mesma para ele. */
export function posturaDoTreinador(id: string): Postura {
  let h = 7
  for (const c of id) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0
  return POSTURAS[h % 3].id
}

// ---------- Cansaço ----------

/** Cansaço que cada tipo de batalha soma a quem lutou (0 a 100). */
export const CANSACO_POR_BATALHA = { oficial: 20, ginasio: 20, liga: 20, amistoso: 15, selvagem: 6 } as const

/** Até aqui o cansaço não atrapalha: um Pokémon que só joga a partida da semana fica sempre abaixo disso. */
export const CANSACO_LIVRE = 35

export function cansar(p: Pokemon, quanto: number): void {
  p.cansaco = Math.min(100, Math.round((p.cansaco ?? 0) + quanto))
}

/** Virada da semana: quem lutou recupera um pouco; quem descansou, quase tudo. */
export function descansar(p: Pokemon, lutou: boolean): void {
  p.cansaco = Math.round((p.cansaco ?? 0) * (lutou ? 0.6 : 0.2)) || undefined
}

/** Fração da força que sobra: 1 sem cansaço, até 0,82 exausto (vale para o dano, a resistência e a velocidade). */
export function vigor(p: Pokemon): number {
  const c = p.cansaco ?? 0
  return c <= CANSACO_LIVRE ? 1 : 1 - (0.18 * (c - CANSACO_LIVRE)) / (100 - CANSACO_LIVRE)
}

/** Aviso do cansaço, quando ele já atrapalha. */
export function nivelDeCansaco(p: Pokemon): 'cansado' | 'exausto' | null {
  const c = p.cansaco ?? 0
  return c > 70 ? 'exausto' : c > CANSACO_LIVRE ? 'cansado' : null
}
