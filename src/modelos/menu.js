// Os 13 ícones do menu no Realista: objetos atuais, modelados por inteiro (giram 360 graus).
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { T, materia, malha, grupo, sorteador, superficie, tubo } from './base.js'
const { sin, cos, PI, hypot, max, abs, min } = Math

// ---- peças comuns
const caixa = (w, h, d, r, m, pos, rot) => malha(new RoundedBoxGeometry(w, h, d, 5, min(r, w / 2.01, h / 2.01, d / 2.01)), m, pos, rot)
const cil = (a, b, h, m, pos, rot, n = 64) => malha(new T.CylinderGeometry(a, b, h, n), m, pos, rot)
const torno = (pts, m, pos, rot, n = 96) => malha(new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), n), m, pos, rot)
const anel = (R, r, m, pos, rot) => malha(new T.TorusGeometry(R, r, 20, 90), m, pos, rot)
function extrudar(forma, prof, chanfro, m, pos, rot) {
  const g = new T.ExtrudeGeometry(forma, { depth: prof - 2 * chanfro, bevelEnabled: true, bevelSize: chanfro, bevelOffset: -chanfro, bevelThickness: chanfro, bevelSegments: 4, curveSegments: 32 })
  return malha(g.translate(0, 0, -prof / 2 + chanfro), m, pos, rot)
}
const poligono = (pts) => new T.Shape(pts.map(([x, y]) => new T.Vector2(x, y)))
/** Desenho num canvas, usado como cor de uma face (coordenadas de 0 a 1000 na largura). */
function pintura(prop, fn) {
  const c = document.createElement('canvas'); c.width = 1000; c.height = Math.round(1000 / prop)
  fn(c.getContext('2d'), c.width, c.height)
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t
}
const face = (w, h, m, pos, rot) => malha(new T.PlaneGeometry(w, h), m, pos, rot)
const aco = (o) => materia({ color: '#cfd4db', metalness: 1, roughness: 0.2, envMapIntensity: 1, emis: 'luz += cor * .22 * nv;', ...o })
const escovado = (o) => aco({ roughness: 0.3, rel: '.0012 * fbm(vec3(p.x * 4., p.y * 140., p.z * 4.))', ...o })
const ouro = (o) => aco({ color: '#ffc648', roughness: 0.17, ...o })
const plastico = (color, o) => materia({ color, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.12, ...o })
const vidraca = (o) => new T.MeshPhysicalMaterial({ color: '#eaf6ff', transparent: true, opacity: 0.16, roughness: 0.02, clearcoat: 1, envMapIntensity: 1.6, depthWrite: false, ...o })
const virada = (g) => { g.rotation.y = PI; return g }

/** Poké Bola com sulco, aro e botão de metal; `cores`: o GLSL das cores do casco (Great, Ultra...). */
function bola(r = 1, pos, rot, cores = 'cor = abs(p.y) < .072 ? vec3(.018) : p.y > 0. ? vec3(.74,.022,.022) : vec3(.86,.87,.88);') {
  const pts = Array.from({ length: 121 }, (_, i) => { const a = -PI / 2 + (i / 120) * PI, y = sin(a), k = abs(y) < 0.062 ? 0.965 : abs(y) < 0.08 ? 0.965 + ((abs(y) - 0.062) / 0.018) * 0.035 : 1; return new T.Vector2(max(cos(a) * k, 0.0001), y * k) })
  const casco = materia({ color: '#fff', roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.04, cor: cores })
  const g = grupo(malha(new T.LatheGeometry(pts, 96), casco), cil(0.27, 0.27, 0.1, plastico('#0c0c0f'), [0, 0, 0.94], [PI / 2, 0, 0]), cil(0.2, 0.2, 0.1, aco(), [0, 0, 0.98], [PI / 2, 0, 0]), malha(new T.SphereGeometry(0.145, 40, 24), plastico('#f4f6f8'), [0, 0, 1], undefined, [1, 1, 0.5]))
  g.scale.setScalar(r); if (pos) g.position.set(...pos); if (rot) g.rotation.set(...rot); return g
}

