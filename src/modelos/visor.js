// Um modelo girando num canvas: gira sozinho e com o arraste. Só é carregado quando um modelo aparece (o three fica fora do pacote principal).
import { T } from './base.js'
import { criarCenas, tempo } from './cenas.js'
import { esperas } from './insignia.js'

const GRAUS_POR_SEGUNDO = 28

// Uma tela 3D fica guardada para o próximo modelo: criar outra logo depois de destruir a anterior trava o navegador por segundos.
let guardada = null
function pegarTela() {
  const t = guardada
  guardada = null
  if (t && !t.r.getContext().isContextLost()) return t
  const canvas = document.createElement('canvas')
  canvas.className = 'absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing touch-none'
  const r = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  return { canvas, r, criar: criarCenas(r) }
}
function devolverTela(t) {
  t.canvas.remove()
  t.canvas.onpointerdown = t.canvas.onpointermove = t.canvas.onpointerup = t.canvas.onpointercancel = null
  if (!guardada) { guardada = t; return }
  t.r.dispose()
  t.r.forceContextLoss()
}

/** Põe o visor na `caixa`; a promessa termina quando o primeiro quadro está pronto. Devolve a função que desmonta tudo. */
export async function criarVisor(caixa, tipo, id, cancelado) {
  const dados = tipo === 'insignia' ? await fetch(`${import.meta.env.BASE_URL}modelos/insignias/${id}.json`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`Sem modelo: ${id}`)))) : undefined
  if (cancelado()) return () => undefined
  const tela = pegarTela(), { canvas, r } = tela
  let cena = null
  const largar = () => { cena?.soltar(); devolverTela(tela) }
  try {
    cena = tela.criar(tipo, id, dados)
    await Promise.all(esperas.splice(0))
    // Os materiais são compilados em segundo plano: a tela não trava, e a imagem parada fica no lugar até lá.
    await cena.preparar?.()
  } catch (erro) { largar(); throw erro }
  if (cancelado()) { largar(); return () => undefined }
  caixa.append(canvas)
  let giro = 0, incl = 0, preso = null, quadro = 0, antes = 0, escala = Math.min(2, window.devicePixelRatio || 1), media = 16
  // Quem pede menos movimento no sistema gira só com o arraste.
  const parado = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const pintar = () => {
    const lado = Math.max(16, Math.round(canvas.clientWidth * escala))
    if (canvas.width !== lado) r.setSize(lado, lado, false)
    cena.pintar(cena.giro + giro, cena.inc + incl)
  }
  // Um quadro só começa quando a placa de vídeo terminou o anterior: sem fila, a tela não trava e a medida de tempo é a real.
  const gl = r.getContext()
  let cerca = null
  const ocupada = () => {
    if (!cerca) return false
    if (gl.clientWaitSync(cerca, 0, 0) === gl.TIMEOUT_EXPIRED) return true
    gl.deleteSync(cerca)
    cerca = null
    return false
  }
  const passo = (t) => {
    if (ocupada()) { quadro = requestAnimationFrame(passo); return }
    const d = antes ? Math.min(0.1, (t - antes) / 1000) : 0
    antes = t
    // Placa de vídeo fraca: menos pontos até o giro ficar fluido.
    media += (d * 1000 - media) * 0.1
    if (media > 40 && escala > 0.7) { escala *= 0.85; media = 25 }
    tempo.value += d
    if (!preso && !parado) giro += GRAUS_POR_SEGUNDO * d
    pintar()
    cerca = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0)
    gl.flush()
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
  return () => { cancelAnimationFrame(quadro); if (cerca) gl.deleteSync(cerca); largar() }
}
