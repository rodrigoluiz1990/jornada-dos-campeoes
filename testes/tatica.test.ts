import { describe, expect, it } from 'vitest'
import { descreverEfeito, efeitoDoGolpe } from '../src/data/efeitos'
import { avancarSemana, jogarAmistoso, jogarPartidaOficial, motivoSemAmistoso } from '../src/game/acoes'
import { simularBatalha } from '../src/game/batalha'
import { cansar, CANSACO_LIVRE, descansar, vigor, type Postura } from '../src/game/tatica'
import { criarPokemon } from '../src/game/pokemon'
import { jogoNovo, lado } from './ajuda'

const comGolpes = (dex: number, nivel: number, ...golpes: string[]) => Object.assign(criarPokemon(dex, nivel), { golpes })
const umContraUm = (a: ReturnType<typeof comGolpes>, b: ReturnType<typeof comGolpes>) =>
  simularBatalha({ nome: 'A', avatar: '', equipe: [a] }, { nome: 'B', avatar: '', equipe: [b] })
/** Repete a batalha até a narração ter o texto (as chances são sorteadas). */
const acontece = (texto: RegExp, criar: () => ReturnType<typeof simularBatalha>) => {
  for (let i = 0; i < 300; i++) if (criar().linhas.some((l) => texto.test(l.texto))) return true
  return false
}

describe('efeitos dos golpes', () => {
  it('lê e descreve os efeitos', () => {
    expect(efeitoDoGolpe('swordsdance')?.stats).toEqual([{ proprio: true, stat: 'atk', estagios: 2, chance: 1 }])
    expect(descreverEfeito('flamethrower')).toBe('queima o alvo (10%)')
    expect(descreverEfeito('recover')).toBe('recupera 50% do HP')
    expect(descreverEfeito('tackle')).toBeNull()
  })

  it('queimadura tira HP a cada turno, e o tipo Fogo é imune', () => {
    expect(acontece(/perdeu HP com a queimadura/, () => umContraUm(comGolpes(143, 60, 'willowisp', 'tackle'), comGolpes(68, 60, 'tackle')))).toBe(true)
    expect(acontece(/foi queimado/, () => umContraUm(comGolpes(143, 60, 'willowisp', 'tackle'), comGolpes(6, 60, 'tackle')))).toBe(false)
  })

  it('sono faz perder a vez', () => {
    expect(acontece(/está dormindo/, () => umContraUm(comGolpes(143, 60, 'spore', 'tackle'), comGolpes(143, 60, 'tackle')))).toBe(true)
  })

  it('preparar o Ataque e recuperar HP aparecem na batalha', () => {
    expect(acontece(/Ataque de Snorlax subiu muito/, () => umContraUm(comGolpes(143, 60, 'swordsdance', 'tackle'), comGolpes(143, 60, 'tackle')))).toBe(true)
    expect(acontece(/Snorlax recuperou \d+ de HP/, () => umContraUm(comGolpes(143, 60, 'recover', 'tackle'), comGolpes(143, 60, 'tackle')))).toBe(true)
  })

  it('só com golpes de status, a batalha ainda termina', () => {
    expect(umContraUm(comGolpes(143, 60, 'recover'), comGolpes(143, 60, 'recover', 'growl')).linhas.at(-1)!.destaque).toBe('fim')
  })
})

describe('posturas e trocas', () => {
  const trocas = (postura: Postura) => {
    let n = 0
    for (let i = 0; i < 40; i++) {
      // O Charizard abre contra a Água e o Venusaur está no banco.
      const a = { ...lado('Ana', [6, 50], [3, 50]), postura }
      n += simularBatalha(a, lado('Bia', [9, 50], [131, 50])).linhas.filter((l) => l.texto.startsWith('Ana troca')).length
    }
    return n
  }
  it('a Ofensiva não troca; as outras trocam em desvantagem', () => {
    expect(trocas('ofensiva')).toBe(0)
    expect(trocas('equilibrada')).toBeGreaterThan(0)
    expect(trocas('defensiva')).toBeGreaterThanOrEqual(trocas('equilibrada') / 2)
  })
})

describe('cansaço', () => {
  it('quem só joga a partida da semana não perde rendimento', () => {
    const p = criarPokemon(6, 50)
    for (let i = 0; i < 60; i++) {
      expect(vigor(p)).toBe(1)
      cansar(p, 20)
      descansar(p, true)
    }
  })

  it('exausto rende menos, e o descanso resolve', () => {
    const p = criarPokemon(6, 50)
    for (let i = 0; i < 9; i++) cansar(p, 20)
    expect(p.cansaco).toBe(100)
    expect(vigor(p)).toBeCloseTo(0.82)
    descansar(p, false)
    expect(p.cansaco!).toBeLessThan(CANSACO_LIVRE)
  })

  it('a partida oficial cansa quem lutou e a semana recupera', () => {
    const s = jogoNovo()
    jogarPartidaOficial(s)
    expect(s.equipe[0].cansaco).toBe(20)
    avancarSemana(s)
    expect(s.equipe[0].cansaco).toBe(12)
  })
})

describe('amistoso', () => {
  it('um por semana, sem mexer em pontos, dinheiro nem HP', () => {
    const s = jogoNovo()
    const rival = s.rivais.filter((r) => r.id !== s.adversarioSemanaId).at(-1)!
    const antes = { pontos: s.jogador.pontos, rank: s.jogador.rank, dinheiro: s.jogador.dinheiro, dele: rival.pontos }
    const r = jogarAmistoso(s, rival.id, 1)
    expect('linhas' in r && r.contexto).toBe('amistoso')
    expect({ pontos: s.jogador.pontos, rank: s.jogador.rank, dinheiro: s.jogador.dinheiro, dele: rival.pontos }).toEqual(antes)
    expect(s.equipe[0].hpAtual).toBe(s.equipe[0].stats.hp)
    expect(s.historicoOficial).toHaveLength(0)
    expect(jogarAmistoso(s, rival.id, 1)).toMatchObject({ ok: false })
    jogarPartidaOficial(s)
    avancarSemana(s)
    expect(motivoSemAmistoso(s, s.rivais.filter((x) => x.id !== s.adversarioSemanaId).at(-1)!.id)).toBeNull()
  })

  it('treinador de classe acima recusa', () => {
    const s = jogoNovo()
    expect(motivoSemAmistoso(s, s.rivais[0].id)).toMatch(/só aceita/)
  })
})