// ---- modelos
function painel() { // casa moderna
  const reboco = () => materia({ color: '#eef0f2', roughness: 0.75, rel: '.004 * fbm(p * 30.)' }), grafite = materia({ color: '#3a4048', roughness: 0.6, rel: '.004 * fbm(p * 26.)' }), vermelho = plastico('#c8171d')
  const madeira = materia({ color: '#9a5f33', roughness: 0.55, rel: '-.016 * (1. - smoothstep(.0, .10, abs(fract(p.y * 11.) - .5) * 2. - .82))', cor: 'float k = floor(p.y * 11. + .5); cor *= .78 + .4 * fbm(vec3(p.x * 3. + k * 7., p.y * 50., p.z * 3.)); cor *= .85 + .25 * h1(vec3(k, 1., 2.));' })
  const grama = materia({ color: '#4d9a35', roughness: 0.95, rel: '.03 * fbm(p * 34.)', cor: 'cor *= .55 + .9 * fbm(p * 26.);' }), luz = () => materia({ color: '#ffd793', roughness: 0.1, clearcoat: 1, emis: 'luz += vec3(1.,.62,.26) * (.55 + .5 * fbm(p * 5.)) * .8;' }), quadro = plastico('#1d2126')
  const janela = (w, h, x, y, z, n) => { const g = grupo(caixa(w + 0.05, h + 0.05, 0.05, 0.012, quadro, [x, y, z]), caixa(w, h, 0.05, 0.008, luz(), [x, y, z + 0.012])); for (let i = 1; i < n; i++) g.add(caixa(0.022, h, 0.03, 0.004, quadro, [x - w / 2 + (w * i) / n, y, z + 0.035])); return g }
  const copa = superficie((x, y, z) => hypot(x, y * 0.9, z) - 0.27 - 0.045 * sin(x * 19 + 1) * sin(y * 17) * sin(z * 18 + 2), [-0.36, -0.4, -0.36], [0.36, 0.4, 0.36], 56), folhas = materia({ color: '#3f8f2f', roughness: 0.8, rel: '.05 * fbm(p * 24.)', cor: 'cor *= .45 + 1.1 * fbm(p * 15.);' })
  return grupo(caixa(2.1, 0.12, 1.6, 0.05, grama, [0, -0.06, 0]), caixa(0.42, 0.02, 0.5, 0.01, materia({ color: '#b9bcc0', roughness: 0.9, rel: '.01 * fbm(p * 30.)' }), [-0.48, 0.01, 0.55]),
    caixa(1.2, 0.58, 0.95, 0.015, reboco(), [-0.12, 0.29, -0.12]), caixa(0.5, 0.58, 0.1, 0.012, madeira, [-0.48, 0.29, 0.35]), caixa(0.26, 0.46, 0.05, 0.012, vermelho, [-0.48, 0.24, 0.4]), cil(0.012, 0.012, 0.16, aco(), [-0.39, 0.25, 0.44]), janela(0.56, 0.36, 0.14, 0.3, 0.35, 3),
    caixa(1.36, 0.5, 1.02, 0.015, grafite, [0.16, 0.85, -0.02]), janela(0.62, 0.3, 0.42, 0.85, 0.49, 3), bola(0.13, [-0.24, 0.86, 0.49]), caixa(1.48, 0.07, 1.14, 0.02, vermelho, [0.16, 1.13, -0.02]), caixa(0.03, 0.3, 0.6, 0.006, luz(), [0.835, 0.86, -0.02]), virada(janela(0.7, 0.3, 0.1, 0.85, 0.5, 2)),
    caixa(0.06, 0.58, 0.06, 0.01, quadro, [0.76, 0.29, 0.4]), cil(0.03, 0.045, 0.34, madeira, [0.82, 0.17, -0.42]), malha(copa, folhas, [0.82, 0.55, -0.42]), malha(copa, folhas, [-0.86, 0.13, 0.5], undefined, 0.5), malha(copa, folhas, [-0.86, 0.1, 0.22], undefined, 0.38))
}

const elenco = () => bola(1)

function treinamento() { // haltere emborrachado
  const borracha = materia({ color: '#c2202a', roughness: 0.5, rel: '.004 * fbm(p * 60.)' }), verm = plastico('#23272e'), g = grupo()
  const punho = aco({ rel: '.012 * smoothstep(.55, 1., abs(sin(p.y * 70. + atan(p.z, p.x) * 9.))) * step(abs(p.y), .36) + .012 * smoothstep(.55, 1., abs(sin(p.y * 70. - atan(p.z, p.x) * 9.))) * step(abs(p.y), .36)' })
  g.add(torno([[0.0001, -0.6], [0.115, -0.6], [0.105, -0.4], [0.13, -0.15], [0.135, 0], [0.13, 0.15], [0.105, 0.4], [0.115, 0.6], [0.0001, 0.6]], punho, undefined, [0, 0, PI / 2]))
  const hex = poligono(Array.from({ length: 6 }, (_, i) => [0.56 * cos((i * PI) / 3 + PI / 6), 0.56 * sin((i * PI) / 3 + PI / 6)]))
  for (const s of [-1, 1]) g.add(extrudar(hex, 0.52, 0.09, borracha, [s * 0.76, 0, 0], [0, PI / 2, 0]), cil(0.33, 0.33, 0.03, aco(), [s * 1.02, 0, 0], [0, 0, PI / 2]), cil(0.26, 0.26, 0.045, verm, [s * 1.02, 0, 0], [0, 0, PI / 2]), bola(0.15, [s * 0.95, 0, 0], [0, (s * PI) / 2, 0]), cil(0.19, 0.19, 0.05, aco(), [s * 0.49, 0, 0], [0, 0, PI / 2]))
  g.rotation.set(0, 0, 0.42); return grupo(g)
}

function calendario() { // calendário de mesa
  const W = 1.62, H = 1.42, desenho = pintura(W / H, (x, w, h) => {
    x.fillStyle = '#fbfbfc'; x.fillRect(0, 0, w, h); x.fillStyle = '#d3141b'; x.fillRect(0, 0, w, h * 0.25); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = "800 116px 'Segoe UI', sans-serif"; x.fillText('LIGA', w / 2, h * 0.138)
    x.font = "700 62px 'Segoe UI', sans-serif"; for (let i = 0; i < 28; i++) { const a = i % 7, b = i >> 2 >= 0 ? Math.floor(i / 7) : 0, cx = 98 + a * 134, cy = h * 0.36 + b * 142; if (i === 16) continue; x.fillStyle = a === 0 ? '#d3141b' : '#2b3038'; x.fillText(String(i + 1), cx, cy) }
  }), papel = materia({ color: '#fff', roughness: 0.55, map: desenho }), g = grupo(), branco = plastico('#f2f3f5', { roughness: 0.45 })
  const folha = grupo(caixa(W, H, 0.09, 0.035, branco), face(W - 0.05, H - 0.05, papel, [0, 0, 0.0462]), caixa(W + 0.06, H + 0.06, 0.05, 0.025, plastico('#23272e', { roughness: 0.5 }), [0, 0, -0.06]), bola(0.115, [(98 + 2 * 134) * (W - 0.05) / 1000 - (W - 0.05) / 2, (H - 0.05) * (0.5 - 0.36) - (2 * 142 * (W - 0.05)) / 1000, 0.06]))
  folha.position.set(0, 0, 0.2); folha.rotation.x = -0.2; const tras = caixa(W + 0.06, H + 0.06, 0.05, 0.025, plastico('#23272e', { roughness: 0.5 }), [0, 0, -0.26], [0.2, 0, 0]); g.add(folha, tras)
  for (let i = 0; i < 9; i++) if (i !== 4) g.add(anel(0.115, 0.017, aco(), [-0.64 + i * 0.16, 0.72, 0], [0, PI / 2, 0]))
  return g
}

