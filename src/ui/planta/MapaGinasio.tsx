import { forwardRef, type PointerEvent as PE, type ReactNode } from 'react'
import { peca, PISO_DO_CAMPO } from '../../data/decoracoes'
import type { InstalacaoId, ObjetoPlanta, Planta } from '../../game/modelo'
import { entrada, tamanhoNoMapa } from '../../game/planta'
import { Andaime, DefsPisos, DesenhoPeca, T, type Tema } from './pecas'

/** Espessura da parede em volta do mapa. */
export const MARGEM = 14

interface Props {
  planta: Planta
  tema: Tema
  niveis: Record<InstalacaoId, number>
  /** Instalação em obra (aparece com andaime). */
  emObra?: InstalacaoId | null
  selecionado?: string | null
  /** Peça fantasma (colocando ou arrastando) e se o lugar é válido. */
  fantasma?: { objeto: ObjetoPlanta; valido: boolean } | null
  /** Objeto escondido enquanto é arrastado. */
  oculto?: string | null
  /** Desenho extra por cima (Pokémon na arena, desafiantes na porta). */
  extras?: ReactNode
  className?: string
  onPointerDown?: (e: PE<SVGSVGElement>) => void
  onPointerMove?: (e: PE<SVGSVGElement>) => void
  onPointerUp?: (e: PE<SVGSVGElement>) => void
  onPointerLeave?: (e: PE<SVGSVGElement>) => void
  onContextMenu?: (e: React.MouseEvent<SVGSVGElement>) => void
  aoPassar?: (o: ObjetoPlanta | null) => void
}

/** Objeto desenhado na posição, girado dentro da sua caixa no mapa. */
export function ObjetoDesenhado({ o, tema, nivel, obra }: { o: ObjetoPlanta; tema: Tema; nivel: number; obra?: boolean }) {
  const p = peca(o.ref)
  const { largura, altura } = tamanhoNoMapa(o)
  const w = p.largura * T
  const h = p.altura * T
  // Gira em volta do centro da caixa original e reposiciona no canto da caixa ocupada.
  const girar = `translate(${(largura * T) / 2} ${(altura * T) / 2}) rotate(${o.rot}) translate(${-w / 2} ${-h / 2})`
  return (
    <g transform={`translate(${o.x * T} ${o.y * T})`}>
      <g transform={girar}>
        <DesenhoPeca refPeca={o.ref} nivel={nivel} tema={tema} />
      </g>
      {obra && <Andaime largura={largura * T} altura={altura * T} />}
    </g>
  )
}

const MapaGinasio = forwardRef<SVGSVGElement, Props>(function MapaGinasio(
  { planta, tema, niveis, emObra, selecionado, fantasma, oculto, extras, className = '', aoPassar, ...eventos },
  ref,
) {
  const L = planta.largura * T
  const A = planta.altura * T
  const padrao = PISO_DO_CAMPO[tema.campo] ?? 'madeira'
  const porta = entrada(planta)
  const nivelDe = (o: ObjetoPlanta) => (o.ref.startsWith('inst:') ? niveis[o.ref.slice(5) as InstalacaoId] || 1 : 1)
  // Tapetes por baixo; o resto de cima para baixo, para o que está mais embaixo na tela ficar na frente.
  const ordem = [...planta.objetos].sort((a, b) => Number(peca(b.ref).bloqueia === false) - Number(peca(a.ref).bloqueia === false) || a.y - b.y)

  return (
    <svg
      ref={ref}
      viewBox={`${-MARGEM} ${-MARGEM} ${L + MARGEM * 2} ${A + MARGEM * 2}`}
      className={`w-full h-auto select-none touch-none ${className}`}
      {...eventos}
    >
      <DefsPisos cor={tema.cor} />
      {/* Parede */}
      <rect x={-MARGEM} y={-MARGEM} width={L + MARGEM * 2} height={A + MARGEM * 2} rx="10" fill="#334155" />
      <rect x={-MARGEM + 3} y={-MARGEM + 3} width={L + MARGEM * 2 - 6} height={A + MARGEM * 2 - 6} rx="8" fill="#475569" />
      {/* Piso */}
      {planta.piso.map((id, i) => (
        <rect key={i} x={(i % planta.largura) * T} y={Math.floor(i / planta.largura) * T} width={T + 0.5} height={T + 0.5} fill={`url(#piso-${id || padrao})`} />
      ))}
      {/* Porta */}
      <rect x={porta[0].x * T} y={A - 2} width={T * 2} height={MARGEM + 2} fill="#1e293b" />
      <rect x={porta[0].x * T + 4} y={A + 3} width={T * 2 - 8} height={MARGEM - 6} rx="2" fill="#94a3b8" />
      {/* Peças */}
      {ordem.map((o) =>
        o.uid === oculto ? null : (
          <g key={o.uid} onPointerEnter={() => aoPassar?.(o)} onPointerLeave={() => aoPassar?.(null)}>
            <ObjetoDesenhado o={o} tema={tema} nivel={nivelDe(o)} obra={emObra != null && o.ref === `inst:${emObra}`} />
            {o.uid === selecionado && (
              <rect
                x={o.x * T - 2}
                y={o.y * T - 2}
                width={tamanhoNoMapa(o).largura * T + 4}
                height={tamanhoNoMapa(o).altura * T + 4}
                rx="4"
                fill="none"
                stroke="#38bdf8"
                strokeWidth="2.5"
                strokeDasharray="6 4"
                pointerEvents="none"
              />
            )}
          </g>
        ),
      )}
      {extras}
      {fantasma && (
        <g opacity=".75" pointerEvents="none">
          <ObjetoDesenhado o={fantasma.objeto} tema={tema} nivel={nivelDe(fantasma.objeto)} />
          <rect
            x={fantasma.objeto.x * T}
            y={fantasma.objeto.y * T}
            width={tamanhoNoMapa(fantasma.objeto).largura * T}
            height={tamanhoNoMapa(fantasma.objeto).altura * T}
            fill={fantasma.valido ? '#22c55e' : '#ef4444'}
            opacity=".3"
            stroke={fantasma.valido ? '#22c55e' : '#ef4444'}
            strokeWidth="2"
          />
        </g>
      )}
    </svg>
  )
})

export default MapaGinasio

/** Célula sob o ponteiro, a partir das coordenadas da tela. */
export function celulaDoPonteiro(svg: SVGSVGElement, e: { clientX: number; clientY: number }, planta: Planta): { x: number; y: number } {
  const r = svg.getBoundingClientRect()
  const escala = (planta.largura * T + MARGEM * 2) / r.width
  const x = (e.clientX - r.left) * escala - MARGEM
  const y = (e.clientY - r.top) * escala - MARGEM
  return { x: Math.floor(x / T), y: Math.floor(y / T) }
}
