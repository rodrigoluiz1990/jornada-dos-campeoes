import { useRef, useState } from 'react'
import { migrarSave } from '../game/migracao'
import { useJogo } from '../store/jogo'
import { useUi } from '../store/ui'
import ComoJogar from '../ui/ComoJogar'
import { Botao, Modal } from '../ui/componentes'
import SeletorTema, { SeletorEstiloPartida, SeletorVelocidade } from '../ui/SeletorTema'

export default function Inicio() {
  const jogo = useJogo((s) => s.jogo)
  const definir = useJogo((s) => s.definir)
  const { entrarNoJogo, irInicio, avisar } = useUi()
  const arquivo = useRef<HTMLInputElement>(null)
  const [modal, setModal] = useState<'manual' | 'config' | null>(null)

  function carregarArquivo(f: File) {
    f.text()
      .then((txt) => {
        definir(migrarSave(JSON.parse(txt)))
        entrarNoJogo()
        avisar('Jogo carregado!')
      })
      .catch(() => avisar('Arquivo de save inválido.', 'erro'))
  }

  return (
    <main className="min-h-screen flex items-center justify-center p-4">
      <div className="w-full max-w-lg painel rounded-3xl p-6 sm:p-8 shadow-2xl text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-rose-500/15 border border-rose-500/40 text-rose-300 text-xs font-extrabold uppercase tracking-wider">
          🏆 Série Mundial de Coroação
        </div>
        <div>
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-forte leading-tight">
            Pokémon:
            <br />
            Jornada dos <span className="text-rose-500">Campeões</span>
          </h1>
          <p className="text-sm text-slate-400 mt-2">Suba no ranking mundial, administre seu elenco e construa o seu próprio ginásio.</p>
        </div>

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

      {modal === 'manual' && (
        <Modal titulo="📖 Como Jogar" aoFechar={() => setModal(null)}>
          <ComoJogar />
        </Modal>
      )}
      {modal === 'config' && (
        <Modal titulo="⚙️ Configurações" aoFechar={() => setModal(null)} largura="max-w-xl">
          <p className="text-xs text-slate-400 mb-3">Fundo do jogo:</p>
          <SeletorTema />
          <p className="text-xs text-slate-400 mt-4 mb-2">Velocidade da narração das partidas:</p>
          <SeletorVelocidade />
          <p className="text-xs text-slate-400 mt-4 mb-2">Estilo da tela de partida:</p>
          <SeletorEstiloPartida />
        </Modal>
      )}
    </main>
  )
}
