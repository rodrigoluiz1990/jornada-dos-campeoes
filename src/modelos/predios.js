// O Centro Pokémon e o Poké Mart no Realista, nas formas oficiais e modelados por inteiro (giram 360 graus).
import { T, materia, malha, grupo, sorteador } from './base.js'
import { aco, caixa, cil, extrudar, pintura, plastico } from './menu.js'
const { sin, cos, PI, floor } = Math
const H = PI / 2
const pos = (g, p, r) => { g.position.set(...p); if (r) g.rotation.set(...r); return g }
const plano = (w, h, m, p, r) => malha(new T.PlaneGeometry(w, h), m, p, r)
const escuro = () => plastico('#2a2f38', { roughness: 0.4 }), branco = (o) => plastico('#f5f7f9', { roughness: 0.3, ...o })
const parede = (c) => materia({ color: c, roughness: 0.6, rel: '.0025 * fbm(p * 36.)', cor: 'cor *= .9 + .14 * fbm(p * 5.);' })
const calcada = () => materia({ color: '#b4bac2', roughness: 0.85, rel: '-.006 * smoothstep(.94, 1., max(abs(sin(p.x * 11.)), abs(sin(p.z * 11.)))) + .003 * fbm(p * 40.)', cor: 'cor *= .82 + .3 * fbm(p * 9.);' })
const vidraca = () => materia({ color: '#58b4e6', roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, cor: 'cor = mix(vec3(.05,.26,.44), vec3(.36,.74,.92), smoothstep(-.35, .35, p.y + .35 * p.x + .3 * sin((p.x + p.y) * 7.) * .3));', emis: 'luz += cor * .28;' })

/** O emblema da Poké Bola: duas metades de anel e o botão. */
function emblema(r, prof, m) {
  const g = grupo(cil(r * 0.27, r * 0.27, prof, m, undefined, [H, 0, 0], 48))
  for (const s of [0, PI]) { const f = new T.Shape(), a = 0.13; f.absarc(0, 0, r, a, PI - a, false); f.lineTo(-r * 0.42, r * a); f.absarc(0, 0, r * 0.43, PI - 0.32, 0.32, true); const h = extrudar(f, prof, prof * 0.25, m); h.rotation.z = s; g.add(h) }
  return g
}
/** O interior aceso visto pelo vidro, com prateleiras de mercadorias ou o balcão. */
const interior = (prop, prateleiras) => materia({ color: '#fff', roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, map: pintura(prop, (x, w, h) => {
  const f = x.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#fff6df'); f.addColorStop(1, '#d9b984'); x.fillStyle = f; x.fillRect(0, 0, w, h); const r = sorteador(9), cores = ['#d3141b', '#1766d6', '#f2b90f', '#7a3cc0', '#2f9a45', '#f4f6f8', '#e86a1a']
  for (let j = 0; j < prateleiras; j++) { const y = h * (0.26 + (j * 0.56) / prateleiras + 0.08), k = h * 0.13; x.fillStyle = '#8d96a3'; x.fillRect(40, y, w - 80, h * 0.018); for (let a = 60; a < w - 110;) { const l = 38 + r() * 38, t = k * (0.6 + r() * 0.45); x.fillStyle = cores[floor(r() * 7)]; if (r() < 0.4) { x.beginPath(); x.arc(a + 34, y - 34, 34, 0, 7); x.fill(); x.fillStyle = '#f4f6f8'; x.beginPath(); x.arc(a + 34, y - 34, 34, 0, PI); x.fill(); a += 84 } else { x.fillRect(a, y - t, l, t); x.fillStyle = '#ffffff77'; x.fillRect(a + 5, y - t * 0.7, l - 10, t * 0.25); a += l + 14 } } }
  x.fillStyle = '#ffffff30'; x.beginPath(); x.moveTo(w * 0.1, 0); x.lineTo(w * 0.36, 0); x.lineTo(w * 0.16, h); x.lineTo(-w * 0.1, h); x.fill()
}), emis: 'luz += cor * .5;' })
const placa = (texto, cor, prop) => materia({ color: '#fff', roughness: 0.3, clearcoat: 0.6, map: pintura(prop, (x, w, h) => { x.fillStyle = '#fff'; x.fillRect(0, 0, w, h); x.strokeStyle = cor; x.lineWidth = 50; x.strokeRect(25, 25, w - 50, h - 50); x.fillStyle = cor; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `900 ${h * 0.62}px 'Segoe UI', sans-serif`; x.fillText(texto, w / 2, h * 0.53) }), emis: 'luz += cor * .15;' })

