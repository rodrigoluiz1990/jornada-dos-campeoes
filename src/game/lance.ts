import { simularBatalha, type OpcoesBatalha, type ResultadoSimulacao } from './batalha'
import { itemInfo, type ItemId } from '../data/itens'
import type { EstadoJogo, LadoBatalha } from './modelo'
import { comSemente } from './util'

// Decisões no meio da partida. A partida é simulada inteira de uma vez, com semente; quando o jogador decide algo numa
// pausa, a mesma ação roda de novo a partir do estado de antes, com a decisão. O que já foi narrado sai igual (os sorteios
// são os mesmos até ali) e o resto muda. Os sorteios da batalha são separados dos outros, para a rodada dos outros
// treinadores não mudar com as decisões.

/** Item de cura que dá para usar no meio da partida. */
export const ehDeCura = (id: ItemId): boolean => ['cura', 'reviver'].includes(itemInfo(id).efeito.tipo)

/** Roda a ação com os sorteios do lance em `s.lance` (sem ele, com os do navegador). */
export function rodarAcao<T>(s: EstadoJogo, acao: (s: EstadoJogo) => T): T {
  const { lance } = s
  if (!lance) return acao(s)
  try {
    return comSemente(lance.semente + 1, () => acao(s))
  } finally {
    delete s.lance
  }
}

/** Batalha do jogador (lado A): segue as decisões dele e gasta da mochila o item usado. */
export function simularDoJogador(s: EstadoJogo, ladoA: LadoBatalha, ladoB: LadoBatalha, opcoes: OpcoesBatalha & { semItens?: boolean }): ResultadoSimulacao {
  const { lance } = s
  if (!lance) return simularBatalha(ladoA, ladoB, opcoes)
  const curas = opcoes.semItens ? [] : Object.keys(s.mochila).filter((id) => s.mochila[id] > 0 && ehDeCura(id))
  const sim = comSemente(lance.semente, () => simularBatalha(ladoA, ladoB, lance.parar ? { ...opcoes, decisoes: { lista: lance.decisoes, curas } } : opcoes))
  if (sim.itemUsado) s.mochila[sim.itemUsado] -= 1
  return sim
}
