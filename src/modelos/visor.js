// Um modelo girando num canvas: gira sozinho e com o arraste. Só é carregado quando um modelo aparece (o three fica fora do pacote principal).
import { T } from './base.js'
import { criarCenas, tempo } from './cenas.js'
import { esperas } from './insignia.js'

const GRAUS_POR_SEGUNDO = 28

/** Prepara o visor; a promessa termina quando o primeiro quadro está pronto. Devolve a função que desmonta tudo. */
export async function criarVisor(canvas, tipo, id, cancelado) {
  const dados = tipo === 'insignia' ? await fetch(`${import.meta.env.BASE_URL}modelos/insignias/${id}.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`Sem modelo: ${id}`)))) : undefined
  if (cancelado()) return () => undefined
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  const cena = criarCenas(r)(tipo, id, dados)
  await Promise.all(esperas.splice(0))
  let giro = 0, incl = 0, preso = null, quadro = 0, antes = 0, escala = Math.min(2, window.devicePixelRatio || 1), media = 16
  // Quem pede menos movimento no sistema gira só com o arraste.
  const parado = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const pintar = () => {
    const lado = Math.max(16, Math.round(canvas.clientWidth * escala))
    if (canvas.width !== lado) r.setSize(lado, lado, false)
    cena.pintar(cena.giro + giro, cena.inc + incl)
  }
  const passo = (t) => {
    const d = antes ? Math.min(0.1, (t - antes) / 1000) : 0
    antes = t
    // Placa de vídeo fraca: menos pontos até o giro ficar fluido.
    media += (d * 1000 - media) * 0.1
    if (media > 40 && escala > 0.7) { escala *= 0.85; media = 25 }
    tempo.value += d
    if (!preso && !parado) giro += GRAUS_POR_SEGUNDO * d
    pintar()
    quadro = requestAnimationFrame(passo)
  }
  canvas.onpointerdown = (e) => { preso = [e.clientX, e.clientY]; canvas.setPointerCapture(e.pointerId) }
  canvas.onpointermove = (e) => {
    if (!preso) return
    giro += (e.clientX - preso[0]) * 0.6
    incl = Math.max(-80, Math.min(80, incl + (e.clientY - preso[1]) * 0.4))
    preso = [e.clientX, e.clientY]
  }
  canvas.onpointerup = canvas.onpointercancel = () => { preso = null }
  pintar()
  quadro = requestAnimationFrame(passo)
  return () => { cancelAnimationFrame(quadro); cena.soltar(); r.dispose(); r.forceContextLoss() }
}
