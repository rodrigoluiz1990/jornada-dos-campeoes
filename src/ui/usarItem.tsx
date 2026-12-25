import { itemInfo } from '../data/itens'
import { useUi } from '../store/ui'
import { ItemIcone } from './itens'

export const DURACAO_MS = 1100

/** Janela da barra de carregamento do item em uso (uma só, por cima de tudo). */
export function CarregandoItem() {
  const usando = useUi((u) => u.usandoItem)
  if (!usando) return null
  return (
    <div className="fixed inset-0 z-[70] grid place-items-center bg-slate-950/50 backdrop-blur-[2px]">
      <div className="w-72 rounded-2xl painel p-4 flex flex-col items-center gap-3 shadow-2xl">
        <ItemIcone item={itemInfo(usando.item)} tamanho={44} />
        <div className="text-sm font-extrabold text-forte text-center">{usando.texto}</div>
        <div className="w-full h-2.5 rounded-full bg-slate-800 overflow-hidden">
          <div className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-emerald-300 barra-carregando" style={{ animationDuration: `${DURACAO_MS}ms` }} />
        </div>
      </div>
    </div>
  )
}
