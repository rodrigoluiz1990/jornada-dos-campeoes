import { useEffect, useState, type ReactNode } from 'react'
import { itemIcone, megapedraSegurada, type ItemInfo } from '../data/itens'
import { useConfig } from '../store/config'
import { Modal } from './componentes'
import { FUNDO_DESTAQUE } from './FichaComum'
import { ItemIcone } from './itens'
import { Modelo3D } from './Modelo3D'

/**
 * Modal de um item no estilo das fichas do treinador e do Pokémon: sem a barra de título, o ícone grande à esquerda e,
 * à direita, o nome com o botão de fechar na mesma linha, a descrição e o que vier em `children` (compra, uso etc.).
 * O fundo usa a cor predominante do ícone do item (enquanto ela não sai, o degradê das fichas).
 */
export default function ModalItem({ item, aoFechar, extra, children }: { item: ItemInfo; aoFechar: () => void; extra?: ReactNode; children?: ReactNode }) {
  const estilo = useConfig((c) => c.iconesItens)
  const cor = useCorDoIcone(itemIcone(item, estilo).url)
  return (
    <Modal titulo={item.nome} aoFechar={aoFechar} largura="max-w-2xl" semCabecalho>
      <div className="grid grid-cols-1 sm:grid-cols-[200px_1fr] gap-5 p-5 text-white transition-[background] duration-300" style={{ background: cor ? fundoDaCor(cor) : FUNDO_DESTAQUE }}>
        <div className="grid place-items-center">
          <span className="w-44 h-44 rounded-full grid place-items-center bg-black/25 border border-white/10 shadow-[inset_0_0_30px_#0006]">
            {megapedraSegurada(item.id) ? (
              <Modelo3D tipo="mega" id={item.sprite} tamanho={140}>
                <ItemIcone item={item} tamanho={128} />
              </Modelo3D>
            ) : (
              <ItemIcone item={item} tamanho={128} />
            )}
          </span>
        </div>
        <div className="min-w-0 flex flex-col gap-2">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="text-3xl font-black leading-tight">{item.nome}</div>
              {extra}
            </div>
            <button type="button" onClick={aoFechar} className="shrink-0 w-8 h-8 rounded-xl bg-white/10 hover:bg-rose-600 text-slate-200 font-bold transition" aria-label="Fechar">
              ✕
            </button>
          </div>
          <div className="text-sm text-slate-200">{item.descricao}</div>
          {children}
        </div>
      </div>
    </Modal>
  )
}

type Rgb = [number, number, number]

/** Cor predominante do ícone: a média dos pixels visíveis, com mais peso nos de cor viva (o contorno e o cinza pesam pouco). */
function useCorDoIcone(url: string): Rgb | null {
  const [cor, setCor] = useState<Rgb | null>(null)
  useEffect(() => {
    let vivo = true
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      try {
        const lado = 48
        const tela = document.createElement('canvas')
        tela.width = tela.height = lado
        const ctx = tela.getContext('2d', { willReadFrequently: true })!
        ctx.drawImage(img, 0, 0, lado, lado)
        const px = ctx.getImageData(0, 0, lado, lado).data
        let r = 0, g = 0, b = 0, peso = 0
        for (let k = 0; k < px.length; k += 4) {
          if (px[k + 3] < 128) continue
          const max = Math.max(px[k], px[k + 1], px[k + 2])
          const min = Math.min(px[k], px[k + 1], px[k + 2])
          const w = 0.15 + (max ? (max - min) / max : 0) * (max / 255)
          r += px[k] * w
          g += px[k + 1] * w
          b += px[k + 2] * w
          peso += w
        }
        if (vivo && peso > 0) setCor([r / peso, g / peso, b / peso])
      } catch {
        // Imagem de outro site sem permissão de leitura: fica o degradê padrão.
      }
    }
    img.src = url
    return () => {
      vivo = false
    }
  }, [url])
  return cor
}

/** Degradê do fundo a partir da cor do ícone: a cor acesa atrás do ícone, escurecendo para a direita. */
function fundoDaCor([r, g, b]: Rgb): string {
  const mistura = (f: number, base: Rgb) => `rgb(${Math.round(r * f + base[0] * (1 - f))}, ${Math.round(g * f + base[1] * (1 - f))}, ${Math.round(b * f + base[2] * (1 - f))})`
  const escuro: Rgb = [10, 12, 24]
  return `radial-gradient(ellipse at 18% 45%, rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, 0.55) 0, transparent 60%), linear-gradient(120deg, ${mistura(0.45, escuro)} 0%, ${mistura(0.25, escuro)} 55%, ${mistura(0.12, escuro)} 100%)`
}
