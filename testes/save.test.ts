import { afterEach, describe, expect, it, vi } from 'vitest'
import type { EstadoJogo } from '../src/game/modelo'
import { migrarSave } from '../src/game/migracao'
import { carregarSave, criarGravador, fotosDaqui, textoDoSave, VERSAO_SAVE } from '../src/store/salvamento'
import { cofreDeTeste, jogoNovo } from './ajuda'

const guardado = (jogo: unknown, version = VERSAO_SAVE) => JSON.stringify({ state: { jogo }, version })

afterEach(() => vi.restoreAllMocks())

describe('abrir o save', () => {
  it('abre o save da versão atual como está', async () => {
    const jogo = jogoNovo()
    const r = await carregarSave(cofreDeTeste({ atual: textoDoSave(jogo) }))
    expect(r.comProblema).toBeNull()
    expect(r.jogo).toEqual(JSON.parse(JSON.stringify(jogo)))
  })

  it('as fotos dos treinadores valem no lugar onde o jogo está aberto', () => {
    const texto = '{"a":"/masters/red-icone.webp","b":"./treinadores/t_an_x.webp","c":"https://x.com/masters/y.webp"}'
    expect(JSON.parse(fotosDaqui(texto, './'))).toEqual({ a: './masters/red-icone.webp', b: './treinadores/t_an_x.webp', c: 'https://x.com/masters/y.webp' })
    expect(JSON.parse(fotosDaqui(texto, '/'))).toMatchObject({ a: '/masters/red-icone.webp', b: '/treinadores/t_an_x.webp' })
  })

  it('sem save, começa vazio', async () => {
    expect(await carregarSave(cofreDeTeste())).toEqual({ jogo: null, comProblema: null })
  })

  it('converte o de versão antiga e guarda uma cópia do original', async () => {
    const texto = guardado(jogoNovo(), VERSAO_SAVE - 1)
    const cofre = cofreDeTeste({ atual: texto })
    const r = await carregarSave(cofre)
    expect(r.jogo?.jogador.nome).toBe('Teste')
    expect(cofre.dados.copia).toBe(texto)
    expect(JSON.parse(cofre.dados.atual!).version).toBe(VERSAO_SAVE)
  })

  it('não apaga o save quando a conversão falha', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const jogo = jogoNovo() as unknown as Record<string, unknown>
    jogo.versao = 999
    const texto = guardado(jogo, VERSAO_SAVE - 1)
    const cofre = cofreDeTeste({ atual: texto })
    expect(await carregarSave(cofre)).toEqual({ jogo: null, comProblema: texto })
    expect(cofre.dados).toEqual({ atual: texto, copia: texto })
  })

  it('não apaga o save quando o texto está cortado', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
    const cofre = cofreDeTeste({ atual: '{"state":{"jo' })
    expect((await carregarSave(cofre)).comProblema).toBe('{"state":{"jo')
    expect(cofre.dados.atual).toBe('{"state":{"jo')
  })
})

describe('converter o save', () => {
  it('recusa arquivo que não é save', () => {
    expect(() => migrarSave(null)).toThrow()
    expect(() => migrarSave({ versao: 10 })).toThrow()
  })

  it('converter de novo não muda o jogador nem a equipe', () => {
    const jogo = jogoNovo()
    const antes = structuredClone(jogo)
    const depois = migrarSave(structuredClone(jogo))
    expect(depois.jogador).toEqual(antes.jogador)
    expect(depois.equipe).toEqual(antes.equipe)
    expect(depois.rivais.length).toBe(antes.rivais.length)
  })
})

describe('gravar o save', () => {
  it('junta as mudanças seguidas e grava só a última', async () => {
    const gravados: (EstadoJogo | null)[] = []
    const g = criarGravador(async (j) => void gravados.push(j), () => undefined, 20)
    const ultimo = jogoNovo()
    g.agendar(jogoNovo())
    g.agendar(jogoNovo())
    g.agendar(ultimo)
    await g.descarregar()
    expect(gravados).toEqual([ultimo])
    await g.descarregar()
    expect(gravados).toHaveLength(1)
  })

  it('avisa quando o navegador recusa', async () => {
    const falhou = vi.fn()
    const g = criarGravador(() => Promise.reject(new Error('cheio')), falhou, 0)
    g.agendar(null)
    await g.descarregar()
    expect(falhou).toHaveBeenCalledOnce()
  })
})
