import type { Planta } from '../../game/modelo'
import { T } from './pecas'
import { MARGEM } from './MapaGinasio'

/** Célula sob o ponteiro, a partir das coordenadas da tela. */
export function celulaDoPonteiro(svg: SVGSVGElement, e: { clientX: number; clientY: number }, planta: Planta): { x: number; y: number } {
  const r = svg.getBoundingClientRect()
  const escala = (planta.largura * T + MARGEM * 2) / r.width
  const x = (e.clientX - r.left) * escala - MARGEM
  const y = (e.clientY - r.top) * escala - MARGEM
  return { x: Math.floor(x / T), y: Math.floor(y / T) }
}
