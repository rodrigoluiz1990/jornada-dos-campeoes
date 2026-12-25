import { create } from 'zustand'
import type { Resultado } from '../game/acoes'
import type { Batalha, EstadoJogo } from '../game/modelo'
import type { AcaoPesada, Pedido, Resposta } from '../game/pesadas'
import { abrirCofre, cofreLocal, type Cofre } from './cofre'
import { sincronizarHistorico } from './historico'
import { carregarSave, criarGravador, textoDoSave } from './salvamento'
import { useUi } from './ui'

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
  /** Uma ação pesada está sendo calculada no fundo; as outras esperam ela terminar. */
  ocupado: boolean
  /** Como `executar`, para as ações demoradas: calcula num Web Worker, sem travar a tela. */
  executarNoFundo: (acao: AcaoPesada) => Promise<Batalha | Resultado>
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
  ocupado: false,
  executarNoFundo: async (acao) => {
    const estado = get().jogo
    if (!estado) throw new Error('Nenhum jogo carregado.')
    if (get().ocupado) throw new Error('Ação durante o cálculo da semana.')
    set({ ocupado: true })
    try {
      let r: Resposta
      try {
        r = await calcular({ acao, estado })
      } catch (e) {
        // Sem Web Worker neste navegador: calcula aqui mesmo.
        console.warn(e)
        const { ACOES_PESADAS } = await import('../game/pesadas')
        const copia = structuredClone(estado)
        r = { ok: true, retorno: ACOES_PESADAS[acao](copia), estado: copia }
      }
      if (!r.ok) throw new Error(r.erro)
      set({ jogo: r.estado })
      return r.retorno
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
