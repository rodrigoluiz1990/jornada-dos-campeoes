import { useState } from 'react'
import { createPortal } from 'react-dom'
import { ESPECIES } from '../data/especies'
import { entrarNoElenco, movimentar, ok, falha, trocarAvatar } from '../game/acoes'
import { criarPokemon } from '../game/pokemon'
import { RANK_LICENCA } from '../game/divisao'
import { ordenarPorPontos } from '../game/rodada'
import { exportarHistorico } from '../store/historico'
import { useEstado, useJogo } from '../store/jogo'
import { useUi } from '../store/ui'
import ComoJogar from '../ui/ComoJogar'
import { Avatar, Botao, Modal, Painel, TituloTela } from '../ui/componentes'
import GaleriaAvatares from '../ui/GaleriaAvatares'
import SeletorTema, { SeletorEstiloPartida, SeletorCartaoPokemon, SeletorIconesItens, SeletorVelocidade } from '../ui/SeletorTema'
import { useAcao } from '../ui/useAcao'

export default function Configuracoes() {
  const s = useEstado()
  const definir = useJogo((j) => j.definir)
  const sairDoJogo = useUi((u) => u.sairDoJogo)
  const acao = useAcao()
  const [manual, setManual] = useState(false)
  const [galeria, setGaleria] = useState(false)

  async function exportar() {
    // O histórico das batalhas dos treinadores (guardado à parte no navegador) vai junto no arquivo.
    const historico = await exportarHistorico(s.idJogo)
    // O save vai com recuo (legível); o histórico, que é grande, vai compacto.
    const texto = JSON.stringify({ ...s, historico: 0 }, null, 2).replace(/"historico": 0(\s*)}$/, (_, fim: string) => `"historico": ${JSON.stringify(historico)}${fim}}`)
    const blob = new Blob([texto], { type: 'application/json' })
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
      {/* Um bloco por configuração. */}
      {/* Os blocos de cada linha com a mesma altura. */}
      <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-4">
        <Painel titulo="🧢 Treinador">
          <div className="flex items-center gap-3">
            <Avatar src={s.jogador.avatar} tamanho={64} />
            <div className="flex-1">
              <div className="font-black text-forte">{s.jogador.nome}</div>
              <div className="text-xs text-slate-400">Avatar do treinador</div>
            </div>
            <Botao onClick={() => setGaleria(true)}>🖼️ Trocar avatar</Botao>
          </div>
        </Painel>

        <Painel titulo="🎨 Fundo do jogo">
          <SeletorTema />
        </Painel>

        <Painel titulo="⏱️ Velocidade da narração">
          <SeletorVelocidade />
        </Painel>

        <Painel titulo="🎒 Ícones dos itens">
          <SeletorIconesItens />
        </Painel>

        <Painel titulo="🃏 Cartão dos Pokémon nas equipes" className="lg:col-span-2">
          <SeletorCartaoPokemon />
        </Painel>

        <Painel titulo="⚔️ Placar da partida" className="lg:col-span-2">
          <SeletorEstiloPartida />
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
            <DarPokemon />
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

/** Ferramenta de teste: põe no elenco um Pokémon escolhido pelo nome, com o nível e, se marcado, shiny. */
function DarPokemon() {
  const acao = useAcao()
  const [nome, setNome] = useState('')
  const [nivel, setNivel] = useState(5)
  const [shiny, setShiny] = useState(false)
  const achado = ESPECIES.find((e) => e.nome.toLowerCase() === nome.trim().toLowerCase())
  const campo = 'h-9 px-3 rounded-xl bg-slate-900 border border-slate-700 text-sm text-forte'
  return (
    <div className="flex flex-wrap items-center gap-2 mt-3">
      <input list="especies-teste" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Pokémon (ex.: Pichu)" className={`${campo} w-48`} />
      <datalist id="especies-teste">
        {ESPECIES.map((e) => (
          <option key={e.dex} value={e.nome} />
        ))}
      </datalist>
      <input type="number" min={1} max={100} value={nivel} onChange={(e) => setNivel(Math.max(1, Math.min(100, Number(e.target.value) || 1)))} className={`${campo} w-20`} title="Nível" />
      <label className="flex items-center gap-1.5 text-sm text-slate-300">
        <input type="checkbox" checked={shiny} onChange={(e) => setShiny(e.target.checked)} /> ✨ Shiny
      </label>
      <Botao
        disabled={!achado}
        onClick={() =>
          acao((e) => {
            if (!achado) return falha('Pokémon não encontrado.')
            const p = criarPokemon(achado.dex, nivel)
            if (shiny) p.shiny = true
            entrarNoElenco(e, p)
            return ok(`${shiny ? '✨ ' : ''}${p.nome} (Lv. ${p.nivel}) entrou no elenco.`)
          })
        }
      >
        Pôr no elenco
      </Botao>
    </div>
  )
}