function ranking() { // troféu
  const o = ouro(), marmore = materia({ color: '#15171c', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.04, cor: 'float a = fbm(p * 5.); float w = abs(fbm(p * 5. + a * 2.) - .5); cor = mix(cor, vec3(.42,.40,.36), smoothstep(.035, .0, w) * .8);' })
  const taca = torno([[0.0001, -0.12], [0.1, -0.12], [0.24, -0.06], [0.42, 0.1], [0.53, 0.34], [0.58, 0.66], [0.6, 0.96], [0.64, 1.0], [0.645, 1.03], [0.61, 1.045], [0.57, 1.0], [0.55, 0.68], [0.49, 0.36], [0.38, 0.14], [0.2, 0.0], [0.0001, -0.03]], o)
  const pe = torno([[0.0001, -0.75], [0.34, -0.75], [0.35, -0.71], [0.3, -0.66], [0.14, -0.55], [0.075, -0.42], [0.07, -0.34], [0.12, -0.31], [0.13, -0.27], [0.12, -0.23], [0.07, -0.2], [0.09, -0.13], [0.16, -0.08], [0.0001, -0.08]], o), g = grupo(taca, pe)
  for (const s of [-1, 1]) g.add(malha(tubo([[s * 0.55, 0.84, 0], [s * 0.78, 0.92, 0], [s * 0.95, 0.76, 0], [s * 0.9, 0.48, 0], [s * 0.68, 0.24, 0], [s * 0.4, 0.12, 0]], (t) => 0.042 + 0.016 * sin(PI * t), 90, 20), o))
  const est = poligono(Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + (i * PI) / 5, r = i % 2 ? 0.095 : 0.22; return [r * cos(a), r * sin(a)] }))
  g.add(extrudar(est, 0.08, 0.02, ouro({ color: '#fff0c0', roughness: 0.1 }), [0, 0.56, 0.575], [-0.1, 0, 0]), caixa(0.9, 0.3, 0.9, 0.03, marmore, [0, -0.9, 0]), caixa(1.06, 0.1, 1.06, 0.03, marmore, [0, -1.09, 0]), caixa(0.46, 0.15, 0.02, 0.01, ouro({ rel: '.002 * fbm(vec3(p.x * 4., p.y * 160., 1.))', roughness: 0.3 }), [0, -0.9, 0.455]), bola(0.055, [0, -0.9, 0.47]))
  return g
}

