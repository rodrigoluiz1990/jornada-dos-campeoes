import { Component, type ReactNode } from 'react'
import { exportarSave } from '../store/exportar'
import { salvarAgora, useJogo } from '../store/jogo'
import { useUi } from '../store/ui'
import { Botao } from './componentes'

/** Se uma tela falhar ao desenhar, mostra o erro com as saídas (Home e exportar o save), em vez de uma página em branco. */
export default class LimiteDeErro extends Component<{ children: ReactNode }, { erro: Error | null }> {
  state: { erro: Error | null } = { erro: null }

  static getDerivedStateFromError(erro: unknown) {
    return { erro: erro instanceof Error ? erro : new Error(String(erro)) }
  }

  voltar = (ir: () => void) => {
    ir()
    this.setState({ erro: null })
  }

  render() {
    const { erro } = this.state
    if (!erro) return this.props.children
    const jogo = useJogo.getState().jogo
    const ui = useUi.getState()
    return (
      <main className="min-h-screen flex items-center justify-center p-4">
        <div role="alert" className="w-full max-w-md painel rounded-3xl p-6 sm:p-8 text-center space-y-5 shadow-2xl">
          <div>
            <h1 className="text-xl font-black text-forte">Algo deu errado nesta tela</h1>
            <p className="text-sm text-slate-400 mt-2">O seu jogo continua salvo.</p>
            <p className="text-[11px] text-slate-500 mt-3 break-words">{erro.message}</p>
          </div>
          <div className="space-y-2">
            {jogo && ui.emJogo && (
              <Botao variante="sucesso" className="w-full py-3 text-sm" onClick={() => this.voltar(ui.entrarNoJogo)}>
                Voltar à Home
              </Botao>
            )}
            {jogo && (
              <Botao variante="primario" className="w-full py-3 text-sm" onClick={() => void exportarSave(jogo)}>
                Exportar save
              </Botao>
            )}
            <Botao className="w-full py-3 text-sm" onClick={() => void salvarAgora().finally(() => location.reload())}>
              Recarregar o jogo
            </Botao>
          </div>
        </div>
      </main>
    )
  }
}
