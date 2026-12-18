import { useJogo } from '../store/jogo'

/** Id da ficha de quem tem esse nome: 'jogador', um rival do ranking ou null (sem ficha, como os genéricos). */
export function useIdTreinador(): (nome: string) => string | null {
  const jogo = useJogo((s) => s.jogo)
  return (nome) => {
    if (!jogo) return null
    if (nome === jogo.jogador.nome) return 'jogador'
    return jogo.rivais.find((r) => r.nome === nome)?.id ?? null
  }
}