function ginasio() { // estádio
  const campo = pintura(1, (x) => {
    for (let i = 0; i < 14; i++) { x.fillStyle = i % 2 ? '#3c8f34' : '#4aa63f'; x.fillRect(0, (i * 1000) / 14, 1000, 80) } x.strokeStyle = '#fff'; x.lineWidth = 12; x.strokeRect(215, 290, 570, 420); x.beginPath(); x.moveTo(500, 290); x.lineTo(500, 710); x.stroke()
    x.beginPath(); x.arc(500, 500, 100, 0, 7); x.fillStyle = '#f4f4f4'; x.fill(); x.beginPath(); x.arc(500, 500, 100, PI, 0); x.fillStyle = '#d3141b'; x.fill(); x.fillStyle = '#16181c'; x.fillRect(400, 488, 200, 24); x.lineWidth = 16; x.strokeStyle = '#16181c'; x.beginPath(); x.arc(500, 500, 100, 0, 7); x.stroke(); x.beginPath(); x.arc(500, 500, 30, 0, 7); x.fillStyle = '#fff'; x.fill(); x.stroke()
  }), g = grupo(), concreto = materia({ color: '#c9ced6', roughness: 0.7, side: T.DoubleSide, rel: '.006 * fbm(p * 26.)' })
  const pts = [[0.62, 0.02]]; for (let i = 0; i < 9; i++) pts.push([0.62 + i * 0.045, 0.06 + i * 0.05], [0.665 + i * 0.045, 0.06 + i * 0.05])
  const arq = materia({ color: '#fff', roughness: 0.55, side: T.DoubleSide, cor: 'float a = atan(p.z, p.x), r = length(p.xz); float s = fract(a * 16. / 6.28318); float f = floor((r - .62) / .045); vec3 c = mod(floor(a * 16. / 6.28318), 2.) < 1. ? vec3(.60,.03,.04) : vec3(.05,.16,.48); float g = h1(vec3(floor(a * 160. / 6.28318), f, 3.)); vec3 gente = mix(vec3(.85,.75,.6), h3(vec3(floor(a * 160. / 6.28318), f, 9.)), .75); cor = g > .35 ? gente : c; if (s < .06) cor = vec3(.62); ' })
  g.add(malha(new T.LatheGeometry(pts.map((p) => new T.Vector2(...p)), 128), arq), malha(new T.CircleGeometry(0.64, 96), materia({ color: '#fff', roughness: 0.9, map: campo, rel: '.004 * fbm(p * 90.)' }), [0, 0.025, 0], [-PI / 2, 0, 0]))
  g.add(torno([[1.03, 0.5], [1.09, 0.5], [1.12, 0.4], [1.02, 0.05], [1.06, 0.0], [1.06, -0.05], [0.0001, -0.05]], concreto, undefined, undefined, 128))
  for (let i = 0; i < 40; i++) { const a = (i * PI) / 20, m = caixa(0.05, 0.52, 0.045, 0.012, plastico(i % 5 ? '#f1f3f5' : '#cf1a20'), [1.09 * cos(a), 0.25, 1.09 * sin(a)], [0, -a, 0]); m.rotation.z = -0.13; m.rotation.order = 'YXZ'; g.add(m) }
  g.add(torno([[0.86, 0.72], [0.88, 0.745], [1.15, 0.64], [1.2, 0.56], [1.17, 0.55], [1.13, 0.61], [0.86, 0.72]], plastico('#f6f7f9', { side: T.DoubleSide, rel: '-.01 * smoothstep(.9, 1., abs(sin(atan(p.z, p.x) * 20.)))' }), undefined, undefined, 128))
  for (let i = 0; i < 20; i++) { const a = (i * PI) / 10; g.add(cil(0.012, 0.012, 0.22, aco(), [1.02 * cos(a), 0.58, 1.02 * sin(a)], undefined, 12)) }
  const lamp = () => materia({ color: '#fff', emis: 'luz += vec3(1.,.96,.84) * 1.3;' }); for (const a of [0.75, 2.4, 3.9, 5.55]) { const t = grupo(cil(0.018, 0.026, 0.62, aco(), [0, 0.3, 0], undefined, 16), caixa(0.3, 0.17, 0.04, 0.012, plastico('#23272e'), [0, 0.66, 0])); for (let i = 0; i < 8; i++) t.add(malha(new T.SphereGeometry(0.026, 16, 10), lamp(), [-0.105 + (i % 4) * 0.07, 0.625 + (i >> 2) * 0.07, 0.022])); t.position.set(1.08 * cos(a), 0.5, 1.08 * sin(a)); t.rotation.y = -a - PI / 2; g.add(t) }
  g.scale.set(1.12, 1.12, 0.94); return grupo(g)
}

function expedicoes() { // bússola
  const mostrador = pintura(1, (x) => {
    x.fillStyle = '#f7f8fa'; x.fillRect(0, 0, 1000, 1000); x.translate(500, 500); x.strokeStyle = '#20242b'; for (let i = 0; i < 72; i++) { x.save(); x.rotate((i * PI) / 36); x.lineWidth = i % 6 ? 6 : 13; x.beginPath(); x.moveTo(0, -470); x.lineTo(0, i % 6 ? -435 : -405); x.stroke(); x.restore() }
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = "800 120px 'Segoe UI', sans-serif"; for (const [t, a] of [['N', 0], ['L', 1], ['S', 2], ['O', 3]]) { x.fillStyle = t === 'N' ? '#d3141b' : '#20242b'; x.fillText(t, 320 * sin((a * PI) / 2), -320 * cos((a * PI) / 2)) }
    for (let i = 0; i < 8; i++) { x.save(); x.rotate((i * PI) / 4); const R = i % 2 ? 150 : 235; for (const [s, c] of [[-1, '#c3c9d2'], [1, '#6d7683']]) { x.fillStyle = c; x.beginPath(); x.moveTo(0, -R); x.lineTo(s * 34, -48); x.lineTo(0, 0); x.fill() } x.restore() }
  }), g = grupo(), casco = escovado({ color: '#b9c0ca' })
  g.add(torno([[0.0001, -0.16], [0.82, -0.16], [0.93, -0.1], [0.96, 0], [0.95, 0.1], [0.9, 0.17], [0.84, 0.18], [0.83, 0.12], [0.83, 0.02]], casco), malha(new T.CircleGeometry(0.84, 96), materia({ color: '#fff', roughness: 0.6, map: mostrador }), [0, 0.03, 0], [-PI / 2, 0, 0]))
  g.add(torno([[0.95, 0.04], [1.0, 0.05], [1.01, 0.0], [1.0, -0.05], [0.95, -0.04]], materia({ color: '#c8171d', metalness: 0.9, roughness: 0.25, rel: '.016 * smoothstep(-.2, .4, sin(atan(p.z, p.x) * 90.))' }), undefined, undefined, 200))
  for (const [s, c] of [[1, plastico('#dd1a20')], [-1, plastico('#2b3038')]]) { const h = extrudar(poligono([[0, 0.62], [0.09, 0], [-0.09, 0]]), 0.05, 0.014, c, [0, 0.1, 0], [-PI / 2, 0, 0]); const e = grupo(h); e.rotation.y = -0.62 + (s < 0 ? PI : 0); g.add(e) }
  g.add(cil(0.06, 0.075, 0.06, ouro(), [0, 0.12, 0]), torno([[0.0001, 0.215], [0.4, 0.205], [0.7, 0.18], [0.85, 0.15]], vidraca()), cil(0.09, 0.11, 0.16, casco, [0, 0, -1.03], [PI / 2, 0, 0]), anel(0.17, 0.033, aco(), [0, 0, -1.24], [PI / 2, 0, 0]))
  g.rotation.x = PI / 2; return grupo(g)
}

