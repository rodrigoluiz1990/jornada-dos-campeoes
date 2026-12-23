import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { migrarSave } from '../game/migracao'
import { sincronizarHistorico } from './historico'
import { useUi } from './ui'
import type { EstadoJogo } from '../game/modelo'

export const CHAVE_SAVE = 'jornada-dos-campeoes:save'

interface StoreJogo {
  jogo: EstadoJogo | null
  definir: (jogo: EstadoJogo | null) => void
  /**
   * Roda uma ação do jogo sobre uma cópia do estado e grava o resultado.
   * As funções de `game/acoes.ts` mutam o estado recebido; a cópia mantém o React imutável.
   */
  executar: <T>(acao: (s: EstadoJogo) => T) => T
}

export const useJogo = create<StoreJogo>()(
  persist(
    (set, get) => ({
      jogo: null,
      definir: (jogo) => set({ jogo }),
      executar: (acao) => {
        const atual = get().jogo
        if (!atual) throw new Error('Nenhum jogo carregado.')
        const copia = structuredClone(atual)
        const retorno = acao(copia)
        set({ jogo: copia })
        return retorno
      },
    }),
    {
      name: CHAVE_SAVE,
      // Se o navegador recusar a gravação (save grande demais), o jogo continua e avisa, sem travar a ação em andamento.
      storage: createJSONStorage(() => ({
        getItem: (k) => localStorage.getItem(k),
        removeItem: (k) => localStorage.removeItem(k),
        setItem: (k, v) => {
          try {
            localStorage.setItem(k, v)
          } catch {
            useUi.getState().avisar('Não foi possível salvar o jogo neste navegador (o save ficou grande demais). Exporte o save nas Configurações.', 'erro')
          }
        },
      })),
      partialize: (s) => ({ jogo: s.jogo }),
      // Ao subir, o save guardado passa por migrarSave (10: imagens do Masters; 11: ranking pelos pontos; 12: perfil dos rivais;
      // 13: equipes dos líderes de ginásio no nível mínimo; 14: titulares selecionados; 15: histórico dos treinadores enxuto;
      // 16: histórico completo no banco do navegador; 17: sem as batalhas contra selvagens no histórico;
      // 18: Mr. Briney e Xerosic com o sprite do Showdown; 19: Uschi e Shulin com a silhueta genérica;
      // 20: personagens do Pokémon Masters que faltavam no ranking; 21: personagens de Hisui na região deles;
      // 22: formas regionais nos elencos dos personagens; 23: treinadores sem lendários e míticos).
      version: 23,
      // Saves de versões antigas do jogo são convertidos ao abrir.
      migrate: (salvo) => {
        const { jogo } = (salvo ?? {}) as { jogo?: unknown }
        try {
          return { jogo: jogo ? migrarSave(jogo) : null }
        } catch {
          return { jogo: null }
        }
      },
    },
  ),
)

// As batalhas novas dos treinadores vão para o banco do navegador a cada mudança (o save guarda só as recentes).
useJogo.subscribe((s) => s.jogo && sincronizarHistorico(s.jogo))
const carregado = useJogo.getState().jogo
if (carregado) sincronizarHistorico(carregado)

/** Atalho para telas que só existem com um jogo carregado. */
export function useEstado(): EstadoJogo {
  const jogo = useJogo((s) => s.jogo)
  if (!jogo) throw new Error('Tela do jogo aberta sem jogo carregado.')
  return jogo
}
