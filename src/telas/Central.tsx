import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from 'react'
import { nomeDe, proximoConfronto } from '../game/mundial'
import { adversarioDaSemana, avancarAteDefesa, dataAtual, defesasDaSemana, defesasDeHoje, jogarAmistoso, jogarDefesa, titulares } from '../game/acoes'
import { ginasioAtivo } from '../game/ginasio'
import { partirExpedicao } from '../game/liga'
import { formatarData, formatarDinheiro } from '../game/util'
import { useEstado, useJogo } from '../store/jogo'
import { useUi, type TelaJogo } from '../store/ui'
import { Avatar, Botao, DivisaoTag, Modal } from '../ui/componentes'
import FichaAberta from '../ui/FichaAberta'
import IconePintado from '../ui/IconePintado'
import TelaEvolucao from '../ui/TelaEvolucao'
import { CarregandoItem } from '../ui/usarItem'
import { useAcao, useAcaoPesada } from '../ui/useAcao'
import PainelResumo from './PainelResumo'

// Cada tela é um arquivo à parte: a primeira abertura baixa só a Home, e as outras chegam logo depois, no tempo livre.
const CARREGAR = {
  Calendario: () => import('./Calendario'),
  Elenco: () => import('./Elenco'),
  Financas: () => import('./Financas'),
  Ginasio: () => import('./ginasio/Ginasio'),
  Loja: () => import('./Loja'),
  Mochila: () => import('./Mochila'),
  Configuracoes: () => import('./Configuracoes'),
  TelaComoJogar: () => import('./TelaComoJogar'),
  Ranking: () => import('./Ranking'),
  Rotom: () => import('./Rotom'),
  Treinamento: () => import('./Treinamento'),
  Expedicoes: () => import('./Expedicoes'),
  Partida: () => import('./Partida'),
}
const Calendario = lazy(CARREGAR.Calendario)
const Elenco = lazy(CARREGAR.Elenco)
const Financas = lazy(CARREGAR.Financas)
const Ginasio = lazy(CARREGAR.Ginasio)
const Loja = lazy(CARREGAR.Loja)
const Mochila = lazy(CARREGAR.Mochila)
const Configuracoes = lazy(CARREGAR.Configuracoes)
const TelaComoJogar = lazy(CARREGAR.TelaComoJogar)
const Ranking = lazy(CARREGAR.Ranking)
const Rotom = lazy(CARREGAR.Rotom)
const Treinamento = lazy(CARREGAR.Treinamento)
const Expedicoes = lazy(CARREGAR.Expedicoes)
const TelaExpedicao = lazy(() => CARREGAR.Expedicoes().then((m) => ({ default: m.TelaExpedicao })))
const Partida = lazy(CARREGAR.Partida)
const Narracao = lazy(() => CARREGAR.Partida().then((m) => ({ default: m.Narracao })))

interface ItemMenu {
  id: TelaJogo
  rotulo: string
  icone: string
  tela: ComponentType
}

const MENU: ItemMenu[] = [
  { id: 'painel', rotulo: 'Home', icone: '🏠', tela: PainelResumo },
  { id: 'elenco', rotulo: 'Pokémons', icone: '📋', tela: Elenco },
  { id: 'treinamento', rotulo: 'Treinamento', icone: '🏋️', tela: Treinamento },
  { id: 'calendario', rotulo: 'Calendário', icone: '📅', tela: Calendario },
  { id: 'ranking', rotulo: 'Ranking', icone: '🏆', tela: Ranking },
  { id: 'ginasio', rotulo: 'Ginásio', icone: '🏛️', tela: Ginasio },
  { id: 'expedicoes', rotulo: 'Expedições', icone: '🧭', tela: Expedicoes },
  { id: 'loja', rotulo: 'Loja', icone: '🏪', tela: Loja },
  { id: 'mochila', rotulo: 'Mochila', icone: '🎒', tela: Mochila },
  { id: 'financas', rotulo: 'Finanças', icone: '💰', tela: Financas },
  { id: 'rotom', rotulo: 'Rotom Phone', icone: '📱', tela: Rotom },
  { id: 'configuracoes', rotulo: 'Configurações', icone: '⚙️', tela: Configuracoes },
  { id: 'comoJogar', rotulo: 'Como Jogar', icone: '📖', tela: TelaComoJogar },
]

/** No celular o menu rola para o lado: traz a tela aberta para a parte visível. */
function mostrarNoMenu(botao: HTMLButtonElement | null) {
  const menu = botao?.parentElement
  if (botao && menu && menu.scrollWidth > menu.clientWidth) menu.scrollTo({ left: botao.offsetLeft - (menu.clientWidth - botao.offsetWidth) / 2, behavior: 'smooth' })
}

