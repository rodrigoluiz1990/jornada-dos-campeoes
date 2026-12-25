import { describe, expect, it } from 'vitest'
import { avancarSemana, jogarPartidaOficial } from '../src/game/acoes'
import { criarPokemon } from '../src/game/pokemon'
import { aceitarTroca, ladosDaTroca, proporTroca, recusarTroca, semanaDeTrocas } from '../src/game/troca'
import { jogoNovo } from './ajuda'

function comProposta() {
  const s = jogoNovo()
  // No fim do ranking todos têm um Pokémon só: a proposta vem quando o jogador já subiu.
  s.jogador.rank = 200
  s.equipe = [6, 9, 3, 59, 65, 94, 130, 149, 143, 26].flatMap((d) => [40, 60, 80].map((n) => criarPokemon(d, n)))
  expect(proporTroca(s)).toBe(true)
  return { s, t: s.trocas![0] }
}

describe('troca de Pokémon', () => {
  it('a proposta chega pelo Rotom, com espécies que os dois não têm', () => {
    const { s, t } = comProposta()
    expect(s.mensagens[0].trocaId).toBe(t.id)
    const { rival, meu, dele } = ladosDaTroca(s, t)!
    expect(rival.elenco!.some((p) => p.dex === meu.dex)).toBe(false)
    expect(s.equipe.some((p) => p.dex === dele.dex)).toBe(false)
    expect(dele.dex).not.toBe(rival.especies[0])
  })

  it('aceitar troca os dois de dono e devolve o item', () => {
    const { s, t } = comProposta()
    const { rival, meu, dele } = ladosDaTroca(s, t)!
    meu.item = 'restos'
    const [n, m, i] = [s.equipe.length, rival.elenco!.length, s.equipe.indexOf(meu)]
    expect(aceitarTroca(s, t.id).ok).toBe(true)
    expect([s.equipe.length, rival.elenco!.length]).toEqual([n, m])
    expect(s.equipe[i]).toMatchObject({ dex: dele.dex, nivel: dele.nivel, trocadoCom: { nome: rival.nome } })
    expect(s.equipe.some((p) => p.uid === meu.uid)).toBe(false)
    expect(rival.elenco!.some((p) => p.dex === meu.dex && p.nivel === meu.nivel)).toBe(true)
    expect(s.mochila.restos).toBe(1)
    expect(aceitarTroca(s, t.id).ok).toBe(false)
  })

  it('recusada ou vencida, não dá mais para aceitar', () => {
    const a = comProposta()
    recusarTroca(a.s, a.t.id)
    expect(aceitarTroca(a.s, a.t.id).ok).toBe(false)
    const b = comProposta()
    b.s.semana += 2
    semanaDeTrocas(b.s)
    expect(b.t.status).toBe('expirada')
  })

  it('é rara: em 40 anos, no máximo duas por ano em média', () => {
    const { s } = comProposta()
    s.trocas = []
    let n = 0
    for (let k = 0; k < 52 * 40; k++) {
      s.semana += 1
      const antes = s.trocas!.at(-1)?.id
      semanaDeTrocas(s)
      if (s.trocas!.at(-1)?.id !== antes) n += 1
    }
    expect(n / 40).toBeGreaterThan(0.7)
    expect(n / 40).toBeLessThan(2)
  })

  it('a semana vira com uma proposta em aberto', () => {
    const { s } = comProposta()
    jogarPartidaOficial(s)
    expect(avancarSemana(s).ok).toBe(true)
  })
})
