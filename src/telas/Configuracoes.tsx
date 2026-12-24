import { useEffect, useMemo, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { ESPECIES } from '../data/especies'
import { alfaDe, comAlfa, copiarHud, paraHex, FONTES_HUD, HUD_REALISTA, HUDS_PRONTOS, hudPorId, MOLDURAS, SPRITES_HUD, type Hud } from '../data/huds'
import { IDS_ABAS, IDS_MENU } from '../data/iconesHud'
import { ESTILOS_ICONE, itemInfo } from '../data/itens'
import { entrarNoElenco, movimentar, ok, falha, trocarAvatar } from '../game/acoes'
import { criarPokemon } from '../game/pokemon'
import { RANK_LICENCA } from '../game/divisao'
import { ordenarPorPontos } from '../game/rodada'
import { formatarData } from '../game/util'
import { ehClara, ESTILOS_CARTAO, useConfig, VELOCIDADES_PARTIDA, type Tema } from '../store/config'
import { exportarHistorico } from '../store/historico'
import { exportarHud, guardarImagemEnviada, imagensDoHud, importarHud } from '../store/hudArquivo'
import { apagarImagens, useImagemHud } from '../store/hudImagens'
import { useEstado, useJogo } from '../store/jogo'
import { useUi } from '../store/ui'
import CartaoPokemon from '../ui/CartaoPokemon'
import ComoJogar from '../ui/ComoJogar'
import { Abas, Avatar, Botao, Modal, Painel, TituloTela } from '../ui/componentes'
import GaleriaAvatares from '../ui/GaleriaAvatares'
import IconePintado from '../ui/IconePintado'
import IconePredio from '../ui/IconePredio'
import { ItemIcone } from '../ui/itens'
import { Confronto, ESTILOS_PARTIDA } from '../ui/placares'
import { batalhaDeAmostra, FUNDOS_PARTIDA, usePokemonDeAmostra } from '../ui/SeletorTema'
import { useAcao } from '../ui/useAcao'

/** As linhas da lista; a que está em foco (mouse por cima ou clicada) é a da prévia, à direita. */
type Linha =
  | 'treinador' | 'tema' | 'velocidade' | 'estiloTela' | 'cartao' | 'placar' | 'jogo' | 'dev'
  // Linhas do editor, quando o HUD em uso é do jogador.
  | 'hudNome' | 'hudCores' | 'hudBase' | 'hudMoldura' | 'hudFonte' | 'hudFundo' | 'hudSprites' | 'hudIcones' | 'hudIconesMenu'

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
  const [foco, setFoco] = useState<Linha>('estiloTela')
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

  // ---------- HUD ----------
  const hud = hudPorId(config.hud, config.hudsProprios)
  const editavel = config.hudsProprios.some((h) => h.id === hud.id)
  const todosHuds = [...HUDS_PRONTOS, ...config.hudsProprios]
  /** Muda o HUD do jogador em uso (numa cópia) e salva. */
  const editar = (mudar: (h: Hud) => void) => {
    const h: Hud = JSON.parse(JSON.stringify(hud))
    mudar(h)
    config.salvarHud(h)
  }
  /** Novo HUD a partir do que está em uso; o editor aparece logo abaixo. */
  function criarHud() {
    config.salvarHud(copiarHud(hud, `Meu HUD ${config.hudsProprios.length + 1}`))
    setFoco('hudNome')
  }
  async function excluirHud() {
    if (!confirm(`Excluir o HUD "${hud.nome}"?`)) return
    await apagarImagens(imagensDoHud(hud)).catch(() => undefined)
    config.removerHud(hud.id)
    setFoco('estiloTela')
  }
  async function importar(arquivo: File | undefined) {
    if (!arquivo) return
    const r = await importarHud(arquivo)
    if (typeof r === 'string') return alert(r)
    config.salvarHud(r)
    setFoco('estiloTela')
  }
  async function enviarImagem(arquivo: File | undefined, aplicar: (h: Hud, chave: string) => void) {
    if (!arquivo) return
    try {
      const chave = await guardarImagemEnviada(arquivo)
      editar((h) => aplicar(h, chave))
    } catch (e) {
      alert((e as Error).message)
    }
  }

  return (
    <>
      <TituloTela titulo="Configurações" subtitulo="O jogo é salvo automaticamente neste navegador a cada ação." />
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-5">
        <div className="flex flex-col gap-1.5">
          <LinhaConfig {...linha('treinador')} rotulo="Treinador">
            <Avatar src={s.jogador.avatar} tamanho={34} />
            <span className="font-extrabold text-forte">{s.jogador.nome}</span>
          </LinhaConfig>

          <LinhaConfig {...linha('estiloTela')} rotulo="Estilo de tela">
            <Opcoes foco={foco === 'estiloTela'} opcoes={todosHuds} atual={hud.id} aoMudar={(id) => config.definirHud(id)} />
            <Botao onClick={criarHud} title="Criar um HUD a partir deste">Criar HUD</Botao>
            <label className="botao botao-secundario cursor-pointer px-3.5 py-2 rounded-xl text-xs font-extrabold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700">
              Importar
              <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => (void importar(e.target.files?.[0]), (e.target.value = ''))} />
            </label>
            {editavel && <Botao onClick={() => void exportarHud(hud)}>Exportar</Botao>}
            {editavel && <Botao variante="perigo" onClick={() => void excluirHud()}>Excluir</Botao>}
          </LinhaConfig>

          {hud.id === HUD_REALISTA && (
            <LinhaConfig {...linha('tema')} rotulo="Fundo do jogo">
              <Opcoes foco={foco === 'tema'} opcoes={TEMAS} atual={config.tema} aoMudar={(id) => config.definirTema(id)} />
              {config.tema === 'personalizado' && (
                // A cor escolhida numa bolinha, como as do placar; o clique abre o seletor de cor.
                <label title="Cor do fundo" className="relative w-8 h-8 rounded-full border border-slate-600 overflow-hidden cursor-pointer ring-2 ring-rose-500 ring-offset-2 ring-offset-slate-900" style={{ background: config.corTema }}>
                  <input type="color" value={config.corTema} onChange={(e) => config.definirCorTema(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer" />
                </label>
              )}
            </LinhaConfig>
          )}

          {editavel && (
            <>
              <LinhaConfig {...linha('hudNome')} rotulo="Nome do HUD">
                <input
                  value={hud.nome}
                  maxLength={40}
                  onChange={(e) => editar((h) => void (h.nome = e.target.value))}
                  className="h-9 w-64 px-3 rounded-xl bg-slate-900 border border-slate-700 text-sm font-bold text-forte"
                />
              </LinhaConfig>
              <LinhaConfig {...linha('hudCores')} rotulo="Cores">
                <Bolinha cor={hud.cores.painel} nome="Painéis" aoMudar={(c) => editar((h) => void (h.cores.painel = comAlfa(c, alfaDe(h.cores.painel))))} />
                <input
                  type="range"
                  min={40}
                  max={100}
                  title="Transparência dos painéis"
                  value={Math.round(alfaDe(hud.cores.painel) * 100)}
                  onChange={(e) => editar((h) => void (h.cores.painel = comAlfa(h.cores.painel, Number(e.target.value) / 100)))}
                  className="w-20 accent-rose-500"
                />
                <Bolinha cor={hud.cores.borda} nome="Bordas" aoMudar={(c) => editar((h) => void (h.cores.borda = c))} />
                <Bolinha cor={hud.cores.linha} nome="Linha da moldura" aoMudar={(c) => editar((h) => void (h.cores.linha = c))} />
                <Bolinha cor={hud.cores.texto} nome="Texto" aoMudar={(c) => editar((h) => void (h.cores.texto = c))} />
                <Bolinha cor={hud.cores.destaque} nome="Destaque" aoMudar={(c) => editar((h) => void (h.cores.destaque = c))} />
                <Bolinha cor={hud.cores.destaqueTexto} nome="Texto do destaque" aoMudar={(c) => editar((h) => void (h.cores.destaqueTexto = c))} />
              </LinhaConfig>
              <LinhaConfig {...linha('hudBase')} rotulo="Base">
                <Opcoes
                  foco={foco === 'hudBase'}
                  opcoes={[{ id: 'escuro' as const, nome: 'Escura' }, { id: 'claro' as const, nome: 'Clara' }]}
                  atual={hud.base}
                  aoMudar={(b) => editar((h) => void (h.base = b))}
                />
              </LinhaConfig>
              <LinhaConfig {...linha('hudMoldura')} rotulo="Moldura">
                <Opcoes foco={foco === 'hudMoldura'} opcoes={MOLDURAS} atual={hud.moldura} aoMudar={(m) => editar((h) => void (h.moldura = m))} />
              </LinhaConfig>
              <LinhaConfig {...linha('hudFonte')} rotulo="Fonte">
                <Opcoes foco={foco === 'hudFonte'} opcoes={FONTES_HUD.map((f) => ({ id: f.nome, nome: f.nome }))} atual={hud.fonte} aoMudar={(f) => editar((h) => void (h.fonte = f))} />
                <Opcoes
                  foco={foco === 'hudFonte'}
                  opcoes={[{ id: '', nome: 'Títulos iguais' }, ...FONTES_HUD.map((f) => ({ id: f.nome, nome: `Títulos: ${f.nome}` }))]}
                  atual={hud.fonteTitulo ?? ''}
                  aoMudar={(f) => editar((h) => void (f ? (h.fonteTitulo = f) : delete h.fonteTitulo))}
                />
              </LinhaConfig>
              <LinhaConfig {...linha('hudFundo')} rotulo="Fundo da tela">
                <Opcoes
                  foco={foco === 'hudFundo'}
                  opcoes={[
                    ...(hud.fundoCss ? [{ id: 'estilo' as const, nome: 'Do estilo' }] : []),
                    { id: 'cor' as const, nome: 'Cor' },
                    { id: 'degrade' as const, nome: 'Degradê' },
                    { id: 'imagem' as const, nome: 'Imagem' },
                  ]}
                  atual={hud.fundoCss ? 'estilo' : hud.fundo.tipo}
                  aoMudar={(tipo) => tipo !== 'estilo' && editar((h) => void ((h.fundo.tipo = tipo), delete h.fundoCss))}
                />
                {!hud.fundoCss && hud.fundo.tipo !== 'imagem' && (
                  <Bolinha cor={hud.fundo.cor} nome="Cor do fundo" aoMudar={(c) => editar((h) => void (h.fundo.cor = c))} />
                )}
                {!hud.fundoCss && hud.fundo.tipo === 'degrade' && (
                  <Bolinha cor={hud.fundo.cor2} nome="Segunda cor" aoMudar={(c) => editar((h) => void (h.fundo.cor2 = c))} />
                )}
                {!hud.fundoCss && hud.fundo.tipo === 'imagem' && (
                  <EnviarImagem rotulo="Enviar imagem" aoEscolher={(f) => void enviarImagem(f, (h, chave) => void (h.imagemFundo = chave))} />
                )}
              </LinhaConfig>
              <LinhaConfig {...linha('hudSprites')} rotulo="Sprites">
                <Opcoes foco={foco === 'hudSprites'} opcoes={SPRITES_HUD} atual={hud.sprites} aoMudar={(sp) => editar((h) => void (h.sprites = sp))} />
              </LinhaConfig>
              <LinhaConfig {...linha('hudIcones')} rotulo="Ícones dos itens">
                <Opcoes foco={foco === 'hudIcones'} opcoes={ESTILOS_ICONE} atual={hud.icones} aoMudar={(ic) => editar((h) => void (h.icones = ic))} />
              </LinhaConfig>
              <LinhaConfig {...linha('hudIconesMenu')} rotulo="Ícones do menu">
                <span className="text-sm font-bold text-slate-300">
                  {Object.keys(hud.iconesProprios ?? {}).length}/{IDS_MENU.length + IDS_ABAS.length} próprios
                </span>
              </LinhaConfig>
            </>
          )}

          <LinhaConfig {...linha('velocidade')} rotulo="Velocidade da narração">
            <Opcoes
              foco={foco === 'velocidade'}
              opcoes={VELOCIDADES_PARTIDA.map((v, i) => ({ id: i, nome: v.rotulo }))}
              atual={config.velocidadePartida}
              aoMudar={(i) => config.definirVelocidadePartida(i)}
            />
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
              <Previa
                foco={foco}
                aoTrocarAvatar={() => setGaleria(true)}
                hud={hud}
                aoEnviarIcone={(id, f) => void enviarImagem(f, (h, chave) => void (h.iconesProprios = { ...h.iconesProprios, [id]: chave }))}
                aoTirarIcone={(id) => editar((h) => void (h.iconesProprios && delete h.iconesProprios[id]))}
              />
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
  const { tema, corTema, hud: idHud, hudsProprios } = useConfig()
  const hud = hudPorId(idHud, hudsProprios)
  const fundoClaro = hud.id !== HUD_REALISTA ? hud.base === 'claro' : tema === 'claro' || (tema === 'personalizado' && ehClara(corTema))
  const flamula = fundoClaro ? { background: '#1e293b', color: '#ffffff' } : { background: '#fbf3dc', color: hud.moldura === 'papel' ? 'var(--hud-destaque-texto)' : '#1c1a16' }
  return (
    <div
      onMouseEnter={aoFocar}
      onClick={aoFocar}
      className={`linha-config ${foco ? 'linha-config-foco' : ''} relative min-h-[52px] flex flex-wrap items-center gap-3 rounded-lg border transition ${foco ? 'bg-slate-800/70 border-slate-600' : 'bg-slate-900/60 border-slate-800'}`}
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
      className={`h-9 min-w-36 px-6 opcao-escolhida flex items-center justify-center gap-3 text-sm font-extrabold transition ${foco ? 'bg-sky-700 text-white' : 'bg-slate-700/80 text-forte'}`}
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
function Previa({ foco, aoTrocarAvatar, hud, aoEnviarIcone, aoTirarIcone }: {
  foco: Linha
  aoTrocarAvatar: () => void
  hud: Hud
  aoEnviarIcone: (id: string, arquivo: File | undefined) => void
  aoTirarIcone: (id: string) => void
}) {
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
  if (foco === 'hudIconesMenu') return <IconesProprios hud={hud} aoEnviar={aoEnviarIcone} aoTirar={aoTirarIcone} />
  if (foco === 'hudFundo' && hud.fundo.tipo === 'imagem' && !hud.fundoCss) return <FundoProprio hud={hud} />
  if (foco === 'estiloTela' || (foco.startsWith('hud') && foco !== 'hudIcones')) return <AmostraHud amostra={amostra} />
  if (foco === 'hudIcones')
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
      <div className="cartao-linha p-1.5 pr-2 rounded-2xl bg-slate-900/60 border border-slate-800">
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
      <div className="cartao-linha p-1.5 pr-2 rounded-2xl bg-slate-900/60 border border-slate-800">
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
  cura: '❤️', pokebolas: '🔴', batalha: '🎗️', bagas: '🍓', tm: '💿', evolucao: '💎', adornos: '🎀',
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

/** Cor do editor numa bolinha (o nome aparece ao passar o mouse); o clique abre o seletor de cor. */
function Bolinha({ cor, nome, aoMudar }: { cor: string; nome: string; aoMudar: (cor: string) => void }) {
  return (
    <label title={nome} className="relative w-8 h-8 shrink-0 rounded-full border border-slate-600 overflow-hidden cursor-pointer hover:scale-110 transition" style={{ background: cor }}>
      <input type="color" value={paraHex(cor)} onChange={(e) => aoMudar(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer" />
    </label>
  )
}

/** Botão que abre a escolha de uma imagem do computador. */
function EnviarImagem({ rotulo, aoEscolher }: { rotulo: string; aoEscolher: (arquivo: File | undefined) => void }) {
  return (
    <label className="botao botao-secundario cursor-pointer px-3.5 py-2 rounded-xl text-xs font-extrabold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700">
      {rotulo}
      <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => (aoEscolher(e.target.files?.[0]), (e.target.value = ''))} />
    </label>
  )
}

/** Um pedaço do jogo com o HUD em uso: cabeçalho, menu, abas, um painel com o cartão do Pokémon e os botões. */
function AmostraHud({ amostra }: { amostra: ReturnType<typeof usePokemonDeAmostra> }) {
  const [aba, setAba] = useState<'a' | 'b'>('a')
  return (
    <div className="rounded-2xl overflow-hidden border border-slate-800" style={{ background: 'var(--fundo)' }}>
      <div className="painel border-x-0 border-t-0 px-3 py-2 flex items-center justify-between" style={{ borderWidth: '0 0 var(--borda-barra, 1px) 0', borderRadius: 0, boxShadow: 'none' }}>
        <span className="font-black text-forte">Rodrigo</span>
        <Botao variante="sucesso">Jogar partida</Botao>
      </div>
      <div className="flex">
        <div className="w-36 shrink-0 painel p-2 flex flex-col gap-1" style={{ borderWidth: '0 var(--borda-barra, 1px) 0 0', borderRadius: 0, boxShadow: 'none' }}>
          {['Home', 'Pokémons', 'Loja'].map((m, i) => (
            <div key={m} className={`menu-item relative px-3 py-2 rounded-xl text-xs font-bold ${i === 0 ? 'menu-ativo bg-gradient-to-r from-rose-500/45 via-rose-500/15 to-transparent text-forte' : 'text-slate-300'}`}>
              {i === 0 && <span className="menu-marca absolute left-0 inset-y-1.5 w-1 rounded-full bg-rose-400" />}
              {m}
            </div>
          ))}
        </div>
        <div className="flex-1 min-w-0 p-3 flex flex-col gap-3">
          <h2 className="titulo-tela text-lg font-black text-forte">Home</h2>
          <Abas abas={[{ id: 'a' as const, rotulo: 'Equipe' }, { id: 'b' as const, rotulo: 'Elenco' }]} atual={aba} aoMudar={setAba} />
          <Painel titulo="Sua equipe">
            <div className="cartao-linha p-1.5 pr-2 rounded-2xl bg-slate-900/60 border border-slate-800">
              <CartaoPokemon p={amostra} />
            </div>
            <div className="flex gap-2 mt-3">
              <Botao variante="primario">Confirmar</Botao>
              <Botao>Voltar</Botao>
            </div>
          </Painel>
        </div>
      </div>
    </div>
  )
}

/** A imagem de fundo do HUD (ou o pedido para enviar uma). */
function FundoProprio({ hud }: { hud: Hud }) {
  const url = useImagemHud(hud.imagemFundo)
  return url ? <img src={url} alt="" className="w-full max-h-80 object-cover rounded-xl border border-slate-800" /> : <div className="text-center text-sm text-slate-400">Nenhuma imagem enviada.</div>
}

/** Ícones do menu e das abas: o clique envia a imagem do item; o ✕ volta para o ícone do estilo. */
function IconesProprios({ hud, aoEnviar, aoTirar }: { hud: Hud; aoEnviar: (id: string, arquivo: File | undefined) => void; aoTirar: (id: string) => void }) {
  return (
    <div className="grid grid-cols-5 gap-2">
      {[...IDS_MENU, ...IDS_ABAS].map((id) => (
        <div key={id} className="relative">
          <label title={NOME_ICONE[id] ?? id} className="cursor-pointer flex flex-col items-center gap-1 p-2 rounded-xl bg-slate-900/60 border border-slate-800 hover:border-slate-600">
            <IconePintado id={id} pasta={(IDS_ABAS as readonly string[]).includes(id) ? 'abas' : 'menu'} emoji={EMOJI_MENU[id] ?? '▫️'} tamanho={36} classeEmoji="text-2xl" />
            <span className="text-[10px] font-bold text-slate-300 truncate w-full text-center">{NOME_ICONE[id] ?? id}</span>
            <input type="file" accept="image/png,image/jpeg,image/webp,image/gif" className="hidden" onChange={(e) => (aoEnviar(id, e.target.files?.[0]), (e.target.value = ''))} />
          </label>
          {hud.iconesProprios?.[id] && (
            <button type="button" title="Voltar ao ícone do estilo" onClick={() => aoTirar(id)} className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-slate-800 border border-slate-600 text-[10px] font-black text-slate-200">
              ✕
            </button>
          )}
        </div>
      ))}
    </div>
  )
}

const NOME_ICONE: Record<string, string> = {
  painel: 'Home', elenco: 'Pokémons', treinamento: 'Treinamento', calendario: 'Calendário', ranking: 'Ranking', ginasio: 'Ginásio', expedicoes: 'Expedições',
  loja: 'Loja', mochila: 'Mochila', financas: 'Finanças', rotom: 'Rotom Phone', configuracoes: 'Configurações', comoJogar: 'Como Jogar',
  cura: 'Cura', pokebolas: 'Pokébolas', batalha: 'Batalha', bagas: 'Bagas', tm: 'TMs', evolucao: 'Evolução', adornos: 'Adornos',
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
