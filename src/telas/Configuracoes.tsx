import { useState } from 'react'
import { createPortal } from 'react-dom'
import { movimentar, trocarAvatar } from '../game/acoes'
import { RANK_LICENCA } from '../game/divisao'
import { ordenarPorPontos } from '../game/rodada'
import { useEstado, useJogo } from '../store/jogo'
import { useUi } from '../store/ui'
import ComoJogar from '../ui/ComoJogar'
import { Avatar, Botao, Modal, Painel, TituloTela } from '../ui/componentes'
import GaleriaAvatares from '../ui/GaleriaAvatares'
import SeletorTema, { SeletorEstiloPartida, SeletorFundoPartida, SeletorVelocidade } from '../ui/SeletorTema'
import { useAcao } from '../ui/useAcao'

export default function Configuracoes() {
  const s = useEstado()
  const definir = useJogo((j) => j.definir)
  const sairDoJogo = useUi((u) => u.sairDoJogo)
  const acao = useAcao()
  const [manual, setManual] = useState(false)
  const [galeria, setGaleria] = useState(false)

  function exportar() {
    const blob = new Blob([JSON.stringify(s, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `jornada_${s.jogador.nome.toLowerCase().replace(/\s+/g, '_')}_sem${s.semana}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  function apagar() {
    if (!confirm('Apagar o jogo salvo neste navegador? Exporte o save antes se quiser guardar.')) return
    sairDoJogo()
    definir(null)
  }

  return (
    <>
      <TituloTela titulo="Configurações" subtitulo="O jogo é salvo automaticamente neste navegador a cada ação." />
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Painel titulo="🧢 Treinador">
          <div className="flex items-center gap-3">
            <Avatar src={s.jogador.avatar} tamanho={64} className="w-16 h-16 min-w-16 max-w-16 max-h-16" />
            <div className="flex-1">
              <div className="font-black text-forte">{s.jogador.nome}</div>
              <div className="text-xs text-slate-400">Avatar do treinador</div>
            </div>
            <Botao onClick={() => setGaleria(true)}>🖼️ Trocar avatar</Botao>
          </div>
        </Painel>

        <Painel titulo="🎨 Aparência">
          <p className="text-xs text-slate-400 mb-3">Fundo do jogo:</p>
          <SeletorTema />
          <p className="text-xs text-slate-400 mt-4 mb-2">Velocidade da narração das partidas:</p>
          <SeletorVelocidade />
        </Painel>

        <Painel titulo="⚔️ Tela de partida" className="lg:col-span-2">
          <p className="text-xs text-slate-400 mb-3">Estilo do placar, inspirado nas ligas do anime:</p>
          <SeletorEstiloPartida />
          <p className="text-xs text-slate-400 mt-4 mb-2">Cor de fundo do placar:</p>
          <SeletorFundoPartida />
        </Painel>

        <Painel titulo="💾 Jogo">
          <div className="flex flex-wrap gap-2">
            <Botao variante="sucesso" onClick={exportar}>💾 Exportar save (JSON)</Botao>
            <Botao onClick={() => setManual(true)}>📖 Como Jogar</Botao>
            <Botao onClick={sairDoJogo}>🏠 Voltar ao início</Botao>
            <Botao variante="perigo" onClick={apagar}>🗑️ Apagar jogo</Botao>
          </div>
        </Painel>

        {import.meta.env.DEV && (
          <Painel titulo="🛠️ Ferramentas de teste (só no modo dev)">
            <div className="flex flex-wrap gap-2">
              <Botao onClick={() => acao((e) => movimentar(e, 10000, 'Teste: dinheiro extra', 'treinador'))}>+ ₽ 10.000</Botao>
              <Botao
                onClick={() =>
                  acao((e) => {
                    const alvo = e.rivais.find((r) => r.rank === RANK_LICENCA)
                    if (alvo && e.jogador.pontos <= alvo.pontos) e.jogador.pontos = alvo.pontos + 1
                    ordenarPorPontos(e)
                  })
                }
              >Ir para rank #{RANK_LICENCA}</Botao>
              <Botao onClick={() => acao((e) => void (e.ginasio.prestigio += 50))}>+50 prestígio</Botao>
              <Botao onClick={() => acao((e) => e.equipe.forEach((p) => (p.hpAtual = p.stats.hp)))}>Curar todos</Botao>
            </div>
          </Painel>
        )}
      </div>
      {/* No corpo da página: dentro do painel a galeria ficaria presa a ele. */}
      {galeria && createPortal(<GaleriaAvatares atual={s.jogador.avatar} aoEscolher={(url) => acao((e) => trocarAvatar(e, url))} aoFechar={() => setGaleria(false)} />, document.body)}
      {manual && (
        <Modal titulo="📖 Como Jogar" aoFechar={() => setManual(false)}>
          <ComoJogar />
        </Modal>
      )}
    </>
  )
}
