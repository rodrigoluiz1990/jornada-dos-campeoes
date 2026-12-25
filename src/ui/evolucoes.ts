import { PEDRAS_EVOLUCAO } from '../data/evolucao'
import { EVOLUCOES } from '../data/evolucoes'

/** Como uma espécie evolui: por nível, com uma pedra do jogo ou outra condição (só informativa). */
export type CondicaoEvolucao = { tipo: 'nivel'; nivel: number } | { tipo: 'pedra'; nome: string } | { tipo: 'outra'; texto: string }

function condicao(c: number | string): CondicaoEvolucao {
  if (typeof c === 'number') return { tipo: 'nivel', nivel: c }
  if (c.startsWith('i:')) return { tipo: 'pedra', nome: PEDRAS_EVOLUCAO.find((p) => p.id === c.slice(2))?.nome ?? 'Pedra' }
  return { tipo: 'outra', texto: c }
}

/** Evoluções diretas de uma espécie, com a condição de cada uma. */
export function evolucoesDe(dex: number): { para: number; condicao: CondicaoEvolucao }[] {
  return EVOLUCOES.filter(([de]) => de === dex).map(([, para, c]) => ({ para, condicao: condicao(c) }))
}

/** Espécie da qual esta evolui (ou null se for o primeiro estágio). */
export function preEvolucao(dex: number): number | null {
  return EVOLUCOES.find(([, para]) => para === dex)?.[0] ?? null
}

export function textoCondicao(c: CondicaoEvolucao): string {
  return c.tipo === 'nivel' ? `Lv. ${c.nivel}` : c.tipo === 'pedra' ? c.nome : c.texto
}
