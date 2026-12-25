import { create } from 'zustand'
import type { Resultado } from '../game/acoes'
import { rodarAcao } from '../game/lance'
import type { Batalha, Decisao, EstadoJogo, Lance } from '../game/modelo'
import type { AcaoPesada, Pedido, Resposta } from '../game/pesadas'
import { abrirCofre, cofreLocal, type Cofre } from './cofre'
import { useConfig } from './config'
import { reenviarHistorico, sincronizarHistorico } from './historico'
import { carregarSave, criarGravador, textoDoSave } from './salvamento'
import { useUi } from './ui'

/** A partida que está sendo assistida e ainda aceita decisões: como repeti-la e o que já foi decidido. */
interface LanceAberto {
  /** Id da batalha. */
  batalha: string
  lance: Lance
  /** O jogo com o resultado atual da partida: se outra ação mexer nele, ela não pode mais ser recalculada. */
  depois: EstadoJogo
  repetir: (lance: Lance) => Promise<{ retorno: unknown; estado: EstadoJogo }>
}

interface StoreJogo {
  jogo: EstadoJogo | null
  /** Se o save guardado já foi lido (até lá a tela inicial não aparece). */
  carregado: boolean
  /** O save guardado que não pôde ser aberto; continua guardado até começar outro jogo. */
  comProblema: string | null
  definir: (jogo: EstadoJogo | null) => void
  /**
   * Roda uma ação do jogo sobre uma cópia do estado e grava o resultado.
   * As funções de `game/acoes.ts` mutam o estado recebido; a cópia mantém o React imutável.
   */
  executar: <T>(acao: (s: EstadoJogo) => T) => T
  /** Como `executar`, para as ações que podem começar uma partida: guarda como repeti-la, para as decisões no meio dela. */
  jogar: <T>(acao: (s: EstadoJogo) => T) => T
  lance: LanceAberto | null
  /** Decide a próxima pausa da partida (null = segue como está). Retorna a partida recalculada, se mudou. */
  decidir: (d: Decisao | null) => Promise<Batalha | null>
  fecharLance: () => void
  /** Uma ação pesada está sendo calculada no fundo; as outras esperam ela terminar. */
  ocupado: boolean
  /** Como `executar`, para as ações demoradas: calcula num Web Worker, sem travar a tela. */
  executarNoFundo: (acao: AcaoPesada) => Promise<Batalha | Resultado>
}

const novoLance = (): Lance => ({ semente: Math.floor(Math.random() * 2 ** 31), parar: useConfig.getState().decisoesPartida === 'parar', decisoes: [] })

/** A partida que a ação abriu, se ela para em algum momento. */
const comPausas = (r: unknown): Batalha | null => {
  const b = r as Batalha | null | undefined
  return b && typeof b === 'object' && 'linhas' in b && b.linhas.some((l) => l.pausa) ? b : null
}

let trabalhador: Worker | null = null
function calcular(pedido: Pedido): Promise<Resposta> {
  return new Promise((ok, falha) => {
    trabalhador ??= new Worker(new URL('../game/trabalhador.ts', import.meta.url), { type: 'module' })
    trabalhador.onmessage = (e: MessageEvent<Resposta>) => ok(e.data)
    trabalhador.onerror = (e) => {
      // O worker não carregou: joga fora, para tentar outro na próxima vez.
      trabalhador?.terminate()
      trabalhador = null
      falha(new Error(e.message || 'O cálculo em segundo plano falhou.'))
    }
    trabalhador.postMessage(pedido)
  })
}

