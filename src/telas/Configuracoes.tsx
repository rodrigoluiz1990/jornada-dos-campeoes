import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ESPECIES } from '../data/especies'
import { IDS_MENU } from '../data/iconesHud'
import { ESTILOS_ICONE, itemInfo } from '../data/itens'
import { entrarNoElenco, movimentar, ok, falha, trocarAvatar } from '../game/acoes'
import { criarPokemon } from '../game/pokemon'
import { RANK_LICENCA } from '../game/divisao'
import { ordenarPorPontos } from '../game/rodada'
import { formatarData } from '../game/util'
import { ehClara, ESTILOS_CARTAO, useConfig, VELOCIDADES_PARTIDA, type Tema } from '../store/config'
import { exportarHistorico } from '../store/historico'
import { useEstado, useJogo } from '../store/jogo'
import { useUi } from '../store/ui'
import CartaoPokemon from '../ui/CartaoPokemon'
import ComoJogar from '../ui/ComoJogar'
import { Avatar, Botao, Modal, TituloTela } from '../ui/componentes'
import GaleriaAvatares from '../ui/GaleriaAvatares'
import IconePintado from '../ui/IconePintado'
import IconePredio from '../ui/IconePredio'
import { ItemIcone } from '../ui/itens'
import { Confronto, ESTILOS_PARTIDA } from '../ui/placares'
import { batalhaDeAmostra, FUNDOS_PARTIDA, usePokemonDeAmostra } from '../ui/SeletorTema'
import { useAcao } from '../ui/useAcao'

/** As linhas da lista; a que está em foco (mouse por cima ou clicada) é a da prévia, à direita. */
type Linha = 'treinador' | 'tema' | 'velocidade' | 'estiloTela' | 'cartao' | 'placar' | 'jogo' | 'dev'

const TEMAS: { id: Tema; nome: string }[] = [
  { id: 'claro', nome: 'Claro' },
  { id: 'escuro', nome: 'Escuro' },
  { id: 'personalizado', nome: 'Personalizado' },
]

