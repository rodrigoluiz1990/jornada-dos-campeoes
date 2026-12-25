import { describe, expect, it } from 'vitest'
import { avancarSemana, jogarPartidaOficial, marcarPartidaSemanal } from '../src/game/acoes'
import type { Batalha, EstadoJogo } from '../src/game/modelo'
import { criarPokemon } from '../src/game/pokemon'
import { jogarConfrontoDoMundial, mundialDaSemana, proximoConfronto, registrarConfrontoDoJogador } from '../src/game/mundial'
import { ordenarPorPontos } from '../src/game/rodada'
import { jogoNovo } from './ajuda'

/** Um jogo na última semana do ano, com o jogador dentro ou fora dos 8 melhores. */
function naSemanaDoTorneio(noTop: boolean): EstadoJogo {
  const s = jogoNovo()
  if (noTop) {
    s.jogador.pontos = s.rivais[2].pontos + 1
    ordenarPorPontos(s)
    s.equipe = [6, 9, 3, 143, 149, 65].map((dex) => criarPokemon(dex, 80))
  }
  s.data = '2026-12-27'
  s.adversarioSemanaId = null
  marcarPartidaSemanal(s)
  return s
}

/** Joga o próximo confronto, seja de quem for. */
const jogar = (s: EstadoJogo) => (s.adversarioSemanaId ? jogarPartidaOficial(s) : jogarConfrontoDoMundial(s)) as Batalha

describe('Torneio dos Mestres Oito', () => {
  it('fora da chave: nenhuma outra partida na semana, e os sete confrontos um por vez', () => {
    const s = naSemanaDoTorneio(false)
    expect(s.adversarioSemanaId).toBeNull()
    expect(jogarPartidaOficial(s)).toMatchObject({ ok: false })
    const chave = mundialDaSemana(s)!.chave
    const pontos = new Map(s.rivais.map((r) => [r.id, r.pontos]))
    for (let k = 1; k <= 7; k++) {
      expect(avancarSemana(s)).toMatchObject({ ok: false })
      const b = jogar(s)
      expect(b).toMatchObject({ torneio: true, assistida: true })
      expect(b.outras).toBeUndefined()
      expect(b.a.equipe).toHaveLength(6)
      expect(b.linhas.some((l) => l.destaque === 'xp' || l.evolucao)).toBe(false)
      expect(mundialDaSemana(s)!.partidas).toHaveLength(k)
    }
    const m = mundialDaSemana(s)!
    expect(chave).toContain(m.campeao)
    expect(m.partidas.map((p) => p.fase)).toEqual([0, 0, 0, 0, 1, 1, 2])
    expect(m.partidas.every((p) => Math.max(...p.placar!) === 6 && Math.min(...p.placar!) < 6)).toBe(true)
    expect(proximoConfronto(s)).toBeNull()
    // Só quem jogou o torneio teve partida na semana.
    expect(s.rivais.filter((r) => !chave.includes(r.id) && r.pontos !== pontos.get(r.id))).toHaveLength(0)
    expect(s.historicoOficial).toHaveLength(0)
    expect(avancarSemana(s)).toMatchObject({ ok: true })
    expect(s.rivais.filter((r) => !chave.includes(r.id) && r.pontos !== pontos.get(r.id))).toHaveLength(0)
    expect(s.adversarioSemanaId).not.toBeNull()
  }, 30_000)

  it('na chave: a sua partida entra na vez dela', () => {
    const s = naSemanaDoTorneio(true)
    expect(mundialDaSemana(s)!.chave).toContain('jogador')
    let suas = 0
    for (let k = 1; k <= 7; k++) {
      const proximo = proximoConfronto(s)!
      const minha = [proximo.a, proximo.b].includes('jogador')
      expect(s.adversarioSemanaId !== null).toBe(minha)
      if (minha) expect(jogarConfrontoDoMundial(s)).toMatchObject({ ok: false })
      const b = jogar(s)
      expect(!!b.assistida).toBe(!minha)
      expect(b.outras ?? []).toHaveLength(0)
      if (minha) suas += 1
      expect(mundialDaSemana(s)!.partidas.at(-1)).toMatchObject({ a: proximo.a, b: proximo.b })
    }
    expect(suas).toBeGreaterThanOrEqual(1)
    expect(s.historicoOficial).toHaveLength(suas)
    expect(mundialDaSemana(s)!.campeao).toBeDefined()
    expect(avancarSemana(s)).toMatchObject({ ok: true })
  }, 30_000)

  it('vencendo até a final, cada partida sua fica marcada para a pré-partida', () => {
    const s = naSemanaDoTorneio(true)
    const suas: number[] = []
    while (proximoConfronto(s)) {
      if (!s.adversarioSemanaId) jogarConfrontoDoMundial(s)
      else {
        const { a, b, fase } = proximoConfronto(s)!
        expect([a, b].sort()).toEqual(['jogador', s.adversarioSemanaId].sort())
        expect(s.formatoSemana).toBe(6)
        suas.push(fase)
        s.adversarioSemanaId = null
        registrarConfrontoDoJogador(s, true, [6, 0])
      }
    }
    expect(suas).toEqual([0, 1, 2])
    expect(mundialDaSemana(s)!.campeao).toBe('jogador')
    expect(s.mochila.masterBall).toBe(1)
  }, 30_000)
})
