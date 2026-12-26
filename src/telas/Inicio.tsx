import { lazy, Suspense, useRef, useState } from 'react'
import type { PartidaRival } from '../game/modelo'
import { importarHistorico } from '../store/historico'
import { baixarSaveComProblema } from '../store/exportar'
import { useJogo } from '../store/jogo'
import { fotosDaqui } from '../store/salvamento'
import { useUi } from '../store/ui'
import { Botao, Modal } from '../ui/componentes'

const ComoJogar = lazy(() => import('../ui/ComoJogar'))
const ConfiguracoesIniciais = lazy(() => import('../ui/ConfiguracoesIniciais'))

export default function Inicio() {
  const jogo = useJogo((s) => s.jogo)
  const comProblema = useJogo((s) => s.comProblema)
  const definir = useJogo((s) => s.definir)
  const { entrarNoJogo, irInicio, avisar } = useUi()
  const arquivo = useRef<HTMLInputElement>(null)
  const [modal, setModal] = useState<'manual' | 'config' | null>(null)

  function carregarArquivo(f: File) {
    f.text()
      .then(async (txt) => {
        // O histórico das batalhas dos treinadores vem junto no arquivo e volta para o banco do navegador.
        const { historico, ...dados } = JSON.parse(fotosDaqui(txt)) as { historico?: Record<string, PartidaRival[]> }
        const { migrarSave } = await import('../game/migracao')
        const jogo = migrarSave(dados)
        if (historico) await importarHistorico(jogo.idJogo!, historico)
        definir(jogo)
        entrarNoJogo()
        avisar('Jogo carregado!')
      })
      .catch(() => avisar('Arquivo de save inválido.', 'erro'))
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-lg painel rounded-3xl overflow-hidden shadow-2xl text-center">
        <img src={`${import.meta.env.BASE_URL}marca/logo.webp`} alt="" width={1344} height={756} className="block w-full h-auto" />
        <div className="p-6 sm:p-8 pt-5 sm:pt-6 space-y-6">
          <div>
            <h1 className="sr-only">Pokémon: Jornada dos Campeões</h1>
            <p className="text-sm text-slate-400">Suba no ranking mundial, administre seu elenco e construa o seu próprio ginásio.</p>
          </div>

          {comProblema && (
            <div role="alert" className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 space-y-3">
              <p className="text-sm font-bold text-amber-300">Não foi possível abrir o seu jogo salvo. Ele continua guardado neste navegador: baixe uma cópia antes de começar outro.</p>
              <Botao className="w-full py-2.5 text-sm" onClick={() => baixarSaveComProblema(comProblema)}>
                Baixar o save
              </Botao>
            </div>
          )}

          <div className="space-y-3">
            {jogo && (
              <Botao variante="sucesso" className="w-full py-3.5 text-sm" onClick={entrarNoJogo}>
                Continuar — {jogo.jogador.nome} (Semana {jogo.semana})
              </Botao>
            )}
            <Botao variante="primario" className="w-full py-3.5 text-sm" onClick={() => irInicio('novo-jogo')}>
              Novo Jogo
            </Botao>
            <Botao className="w-full py-3 text-sm" onClick={() => arquivo.current?.click()}>
              Carregar Jogo Salvo
            </Botao>
            <Botao className="w-full py-3 text-sm" onClick={() => setModal('manual')}>
              Como Jogar
            </Botao>
            <Botao variante="fantasma" className="w-full py-2.5 text-sm" onClick={() => setModal('config')}>
              Configurações
            </Botao>
            <input
              ref={arquivo}
              type="file"
              accept=".json"
              className="hidden"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) carregarArquivo(f)
                e.target.value = ''
              }}
            />
          </div>
          {jogo && <p className="text-[11px] text-slate-500">Começar um novo jogo substitui o progresso salvo neste navegador.</p>}
        </div>
      </div>

      {modal === 'manual' && (
        <Modal titulo="📖 Como Jogar" aoFechar={() => setModal(null)}>
          <Suspense>
            <ComoJogar />
          </Suspense>
        </Modal>
      )}
      {modal === 'config' && (
        <Modal titulo="⚙️ Configurações" aoFechar={() => setModal(null)} largura="max-w-xl">
          <Suspense>
            <ConfiguracoesIniciais />
          </Suspense>
        </Modal>
      )}
    </main>
  )
}