export default function Configuracoes() {
  const s = useEstado()
  const definir = useJogo((j) => j.definir)
  const sairDoJogo = useUi((u) => u.sairDoJogo)
  const acao = useAcao()
  const config = useConfig()
  const [foco, setFoco] = useState<Linha>('tema')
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

  const linha = (id: Linha) => ({ id, foco: foco === id, aoFocar: () => setFoco(id) })

  return (
    <>
      <TituloTela titulo="Configurações" subtitulo="O jogo é salvo automaticamente neste navegador a cada ação." />
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-5">
        <div className="flex flex-col gap-1.5">
          <LinhaConfig {...linha('treinador')} rotulo="Treinador">
            <Avatar src={s.jogador.avatar} tamanho={34} />
            <span className="font-extrabold text-forte">{s.jogador.nome}</span>
          </LinhaConfig>

          <LinhaConfig {...linha('tema')} rotulo="Fundo do jogo">
            <Opcoes foco={foco === 'tema'} opcoes={TEMAS} atual={config.tema} aoMudar={(id) => config.definirTema(id)} />
            {config.tema === 'personalizado' && (
              // A cor escolhida numa bolinha, como as do placar; o clique abre o seletor de cor.
              <label title="Cor do fundo" className="relative w-8 h-8 rounded-full border border-slate-600 overflow-hidden cursor-pointer ring-2 ring-rose-500 ring-offset-2 ring-offset-slate-900" style={{ background: config.corTema }}>
                <input type="color" value={config.corTema} onChange={(e) => config.definirCorTema(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer" />
              </label>
            )}
          </LinhaConfig>

          <LinhaConfig {...linha('velocidade')} rotulo="Velocidade da narração">
            <Opcoes
              foco={foco === 'velocidade'}
              opcoes={VELOCIDADES_PARTIDA.map((v, i) => ({ id: i, nome: v.rotulo }))}
              atual={config.velocidadePartida}
              aoMudar={(i) => config.definirVelocidadePartida(i)}
            />
          </LinhaConfig>

          <LinhaConfig {...linha('estiloTela')} rotulo="Estilo de tela">
            <Opcoes foco={foco === 'estiloTela'} opcoes={ESTILOS_ICONE} atual={config.iconesItens} aoMudar={(id) => config.definirIconesItens(id)} />
          </LinhaConfig>

          <LinhaConfig {...linha('cartao')} rotulo="Cartão dos Pokémon">
            <Opcoes foco={foco === 'cartao'} opcoes={ESTILOS_CARTAO} atual={config.cartaoPokemon} aoMudar={(id) => config.definirCartaoPokemon(id)} />
          </LinhaConfig>

          <LinhaConfig {...linha('placar')} rotulo="Placar da partida">
            <Opcoes foco={foco === 'placar'} opcoes={ESTILOS_PARTIDA} atual={config.estiloPartida} aoMudar={(id) => config.definirEstiloPartida(id)} />
          </LinhaConfig>

          <LinhaConfig {...linha('jogo')} rotulo="Jogo">
            <Botao variante="sucesso" onClick={exportar}>Exportar save</Botao>
            <Botao onClick={() => setManual(true)}>Como Jogar</Botao>
            <Botao onClick={sairDoJogo}>Voltar ao início</Botao>
            <Botao variante="perigo" onClick={apagar}>Apagar jogo</Botao>
          </LinhaConfig>

          {import.meta.env.DEV && (
            <LinhaConfig {...linha('dev')} rotulo="Testes (dev)">
              <Botao onClick={() => acao((e) => movimentar(e, 10000, 'Teste: dinheiro extra', 'treinador'))}>+ ₽ 10.000</Botao>
              <Botao
                onClick={() =>
                  acao((e) => {
                    const alvo = e.rivais.find((r) => r.rank === RANK_LICENCA)
                    if (alvo && e.jogador.pontos <= alvo.pontos) e.jogador.pontos = alvo.pontos + 1
                    ordenarPorPontos(e)
                  })
                }
              >
                Rank #{RANK_LICENCA}
              </Botao>
              <Botao onClick={() => acao((e) => void (e.ginasio.prestigio += 50))}>+50 prestígio</Botao>
              <Botao onClick={() => acao((e) => e.equipe.forEach((p) => (p.hpAtual = p.stats.hp)))}>Curar todos</Botao>
            </LinhaConfig>
          )}
        </div>

        {/* A prévia vai da primeira à última linha da lista: a altura vem só da lista (o conteúdo fica no meio e, se não
            couber, rola por dentro). */}
        <div className="relative min-h-80">
        <div className="painel rounded-2xl p-4 flex flex-col lg:absolute lg:inset-0 overflow-y-auto">
          <div className="text-xs font-black uppercase tracking-wider text-slate-400 mb-1">Prévia</div>
          <div className="flex-1 flex flex-col justify-center items-center">
            <div className="w-full max-w-2xl">
              <Previa foco={foco} aoTrocarAvatar={() => setGaleria(true)} />
            </div>
          </div>
        </div>
        </div>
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

/**
 * Uma configuração por linha, como nas opções do Legends: Arceus: o nome à esquerda e o controle à direita. A linha em
 * foco ganha o nome numa flâmula clara.
 */
function LinhaConfig({ rotulo, foco, aoFocar, children }: { id: Linha; rotulo: string; foco: boolean; aoFocar: () => void; children: ReactNode }) {
  // A flâmula contrasta com o fundo: creme com letra escura no escuro; escura com letra branca no claro (cores fixas,
  // fora da escala slate, que o tema claro inverte).
  const { tema, corTema } = useConfig()
  const fundoClaro = tema === 'claro' || (tema === 'personalizado' && ehClara(corTema))
  const flamula = fundoClaro ? { background: '#1e293b', color: '#ffffff' } : { background: '#fbf3dc', color: '#1c1a16' }
  return (
    <div
      onMouseEnter={aoFocar}
      onClick={aoFocar}
      className={`min-h-[52px] flex flex-wrap items-center gap-3 rounded-lg border transition ${foco ? 'bg-slate-800/70 border-slate-600' : 'bg-slate-900/60 border-slate-800'}`}
    >
      <div
        className={`self-stretch flex items-center w-56 shrink-0 pl-4 pr-8 text-sm font-extrabold transition ${foco ? '' : 'text-forte'}`}
        style={foco ? { ...flamula, clipPath: 'polygon(0 0, calc(100% - 18px) 0, 100% 50%, calc(100% - 18px) 100%, 0 100%)', borderRadius: '8px 0 0 8px' } : undefined}
      >
        {rotulo}
      </div>
      <div className="flex-1 min-w-0 flex flex-wrap items-center justify-end gap-2 py-2 pr-3">{children}</div>
    </div>
  )
}

/** Forma de seta dos dois lados, a da opção escolhida (como no Legends: Arceus). */
const SETA = 'polygon(14px 0, calc(100% - 14px) 0, 100% 50%, calc(100% - 14px) 100%, 14px 100%, 0 50%)'

/**
 * Opções de uma linha. Até 3 ficam todas à vista, com a escolhida em destaque; com mais, só a escolhida, entre as setas
 * ‹ › que passam para a anterior e a próxima. Na linha em foco, a escolhida fica azul.
 */
function Opcoes<T extends string | number>({ opcoes, atual, aoMudar, foco }: { opcoes: { id: T; nome: string }[]; atual: T; aoMudar: (id: T) => void; foco: boolean }) {
  const i = Math.max(0, opcoes.findIndex((o) => o.id === atual))
  const passo = (d: number) => aoMudar(opcoes[(i + d + opcoes.length) % opcoes.length].id)
  const escolhida = (nome: string, setas: boolean) => (
    <span
      className={`h-9 min-w-36 px-6 flex items-center justify-center gap-3 text-sm font-extrabold transition ${foco ? 'bg-sky-700 text-white' : 'bg-slate-700/80 text-forte'}`}
      style={{ clipPath: SETA }}
    >
      {setas && <BotaoSeta lado={-1} aoClicar={() => passo(-1)} />}
      <span className="flex-1 text-center">{nome}</span>
      {setas && <BotaoSeta lado={1} aoClicar={() => passo(1)} />}
    </span>
  )
  if (opcoes.length > 3) return <div className="w-72 flex justify-end">{escolhida(opcoes[i].nome, true)}</div>
  return (
    <div className="flex items-center gap-1">
      {opcoes.map((o) =>
        o.id === atual ? (
          <span key={o.id}>{escolhida(o.nome, false)}</span>
        ) : (
          <button key={o.id} type="button" onClick={() => aoMudar(o.id)} className="h-9 min-w-28 px-4 text-sm font-bold text-slate-500 hover:text-forte transition">
            {o.nome}
          </button>
        ),
      )}
    </div>
  )
}

function BotaoSeta({ lado, aoClicar }: { lado: -1 | 1; aoClicar: () => void }) {
  return (
    <button type="button" onClick={(e) => (e.stopPropagation(), aoClicar())} className="w-5 h-6 flex items-center justify-center opacity-80 hover:opacity-100" aria-label={lado < 0 ? 'Anterior' : 'Próxima'}>
      <svg viewBox="0 0 8 12" className="w-2.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d={lado < 0 ? 'M6 1 L2 6 L6 11' : 'M2 1 L6 6 L2 11'} />
      </svg>
    </button>
  )
}

/** O que cada linha mostra na prévia. */
function Previa({ foco, aoTrocarAvatar }: { foco: Linha; aoTrocarAvatar: () => void }) {
  const s = useEstado()
  const config = useConfig()
  const amostra = usePokemonDeAmostra()
  // O placar na prévia sempre no 6x6, para mostrar o estilo inteiro.
  const batalha = useMemo(() => (foco === 'placar' ? batalhaDeAmostra(s, 6) : null), [foco, s])

  if (foco === 'treinador')
    return (
      <div className="flex flex-col items-center gap-3 py-4">
        <Avatar src={s.jogador.avatar} tamanho={180} />
        <div className="text-lg font-black text-forte">{s.jogador.nome}</div>
        <Botao onClick={aoTrocarAvatar}>Trocar avatar</Botao>
      </div>
    )
  if (foco === 'velocidade') return <NarracaoDeAmostra ms={VELOCIDADES_PARTIDA[config.velocidadePartida]?.ms ?? 450} />
  if (foco === 'estiloTela')
    return (
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-8 gap-2 place-items-center">
          {(['pocao', 'superPocao', 'pokebola', 'greatBall', 'ultraBall', 'restos', 'faixaEscolhida', 'expShare'] as const).map((id) => (
            <ItemIcone key={id} item={itemInfo(id)} tamanho={36} />
          ))}
        </div>
        <div className="grid grid-cols-7 gap-2 place-items-center">
          {IDS_MENU.map((id) => (
            <IconePintado key={id} id={id} emoji={EMOJI_MENU[id]} tamanho={32} classeEmoji="text-xl" />
          ))}
        </div>
        <div className="flex justify-center gap-6">
          <IconePredio predio="centro" tamanho={96} />
          <IconePredio predio="mart" tamanho={96} />
        </div>
      </div>
    )
  if (foco === 'cartao')
    return (
      <div className="p-1.5 pr-2 rounded-2xl bg-slate-900/60 border border-slate-800">
        <CartaoPokemon p={amostra} />
      </div>
    )
  if (foco === 'placar' && batalha)
    return (
      <div className="flex flex-col gap-2">
        <Confronto batalha={batalha.batalha} passo={batalha.passo} fim={false} />
        {config.estiloPartida === 'johto' && (
          <CoresDoPlacar />
        )}
      </div>
    )
  if (foco === 'jogo' || foco === 'dev')
    return (
      <div className={`flex flex-col gap-4 ${foco === 'dev' ? 'items-start' : 'items-center'}`}>
        <div className="flex items-center gap-3">
          <Avatar src={s.jogador.avatar} tamanho={56} />
          <div>
            <div className="font-black text-forte">{s.jogador.nome}</div>
            <div className="text-xs text-slate-400">
              Semana {s.semana} • {formatarData(s.data)} • Rank #{s.jogador.rank}
            </div>
          </div>
        </div>
        {foco === 'dev' && <DarPokemon />}
      </div>
    )
  // Fundo do jogo: o tema já vale para a tela toda; a prévia mostra um painel e um cartão nele.
  return (
    <div className="flex flex-col gap-3">
      <div className="p-1.5 pr-2 rounded-2xl bg-slate-900/60 border border-slate-800">
        <CartaoPokemon p={amostra} />
      </div>
      <div className="flex justify-center gap-2">
        <Botao variante="sucesso">Jogar partida</Botao>
        <Botao>Voltar</Botao>
      </div>
    </div>
  )
}

/** Os emojis do menu (os do estilo que ainda não tem os ícones desenhados). */
const EMOJI_MENU: Record<string, string> = {
  painel: '🏠', elenco: '📋', treinamento: '🏋️', calendario: '📅', ranking: '🏆', ginasio: '🏛️', expedicoes: '🧭',
  loja: '🏪', mochila: '🎒', financas: '💰', rotom: '📱', configuracoes: '⚙️', comoJogar: '📖',
}

/** Cor de fundo do placar da Liga Johto, em bolinhas numa linha (o nome aparece ao passar o mouse). */
function CoresDoPlacar() {
  const { fundoPartida, definirFundoPartida } = useConfig()
  const livre = fundoPartida !== '' && !FUNDOS_PARTIDA.some((f) => f.cor === fundoPartida)
  const anel = (ativo: boolean) => (ativo ? 'ring-2 ring-rose-500 ring-offset-2 ring-offset-slate-900' : 'hover:scale-110')
  return (
    <div className="flex justify-center items-center gap-2.5">
      {FUNDOS_PARTIDA.map((f) => (
        <button
          key={f.rotulo}
          type="button"
          title={f.rotulo}
          onClick={() => definirFundoPartida(f.cor)}
          className={`w-8 h-8 rounded-full border border-slate-600 transition ${anel(fundoPartida === f.cor)}`}
          style={{ background: f.cor || 'linear-gradient(135deg, #0f172a 50%, #ffffff 50%)' }}
        />
      ))}
      <label title="Outra cor" className={`relative w-8 h-8 rounded-full border border-slate-600 overflow-hidden cursor-pointer transition ${anel(livre)}`} style={{ background: livre ? fundoPartida : 'conic-gradient(#f43f5e, #f59e0b, #22c55e, #3b82f6, #a855f7, #f43f5e)' }}>
        <input type="color" value={fundoPartida || '#3b3550'} onChange={(e) => definirFundoPartida(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer" />
      </label>
    </div>
  )
}

const LINHAS_AMOSTRA = ['Rodrigo escolhe Pikachu!', 'Lance escolhe Dragonite!', 'Pikachu usou Thunderbolt! (−48 HP)', 'Dragonite usou Outrage! (−61 HP)', 'Pikachu usou Iron Tail! É super efetivo!', 'Dragonite foi nocauteado!']

/** Narração de amostra que vai aparecendo na velocidade escolhida e recomeça. */
function NarracaoDeAmostra({ ms }: { ms: number }) {
  const [n, setN] = useState(1)
  useEffect(() => {
    setN(1)
    const id = setInterval(() => setN((x) => (x >= LINHAS_AMOSTRA.length + 2 ? 1 : x + 1)), ms)
    return () => clearInterval(id)
  }, [ms])
  return (
    <div className="h-48 flex flex-col gap-1 text-sm">
      {LINHAS_AMOSTRA.slice(0, n).map((l) => (
        <p key={l} className="text-slate-300">
          {l}
        </p>
      ))}
    </div>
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
    <div className="flex flex-wrap items-center gap-2">
      <input list="especies-teste" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Pokémon (ex.: Pichu)" className={`${campo} w-48`} />
      <datalist id="especies-teste">
        {ESPECIES.map((e) => (
          <option key={e.dex} value={e.nome} />
        ))}
      </datalist>
      <input type="number" min={1} max={100} value={nivel} onChange={(e) => setNivel(Math.max(1, Math.min(100, Number(e.target.value) || 1)))} className={`${campo} w-20`} title="Nível" />
      <label className="flex items-center gap-1.5 text-sm text-slate-300">
        <input type="checkbox" checked={shiny} onChange={(e) => setShiny(e.target.checked)} /> Shiny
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
