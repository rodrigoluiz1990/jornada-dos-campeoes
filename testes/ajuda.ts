import { criarNovoJogo } from '../src/game/acoes'
import type { EstadoJogo, LadoBatalha } from '../src/game/modelo'
import { criarPokemon } from '../src/game/pokemon'
import type { Cofre, Gaveta } from '../src/store/cofre'

export const jogoNovo = (): EstadoJogo =>
  criarNovoJogo({ nome: 'Teste', idade: 10, cidadeNatal: 'Pallet Town', regiao: 'Kanto', avatar: '/x.webp', inicialDex: 4 })

export const lado = (nome: string, ...equipe: [number, number][]): LadoBatalha => ({ nome, avatar: '', equipe: equipe.map(([dex, nivel]) => criarPokemon(dex, nivel)) })

/** Cofre na memória, para testar o save sem navegador. */
export function cofreDeTeste(inicial: Partial<Record<Gaveta, string>> = {}): Cofre & { dados: Partial<Record<Gaveta, string>> } {
  const dados = { ...inicial }
  return {
    dados,
    ler: async (g) => dados[g] ?? null,
    gravar: async (g, texto) => void (dados[g] = texto),
    apagar: async (g) => void delete dados[g],
  }
}