function loja() { // loja moderna de vidro
  const azul = plastico('#1766d6'), branco = materia({ color: '#f3f5f7', roughness: 0.5, rel: '.002 * fbm(p * 30.)' }), quadro = plastico('#20252c')
  const letreiro = pintura(1.62 / 0.3, (x, w, h) => { x.fillStyle = '#1766d6'; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = "900 150px 'Segoe UI', sans-serif"; x.fillText('MART', w / 2 + 78, h / 2 + 4) })
  const dentro = pintura(1.0 / 0.62, (x, w, h) => {
    const f = x.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#fff3d6'); f.addColorStop(1, '#e8c48c'); x.fillStyle = f; x.fillRect(0, 0, w, h); const r = sorteador(11), cores = ['#d3141b', '#1766d6', '#f2b90f', '#7a3cc0', '#2f9a45', '#f4f6f8', '#e86a1a']
    for (let j = 0; j < 3; j++) { const y = 210 + j * 185; x.fillStyle = '#9b6b3c'; x.fillRect(30, y, w - 60, 16); for (let a = 50; a < w - 90; ) { const l = 34 + r() * 40, t = 60 + r() * 75; x.fillStyle = cores[Math.floor(r() * 7)]; if (r() < 0.45) { x.beginPath(); x.arc(a + 30, y - 30, 30, 0, 7); x.fill(); x.fillStyle = '#f4f6f8'; x.beginPath(); x.arc(a + 30, y - 30, 30, 0, PI); x.fill(); a += 74 } else { x.fillRect(a, y - t, l, t); x.fillStyle = '#ffffff66'; x.fillRect(a + 5, y - t * 0.7, l - 10, t * 0.25); a += l + 12 } } }
  }), vitrine = materia({ color: '#fff', roughness: 0.06, clearcoat: 1, map: dentro, emis: 'luz += cor * .62;' })
  const toldo = new T.CylinderGeometry(0.34, 0.34, 1.66, 40, 1, true, 0, PI / 2), listras = materia({ color: '#fff', roughness: 0.6, side: T.DoubleSide, cor: 'cor = mod(floor(p.y * 7.23 + 6.), 2.) < 1. ? vec3(.04,.18,.68) : vec3(.93);', rel: '.004 * fbm(p * 50.)' })
  const vaso = (x) => grupo(caixa(0.2, 0.18, 0.18, 0.02, quadro, [x, 0.12, 0.72]), malha(new T.IcosahedronGeometry(0.14, 5), materia({ color: '#3f9a33', roughness: 0.8, rel: '.05 * fbm(p * 26.)', cor: 'cor *= .5 + 1. * fbm(p * 18.);' }), [x, 0.31, 0.72]))
  const g = grupo(caixa(2.0, 0.07, 1.7, 0.03, materia({ color: '#aeb4bc', roughness: 0.85, rel: '-.006 * smoothstep(.95, 1., max(abs(sin(p.x * 14.)), abs(sin(p.z * 14.))))' }), [0, -0.01, 0.06]), caixa(1.62, 0.98, 1.1, 0.03, branco, [0, 0.5, -0.05]), caixa(1.74, 0.36, 1.22, 0.04, azul, [0, 1.14, -0.05]), caixa(1.62, 0.05, 1.1, 0.02, branco, [0, 1.33, -0.05]))
  g.add(face(1.62, 0.3, materia({ color: '#fff', roughness: 0.3, map: letreiro, emis: 'luz += cor * .25;' }), [0, 1.14, 0.562]), bola(0.12, [-0.4, 1.14, 0.56]))
  g.add(caixa(1.06, 0.66, 0.04, 0.012, quadro, [0.2, 0.42, 0.5]), face(1.0, 0.6, vitrine, [0.2, 0.42, 0.523]), caixa(0.02, 0.6, 0.02, 0.004, quadro, [0.2, 0.42, 0.53]), caixa(0.38, 0.76, 0.04, 0.012, quadro, [-0.56, 0.4, 0.5]), caixa(0.32, 0.7, 0.04, 0.008, materia({ color: '#bfe4ff', roughness: 0.04, clearcoat: 1, emis: 'luz += vec3(.75,.62,.4) * .35;' }), [-0.56, 0.4, 0.512]), cil(0.012, 0.012, 0.24, aco(), [-0.45, 0.4, 0.56], undefined, 16))
  g.add(malha(toldo, listras, [0, 0.72, 0.5], [0, 0, PI / 2], [0.72, 1, 1]), vaso(0.84), vaso(-0.86), caixa(0.3, 0.16, 0.24, 0.02, materia({ color: '#9aa2ac', metalness: 0.7, roughness: 0.4 }), [0.45, 1.42, -0.2]))
  return g
}