export const useJogo = create<StoreJogo>()((set, get) => ({
  jogo: null,
  carregado: false,
  comProblema: null,
  definir: (jogo) => set({ jogo, comProblema: null }),
  executar: (acao) => {
    const atual = get().jogo
    if (!atual) throw new Error('Nenhum jogo carregado.')
    if (get().ocupado) throw new Error('Ação durante o cálculo da semana.')
    const copia = structuredClone(atual)
    const retorno = acao(copia)
    set({ jogo: copia })
    return retorno
  },
  jogar: (acao) => {
    const antes = get().jogo
    const lance = novoLance()
    const rodar = (l: Lance) => {
      const estado = structuredClone(antes!)
      estado.lance = l
      return { retorno: rodarAcao(estado, acao), estado }
    }
    if (!antes) throw new Error('Nenhum jogo carregado.')
    if (get().ocupado) throw new Error('Ação durante o cálculo da semana.')
    const { retorno, estado } = rodar(lance)
    const batalha = comPausas(retorno)
    set({ jogo: estado, lance: batalha && { batalha: batalha.id, lance, depois: estado, repetir: async (l) => rodar(l) } })
    return retorno
  },
  lance: null,
  fecharLance: () => set({ lance: null }),
  decidir: async (d) => {
    const aberto = get().lance
    if (!aberto || aberto.depois !== get().jogo || get().ocupado) return null
    const lance = { ...aberto.lance, decisoes: [...aberto.lance.decisoes, d] }
    if (!d) {
      set({ lance: { ...aberto, lance } })
      return null
    }
    set({ ocupado: true })
    try {
      const { retorno, estado } = await aberto.repetir(lance)
      const batalha = retorno as Batalha
      // Continua sendo a mesma partida na tela.
      batalha.id = aberto.batalha
      if (estado.ultimaBatalha) estado.ultimaBatalha.id = aberto.batalha
      reenviarHistorico()
      set({ jogo: estado, lance: { ...aberto, lance, depois: estado } })
      return batalha
    } finally {
      set({ ocupado: false })
    }
  },
  ocupado: false,
  executarNoFundo: async (acao) => {
    const antes = get().jogo
    if (!antes) throw new Error('Nenhum jogo carregado.')
    if (get().ocupado) throw new Error('Ação durante o cálculo da semana.')
    set({ ocupado: true })
    const rodar = async (lance: Lance) => {
      const estado = { ...antes, lance }
      let r: Resposta
      try {
        r = await calcular({ acao, estado })
      } catch (e) {
        // Sem Web Worker neste navegador: calcula aqui mesmo.
        console.warn(e)
        const { ACOES_PESADAS } = await import('../game/pesadas')
        const copia = structuredClone(estado)
        r = { ok: true, retorno: rodarAcao<Batalha | Resultado>(copia, ACOES_PESADAS[acao]), estado: copia }
      }
      if (!r.ok) throw new Error(r.erro)
      return r
    }
    try {
      const lance = novoLance()
      const { retorno, estado } = await rodar(lance)
      const batalha = comPausas(retorno)
      set({ jogo: estado, lance: batalha && { batalha: batalha.id, lance, depois: estado, repetir: rodar } })
      return retorno
    } finally {
      set({ ocupado: false })
    }
  },
}))

let cofre: Cofre = cofreLocal
const gravador = criarGravador(
  (jogo) => (jogo ? cofre.gravar('atual', textoDoSave(jogo)) : cofre.apagar('atual')),
  // Se o navegador recusar a gravação, o jogo continua e avisa, sem travar a ação em andamento.
  () => useUi.getState().avisar('Não foi possível salvar o jogo neste navegador. Exporte o save nas Configurações.', 'erro'),
)
/** Grava agora o que ainda não foi gravado. */
export const salvarAgora = () => gravador.descarregar()

async function iniciar() {
  cofre = await abrirCofre()
  const lido = await carregarSave(cofre).catch(() => {
    useUi.getState().avisar('Não foi possível ler o jogo salvo neste navegador. Recarregue a página.', 'erro')
    return { jogo: null, comProblema: null }
  })
  useJogo.setState({ ...lido, carregado: true })
  if (lido.jogo) sincronizarHistorico(lido.jogo)
  useJogo.subscribe((s, antes) => {
    if (s.jogo === antes.jogo) return
    gravador.agendar(s.jogo)
    // As batalhas novas dos treinadores vão para o banco do navegador a cada mudança (o save guarda só as recentes).
    if (s.jogo) sincronizarHistorico(s.jogo)
  })
}
void iniciar()

if (typeof window !== 'undefined') {
  window.addEventListener('pagehide', () => void salvarAgora())
  document.addEventListener('visibilitychange', () => document.visibilityState === 'hidden' && void salvarAgora())
}

/** Atalho para telas que só existem com um jogo carregado. */
export function useEstado(): EstadoJogo {
  const jogo = useJogo((s) => s.jogo)
  if (!jogo) throw new Error('Tela do jogo aberta sem jogo carregado.')
  return jogo
}
