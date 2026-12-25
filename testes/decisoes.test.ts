import { describe, expect, it } from 'vitest'
import { jogarPartidaOficial } from '../src/game/acoes'
import { rodarAcao } from '../src/game/lance'
import type { Batalha, Decisao, EstadoJogo } from '../src/game/modelo'
import { criarPokemon } from '../src/game/pokemon'
import { jogoNovo } from './ajuda'

/** Jogo com três titulares fortes, numa semana 3x3. */
function jogo(nivelDele = 33): EstadoJogo {
  const s = jogoNovo()
  s.equipe = [[6, 30], [9, 30], [3, 30]].map(([d, n]) => Object.assign(criarPokemon(d, n), { titular: true }))
  s.formatoSemana = 3
  s.formatoRodada = { semana: s.semana, n: 3 }
  const rival = s.rivais.find((r) => r.id === s.adversarioSemanaId)!
  rival.equipe = [9, 130, 143].map((dex) => ({ dex, nivel: nivelDele }))
  // Só alguns treinadores: a rodada dos outros fica rápida.
  s.rivais = s.rivais.filter((r, i) => r === rival || i < 40)
  s.mochila = { superPocao: 2, reviver: 1 }
  return s
}
function jogar(antes: EstadoJogo, semente: number, decisoes: (Decisao | null)[] = [], parar = true) {
  const s = structuredClone(antes)
  s.lance = { semente, parar, decisoes }
  const b = rodarAcao(s, jogarPartidaOficial) as Batalha
  return { s, b, pausas: b.linhas.flatMap((l, i) => (l.pausa ? [{ ...l.pausa, i }] : [])) }
}
/** Primeira semente em que a partida serve para o teste. */
function achar(antes: EstadoJogo, serve: (r: ReturnType<typeof jogar>) => boolean) {
  for (let k = 1; k < 80; k++) if (serve(jogar(antes, k))) return k
  throw new Error('nenhuma semente serve')
}

/** Quem está de pé e ferido na primeira pausa (−1 = ninguém). */
const ferido = (r: ReturnType<typeof jogar>) => (r.pausas[0] ? r.b.linhas[r.pausas[0].i].a.hp.findIndex((h, i) => h > 0 && h < r.b.linhas[r.pausas[0].i].a.hpMax![i] * 0.9) : -1)

describe('decisões no meio da partida', () => {
  const antes = jogo()

  it('a mesma semente repete a partida igual, e a ação não deixa nada no save', () => {
    const [x, y] = [jogar(antes, 5), jogar(antes, 5)]
    expect(y.b.linhas).toEqual(x.b.linhas)
    expect(x.s.lance).toBeUndefined()
  })

  it('sem parar, não há pausas', () => {
    expect(jogar(antes, 5, [], false).pausas).toHaveLength(0)
  })

  it('escolher quem entra muda só o que vem depois, e a rodada dos outros continua a mesma', () => {
    const k = achar(antes, (r) => !!r.pausas[0]?.caiu)
    const x = jogar(antes, k)
    const p = x.pausas[0].i
    const y = jogar(antes, k, [{ ativo: 2 }])
    expect(y.b.linhas.slice(0, p + 1)).toEqual(x.b.linhas.slice(0, p + 1))
    expect(y.b.linhas[p + 1].a.ativo).toBe(2)
    const dos = (b: Batalha) => b.outras!.map((o) => [o.a.id, o.b.id, o.vencedor, o.kos])
    expect(dos(y.b)).toEqual(dos(x.b))
  })

  it('o item recupera HP, sai da mochila e só dá para usar um', () => {
    const antes = jogo(24)
    const k = achar(antes, (r) => r.pausas.length >= 2 && ferido(r) >= 0)
    const x = jogar(antes, k)
    const p = x.pausas[0].i
    const em = ferido(x)
    const y = jogar(antes, k, [{ item: { id: 'superPocao', em } }, { item: { id: 'superPocao', em } }])
    expect(y.b.linhas[p + 1].a.hp[em]).toBeGreaterThan(x.b.linhas[p].a.hp[em])
    expect(y.s.mochila.superPocao).toBe(1)
    expect(y.pausas.slice(1).every((q) => !q.item)).toBe(true)
  })

  it('o Reviver traz de volta quem caiu, e ele pode entrar', () => {
    const k = achar(antes, (r) => !!r.pausas[0]?.caiu)
    const p = jogar(antes, k).pausas[0].i
    const y = jogar(antes, k, [{ item: { id: 'reviver', em: 0 }, ativo: 0 }])
    expect(y.b.linhas[p + 2].a.ativo).toBe(0)
    expect(y.b.linhas[p + 2].a.hp[0]).toBeGreaterThan(0)
  })

  it('decisão impossível é ignorada', () => {
    const k = achar(antes, (r) => !!r.pausas[0]?.caiu)
    const y = jogar(antes, k, [{ ativo: 0, item: { id: 'hiperPocao', em: 9 } }])
    expect(y.b.linhas).toEqual(jogar(antes, k).b.linhas)
  })
})
