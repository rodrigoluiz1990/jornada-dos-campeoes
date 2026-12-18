import { useState } from 'react'
import { CATEGORIAS_ITEM, itemSpriteUrl, type CategoriaItem, type ItemInfo } from '../data/itens'
import { Botao } from './componentes'

const ICONE_RESERVA: Record<CategoriaItem, string> = { cura: '🧪', pokebolas: '🔴', batalha: '🎗️', tm: '💿', evolucao: '💎' }

export function ItemIcone({ item, tamanho = 36 }: { item: ItemInfo; tamanho?: number }) {
  const [falhou, setFalhou] = useState(false)
  if (falhou) return <span style={{ fontSize: tamanho * 0.7, width: tamanho }} className="inline-block text-center">{ICONE_RESERVA[item.categoria]}</span>
  return <img src={itemSpriteUrl(item)} alt="" width={tamanho} height={tamanho} style={{ imageRendering: 'pixelated' }} onError={() => setFalhou(true)} />
}

export function AbasCategoria({ atual, aoMudar, contagem }: { atual: CategoriaItem; aoMudar: (c: CategoriaItem) => void; contagem?: (c: CategoriaItem) => number }) {
  return (
    <div className="flex flex-wrap gap-1.5 mb-4">
      {CATEGORIAS_ITEM.map((c) => (
        <Botao key={c.id} variante={atual === c.id ? 'primario' : 'secundario'} onClick={() => aoMudar(c.id)}>
          {c.icone} {c.nome}
          {contagem && ` (${contagem(c.id)})`}
        </Botao>
      ))}
    </div>
  )
}