function centro() {
  const verm = plastico('#cf1f27', { roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.06 }), pd = parede('#eef2f5'), esc = escuro(), br = branco(), vd = vidraca(), g = grupo()
  g.add(caixa(2.75, 0.09, 2.05, 0.04, calcada(), [0, 0, 0.08]), caixa(2.2, 0.95, 1.4, 0.05, pd, [0, 0.5, 0]), caixa(2.24, 0.12, 1.44, 0.03, plastico('#7f8a98', { roughness: 0.5 }), [0, 0.1, 0]))
  // janelas em volta, com os montantes escuros
  for (const s of [-1, 1]) {
    g.add(caixa(0.5, 0.38, 0.04, 0.02, esc, [s * 0.76, 0.42, 0.7]), caixa(0.44, 0.32, 0.04, 0.015, vd, [s * 0.76, 0.42, 0.712]), caixa(0.025, 0.32, 0.02, 0.005, esc, [s * 0.76, 0.42, 0.734]))
    for (const z of [-0.36, 0.3]) g.add(caixa(0.04, 0.5, 0.5, 0.02, esc, [s * 1.1, 0.52, z]), caixa(0.04, 0.44, 0.44, 0.015, vd, [s * 1.112, 0.52, z])); for (const z of [-0.69, 0.69]) g.add(caixa(0.07, 0.9, 0.07, 0.02, esc, [s * 1.09, 0.5, z]))
    g.add(caixa(0.7, 0.4, 0.04, 0.02, esc, [s * 0.55, 0.55, -0.7]), caixa(0.64, 0.34, 0.04, 0.015, vd, [s * 0.55, 0.55, -0.712]))
  }
  // telhado em duas camadas, com a faixa de vidro no meio
  g.add(caixa(2.56, 0.07, 1.78, 0.03, br, [0, 0.98, 0]), caixa(2.62, 0.3, 1.84, 0.14, verm, [0, 1.13, 0]), caixa(2.24, 0.24, 1.48, 0.03, vd, [0, 1.35, 0]), caixa(2.4, 0.06, 1.64, 0.028, br, [0, 1.45, 0]), caixa(2.46, 0.36, 1.7, 0.17, verm, [0, 1.62, 0]))
  for (let i = -4; i <= 4; i++) if (i) for (const s of [-1, 1]) g.add(caixa(0.045, 0.2, 0.03, 0.01, esc, [i * 0.27, 1.355, s * 0.745])); for (const z of [-0.5, 0, 0.5]) for (const s of [-1, 1]) g.add(caixa(0.03, 0.2, 0.045, 0.01, esc, [s * 1.125, 1.355, z]))
  // abóbada com o emblema na frente e atrás
  const arco = (r, b) => { const f = new T.Shape(); f.moveTo(-r, b); f.lineTo(-r, 0); f.absarc(0, 0, r, PI, 0, true); f.lineTo(r, b); return f }
  g.add(extrudar(arco(0.58, -0.22), 1.84, 0.04, verm, [0, 1.62, 0]), extrudar(arco(0.53, -0.2), 1.93, 0.04, verm, [0, 1.62, 0])); for (const z of [-0.9, -0.4, 0.4, 0.9]) g.add(extrudar(arco(0.605, -0.2), 0.07, 0.02, br, [0, 1.62, z]))
  g.add(pos(emblema(0.31, 0.05, br), [0, 1.76, 0.985]), pos(emblema(0.31, 0.05, br), [0, 1.76, -0.985], [0, PI, 0]))
  // entrada redonda de vidro
  const c = (r, h, m, y) => cil(r, r, h, m, [0, y, 0.74], undefined, 96), porta = materia({ color: '#fff', roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.02, cor: 'cor = mix(vec3(.02,.20,.46), vec3(.22,.66,.92), smoothstep(-.45, .45, p.y + .12 * sin(atan(p.x, p.z) * 3.))); cor *= .86 + .3 * smoothstep(.2, .5, abs(sin(atan(p.x, p.z) * 2.5 + .8)));', emis: 'luz += cor * .34 + vec3(1.,.85,.55) * .10 * smoothstep(.1, -.4, p.y);' })
  g.add(c(0.66, 0.05, br, 0.06), c(0.6, 0.05, branco({ color: '#dfe5ec' }), 0.1), c(0.44, 0.78, porta, 0.5), c(0.465, 0.05, esc, 0.14), c(0.5, 0.09, br, 0.92)); for (const a of [-1.25, -0.62, 0.62, 1.25]) g.add(pos(caixa(0.04, 0.78, 0.05, 0.012, esc), [0.44 * sin(a), 0.5, 0.74 + 0.44 * cos(a)], [0, a, 0]))
  g.add(caixa(0.018, 0.74, 0.02, 0.004, aco(), [0, 0.5, 1.18]), malha(new T.SphereGeometry(0.475, 72, 36, 0, 2 * PI, 0, H), verm, [0, 0.95, 0.74], undefined, [1, 0.72, 1])); const faixa = malha(new T.TorusGeometry(0.478, 0.026, 14, 72, PI), br, [0, 0.95, 0.74]); faixa.scale.set(1, 0.73, 1); faixa.rotation.y = H; g.add(faixa)
  g.add(pos(emblema(0.17, 0.03, branco({ emis: 'luz += vec3(.35);' })), [0, 0.56, 1.187]))
  g.add(caixa(0.42, 0.2, 0.05, 0.02, plastico('#cf1f27'), [0.76, 0.735, 0.72]), plano(0.39, 0.17, placa('P.C.', '#cf1f27', 0.39 / 0.17), [0.76, 0.735, 0.7465])); return g
}