function mochila() { // mochila de trilha
  const rb = (x, y, z, a, b, c, r) => { const q = [abs(x) - a + r, abs(y) - b + r, abs(z) - c + r]; return hypot(max(q[0], 0), max(q[1], 0), max(q[2], 0)) + min(max(q[0], q[1], q[2]), 0) - r }
  const nylon = (c) => materia({ color: c, roughness: 0.68, rel: '.0012 * (sin(p.x * 190.) * sin(p.y * 190.)) + .02 * fbm(p * 3.)', cor: 'cor *= .82 + .3 * fbm(p * 4.);' }), verm = nylon('#c81d24'), cinza = nylon('#2c3139'), preto = plastico('#16181d', { roughness: 0.5 })
  const corpo = superficie((x, y, z) => { const k = 1 - 0.13 * max(y, 0) - 0.03 * max(-y, 0); return rb(x / k, y, z / k, 0.66, 0.92, 0.36, 0.3) * 0.9 }, [-0.8, -1.05, -0.5], [0.8, 1.05, 0.5], 84)
  const bolso = superficie((x, y, z) => rb(x, y, z, 0.5, 0.36, 0.2, 0.16), [-0.6, -0.46, -0.3], [0.6, 0.46, 0.3], 60), lado = superficie((x, y, z) => rb(x, y, z, 0.13, 0.36, 0.22, 0.12), [-0.22, -0.46, -0.32], [0.22, 0.46, 0.32], 44)
  const tampa = superficie((x, y, z) => max(rb(x, y, z, 0.62, 0.44, 0.42, 0.28), -(y + 0.13 + 0.12 * z)), [-0.72, -0.5, -0.5], [0.72, 0.52, 0.52], 70)
  const g = grupo(malha(corpo, verm), malha(tampa, cinza, [0, 0.55, 0.0]), malha(bolso, verm, [0, -0.44, 0.33]), malha(lado, cinza, [-0.68, -0.46, 0]), malha(lado, cinza, [0.68, -0.46, 0]))
  const ziper = aco({ rel: '.012 * smoothstep(-.3, .3, sin(u.x * 330.))', roughness: 0.3 }); g.add(malha(tubo([[-0.42, -0.3, 0.505], [-0.36, -0.2, 0.52], [0, -0.185, 0.527], [0.36, -0.2, 0.52], [0.42, -0.3, 0.505]], 0.016, 120, 10), ziper), caixa(0.035, 0.13, 0.02, 0.008, aco(), [0.36, -0.27, 0.55], [0, 0, 0.1]))
  for (const s of [-1, 1]) { g.add(caixa(0.095, 0.62, 0.025, 0.01, preto, [s * 0.3, 0.18, 0.425], [-0.04, 0, 0]), caixa(0.15, 0.1, 0.05, 0.02, aco({ color: '#8b929c' }), [s * 0.3, 0.12, 0.445]), malha(tubo([[s * 0.24, 0.84, -0.3], [s * 0.36, 0.78, -0.52], [s * 0.42, 0.3, -0.62], [s * 0.42, -0.25, -0.56], [s * 0.44, -0.72, -0.34]], 0.062, 90, 16), cinza, undefined, undefined)) }
  g.add(malha(tubo([[-0.17, 0.96, -0.12], [-0.13, 1.12, -0.12], [0.13, 1.12, -0.12], [0.17, 0.96, -0.12]], 0.04, 60, 14), preto), bola(0.12, [0, -0.5, 0.53]), malha(tubo([[-0.6, -0.97, 0.05], [0.6, -0.97, 0.05]], 0.13, 40, 28), nylon('#3f7fb8')))
  for (const s of [-1, 1]) g.add(malha(new T.SphereGeometry(0.13, 28, 18), nylon('#3f7fb8'), [s * 0.6, -0.97, 0.05], undefined, [0.35, 1, 1]), anel(0.14, 0.02, preto, [s * 0.36, -0.97, 0.05], [0, PI / 2, 0]))
  return g
}

function financas() { // moedas
  const borda = () => ouro({ rel: '.02 * smoothstep(-.3, .5, sin(atan(p.z, p.x) * 110.)) * step(.955, length(p.xz)) + .0006 * fbm(p * 30.)' })
  const perfil = [[0.0001, -0.075], [0.8, -0.075], [0.82, -0.1], [0.95, -0.1], [1, -0.07], [1, 0.07], [0.95, 0.1], [0.82, 0.1], [0.8, 0.075], [0.0001, 0.075]]
  const moeda = (esc, pos, rot, lis) => { const g = grupo(torno(perfil, borda(), undefined, undefined, 220)); if (!lis) for (const s of [1, -1]) { const c = simbolo(); c.rotation.set(-PI / 2, 0, 0); c.position.y = 0.075; const f = grupo(c); if (s < 0) f.rotation.z = PI; g.add(f) } g.scale.setScalar(esc); g.position.set(...pos); g.rotation.set(...rot); return g }
  // ₽: haste, barriga e os dois traços
  const simbolo = () => { const m = ouro({ color: '#fff0bd', roughness: 0.12 }), r = 0.05; return grupo(caixa(0.13, 1.0, 0.09, 0.03, m, [-0.17, 0, 0]), malha(tubo([[-0.17, 0.44, 0], [0.12, 0.44, 0], [0.3, 0.36, 0], [0.36, 0.2, 0], [0.3, 0.04, 0], [0.12, -0.04, 0], [-0.17, -0.04, 0]], 0.062, 90, 14), m), caixa(0.62, 0.11, 0.09, r, m, [-0.08, -0.04, 0]), caixa(0.62, 0.11, 0.09, r, m, [-0.08, -0.24, 0])) }
  const g = grupo(), r = sorteador(8); for (let i = 0; i < 6; i++) g.add(moeda(0.5, [0.52 + (r() - 0.5) * 0.05, -0.78 + i * 0.102, -0.3 + (r() - 0.5) * 0.05], [0, r() * 6, 0], i < 5)); for (let i = 0; i < 3; i++) g.add(moeda(0.5, [-0.62 + (r() - 0.5) * 0.06, -0.78 + i * 0.102, -0.34], [0, r() * 6, 0], i < 2))
  g.add(moeda(0.78, [-0.08, -0.06, 0.2], [PI / 2 - 0.16, 0, 0.0]), moeda(0.42, [0.72, -0.74, 0.5], [0.12, 0.6, 0.1])); return g
}

