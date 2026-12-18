import { useMemo, useState } from 'react'
import { adversarioDaSemana, movimentar, titulares } from '../game/acoes'
import { RANK_LICENCA } from '../game/divisao'
import type { Batalha, EstadoJogo } from '../game/modelo'
import { deResumo } from '../game/pokemon'
import { ordenarPorPontos } from '../game/rodada'
import { useEstado, useJogo } from '../store/jogo'
import { useUi } from '../store/ui'
import ComoJogar from '../ui/ComoJogar'
import { Botao, Modal, Painel, TituloTela } from '../ui/componentes'
import { Confronto } from '../ui/placares'
import SeletorTema, { SeletorEstiloPartida, SeletorVelocidade } from '../ui/SeletorTema'
import { useAcao } from '../ui/useAcao'

/** Batalha de amostra para a prévia do estilo: a última jogada (no meio), ou a equipe atual contra o adversário da semana. */
function batalhaDeAmostra(s: EstadoJogo): { batalha: Batalha; passo: number } | null {
  if (s.ultimaBatalha) return { batalha: s.ultimaBatalha, passo: Math.floor(s.ultimaBatalha.linhas.length / 2) }
  const rival = adversarioDaSemana(s) ?? s.rivais.find((r) => r.rank === s.jogador.rank - 1)
  const equipeA = titulares(s)
  if (!rival || equipeA.length === 0) return null
  const equipeB = rival.equipe.map(deResumo)
  const lado = (equipe: typeof equipeA) => ({ ativo: 0, hp: equipe.map((p) => p.stats.hp) })
  return {
    passo: 0,
    batalha: {
      id: 'amostra', contexto: 'oficial', titulo: '', data: s.data, vencedor: 'a', resumo: [],
      a: { nome: s.jogador.nome, avatar: s.jogador.avatar, rank: s.jogador.rank, equipe: equipeA },
      b: { nome: rival.nome, avatar: rival.avatar, detalhe: rival.titulo, rank: rival.rank, equipe: equipeB },
      linhas: [{ texto: '', a: lado(equipeA), b: lado(equipeB) }],
    },
  }
}

export default function Configuracoes() {
  const s = useEstado()
  const definir = useJogo((j) => j.definir)
  const sairDoJogo = useUi((u) => u.sairDoJogo)
  const acao = useAcao()
  const [manual, setManual] = useState(false)
  const amostra = useMemo(() => batalhaDeAmostra(s), [s])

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
        <Painel titulo="🎨 Aparência">
          <p className="text-xs text-slate-400 mb-3">Fundo do jogo:</p>
          <SeletorTema />
          <p className="text-xs text-slate-400 mt-4 mb-2">Velocidade da narração das partidas:</p>
          <SeletorVelocidade />
        </Painel>

        <Painel titulo="⚔️ Tela de partida" className="lg:col-span-2">
          <p className="text-xs text-slate-400 mb-3">Estilo do placar, inspirado nas ligas do anime:</p>
          <SeletorEstiloPartida />
          {amostra && (
            <div className="mt-4">
              <p className="text-xs text-slate-400 mb-2">Prévia:</p>
              <Confronto batalha={amostra.batalha} passo={amostra.passo} fim={false} />
            </div>
          )}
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
      {manual && (
        <Modal titulo="📖 Como Jogar" aoFechar={() => setManual(false)}>
          <ComoJogar />
        </Modal>
      )}
    </>
  )
}
