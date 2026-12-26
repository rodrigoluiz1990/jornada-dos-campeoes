import { createPortal } from 'react-dom'
import { ITENS } from '../data/itens'
import type { Pokemon } from '../game/modelo'
import { useEstado } from '../store/jogo'
import { Botao, Modal, Vazio } from './componentes'
import { ItemIcone } from './itens'
import { useUsarItem } from './useUsarItem'

/** Itens de batalha da mochila para o Pokémon segurar. */
export function EscolherItem({ p, aoEquipar }: { p: Pokemon; aoEquipar: () => void }) {
  const s = useEstado()
  const usar = useUsarItem()
  // Itens de batalha e a megapedra da espécie (que também é segurada).
  const itens = ITENS.filter((i) => (i.efeito.tipo === 'segurar' || (i.efeito.tipo === 'mega' && i.efeito.dex === p.dex)) && (s.mochila[i.id] ?? 0) > 0)
  if (itens.length === 0) return <Vazio>Nenhum item na mochila.</Vazio>
  return (
    <div className="space-y-2">
      {itens.map((i) => (
        <div key={i.id} className="cartao-simples p-2.5 rounded-xl bg-slate-900 border border-slate-800 flex items-center gap-3">
          <ItemIcone item={i} />
          <div className="flex-1 min-w-0">
            <div className="text-sm font-extrabold text-forte">
              {i.nome} <span className="text-sky-400 text-xs">×{s.mochila[i.id]}</span>
            </div>
            <div className="text-[11px] text-slate-400">{i.descricao}</div>
          </div>
          <Botao
            variante="sucesso"
            onClick={() => {
              usar(i.id, p.uid)
              aoEquipar()
            }}
          >
            Equipar
          </Botao>
        </div>
      ))}
    </div>
  )
}

/** Modal "Equipar Item" (no corpo da página, para não ficar preso dentro de um painel). */
export function ModalEscolherItem({ p, aoFechar }: { p: Pokemon; aoFechar: () => void }) {
  return createPortal(
    <Modal titulo={`Equipar item em ${p.nome}`} aoFechar={aoFechar} largura="max-w-lg">
      <EscolherItem p={p} aoEquipar={aoFechar} />
    </Modal>,
    document.body,
  )
}