function rotom() { // Rotom Phone como na arte oficial: o rosto no verso do celular; do outro lado, a tela
  const casco = plastico('#ee4f2d', { roughness: 0.2, clearcoat: 1 }), W = 0.98, H = 1.92, Z = 0.105, branco = plastico('#fbfdff', { roughness: 0.16, emis: 'luz += vec3(.22);' })
  const luz = () => materia({ color: '#a8f4ff', roughness: 0.2, emis: 'luz += vec3(.30,.85,1.) * 1.1;' })
  const g = grupo(caixa(W, H, 0.21, 0.095, casco))
  // raio em cima e ponta embaixo
  g.add(extrudar(poligono([[-0.14, 0.93], [0.155, 0.93], [0.165, 1.24], [0.31, 1.22], [0.42, 1.7], [0.205, 1.42], [0.09, 1.485], [0.01, 1.47], [-0.065, 1.27]]), 0.13, 0.03, casco), extrudar(poligono([[-0.14, -0.93], [-0.03, -1.38], [0.11, -0.93]]), 0.13, 0.03, casco))
  // rosto
  g.add(malha(new T.TorusGeometry(0.4, 0.017, 16, 120), luz(), [0, -0.03, Z]))
  const iris = materia({ color: '#fff', roughness: 0.05, clearcoat: 1, cor: 'cor = mix(vec3(.08,.47,.50), vec3(.62,.86,.85), smoothstep(-.15, .45, p.z)); if (abs(p.z) < .018) cor *= .35;', emis: 'luz += cor * .3;' })
  for (const s of [-1, 1]) {
    const o = grupo(cil(1, 1, 1, branco, undefined, [PI / 2, 0, 0], 72), malha(new T.TorusGeometry(0.83, 0.16, 18, 72), branco, [0, 0, 0.5], undefined, [1, 1, 1.6]), cil(0.7, 0.7, 1, iris, [0, 0, 0.12], [PI / 2, 0, 0], 72))
    o.scale.set(0.118, 0.255, 0.05); const e = grupo(o); e.position.set(s * 0.29, 0.26, Z + 0.012); e.rotation.z = -s * 0.23; g.add(e)
  }
  const cima = (x) => 0.02 + 0.05 * (x / 0.13) ** 2, baixo = (x) => -0.075 + 0.125 * (x / 0.13) ** 2
  for (const [a, b] of [[-0.13, -0.05], [-0.04, 0.04], [0.05, 0.13]]) { const xs = [0, 0.25, 0.5, 0.75, 1].map((t) => a + (b - a) * t); g.add(extrudar(poligono([...xs.map((x) => [x, baixo(x) - 0.03]), ...xs.reverse().map((x) => [x, cima(x) - 0.03])]), 0.03, 0.006, branco, [0, 0, Z + 0.004])) }
  // câmeras
  const lente = (x, y, r, c) => g.add(cil(r, r, 0.03, casco, [x, y, Z + 0.005], [PI / 2, 0, 0], 48), malha(new T.TorusGeometry(r * 0.92, 0.009, 12, 60), plastico('#5a1a10'), [x, y, Z + 0.02]), cil(r * 0.66, r * 0.66, 0.02, plastico('#15181f'), [x, y, Z + 0.014], [PI / 2, 0, 0], 48), malha(new T.SphereGeometry(r * 0.55, 32, 16), plastico(c, { roughness: 0.03, clearcoat: 1 }), [x, y, Z + 0.02], undefined, [1, 1, 0.35]))
  lente(-0.335, 0.785, 0.088, '#4d78d8'); lente(-0.165, 0.785, 0.068, '#3b4454')
  // tela
  const tela = pintura(0.86 / 1.76, (x, w, h) => {
    const f = x.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#2fa8e0'); f.addColorStop(1, '#0d3f86'); x.fillStyle = f; x.fillRect(0, 0, w, h); x.fillStyle = '#ffffff'; x.textAlign = 'center'; x.font = "700 190px 'Segoe UI', sans-serif"; x.fillText('10:25', w / 2, 480)
    const cores = ['#d3141b', '#f2b90f', '#2f9a45', '#7a3cc0', '#1766d6', '#e86a1a', '#14b8a6', '#db2777']; cores.forEach((c, i) => { x.fillStyle = c; x.beginPath(); x.roundRect(90 + (i % 4) * 215, 1290 + (i >> 2) * 230, 175, 175, 46); x.fill() })
  })
  g.add(caixa(W - 0.06, H - 0.08, 0.03, 0.014, plastico('#08090c', { roughness: 0.05, clearcoat: 1 }), [0, 0, -Z + 0.008]), virada(grupo(face(0.86, 1.76, materia({ color: '#fff', roughness: 0.06, clearcoat: 1, map: tela, emis: 'luz += cor * .6;' }), [0, 0, Z + 0.0085]), bola(0.13, [0, -0.02, Z - 0.01]))))
  g.rotation.z = -0.2; return grupo(g)
}

