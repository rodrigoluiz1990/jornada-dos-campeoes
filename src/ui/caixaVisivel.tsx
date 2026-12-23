import { useEffect, useState, type CSSProperties } from 'react'

/** Caixa da parte visível de um sprite, em frações da imagem. */
export interface Caixa {
  x: number
  y: number
  l: number
  a: number
}

const caixas = new Map<string, Caixa | null>()

/**
 * Mede onde está o Pokémon dentro do sprite (os do Pokémon HOME têm margens transparentes diferentes: um Camerupt fica
 * mais embaixo, um Gyarados ocupa tudo). O resultado fica em cache por endereço; null enquanto carrega ou se falhar.
 */
export function useCaixaVisivel(url: string, ativo: boolean): Caixa | null {
  const [, renderizar] = useState(0)
  useEffect(() => {
    if (!ativo || caixas.has(url)) return
    caixas.set(url, null)
    const img = new Image()
    img.crossOrigin = 'anonymous'
    img.onload = () => {
      const lado = 128
      const tela = document.createElement('canvas')
      tela.width = lado
      tela.height = lado
      const ctx = tela.getContext('2d', { willReadFrequently: true })
      if (!ctx) return
      ctx.drawImage(img, 0, 0, lado, lado)
      const dados = ctx.getImageData(0, 0, lado, lado).data
      let [x0, y0, x1, y1] = [lado, lado, -1, -1]
      for (let y = 0; y < lado; y++)
        for (let x = 0; x < lado; x++)
          if (dados[(y * lado + x) * 4 + 3] > 24) {
            x0 = Math.min(x0, x)
            y0 = Math.min(y0, y)
            x1 = Math.max(x1, x)
            y1 = Math.max(y1, y)
          }
      if (x1 < 0) return
      caixas.set(url, { x: x0 / lado, y: y0 / lado, l: (x1 - x0 + 1) / lado, a: (y1 - y0 + 1) / lado })
      renderizar((n) => n + 1)
    }
    img.src = url
  }, [url, ativo])
  return caixas.get(url) ?? null
}

/**
 * Imagem enquadrada pela parte visível (sem as margens transparentes), centralizada num quadro de `largura` × `altura`
 * px, ocupando `ocupa` dele. Enquanto mede, mostra a imagem inteira.
 */
export function ImagemRecortada({ src, largura, altura, ocupa = 0.9, className = '' }: { src: string; largura: number; altura: number; ocupa?: number; className?: string }) {
  const caixa = useCaixaVisivel(src, true)
  if (!caixa) return <img src={src} alt="" loading="lazy" className={`object-contain ${className}`} style={{ width: largura, height: altura }} />
  const d = Math.min((largura * ocupa) / caixa.l, (altura * ocupa) / caixa.a)
  return (
    <span className="relative inline-block overflow-hidden" style={{ width: largura, height: altura }}>
      <img
        src={src}
        alt=""
        className={`absolute max-w-none ${className}`}
        style={{ width: d, height: d, left: largura / 2 - (caixa.x + caixa.l / 2) * d, top: altura / 2 - (caixa.y + caixa.a / 2) * d }}
      />
    </span>
  )
}

/**
 * Sprite que preenche a caixa onde está (o pai precisa ser `relative`), pela parte visível: ocupa `ocupa` da altura ou da
 * largura, o que couber primeiro, centralizado. Serve para caixas de tamanho variável (usa as unidades de contêiner
 * cqw/cqh). `espelhado` vira o Pokémon para o outro lado. Enquanto mede, mostra a imagem inteira.
 */
export function ImagemPreenchida({ src, ocupa = 0.9, espelhado = false, className = '', style }: { src: string; ocupa?: number; espelhado?: boolean; className?: string; style?: CSSProperties }) {
  const caixa = useCaixaVisivel(src, true)
  const espelho = espelhado ? ' scaleX(-1)' : ''
  if (!caixa) return <img src={src} alt="" loading="lazy" className={`absolute inset-0 m-auto h-[92%] object-contain ${className}`} style={{ ...style, transform: espelho || undefined }} />
  const lado = `min(${((ocupa / caixa.a) * 100).toFixed(1)}cqh, ${((ocupa / caixa.l) * 100).toFixed(1)}cqw)`
  return (
    <span className="absolute inset-0 overflow-hidden" style={{ containerType: 'size' }}>
      <img
        src={src}
        alt=""
        className={`absolute max-w-none ${className}`}
        style={{
          ...style,
          width: lado,
          height: lado,
          left: '50%',
          top: '50%',
          transform: `translate(${(-(caixa.x + caixa.l / 2) * 100).toFixed(1)}%, ${(-(caixa.y + caixa.a / 2) * 100).toFixed(1)}%)${espelho}`,
        }}
      />
    </span>
  )
}