export default function Central() {
  const s = useEstado()
  const { tela, ir, sairDoJogo, batalha, abrirFicha, preDefesa, prepararDefesa, preAmistoso } = useUi()
  const acao = useAcao()
  const acaoPesada = useAcaoPesada()
  const ocupado = useJogo((j) => j.ocupado)
  useEffect(() => {
    const t = setTimeout(() => Object.values(CARREGAR).forEach((c) => void c().catch(() => undefined)), 800)
    return () => clearTimeout(t)
  }, [])
  // Um clique duplo no botão de uma tela não aperta também o do topo na tela que acabou de abrir (o CONTINUAR do fim de
  // uma partida do torneio fica no mesmo lugar do Iniciar partida da pré-partida seguinte).
  const abriuEm = useRef(0)
  useEffect(() => {
    abriuEm.current = performance.now()
  }, [tela, batalha])
  // Iniciar a partida oficial sem nenhum titular com HP é derrota por W.O.: pede confirmação antes.
  const [confirmarWo, setConfirmarWo] = useState(false)
  // A expedição acabou (fim dos dias, Encerrar ou a semana virou): volta para a Home.
  const emExpedicao = s.expedicao !== null
  const estavaEmExpedicao = useRef(emExpedicao)
  useEffect(() => {
    if (estavaEmExpedicao.current && !emExpedicao) ir('painel')
    estavaEmExpedicao.current = emExpedicao
  }, [emExpedicao, ir])

  const naoLidas = s.mensagens.filter((m) => !m.lida).length
  const desafiantes = ginasioAtivo(s.ginasio) ? s.ginasio.desafiantes.length : 0
  const rival = adversarioDaSemana(s)
  // Defesa da semana: a de hoje (pode ser jogada) ou a próxima (o CONTINUAR avança até o dia dela).
  const defesa = defesasDeHoje(s)[0]
  const proximaDefesa = defesa ? undefined : defesasDaSemana(s)[0]
  const Tela = tela === 'partida' ? Partida : (MENU.find((m) => m.id === tela)?.tela ?? PainelResumo)

  // Partida em andamento ocupa a janela toda, sem menus, para não sair no meio dela.
  if (tela === 'partida' && batalha)
    return (
      <Suspense>
        <Narracao key={batalha.id} batalha={batalha} />
        <FichaAberta />
      </Suspense>
    )

  // Expedição em andamento: tela própria, sem menus (a pré-partida e a batalha continuam abrindo por cima). No domingo o
  // treinador ainda está em casa (menu normal, partida oficial); a viagem começa quando ele parte, para a segunda.
  const emViagem = s.expedicao !== null && (s.expedicao.dia > 0 || !!s.expedicao.partiu)
  if (emViagem && tela !== 'partida')
    return (
      <Suspense>
        <TelaExpedicao />
        <FichaAberta />
        <CarregandoItem />
        <TelaEvolucao />
      </Suspense>
    )

  // Na pré-partida o botão do topo inicia a partida; nas outras telas leva até ela (ou avança a semana).
  // A partida oficial vem antes; depois, a defesa do ginásio da semana (com a própria pré-partida).
  // Semana do Torneio dos Mestres Oito: a próxima partida da chave, quando não é a sua.
  const doTorneio = rival ? null : proximoConfronto(s)
  const noTorneio = tela === 'partida' && doTorneio !== null && preDefesa === null && preAmistoso === null
  const naPrePartida = tela === 'partida' && rival !== null && preDefesa === null && preAmistoso === null
  const noAmistoso = tela === 'partida' && preAmistoso !== null
  const naPreDefesa = tela === 'partida' && defesa !== undefined && preDefesa === defesa.id
  function continuar() {
    if (performance.now() - abriuEm.current < 400) return
    if (noAmistoso) acao((e) => jogarAmistoso(e, preAmistoso.rival, preAmistoso.formato))
    else if (naPrePartida && !titulares(s).some((p) => p.hpAtual > 0)) setConfirmarWo(true)
    else if (naPrePartida) acaoPesada('jogarPartidaOficial')
    else if (noTorneio) acaoPesada('jogarConfrontoDoMundial')
    else if (rival || doTorneio) ir('partida')
    else if (s.expedicao && !emViagem) acao(partirExpedicao)
    else if (naPreDefesa) acao((e) => jogarDefesa(e, defesa.id))
    else if (defesa) prepararDefesa(defesa.id)
    else {
      // Avançar o tempo sempre volta para a Home (antes da ação: se ela abrir uma batalha, a batalha fica por cima).
      ir('painel')
      if (proximaDefesa) acao(avancarAteDefesa)
      else acaoPesada('avancarSemana')
    }
  }

  return (
    // No computador a janela não rola: o topo fica fixo e o menu e o conteúdo rolam por dentro, cada um no seu espaço.
    <div className="min-h-screen md:h-screen flex flex-col">
      <header className="sticky top-0 z-30 shrink-0 painel border-x-0 border-t-0 px-3 sm:px-4 py-2 sm:py-2.5">
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
          {/* No celular: perfil e Sair em cima; dinheiro, data e o botão que faz o tempo andar embaixo. */}
          <div className="flex items-center gap-3 w-full sm:w-auto min-w-0">
            <button type="button" onClick={() => abrirFicha('jogador')} title="Ver o seu perfil: insígnias, Hall da Fama, carreira e conquistas" className="cursor-pointer rounded-xl hover:ring-2 hover:ring-rose-500/60 transition">
              <Avatar src={s.jogador.avatar} />
            </button>
            <div className="flex-1 min-w-0">
              {/* Nome em cima; embaixo, a classe e o rank; com ginásio, o selo de líder numa linha própria. */}
              <div className="font-black text-forte leading-tight truncate">{s.jogador.nome}</div>
              <div className="flex items-center gap-2 flex-wrap mt-0.5">
                <DivisaoTag rank={s.jogador.rank} />
                <span className="text-[11px] text-sky-400 font-bold">Rank #{s.jogador.rank}</span>
              </div>
              {ginasioAtivo(s.ginasio) && (
                <div className="mt-1">
                  <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-extrabold border bg-purple-500/20 text-purple-300 border-purple-500/40">
                    <IconePintado id="ginasio" emoji="🏛️" tamanho={16} className="-my-1 align-middle" /> Líder do Ginásio de {s.ginasio.cidade} • {s.ginasio.tipo}
                  </span>
                </div>
              )}
            </div>
            <Botao className="sm:hidden shrink-0 h-9 px-3 py-0" onClick={sairDoJogo}>
              Sair
            </Botao>
          </div>
          {/* Dinheiro, data e botões na mesma altura. */}
          <div className="flex items-center gap-1.5 sm:gap-2 w-full sm:w-auto">
            <button
              type="button"
              onClick={() => ir('financas')}
              title="Ver as finanças"
              className="ficha-topo cursor-pointer flex items-center gap-2 h-11 sm:h-12 px-2.5 sm:px-4 rounded-xl bg-emerald-500/10 border border-emerald-500/30 hover:bg-emerald-500/20 transition"
            >
              <IconePintado id="financas" emoji="💰" tamanho={32} className="max-sm:hidden!" classeEmoji="text-xl leading-none" />
              <span className="text-sm sm:text-xl font-black text-emerald-400 tabular-nums whitespace-nowrap">{formatarDinheiro(s.jogador.dinheiro)}</span>
            </button>
            {/* Data de hoje e semana, ao lado do botão que faz o tempo andar; o clique abre o Calendário. */}
            <button
              type="button"
              onClick={() => ir('calendario')}
              title="Ver o calendário"
              className="ficha-topo cursor-pointer flex items-center gap-2 h-11 sm:h-12 px-2.5 sm:px-3 rounded-xl bg-sky-500/10 border border-sky-500/30 hover:bg-sky-500/20 transition text-left"
            >
              <IconePintado id="calendario" emoji="📅" tamanho={32} className="max-sm:hidden!" classeEmoji="text-xl leading-none" />
              <span className="leading-tight">
                <span className="block text-xs sm:text-sm font-black text-forte tabular-nums">{formatarData(dataAtual(s))}</span>
                <span className="block text-[10px] font-bold text-sky-300">Semana {s.semana}</span>
              </span>
            </button>
            <Botao
              variante="sucesso"
              className="flex-1 sm:flex-none min-w-0 h-11 sm:h-12 px-2 sm:px-6 py-0 text-xs sm:text-sm"
              onClick={continuar}
              disabled={ocupado}
              title={noAmistoso ? 'Começar o amistoso' : naPrePartida ? `Começar a partida contra ${rival.nome}` : rival ? `Ir à pré-partida contra ${rival.nome}` : doTorneio ? `${nomeDe(s, doTorneio.a)} x ${nomeDe(s, doTorneio.b)}` : s.expedicao && !emViagem ? `Partir para ${s.expedicao.regiao}: segunda-feira, primeira cidade da viagem` : naPreDefesa ? `Começar a defesa contra ${defesa.nome}` : defesa ? `Ir à pré-partida da defesa contra ${defesa.nome} (${formatarData(defesa.data)})` : proximaDefesa ? `Avançar até ${formatarData(proximaDefesa.data)}, dia da defesa contra ${proximaDefesa.nome}` : s.expedicao ? `Voltar de ${s.expedicao.regiao} (semana ${s.semana + 1}); os dias de viagem que sobraram se perdem` : `Avançar para a semana ${s.semana + 1}`}
            >
              {noAmistoso ? '⚔️ Iniciar amistoso' : naPrePartida ? '⚔️ Iniciar partida' : rival ? '⚔️ Jogar partida' : noTorneio ? '📺 Assistir partida' : doTorneio ? '🏆 Ver o torneio' : s.expedicao && !emViagem ? `🧭 Partir para ${s.expedicao.regiao}` : naPreDefesa ? '⚔️ Iniciar defesa' : defesa ? (
                <span className="inline-flex items-center gap-1.5">
                  <IconePintado id="ginasio" emoji="🏛️" tamanho={24} /> Defender ginásio
                </span>
              ) : 'CONTINUAR ▶'}
            </Botao>
            <Botao className="hidden sm:block h-12 px-4 py-0 text-sm" onClick={sairDoJogo} title="Voltar à tela inicial (o jogo fica salvo)">
              Sair
            </Botao>
          </div>
        </div>
      </header>

      <div className="flex-1 md:min-h-0 flex flex-col md:flex-row">
        <nav className="relative md:w-52 shrink-0 painel border-y-0 border-l-0 p-2 flex md:flex-col gap-1 overflow-x-auto md:overflow-y-auto">
          {MENU.map((m) => {
            const contador = m.id === 'rotom' ? naoLidas : m.id === 'ginasio' ? desafiantes : m.id === 'expedicoes' && s.expedicao ? s.expedicao.encontros.filter((e) => e.status === 'livre').length : 0
            const ativo = tela === m.id
            return (
              <button
                key={m.id}
                type="button"
                ref={ativo ? mostrarNoMenu : undefined}
                onClick={() => ir(m.id)}
                className={`menu-item relative shrink-0 flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-left transition ${
                  ativo ? 'menu-ativo bg-gradient-to-r from-rose-500/45 via-rose-500/15 to-transparent text-forte' : 'text-slate-300 hover:bg-slate-800'
                }`}
              >
                {/* Selecionado: barra acesa na borda esquerda, com brilho. */}
                {ativo && <span className="menu-marca absolute left-0 inset-y-1.5 w-1 rounded-full bg-rose-400 shadow-[0_0_10px_2px_rgba(251,113,133,0.7)]" />}
                <IconePintado
                  id={m.id}
                  emoji={m.icone}
                  tamanho={32}
                  className={`shrink-0 ${ativo ? 'drop-shadow-[0_0_6px_rgba(251,113,133,0.9)]' : ''}`}
                  classeEmoji="w-6 text-center text-base leading-none"
                  classeImagem="-my-1"
                />
                <span className="flex-1 whitespace-nowrap text-left">{m.rotulo}</span>
                {contador > 0 && <span className="contador px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black">{contador}</span>}
              </button>
            )
          })}
        </nav>

        <main className="flex-1 min-w-0 p-4 sm:p-6 md:overflow-y-auto">
          <Suspense>
            <Tela />
          </Suspense>
        </main>
      </div>

      {confirmarWo && rival && (
        <Modal titulo="Perder por W.O.?" aoFechar={() => setConfirmarWo(false)} largura="max-w-md">
          <p className="text-sm text-slate-300">
            Nenhum dos seus titulares tem HP para lutar. Se iniciar agora, você perde a partida oficial para {rival.nome} por W.O. (e os pontos da derrota). Cure a equipe com itens ou mude os
            titulares antes.
          </p>
          <div className="flex justify-end gap-2 mt-4">
            <Botao onClick={() => setConfirmarWo(false)}>Voltar e curar</Botao>
            <Botao
              variante="perigo"
              onClick={() => {
                setConfirmarWo(false)
                acaoPesada('jogarPartidaOficial')
              }}
            >
              Perder por W.O.
            </Botao>
          </div>
        </Modal>
      )}
      {/* Enquanto a semana é calculada, os cliques esperam. */}
      {ocupado && <div className="fixed inset-0 z-[70] cursor-progress" />}
      <FichaAberta />
      <CarregandoItem />
      {/* Fora da partida: as evoluções aparecem depois que a narração termina e o jogador sai dela. */}
      <TelaEvolucao />
    </div>
  )
}
