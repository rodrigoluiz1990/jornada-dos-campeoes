import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { TIPO_EN, type Tipo } from '../data/tipos'
import { Modal, TipoIcone, TipoTag } from './componentes'
import { useGiro360 } from './useGiro360'

type TipoModelo = 'tipo' | 'mega' | 'insignia'

/** Modelo que gira em 360° (sozinho e com o arraste). `children` é a imagem parada: aparece enquanto ele carrega, com o giro desligado ou sem placa de vídeo. */
export function Modelo3D({ tipo, id, tamanho, children }: { tipo: TipoModelo; id: string; tamanho: number; children: ReactNode }) {
  const giro = useGiro360()
  if (!giro) return children
  return <Visor key={`${tipo}-${id}`} tipo={tipo} id={id} tamanho={tamanho}>{children}</Visor>
}

function Visor({ tipo, id, tamanho, children }: { tipo: TipoModelo; id: string; tamanho: number; children: ReactNode }) {
  const caixa = useRef<HTMLSpanElement>(null)
  const [pronto, setPronto] = useState(false)
  useEffect(() => {
    // Um canvas novo por montagem: o contexto 3D não volta depois de liberado.
    const canvas = document.createElement('canvas')
    canvas.className = 'absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing touch-none'
    canvas.style.opacity = '0'
    caixa.current?.append(canvas)
    let vivo = true
    let desmontar: (() => void) | null = null
    import('../modelos/visor.js')
      .then((m) => m.criarVisor(canvas, tipo, id, () => !vivo))
      .then((d) => {
        if (!vivo) return d()
        desmontar = d
        canvas.style.opacity = '1'
        setPronto(true)
      })
      .catch(() => canvas.remove())
    return () => {
      vivo = false
      desmontar?.()
      canvas.remove()
    }
  }, [tipo, id])
  return (
    <span ref={caixa} className="relative inline-grid place-items-center max-w-full" style={{ width: tamanho, aspectRatio: 1 }}>
      <span className={pronto ? 'invisible' : ''}>{children}</span>
    </span>
  )
}

/** O modelo em destaque, por cima da tela; clicar fora ou Esc fecha. */
export function JanelaModelo({ titulo, tipo, id, aoFechar, children }: { titulo: string; tipo: TipoModelo; id: string; aoFechar: () => void; children: ReactNode }) {
  return createPortal(
    <Modal titulo={titulo} aoFechar={aoFechar} largura="max-w-md">
      <div className="flex justify-center">
        <Modelo3D tipo={tipo} id={id} tamanho={340}>{children}</Modelo3D>
      </div>
    </Modal>,
    document.body,
  )
}

/** Etiqueta do tipo que, com o giro ligado, abre o modelo dele ao clicar. */
export function TipoComModelo({ tipo }: { tipo: Tipo }) {
  const giro = useGiro360()
  const [aberto, setAberto] = useState(false)
  if (!giro) return <TipoTag tipo={tipo} />
  return (
    <>
      <button type="button" onClick={() => setAberto(true)} className="cursor-pointer transition hover:brightness-110">
        <TipoTag tipo={tipo} />
      </button>
      {aberto && (
        <JanelaModelo titulo={tipo} tipo="tipo" id={TIPO_EN[tipo]} aoFechar={() => setAberto(false)}>
          <TipoIcone tipo={tipo} tamanho={300} />
        </JanelaModelo>
      )}
    </>
  )
}
