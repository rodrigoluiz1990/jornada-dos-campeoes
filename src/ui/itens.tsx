import { useState } from 'react'
import { itemIcone, itemSpriteUrl, LIMITE_MOCHILA, totalNaMochila, type CategoriaItem, type EstiloIcone, type ItemInfo } from '../data/itens'
import { useConfig } from '../store/config'
import IconePintado from './IconePintado'

const ICONE_RESERVA: Record<CategoriaItem, string> = { cura: '🧪', pokebolas: '🔴', batalha: '🎗️', bagas: '🍓', tm: '💿', evolucao: '💎' }

export function ItemIcone({ item, tamanho = 36, estilo }: { item: ItemInfo; tamanho?: number; estilo?: EstiloIcone }) {
  const escolhido = useConfig((c) => c.iconesItens)
  // Se a imagem do estilo não carregar, tenta o pixel art; se também falhar, um emoji da categoria.
  const [falhas, setFalhas] = useState(0)
  const icone = itemIcone(item, estilo ?? escolhido)
  const reserva = itemSpriteUrl(item)
  const { url, pixel } = falhas === 0 ? icone : { url: reserva, pixel: true }
  if (falhas > 1 || (falhas === 1 && icone.url === reserva)) return <span style={{ fontSize: tamanho * 0.7, width: tamanho }} className="inline-block text-center">{ICONE_RESERVA[item.categoria]}</span>
  return (
    <img
      key={url}
      src={url}
      alt=""
      width={tamanho}
      height={tamanho}
      style={{ width: tamanho, height: tamanho, imageRendering: pixel ? 'pixelated' : 'auto' }}
      className="object-contain"
      onError={() => setFalhas((f) => f + 1)}
    />
  )
}

/** Quantos itens a mochila tem do limite (amarelo perto do limite, vermelho cheia). */
export function ContadorMochila({ mochila, className = '' }: { mochila: Record<string, number>; className?: string }) {
  const total = totalNaMochila(mochila)
  const cor = total >= LIMITE_MOCHILA ? 'border-rose-500/60 text-rose-300' : total >= LIMITE_MOCHILA - 5 ? 'border-amber-500/60 text-amber-300' : 'border-slate-700 text-forte'
  return (
    <span
      className={`shrink-0 inline-flex items-center gap-1.5 h-[42px] px-3.5 rounded-2xl bg-slate-900/80 border text-xs font-extrabold tabular-nums ${cor} ${className}`}
      title={`Itens na mochila: ${total} de ${LIMITE_MOCHILA} (os que os Pokémon seguram não contam)`}
    >
      <IconePintado id="mochila" emoji="🎒" tamanho={22} className="-my-1" />
      {total}/{LIMITE_MOCHILA}
    </span>
  )
}
