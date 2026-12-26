import { afterEach, describe, expect, it } from 'vitest'
import { definirEstiloSprite, spriteGo, spriteHdUrl } from '../src/data/especies'

afterEach(() => definirEstiloSprite('home'))

describe('sprites do Pokémon GO', () => {
  it('só valem no estilo GO', () => {
    expect(spriteGo(6)).toBeUndefined()
    expect(spriteHdUrl(6)).toContain('/other/home/6.png')
  })
  it('têm shiny, forma regional e mega', () => {
    definirEstiloSprite('go')
    expect(spriteHdUrl(6)).toMatch(/\/pm6\.icon\.png$/)
    expect(spriteHdUrl(6, true)).toMatch(/\/pm6\.s\.icon\.png$/)
    expect(spriteHdUrl(10103)).toMatch(/\/pm37\.fALOLA\.icon\.png$/)
    expect(spriteHdUrl(10034)).toMatch(/\/pm6\.fMEGA_X\.icon\.png$/)
  })
  it('sem imagem no GO, usam a do HOME', () => {
    definirEstiloSprite('go')
    expect(spriteHdUrl(1025)).toContain('/other/home/1025.png')
    expect(spriteHdUrl(720)).toMatch(/\/pm720\./)
    expect(spriteHdUrl(720, true)).toContain('/other/home/shiny/720.png')
  })
})
