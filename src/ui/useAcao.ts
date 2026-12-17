import type { Resultado } from '../game/acoes'
import type { Batalha, EstadoJogo } from '../game/modelo'
import { useJogo } from '../store/jogo'
import { useUi } from '../store/ui'

/** Executa uma ação do jogo e dá o retorno na interface (aviso ou abre a batalha). */
export function useAcao() {
  const executar = useJogo((s) => s.executar)
  return (acao: (s: EstadoJogo) => Resultado | Batalha | void) => {
    const r = executar(acao)
    if (!r) return
    const ui = useUi.getState()
    if ('linhas' in r) ui.assistir(r)
    else ui.avisar(r.msg, r.ok ? 'ok' : 'erro')
  }
}
