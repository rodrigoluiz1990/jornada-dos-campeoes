import type { CSSProperties } from 'react'
import { useCaixaVisivel } from './useCaixaVisivel'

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
