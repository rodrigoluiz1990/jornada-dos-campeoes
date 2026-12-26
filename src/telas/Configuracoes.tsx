import { useState } from 'react'
import { createPortal } from 'react-dom'
import { alfaDe, comAlfa, copiarHud, FONTES_HUD, HUD_REALISTA, HUDS_PRONTOS, MOLDURAS, SPRITES_HUD, type Hud } from '../data/huds'
import { IDS_ABAS, IDS_MENU } from '../data/iconesHud'
import { ESTILOS_ICONE } from '../data/itens'
import { movimentar, trocarAvatar } from '../game/acoes'
import { RANK_LICENCA } from '../game/divisao'
import { ordenarPorPontos } from '../game/rodada'
import { DECISOES_PARTIDA, ESTILOS_CARTAO, useConfig, useHud, VELOCIDADES_PARTIDA, type Tema } from '../store/config'
import { exportarSave } from '../store/exportar'
import { exportarHud, guardarImagemEnviada, imagensDoHud, importarHud } from '../store/hudArquivo'
import { apagarImagens } from '../store/hudImagens'
import { useEstado, useJogo } from '../store/jogo'
import { useUi } from '../store/ui'
import ComoJogar from '../ui/ComoJogar'
import { Avatar, Botao, Modal, TituloTela } from '../ui/componentes'
import GaleriaAvatares from '../ui/GaleriaAvatares'
import { ESTILOS_PARTIDA } from '../ui/estilosPartida'
import { useAcao } from '../ui/useAcao'
import { type Linha, LinhaConfig, Opcoes } from './configuracoes/Linha'
import { Previa } from './configuracoes/Previa'
import { Bolinha, EnviarImagem } from './configuracoes/HudProprio'

const TEMAS: { id: Tema; nome: string }[] = [
  { id: 'claro', nome: 'Claro' },
  { id: 'escuro', nome: 'Escuro' },
  { id: 'personalizado', nome: 'Personalizado' },
]

/** Ligar e desligar o giro em 360° e os Pokémon animados. */
const LIGAR = [
  { id: 1, nome: 'Ligado' },
  { id: 0, nome: 'Desligado' },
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

  function apagar() {
    if (!confirm('Apagar o jogo salvo neste navegador? Exporte o save antes se quiser guardar.')) return
    sairDoJogo()
    definir(null)
  }

  const linha = (id: Linha) => ({ id, foco: foco === id, aoFocar: () => setFoco(id) })

  // ---------- HUD ----------
  const hud = useHud()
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
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.04fr)_minmax(0,1fr)] gap-5">
        <div className="flex flex-col gap-1.5">
          <LinhaConfig {...linha('treinador')} rotulo="Treinador">
            <Avatar src={s.jogador.avatar} tamanho={34} />
            <span className="font-extrabold text-forte">{s.jogador.nome}</span>
          </LinhaConfig>

          <LinhaConfig {...linha('estiloTela')} rotulo="Estilo de tela">
            <Opcoes foco={foco === 'estiloTela'} opcoes={todosHuds} atual={hud.id} aoMudar={(id) => config.definirHud(id)} />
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

          <LinhaConfig {...linha('velocidade')} rotulo="Velocidade da narração">
            <Opcoes
              foco={foco === 'velocidade'}
              opcoes={VELOCIDADES_PARTIDA.map((v, i) => ({ id: i, nome: v.rotulo }))}
              atual={config.velocidadePartida}
              aoMudar={(i) => config.definirVelocidadePartida(i)}
            />
          </LinhaConfig>

          <LinhaConfig {...linha('decisoes')} rotulo="Nos nocautes">
            <Opcoes foco={foco === 'decisoes'} opcoes={DECISOES_PARTIDA} atual={config.decisoesPartida} aoMudar={(id) => config.definirDecisoesPartida(id)} />
          </LinhaConfig>

          <LinhaConfig {...linha('cartao')} rotulo="Cartão dos Pokémon">
            <Opcoes foco={foco === 'cartao'} opcoes={ESTILOS_CARTAO} atual={config.cartaoPokemon} aoMudar={(id) => config.definirCartaoPokemon(id)} />
          </LinhaConfig>

          {config.iconesItens === 'realista' && (
            <LinhaConfig {...linha('giro')} rotulo="Giro em 360°">
              <Opcoes foco={foco === 'giro'} opcoes={LIGAR} atual={config.giro360 ? 1 : 0} aoMudar={(v) => config.definirGiro360(v === 1)} />
            </LinhaConfig>
          )}

          {hud.sprites === 'go' && (
            <LinhaConfig {...linha('animados')} rotulo="Pokémon animados">
              <Opcoes foco={foco === 'animados'} opcoes={LIGAR} atual={config.animados ? 1 : 0} aoMudar={(v) => config.definirAnimados(v === 1)} />
            </LinhaConfig>
          )}

          <LinhaConfig {...linha('placar')} rotulo="Placar da partida">
            <Opcoes foco={foco === 'placar'} opcoes={ESTILOS_PARTIDA} atual={config.estiloPartida} aoMudar={(id) => config.definirEstiloPartida(id)} />
          </LinhaConfig>

          <LinhaConfig {...linha('jogo')} rotulo="Jogo">
            <Botao variante="sucesso" onClick={() => void exportarSave(s)}>Exportar save</Botao>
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

          {/* O HUD do jogador fica no fim da lista, com as linhas do editor logo abaixo. */}
          <LinhaConfig {...linha('hudProprio')} rotulo="HUD próprio">
            <Botao onClick={criarHud} title="Criar um HUD a partir deste">Criar HUD</Botao>
            <label className="botao botao-secundario cursor-pointer px-3.5 py-2 rounded-xl text-xs font-extrabold bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700">
              Importar
              <input type="file" accept="application/json,.json" className="hidden" onChange={(e) => (void importar(e.target.files?.[0]), (e.target.value = ''))} />
            </label>
            {editavel && <Botao onClick={() => void exportarHud(hud)}>Exportar</Botao>}
            {editavel && <Botao variante="perigo" onClick={() => void excluirHud()}>Excluir</Botao>}
          </LinhaConfig>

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
        </div>

        {/* A prévia vai da primeira à última linha da lista: a altura vem só da lista (o conteúdo fica no meio e, se não
            couber, rola por dentro). */}
        <div className="relative min-h-80">
        <div className="painel rounded-2xl p-4 flex flex-col lg:absolute lg:inset-0 overflow-y-auto">
          <div className="text-xs font-black uppercase tracking-wider text-slate-400 mb-1">Prévia</div>
          {/* O placar usa a altura toda da prévia: ele se ajusta para caber inteiro, sem rolar. */}
          <div className={`flex-1 flex flex-col items-center ${foco === 'placar' ? 'lg:min-h-0' : foco === 'estiloTela' || foco === 'hudIcones' ? '' : 'justify-center'}`}>
            <div className={foco === 'placar' ? 'w-full lg:flex-1 lg:min-h-0' : 'w-full max-w-2xl'}>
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
