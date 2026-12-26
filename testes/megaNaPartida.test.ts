import { expect, it } from 'vitest'
import { generoDe } from '../src/data/generos'
import { formaMega } from '../src/data/megas'
import { criarPokemon } from '../src/game/pokemon'
import { pokemonNoPasso } from '../src/ui/pokemonNoPasso'

it('Pokémon de save antigo (sem gênero guardado) megaevolui na partida e mantém o gênero', () => {
  const mega = formaMega(6, 'Y')!
  const p = { ...criarPokemon(6, 78), genero: undefined, mega: { id: mega.id, nome: mega.nome, linha: 2 } }
  const lado = { ativo: 0, hp: [50] }
  const [antes, depois] = [1, 2].map((passo) => pokemonNoPasso(p as never, lado as never, 0, passo))
  expect(depois.dex).toBe(mega.id)
  expect(generoDe(depois)).toBe(generoDe(antes))
})
