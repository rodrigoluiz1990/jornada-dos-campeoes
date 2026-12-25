import { useEffect, useLayoutEffect, useRef, useState, type ButtonHTMLAttributes } from 'react'
import { createPortal } from 'react-dom'

/** Tempo da animação de fechar (o mesmo do index.css, .janelinha). */
const FECHAR_MS = 240
const MARGEM = 8
/** Quanto a janelinha entra por cima do item, cobrindo só a parte de cima do ícone. */
const ENCAIXE = 16

/**
 * Botão que mostra o nome numa janelinha encaixada no topo dele ao passar o mouse (ou ao chegar pelo teclado). O desenho e a
 * abertura da janelinha seguem a moldura do estilo de tela (index.css, .janelinha). No toque ela não abre.
 */
export default function BotaoComNome({ nome, onClick, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { nome: string }) {
  const [botao, setBotao] = useState<HTMLButtonElement | null>(null)
  const [fase, setFase] = useState<'fora' | 'aberta' | 'fechando'>('fora')
  const abrir = () => setFase('aberta')
  const fechar = () => setFase((f) => (f === 'fora' ? f : 'fechando'))

  useEffect(() => {
    if (fase !== 'fechando') return
    const t = setTimeout(() => setFase('fora'), FECHAR_MS)
    return () => clearTimeout(t)
  }, [fase])

  return (
    <>
      <button
        ref={setBotao}
        type="button"
        {...props}
        onPointerEnter={(e) => e.pointerType === 'mouse' && abrir()}
        onPointerLeave={fechar}
        onFocus={(e) => e.currentTarget.matches(':focus-visible') && abrir()}
        onBlur={fechar}
        onClick={(e) => {
          fechar()
          onClick?.(e)
        }}
      />
      {fase !== 'fora' && botao && createPortal(<Janelinha nome={nome} alvo={botao} aberta={fase === 'aberta'} />, document.body)}
    </>
  )
}

function Janelinha({ nome, alvo, aberta }: { nome: string; alvo: HTMLElement; aberta: boolean }) {
  const caixa = useRef<HTMLDivElement>(null)
  // Posiciona fechada e só então abre (é o que dispara a animação; por isso direto no elemento). Enquanto existir, acompanha o item a cada quadro:
  // a janelinha fica presa à tela, e o item se move quando a lista rola ou muda de tamanho.
  useLayoutEffect(() => {
    const el = caixa.current!
    let quadro = 0
    const posicionar = () => {
      const { offsetWidth: w, offsetHeight: h } = el
      const r = alvo.getBoundingClientRect()
      const centro = r.left + r.width / 2
      // Perto das laterais desliza para caber, sem sair da tela.
      const left = Math.max(MARGEM, Math.min(centro - w / 2, document.documentElement.clientWidth - w - MARGEM))
      el.style.left = `${left}px`
      el.style.top = `${Math.max(MARGEM, r.top - h + ENCAIXE)}px`
      el.style.setProperty('--centro', `${centro - left}px`)
      quadro = requestAnimationFrame(posicionar)
    }
    posicionar()
    return () => cancelAnimationFrame(quadro)
  }, [alvo])
  useLayoutEffect(() => {
    const el = caixa.current!
    void el.offsetWidth
    el.dataset.aberta = String(aberta)
  }, [aberta])

  return (
    <div
      ref={caixa}
      aria-hidden
      className="janelinha"
    >
      <span className="janelinha-folha" />
      <span className="janelinha-rolo janelinha-rolo-e" />
      <span className="janelinha-rolo janelinha-rolo-d" />
      <span className="janelinha-nome">{nome}</span>
    </div>
  )
}