/** Tronco de planta retangular com os cantos cortados (octógono): de (w1, d1) em y0 a (w2, d2) em y1. */
function tronco(w1, d1, c1, y0, w2, d2, c2, y1, m) {
  const pl = (w, d, c, y) => [[w - c, d], [w, d - c], [w, c - d], [w - c, -d], [c - w, -d], [-w, c - d], [-w, d - c], [c - w, d]].map(([x, z]) => [x, y, z]), A = pl(w1 / 2, d1 / 2, c1, y0), B = pl(w2 / 2, d2 / 2, c2, y1), V = []
  for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; V.push(...A[i], ...A[j], ...B[j], ...A[i], ...B[j], ...B[i], 0, y1, 0, ...B[i], ...B[j], 0, y0, 0, ...A[j], ...A[i]) }
  // o sentido das faces segue o contorno, que anda da frente para a direita e para trás
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(V, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((V.length / 3) * 2), 2)); g.computeVertexNormals(); g.quinas = [A, B]
  return malha(g, m)
}
function mart() {
  const azul = plastico('#1440b8', { roughness: 0.55, clearcoat: 0.25, clearcoatRoughness: 0.4 }), claro = plastico('#58a4f2', { roughness: 0.2, clearcoat: 1 }), esc = escuro(), br = branco({ emis: 'luz += vec3(.30);' }), g = grupo()
  g.add(caixa(2.75, 0.09, 2.15, 0.04, calcada(), [0, 0, 0.05]), tronco(2.36, 1.8, 0.42, 0.04, 2.36, 1.8, 0.42, 1.1, parede('#e9e2d4')), tronco(2.4, 1.84, 0.43, 0.04, 2.4, 1.84, 0.43, 0.2, plastico('#5d6470', { roughness: 0.5 })))
  const q = tronco(2.38, 1.82, 0.425, 0, 2.38, 1.82, 0.425, 1, esc).geometry.quinas[0]; for (const [x, , z] of q) g.add(cil(0.05, 0.05, 1.06, esc, [x, 0.58, z], undefined, 20)); g.add(tronco(2.41, 1.85, 0.435, 0.86, 2.41, 1.85, 0.435, 0.92, esc))
  // telhado azul inclinado, com a borda clara e as placas em cima
  g.add(tronco(2.56, 2.0, 0.47, 1.08, 2.62, 2.06, 0.48, 1.2, esc), tronco(2.62, 2.06, 0.48, 1.2, 1.96, 1.4, 0.36, 1.72, azul), tronco(1.98, 1.42, 0.365, 1.7, 1.94, 1.38, 0.355, 1.79, claro), tronco(1.76, 1.2, 0.33, 1.78, 1.74, 1.18, 0.325, 1.8, materia({ color: '#c3cad4', metalness: 0.5, roughness: 0.35, rel: '-.012 * smoothstep(.93, 1., max(abs(cos(p.x * 14.)), abs(cos(p.z * 14.))))' })), caixa(0.42, 0.16, 0.32, 0.03, plastico('#dfe4ea', { roughness: 0.5, rel: '.008 * sin(p.x * 90.)' }), [0.42, 1.87, -0.2]))
  const luz = (c, k) => plastico(c, { emis: `luz += cor * ${k};` }), incl = Math.atan(0.33 / 0.52)
  for (const s of [0, PI]) { const f = grupo(pos(emblema(0.27, 0.06, br), [0, 0, 0.03])); for (const l of [-1, 1]) f.add(caixa(0.56, 0.2, 0.05, 0.024, br, [l * 0.62, 0, 0.012]), caixa(0.48, 0.12, 0.06, 0.028, luz('#ffb81f', '.75'), [l * 0.62, 0, 0.022])); g.add(pos(grupo(pos(f, [0, 1.46, 0.865], [-incl, 0, 0])), [0, 0, 0], [0, s, 0])) }
  for (const s of [-1, 1]) g.add(pos(grupo(pos(grupo(caixa(0.7, 0.16, 0.05, 0.024, br, [0, 0, 0.012]), caixa(0.62, 0.09, 0.06, 0.028, luz('#ffb81f', '.75'), [0, 0, 0.022])), [0, 1.46, 1.145], [-incl, 0, 0])), [0, 0, 0], [0, s * H, 0]))
  // porta de vidro e vitrines com a loja acesa
  g.add(caixa(0.86, 0.82, 0.05, 0.015, esc, [-0.2, 0.47, 0.9]), plano(0.78, 0.76, interior(0.78 / 0.76, 3), [-0.2, 0.47, 0.927]), caixa(0.025, 0.76, 0.02, 0.005, aco(), [-0.2, 0.47, 0.935])); for (const s of [-1, 1]) g.add(cil(0.011, 0.011, 0.22, aco(), [-0.2 + s * 0.05, 0.46, 0.96], undefined, 14))
  g.add(caixa(0.5, 0.2, 0.05, 0.02, plastico('#1f56cf'), [0.5, 0.68, 0.905]), plano(0.47, 0.17, placa('MART', '#1f56cf', 0.47 / 0.17), [0.5, 0.68, 0.9315]), caixa(0.44, 0.34, 0.16, 0.03, plastico('#d3141b', { roughness: 0.25 }), [0.5, 0.26, 0.98]), plano(0.36, 0.2, interior(0.36 / 0.2, 2), [0.5, 0.29, 1.0615]))
  for (const s of [-1, 1]) g.add(caixa(0.05, 0.46, 0.74, 0.015, esc, [s * 1.18, 0.55, 0]), plano(0.68, 0.4, interior(0.68 / 0.4, 2), [s * 1.2065, 0.55, 0], [0, s * H, 0])); g.add(caixa(0.4, 0.7, 0.05, 0.015, plastico('#8b95a3', { metalness: 0.6 }), [0.35, 0.42, -0.9]), caixa(0.6, 0.3, 0.05, 0.015, esc, [-0.35, 0.62, -0.9]), caixa(0.54, 0.24, 0.05, 0.012, vidraca(), [-0.35, 0.62, -0.91]))
  return g
}

/** [modelo, giro inicial, inclinação] */
export const PREDIOS = { centro: [centro, -26, 17], mart: [mart, -26, 17] }
