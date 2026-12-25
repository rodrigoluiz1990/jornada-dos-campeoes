import { itemInfo, type ItemId } from '../data/itens'
import { usarItem } from '../game/acoes'
import { useJogo } from '../store/jogo'
import { useUi } from '../store/ui'
import { useAcao } from './useAcao'
import { DURACAO_MS } from './usarItem'

const VERBO = { batalha: 'Equipando', bagas: 'Equipando', tm: 'Ensinando', cura: 'Usando', evolucao: 'Usando', pokebolas: 'Usando' } as const

/** Usa um item com a barra de carregamento: mostra o progresso e só aplica o item no fim (`aoTerminar` roda depois). */
export function useUsarItem() {
  const acao = useAcao()
  return (item: ItemId, uid?: string, aoTerminar?: () => void) => {
    const ui = useUi.getState()
    if (ui.usandoItem) return
    const info = itemInfo(item)
    const alvo = uid ? useJogo.getState().jogo?.equipe.find((p) => p.uid === uid)?.nome : undefined
    const verbo = info.efeito.tipo === 'mega' ? 'Equipando' : VERBO[info.categoria]
    ui.definirUsandoItem({ item, texto: `${verbo} ${info.nome}${alvo ? ` em ${alvo}` : ''}…` })
    setTimeout(() => {
      acao((e) => usarItem(e, item, uid))
      useUi.getState().definirUsandoItem(null)
      aoTerminar?.()
    }, DURACAO_MS)
  }
}
