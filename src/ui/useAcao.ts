import type { Resultado } from '../game/acoes'
import type { Batalha, EstadoJogo } from '../game/modelo'
import type { AcaoPesada } from '../game/pesadas'
import { useJogo } from '../store/jogo'
import { useUi } from '../store/ui'

/** Dá o retorno de uma ação na interface: aviso ou a batalha para assistir. */
function mostrar(r: Resultado | Batalha | void) {
  if (!r) return
  const ui = useUi.getState()
  if ('linhas' in r) ui.assistir(r)
  else ui.avisar(r.msg, r.ok ? 'ok' : 'erro')
}

/** A ação falhou no meio: nada foi gravado (ela mexe numa cópia do jogo). */
function falhou(e: unknown) {
  console.error(e)
  useUi.getState().avisar('Algo deu errado e nada foi alterado. Tente de novo.', 'erro')
}

/** Executa uma ação do jogo e dá o retorno na interface (aviso ou abre a batalha). */
export function useAcao() {
  const executar = useJogo((s) => s.executar)
  return (acao: (s: EstadoJogo) => Resultado | Batalha | void) => {
    try {
      mostrar(executar(acao))
    } catch (e) {
      falhou(e)
    }
  }
}

/** Como useAcao, para as ações demoradas (game/pesadas): a tela continua respondendo enquanto calcula. */
export function useAcaoPesada() {
  const executarNoFundo = useJogo((s) => s.executarNoFundo)
  return (acao: AcaoPesada) => void executarNoFundo(acao).then(mostrar, falhou)
}
