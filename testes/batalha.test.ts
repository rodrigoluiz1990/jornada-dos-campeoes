import { describe, expect, it } from 'vitest'
import { simularBatalha } from '../src/game/batalha'
import { lado } from './ajuda'

describe('batalha', () => {
  it('termina com um vencedor e o HP sempre dentro do limite', () => {
    for (let i = 0; i < 200; i++) {
      const a = lado('A', [6, 50], [25, 50], [143, 50])
      const b = lado('B', [9, 50], [3, 50], [94, 50])
      const maximo = { a: a.equipe.map((p) => p.stats.hp), b: b.equipe.map((p) => p.stats.hp) }
      const r = simularBatalha(a, b)
      expect(r.linhas.at(-1)!.destaque).toBe('fim')
      for (const l of r.linhas) for (const id of ['a', 'b'] as const) l[id].hp.forEach((hp, j) => {
        expect(hp).toBeGreaterThanOrEqual(0)
        expect(hp).toBeLessThanOrEqual(maximo[id][j])
        expect(Number.isInteger(hp)).toBe(true)
      })
      const perdedor = r.vencedor === 'a' ? 'b' : 'a'
      expect(r.linhas.at(-1)![perdedor].hp.every((h) => h === 0)).toBe(true)
    }
  })

  it('o nível alto vence o baixo', () => {
    for (let i = 0; i < 50; i++) expect(simularBatalha(lado('A', [6, 60]), lado('B', [6, 15])).vencedor).toBe('a')
  })

  it('times iguais ficam perto de metade das vitórias', () => {
    let v = 0
    const n = 1500
    for (let i = 0; i < n; i++) if (simularBatalha(lado('A', [6, 50], [9, 50]), lado('B', [6, 50], [9, 50])).vencedor === 'a') v++
    expect(v / n).toBeGreaterThan(0.44)
    expect(v / n).toBeLessThan(0.56)
  })

  it('sem Pokémon de pé, o lado A perde sem lutar', () => {
    const a = lado('A', [6, 50])
    a.equipe[0].hpAtual = 0
    const r = simularBatalha(a, lado('B', [4, 5]))
    expect(r.vencedor).toBe('b')
    expect(r.participantesA).toEqual([])
  })

  it('o nocaute dá EXP a quem está em campo', () => {
    const r = simularBatalha(lado('A', [6, 60]), lado('B', [10, 5]), { xpPorNocaute: () => 100 })
    expect(r.eventosA[0]).toContainEqual({ xp: 100 })
    expect(r.nocautesA).toEqual([1])
  })
})