function engrenagem(n, R, prof, m, furos) {
  const pts = [], d = (2 * PI) / n; for (let i = 0; i < n; i++) { const a = i * d; for (const [k, r] of [[-0.29, R * 0.8], [-0.19, R], [0.19, R], [0.29, R * 0.8]]) pts.push([r * cos(a + k * d), r * sin(a + k * d)]); for (const k of [0.4, 0.5, 0.6]) pts.push([R * 0.795 * cos(a + k * d), R * 0.795 * sin(a + k * d)]) }
  const f = poligono(pts), furo = (x, y, r) => { const h = new T.Path(); h.absarc(x, y, r, 0, 2 * PI, true); f.holes.push(h) }; furo(0, 0, R * 0.2); for (let i = 0; i < furos; i++) { const a = (i * 2 * PI) / furos + 0.3; furo(R * 0.49 * cos(a), R * 0.49 * sin(a), R * 0.125) }
  return extrudar(f, prof, 0.03, m)
}
function configuracoes() { // engrenagens de aço
  const usinado = (c, o) => materia({ color: c, metalness: 1, roughness: 0.27, envMapIntensity: 1.1, rel: '.0003 * sin(length(p.xy) * 260.) + .0008 * fbm(p * 40.)', ...o })
  const a = grupo(engrenagem(12, 0.86, 0.3, usinado('#c9cfd8'), 6), anel(0.62, 0.028, usinado('#dfe3e9'), [0, 0, 0.15]), anel(0.62, 0.028, usinado('#dfe3e9'), [0, 0, -0.15]), cil(0.24, 0.24, 0.42, aco({ color: '#8f97a3' }), undefined, [PI / 2, 0, 0]), cil(0.1, 0.1, 0.46, ouro(), undefined, [PI / 2, 0, 0], 6)); a.position.set(-0.26, 0.24, 0)
  const b = grupo(engrenagem(9, 0.54, 0.26, usinado('#d3222a', { roughness: 0.22 }), 0), anel(0.31, 0.022, usinado('#f1555c'), [0, 0, 0.13]), anel(0.31, 0.022, usinado('#f1555c'), [0, 0, -0.13]), cil(0.15, 0.15, 0.36, aco({ color: '#8f97a3' }), undefined, [PI / 2, 0, 0]), cil(0.065, 0.065, 0.4, ouro(), undefined, [PI / 2, 0, 0], 6)); b.position.set(0.7, -0.56, 0); b.rotation.z = 0.12
  return grupo(a, b)
}

function comoJogar() { // manual
  const capa = materia({ color: '#1557c0', roughness: 0.42, clearcoat: 0.4, clearcoatRoughness: 0.3, rel: '.004 * fbm(p * 70.)' }), W = 1.3, H = 1.72, E = 0.36
  const folhas = materia({ color: '#f4efe2', roughness: 0.85, rel: '.004 * sin(p.z * 420.)', cor: 'cor *= .86 + .14 * sin(p.z * 420.);' }), branco = plastico('#ffffff', { roughness: 0.18 })
  const g = grupo(caixa(W, H, 0.06, 0.025, capa, [0, 0, E / 2]), caixa(W, H, 0.06, 0.025, capa, [0, 0, -E / 2]), caixa(0.07, H, E + 0.06, 0.03, capa, [-W / 2 + 0.02, 0, 0]), caixa(W - 0.1, H - 0.12, E - 0.05, 0.01, folhas, [-0.01, 0, 0]))
  // o "?" no meio da moldura da capa
  const ponta = () => new T.SphereGeometry(0.075, 24, 16), sinal = grupo(malha(tubo([[-0.25, 0.3, 0], [-0.2, 0.48, 0], [0, 0.57, 0], [0.21, 0.48, 0], [0.26, 0.28, 0], [0.14, 0.09, 0], [0.01, -0.04, 0], [0, -0.22, 0]], 0.075, 100, 22), branco), malha(ponta(), branco, [-0.25, 0.3, 0]), malha(ponta(), branco, [0, -0.22, 0]), bola(0.13, [0, -0.5, -0.02]))
  sinal.position.set(0.04, -0.005, E / 2 + 0.05); g.add(sinal)
  for (const [w, h, x, y] of [[W - 0.24, 0.02, 0.04, 0.76], [W - 0.24, 0.02, 0.04, -0.76], [0.02, 1.54, -0.5, 0], [0.02, 1.54, 0.58, 0]]) g.add(caixa(w, h, 0.012, 0.005, ouro(), [x, y, E / 2 + 0.032]))
  for (const y of [-0.6, 0.6]) g.add(caixa(0.012, 0.05, E - 0.02, 0.005, ouro(), [-W / 2 - 0.016, y, 0]))
  g.add(caixa(0.12, 0.42, 0.012, 0.004, materia({ color: '#d3141b', roughness: 0.5, rel: '.003 * sin(p.y * 300.)' }), [0.32, -0.96, 0.02])); return g
}

export { aco, anel, bola, caixa, cil, extrudar, ouro, pintura, plastico, poligono, torno }

/** [modelo, giro inicial, inclinação] */
export const MENU = { painel: [painel, -28, 16], elenco: [elenco, -22, 10], treinamento: [treinamento, -30, 14], calendario: [calendario, -24, 6], ranking: [ranking, -18, 6], ginasio: [ginasio, -22, 42], expedicoes: [expedicoes, -20, 14], loja: [loja, -26, 12], mochila: [mochila, -28, 8], financas: [financas, -20, 12], rotom: [rotom, -24, 6], configuracoes: [configuracoes, -26, 10], comoJogar: [comoJogar, 24, 10] }
