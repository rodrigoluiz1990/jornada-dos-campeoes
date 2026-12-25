import { describe, expect, it } from 'vitest'
import { avancarSemana, jogarPartidaOficial } from '../src/game/acoes'
import type { EstadoJogo } from '../src/game/modelo'
import { aplicarPontos, ordenarPorPontos, variacaoPontos } from '../src/game/rodada'
import { jogoNovo } from './ajuda'

function rankingEmOrdem(s: EstadoJogo) {
  const todos = [...s.rivais.map((r) => ({ rank: r.rank, pontos: r.pontos })), { rank: s.jogador.rank, pontos: s.jogador.pontos }].sort((a, b) => a.rank - b.rank)
  expect(todos.map((t) => t.rank)).toEqual(todos.map((_, i) => i + 1))
  for (let i = 1; i < todos.length; i++) expect(todos[i].pontos).toBeLessThanOrEqual(todos[i - 1].pontos)
}

describe('pontos', () => {
  it('vencer quem tem mais pontos rende mais', () => {
    expect(variacaoPontos(1000, 1400)).toBeGreaterThan(variacaoPontos(1000, 1000))
    expect(variacaoPontos(1000, 1000)).toBe(16)
    expect(variacaoPontos(3000, 100)).toBe(1)
  })

  it('o que um ganha o outro perde, sem ficar negativo', () => {
    const a = { pontos: 500 }
    const b = { pontos: 520 }
    const v = aplicarPontos(a, b)
    expect([a.pontos, b.pontos]).toEqual([500 + v, 520 - v])
    const zerado = { pontos: 3 }
    aplicarPontos({ pontos: 3 }, zerado)
    expect(zerado.pontos).toBe(0)
  })
})

describe('ranking', () => {
  it('numera de #1 até o último, pela ordem dos pontos', () => {
    const s = jogoNovo()
    s.jogador.pontos = s.rivais[10].pontos + 1
    ordenarPorPontos(s)
    rankingEmOrdem(s)
  })

  it('as semanas passam e o ranking continua inteiro', () => {
    const s = jogoNovo()
    const semana = s.semana
    const total = s.rivais.length
    for (let i = 0; i < 6; i++) {
      for (const p of s.equipe) p.hpAtual = p.stats.hp
      const r = jogarPartidaOficial(s)
      expect('linhas' in r).toBe(true)
      expect(avancarSemana(s)).toMatchObject({ ok: true })
    }
    expect(s.semana).toBe(semana + 6)
    expect(s.rivais).toHaveLength(total)
    expect(s.historicoOficial).toHaveLength(6)
    rankingEmOrdem(s)
  }, 30_000)
})
