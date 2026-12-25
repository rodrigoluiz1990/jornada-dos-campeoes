import type { ResultadoOficial } from '../game/modelo'

/** Maior sequência de vitórias e a sequência atual (vitórias ou derrotas seguidas no fim). */
export function sequencias(hist: ResultadoOficial[]) {
  let maior = 0
  let corrida = 0
  for (const h of hist) {
    corrida = h.venceu ? corrida + 1 : 0
    maior = Math.max(maior, corrida)
  }
  let atual = 0
  const ultimo = hist.at(-1)
  for (let i = hist.length - 1; i >= 0 && hist[i].venceu === ultimo?.venceu; i--) atual++
  return { maior, atual, venceuUltima: ultimo?.venceu ?? false }
}
