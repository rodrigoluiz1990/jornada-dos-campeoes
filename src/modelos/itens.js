// Os itens da Loja no Realista: curas, Pokébolas, itens de batalha, bagas e TMs, modelados por inteiro (giram 360 graus).
import { T, materia, vidro, v3, malha, grupo, smin, smax, elip, caps, superficie, tubo, folhaDe } from './base.js'
import { aco, anel, bola, caixa, cil, extrudar, ouro, plastico, poligono, torno } from './menu.js'
import { gema } from './pedras.js'
const { sin, cos, PI, max, min, abs, hypot, pow, atan2, exp, sqrt } = Math
const esf = (r, m, pos, esc, rot) => malha(new T.SphereGeometry(r, 56, 40), m, pos, rot, esc)
const cubo = (k, y0 = -k, y1 = k) => [[-k, y0, -k], [k, y1, k]]
const deitado = (g, z, y = 0) => { g.rotation.set(0, y, z); return grupo(g) }

// ---- Cura: o frasco com spray dos jogos
function spray(cor) {
  const plast = plastico(cor, { roughness: 0.14, clearcoat: 1 }), claro = plastico('#f4f4f7', { roughness: 0.24, clearcoat: 0.8 })
  const base = superficie((x, y, z) => smax(smin(elip(x, y, z, 0.03, -0.68, 0, 0.66, 0.42, 0.52), elip(x, y, z, 0.1, -0.2, 0, 0.32, 0.6, 0.28), 0.22), -y - 1.0, 0.06), [-0.8, -1.1, -0.64], [0.8, 0.5, 0.64], 84)
  const capa = superficie((x, y, z) => {
    let d = smin(elip(x, y, z, 0.02, 0.78, 0, 0.44, 0.27, 0.31), elip(x, y, z, 0.1, 0.5, 0, 0.36, 0.34, 0.3), 0.2)
    d = smin(d, caps(x, y, z * 0.95, [0.02, 0.42, 0], [-0.3, -0.34, 0], 0.27, 0.15), 0.14); d = smin(d, caps(x, y, z * 0.95, [0.16, 0.4, 0], [0.4, -0.22, 0], 0.25, 0.13), 0.12)
    return smax(d, -caps(x, y, z, [0.1, 0.02, -1], [0.1, 0.02, 1], 0.12), 0.06)
  }, [-0.72, -0.62, -0.5], [0.76, 1.16, 0.5], 96)
  const g = grupo(malha(base, plast), malha(capa, claro), cil(0.13, 0.155, 0.2, plast, [-0.46, 0.82, 0], [0, 0, PI / 2 + 0.12]), cil(0.055, 0.055, 0.02, plastico('#17121d'), [-0.562, 0.832, 0], [0, 0, PI / 2 + 0.12]))
  for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; g.add(caixa(0.13, 0.03, 0.03, 0.01, plast, [-0.46 - 0.018 * cos(a), 0.82 + 0.148 * cos(a), 0.148 * sin(a)], [a, 0, 0.12])) }
  return g
}

// ---- Reviver: cristal amarelo lapidado
const cristalAmarelo = () => materia({ color: '#f3d64a', roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, flatShading: true,
  cor: 'cor = mix(vec3(.50,.24,.0), vec3(.98,.68,.05), smoothstep(-.2, .9, dot(normalize(p), vec3(-.4,.7,.5)) + fbm(p * 2.5) - .4));', emis: vidro(0.42, 1.5) + 'float a = pow(1. - abs(2. * fbm(p * 2.6 + 3.) - 1.), 14.); luz += vec3(1.,.85,.40) * a * .4 + vec3(1.,.75,.2) * pow(1. - nv, 3.) * .35;' })
const quinas = (g, pares) => { const m = plastico('#fff6c8', { roughness: 0.1, emis: 'luz += vec3(.5,.42,.16);' }); for (const [a, b] of pares) g.add(malha(tubo([a, a.map((v, i) => (v + b[i]) / 2), b], 0.011, 8, 8), m)); return g }
function reviver() {
  const P = [[0, 1.15, 0], [0, -1.15, 0], [0.62, 0, 0], [-0.62, 0, 0], [0, 0, 0.5], [0, 0, -0.5]], g = gema({ pts: P.map((p) => v3(...p)) }, { tinta: '1.,.74,.05' })
  return deitado(g, -0.42)
}
function reviverMax() {
  const pts = Array.from({ length: 10 }, (_, i) => { const a = PI / 2 + (i * PI) / 5, r = i % 2 ? 0.44 : 1.08; return [r * cos(a), r * sin(a), 0] }), V = [], linhas = []
  for (const s of [1, -1]) for (let i = 0; i < 10; i++) { const a = pts[i], b = pts[(i + 1) % 10], c = [0, 0, s * 0.42]; V.push(...c, ...(s > 0 ? [...a, ...b] : [...b, ...a])); linhas.push([c, a]) }
  for (let i = 0; i < 10; i++) linhas.push([pts[i], pts[(i + 1) % 10]])
  const geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(V, 3)); geo.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((V.length / 3) * 2), 2)); geo.computeVertexNormals()
  return deitado(quinas(grupo(malha(geo, cristalAmarelo())), linhas), -0.16)
}

// ---- Pokébolas
const CINTA = 'abs(p.y) < .072 ? vec3(.018) : p.y < 0. ? vec3(.86,.87,.88) :'
const great = () => bola(1, undefined, undefined, `cor = ${CINTA} (abs(abs(p.x) - .60) < .15 && p.y > .22) ? vec3(.74,.022,.022) : vec3(.02,.16,.62);`)
const ultra = () => bola(1, undefined, undefined, `cor = ${CINTA} (abs(abs(p.x) - .52) < .13 || (abs(p.x) < .52 && abs(p.z - .12) < .14)) ? vec3(.95,.62,.02) : vec3(.022,.023,.028);`)
function master() {
  const g = grupo(bola(1, undefined, undefined, `vec3 q = vec3(abs(p.x), p.y, p.z); cor = ${CINTA} distance(q, vec3(.70,.60,.38)) < .36 ? vec3(.86,.10,.42) : vec3(.20,.035,.46);`))
  const m = extrudar(poligono([[-0.23, -0.17], [-0.23, 0.17], [-0.14, 0.17], [0, 0.0], [0.14, 0.17], [0.23, 0.17], [0.23, -0.17], [0.14, -0.17], [0.14, 0.035], [0, -0.13], [-0.14, 0.035], [-0.14, -0.17]]), 0.09, 0.014, plastico('#ffffff', { roughness: 0.16 }), [0, 0, 0.985])
  const p = grupo(m); p.rotation.x = -0.66; g.add(p); return g
}

// ---- Itens de batalha
function expShare() { // visor redondo com antenas
  const cinza = plastico('#7d8b87', { roughness: 0.34 }), amar = plastico('#f2c419', { roughness: 0.12, clearcoat: 1 }), g = grupo()
  g.add(esf(0.7, materia({ color: '#30363c', roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, emis: vidro(0.7) + 'luz += vec3(.10,.55,.62) * pow(1. - abs(2. * fbm(p * 3. + vec3(0., t * .2, 0.)) - 1.), 12.);' })), anel(0.72, 0.085, cinza, [0, -0.05, 0], [PI / 2, 0, 0]), malha(new T.TorusGeometry(0.72, 0.055, 18, 80, PI), cinza, [0, -0.04, 0]), malha(new T.TorusGeometry(0.72, 0.055, 18, 80, PI), cinza, [0, -0.04, 0], [0, PI / 2, 0]))
  g.add(torno([[0.0001, -0.72], [0.4, -0.7], [0.62, -0.5], [0.76, -0.12], [0.74, -0.06], [0.0001, -0.06]], cinza))
  const haste = (a, b, r = 0.13) => { g.add(malha(tubo([a, a.map((v, i) => (v + b[i]) / 2), b], 0.035, 12, 14), aco()), esf(r, amar, b)) }
  haste([0, 0.68, 0], [0, 1.02, 0]); haste([0.5, 0.48, 0], [0.86, 0.84, 0]); haste([-0.5, 0.48, 0], [-0.86, 0.84, 0]); g.add(esf(0.1, amar, [0, -0.05, 0.79]), esf(0.1, amar, [0, -0.42, 0.62]), esf(0.1, amar, [0, -0.05, -0.79]))
  for (const s of [-1, 1]) g.add(cil(0.3, 0.3, 0.16, cinza, [s * 0.88, -0.32, 0], [0, 0, PI / 2]), cil(0.2, 0.2, 0.19, aco({ color: '#dfe7f2' }), [s * 0.88, -0.32, 0], [0, 0, PI / 2]), cil(0.1, 0.1, 0.22, plastico('#4d8fd8'), [s * 0.88, -0.32, 0], [0, 0, PI / 2]))
  return g
}
function restos() { // miolo de maçã
  const forma = (x, y, z) => { const a = atan2(z, x), r = hypot(x, z); let d = elip(x, y, z, 0, 0, 0, 0.74, 0.8, 0.74) + 0.2 * exp(-((r / 0.24) ** 2)); d += 0.03 * cos(a * 5) * (y < 0 ? 1 : 0.4)
    for (const [t, h, R] of [[0.2, 0.05, 0.47], [1.35, 0.0, 0.5], [2.5, 0.08, 0.47], [3.65, -0.04, 0.5], [4.9, 0.04, 0.48]]) d = smax(d, -elip(x, y, z, 0.68 * cos(t), h, 0.68 * sin(t), R, R * 1.05, R), 0.035); return d }
  const m = materia({ color: '#fff', roughness: 0.32, clearcoat: 0.5, clearcoatRoughness: 0.15, rel: '.012 * fbm(p * 16.) * step(length(p / vec3(.74,.8,.74)), .93)', cor: 'float e = length(p / vec3(.74,.8,.74)); vec3 pele = mix(vec3(.62,.018,.02), vec3(.86,.16,.05), smoothstep(.45, .75, fbm(vec3(p.x * 5., p.y * 1.4, p.z * 5.)))); vec3 polpa = mix(vec3(.96,.86,.58), vec3(.86,.66,.30), smoothstep(.45, .75, fbm(p * 5.)) * .6); cor = mix(polpa, pele, smoothstep(.915, .935, e + .02 * (fbm(p * 14.) - .5)) * smoothstep(.28, .34, abs(p.y)));', rug: 'r += .3 * step(length(p / vec3(.74,.8,.74)), .92);' })
  const g = grupo(malha(superficie(forma, ...cubo(0.92), 78), m), malha(tubo([[0, 0.5, 0], [0.03, 0.78, 0], [0.13, 1.02, 0.02]], (t) => 0.038 + 0.02 * t, 24, 14), materia({ color: '#5a3819', roughness: 0.8, rel: '.01 * fbm(p * 40.)' })))
  for (const t of [1.35, 2.5, 4.9, 0.2]) g.add(esf(0.07, plastico('#3a1c0c', { roughness: 0.2 }), [0.2 * cos(t), 0.0, 0.2 * sin(t)], [0.7, 1.4, 0.7])); return deitado(g, -0.18)
}
/** Fita de tecido com espessura: duas faces ao longo de f(s, t). */
const tecido = (cor, o) => materia({ color: '#fff', roughness: 0.62, sheen: 0.7, sheenRoughness: 0.4, side: T.DoubleSide, rel: '.0012 * sin(u.x * 520.) * sin(u.y * 150.)', cor, ...o })
function faixaEscolhida() {
  const m = tecido('float a = u.x * 9., f = fract(a), k = abs(u.y - .5) * 2.; float d = mod(floor(a), 3.); cor = vec3(.93,.92,.95); if (d < 1.) { if (length(vec2((f - .5) * 1.5, k * .75)) < .42) cor = vec3(.72,.05,.07); } else if (d < 2.) { if (fract(f * 2. + k * .45) < .38) cor = vec3(.72,.05,.07); } else if (fract(f * 2. + k * .45) < .38) cor = vec3(.20,.13,.42); if (k > .86) cor = vec3(.20,.13,.42);')
  const liso = tecido('float k = abs(u.y - .5) * 2.; cor = k > .8 ? vec3(.20,.13,.42) : vec3(.93,.92,.95);')
  const volta = (r) => folhaDe((s, t) => { const a = s * 2 * PI, R = r + 0.02 * sin(t * PI); return [R * cos(a), (t - 0.5) * 0.5 - 0.28 + 0.03 * sin(a * 2), -R * sin(a) * 0.9] }, 160, 14), g = grupo(malha(volta(0.92), m), malha(volta(0.87), liso))
  const laco = (s) => folhaDe((a, t) => { const k = (1 - cos(2 * PI * a)) / 2, y = t - 0.5; return [s * 0.62 * pow(k, 0.75), 0.42 * k + y * (0.2 + 0.3 * k), 0.2 * sin(2 * PI * a)] }, 70, 14), ponta = (s) => folhaDe((a, t) => [s * (0.05 + 0.5 * a) + (t - 0.5) * 0.12, 0.05 - 0.62 * a * a + (t - 0.5) * (0.2 + 0.16 * a), 0.06 + 0.16 * sin(a * 2.6)], 40, 12)
  const n = grupo(esf(0.13, liso, [0, 0.03, 0.04], [1, 1.15, 0.9])); for (const s of [-1, 1]) n.add(malha(laco(s), liso), malha(ponta(s), liso)); n.position.set(0.12, 0.12, 0.84); n.rotation.set(-0.15, 0.1, 0); g.add(n); return g
}
function oculos() {
  const aro = ouro({ color: '#ffd84a', roughness: 0.14 }), espinho = plastico('#e8611a', { roughness: 0.2, clearcoat: 1 }), g = grupo()
  for (const s of [-1, 1]) {
    const o = grupo(anel(0.42, 0.085, aro), esf(0.4, materia({ color: '#c80d1c', roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.01, emis: vidro(0.45) + 'luz += vec3(.9,.03,.04) * pow(clamp(dot(N, normalize(vec3(.5,-.7,.4))), 0., 1.), 3.) * .5;' }), [0, 0, 0], [1, 1, 0.22])); for (let i = 0; i < 6; i++) { const a = (i * PI) / 3 + PI / 6; o.add(malha(new T.ConeGeometry(0.1, 0.27, 24), espinho, [0.6 * cos(a), 0.6 * sin(a), 0], [0, 0, a - PI / 2])) }
    o.position.x = s * 0.62; o.rotation.y = s * 0.12; g.add(o, malha(tubo([[s * 1.04, 0.06, -0.05], [s * 1.12, 0.08, -0.25], [s * 1.1, 0.1, -0.9], [s * 1.06, 0.02, -1.2], [s * 1.04, -0.2, -1.36]], 0.045, 70, 16), aro))
  }
  g.add(malha(tubo([[-0.24, 0.1, 0.02], [0, 0.2, 0.06], [0.24, 0.1, 0.02]], 0.05, 30, 16), aro)); return g
}
function cachecol() {
  const la = 'float a = fract(L * 5. + abs(u.y - .5) * 1.3); cor = a < .5 ? vec3(.10,.36,.78) : vec3(.52,.80,.97); cor *= .82 + .3 * fbm(p * 9.);', rel = '.010 * abs(sin(u.x * R + abs(fract(u.y * 16.) - .5) * 4.)) + .008 * abs(sin(u.y * 50.))'
  const m = (L, R) => materia({ color: '#fff', roughness: 0.85, sheen: 1, sheenColor: '#cfe8ff', sheenRoughness: 0.5, side: T.DoubleSide, rel: rel.replace('R', R), cor: la.replace('L', L) })
  const gola = folhaDe((s, t) => { const a = s * 2 * PI, b = t * 2 * PI, r = 0.2 + 0.03 * sin(a * 3 + b); return [(0.62 + r * cos(b)) * cos(a), 0.5 + 0.3 * sin(b) * 1.0 + 0.09 * sin(a * 2), (0.52 + r * cos(b)) * sin(a)] }, 130, 36)
  const ponta = (s, L, z) => folhaDe((a, t) => { const b = t * 2 * PI, w = 0.24 + 0.1 * a; return [s * (0.1 + 0.3 * a) + w * cos(b), 0.4 - L * a + 0.05 * s * cos(b), z + 0.075 * sin(b) + 0.09 * sin(a * 3.4) + 0.03 * sin(cos(b) * 6) * a] }, 70, 40)
  const g = grupo(malha(gola, m('u.x * 2.', '380.')), malha(ponta(-1, 1.35, 0.68), m('u.x', '210.')), malha(ponta(1, 1.1, 0.8), m('u.x', '180.')), malha(superficie((x, y, z) => elip(x, y, z, 0, 0, 0, 0.27, 0.25, 0.2) + 0.012 * sin(x * 40), ...cubo(0.34), 44), materia({ color: '#2f78cf', roughness: 0.85, sheen: 1, sheenColor: '#cfe8ff', rel: '.012 * abs(sin(p.y * 60. + sin(p.x * 60.)))' }), [0, 0.42, 0.76]))
  const fio = materia({ color: '#7cc2f2', roughness: 0.9 }); for (const [s, L, z] of [[-1, 1.35, 0.76], [1, 1.1, 0.88]]) for (let i = 0; i < 9; i++) { const x = s * 0.4 + (i / 8 - 0.5) * 0.62; g.add(malha(tubo([[x, 0.42 - L, z - 0.05], [x + 0.01, 0.34 - L, z - 0.04], [x + 0.02 * sin(i * 3), 0.24 - L, z - 0.05]], 0.022, 8, 8), fio)) }
  return g
}
const orbe = () => esf(1, materia({ color: '#200414', roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.01, emis: `vec3 L0 = normalize(vec3(-.45,.62,.64)), O = normalize(normalMatrix * p), D = refract(-V, N, 1. / 1.45); float b = -dot(O, D); vec3 q = O + D * b; float d = length(q), nl = dot(N, L0);
  float nu = fbm(p * 2.2 + vec3(0., t * .1, 0.)); vec3 c = mix(vec3(.30,.01,.16), vec3(.92,.08,.46), smoothstep(-.4, .9, nl)) * (.55 + .8 * nu); c += vec3(1.,.35,.70) * pow(clamp(dot(N, normalize(vec3(.5,-.7,.25))), 0., 1.), 2.) * 1.1;
  float r = length(O.xy); c = mix(c, vec3(.13,.0,.10) + vec3(.55,.02,.36) * smoothstep(.1, .42, r) * (.4 + nu), smoothstep(.47, .43, r)); float a = exp(-pow((r - .47) / .035, 2.)); c = mix(c, vec3(1.,.50,.05) * 1.5, a); c += vec3(1.,.30,.10) * exp(-abs(r - .47) * 13.) * .5; luz += c;` }))
function faixaFoco() { // fita de cetim em S
  const m = (o) => tecido('float b = abs(u.y - .5) * 2.; cor = (u.x < .17 || u.x > .83) ? vec3(.98,.70,.05) : vec3(.74,.03,.05); if (abs(u.x - .17) < .012 || abs(u.x - .83) < .012) cor = vec3(.95); cor *= .86 + .2 * fbm(p * 4.); if (b > .93) cor *= .7;', { roughness: 0.3, sheen: 1, sheenColor: '#ffb0a0', ...o })
  const c = new T.CatmullRomCurve3([[-0.95, 0.95, 0.1], [-0.5, 0.62, 0.25], [0.3, 0.92, 0.05], [0.72, 0.62, -0.25], [0.1, 0.1, -0.05], [-0.55, -0.35, 0.25], [-0.3, -0.85, 0.05], [0.45, -0.82, -0.2], [0.98, -0.4, 0.1]].map((p) => v3(...p)))
  const f = (z) => folhaDe((s, t) => { const p = c.getPointAt(s), g = c.getTangentAt(s), y = t - 0.5, n = v3(0.25, 0.3 + 0.3 * abs(g.x), 0.95).cross(g).normalize(), w = 0.44; return [p.x + n.x * y * w, p.y + n.y * y * w, p.z + n.z * y * w + z] }, 200, 12); return grupo(malha(f(0), m()), malha(f(-0.018), m()))
}
function colete() { // colete tático
  const pano = materia({ color: '#b3242c', roughness: 0.72, rel: '.0016 * sin(p.x * 210.) * sin(p.y * 210.) + .02 * fbm(p * 5.)', cor: 'cor *= .74 + .5 * fbm(p * 4.);' }), fita = materia({ color: '#6d1218', roughness: 0.7, rel: '.002 * sin(p.x * 260.)' }), g = grupo()
  const corpo = superficie((x, y, z) => { const X = abs(x), k = 1 + 0.08 * y; let d = hypot(max(X - 0.52 * k, 0), max(abs(z) - 0.16, 0)) - 0.2; d = smax(d, abs(y) - 0.98, 0.08); d = smax(d, -(hypot(x, (y - 1.0) * 0.6) - 0.29), 0.05); d = smax(d, -(hypot((X - 0.98) * 1.15, (y - 0.42) * 0.72) - 0.36), 0.05); d = smax(d, -elip(x, y, z, 0, 0, 0, 0.56, 3, 0.24), 0.04); return d }, [-0.95, -1.1, -0.48], [0.95, 1.1, 0.48], 110)
  g.add(malha(corpo, pano), caixa(0.045, 1.35, 0.03, 0.01, aco({ rel: '.006 * step(0., sin(p.y * 160.))' }), [0, -0.27, 0.365])); const bolso = (x, y, w, h, z = 0.4) => g.add(caixa(w, h, 0.15, 0.045, pano, [x, y, z]), caixa(w + 0.03, h * 0.36, 0.18, 0.04, fita, [x, y + h * 0.36, z]), esf(0.024, aco(), [x, y + h * 0.26, z + 0.095]))
  for (const s of [-1, 1]) { bolso(s * 0.34, 0.18, 0.36, 0.36); for (const x of [0.17, 0.42, 0.67]) bolso(s * x, -0.62, 0.21, 0.42, x > 0.6 ? 0.34 : 0.41); g.add(caixa(0.6, 0.06, 0.05, 0.02, fita, [s * 0.36, -0.2, 0.37]), caixa(0.6, 0.06, 0.05, 0.02, fita, [s * 0.36, -0.9, 0.34]), caixa(0.16, 0.34, 0.05, 0.02, fita, [s * 0.47, 0.72, 0.36])) }
  for (const y of [-0.5, -0.1, 0.3]) g.add(caixa(1.05, 0.06, 0.05, 0.02, fita, [0, y, -0.36])); return g
}

// ---- Bagas
/** Casca de fruta: cor com manchas suaves, poros e brilho de cera. */
const casca = (cor, o = {}) => materia({ color: cor, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.14, rel: '-.005 * smoothstep(.16, .05, cel(p * 13.).x)', cor: 'cor *= .72 + .55 * fbm(p * 3.);', ...o })
const lenho = () => materia({ color: '#6d4a24', roughness: 0.8, rel: '.012 * fbm(p * 34.)' }), verde = (c = '#5fa62e') => casca(c, { roughness: 0.45, clearcoat: 0.3, rel: '.006 * sin(u.y * 38.) + .004 * fbm(p * 30.)' })
const talo = (pts, r, m = verde()) => malha(tubo(pts, r, 40, 16), m), sup = (f, k, n = 66) => superficie(f, ...cubo(k), n)
const gomos = (n, prof) => (a) => prof * pow(abs(cos((a * n) / 2)), 0.6)
/** Folha com nervuras: nasce em `pos` e aponta para +x antes de girar. */
function folha(pos, rot, L = 0.6, w = 0.2, cor = '#4aa234', arco = 0.16) {
  const m = materia({ color: cor, roughness: 0.42, clearcoat: 0.3, side: T.DoubleSide, rel: '.010 * smoothstep(.75, 1., abs(sin((u.x * 7. - abs(u.y - .5) * 4.) * 3.1416))) - .016 * smoothstep(.06, .0, abs(u.y - .5))', cor: 'cor *= .75 + .5 * fbm(p * 7.); cor = mix(cor, cor * 1.5 + .05, smoothstep(.05, .0, abs(u.y - .5)) * .7);' })
  return malha(folhaDe((s, t) => { const k = w * pow(max(sin(PI * pow(s, 0.8)), 0), 0.8), y = (t - 0.5) * 2; return [s * L, arco * sin(s * 2.6) + 0.07 * abs(y) * k * 4, y * k] }, 50, 16), m, pos, rot)
}
const B = {
  oran() {
    const g = sup((x, y, z) => { const a = atan2(z, x), r = hypot(x, z); return elip(x, y, z, 0, 0, 0, 0.86, 0.78, 0.86) - 0.1 * exp(-(((r - 0.26) / 0.1) ** 2)) * (0.6 + 0.4 * cos(a * 5)) * (y > 0 ? 1 : 0) }, 1, 90)
    return grupo(malha(g, casca('#2060d0', { rel: '-.03 * smoothstep(.20, .06, cel(p * 3.4).x)', cor: 'cor *= .72 + .5 * fbm(p * 3.); cor = mix(cor, vec3(.01,.06,.30), smoothstep(.17, .08, cel(p * 3.4).x) * .85);' })), malha(torno([[0.0001, 0], [0.26, 0], [0.3, 0.05], [0.24, 0.12], [0.13, 0.14], [0.11, 0.24], [0.0001, 0.27]], verde('#4c9c3a')).geometry, verde('#4c9c3a'), [0, 0.74, 0]))
  },
  sitrus() {
    const g = sup((x, y, z) => { const a = atan2(z, x); return smin(elip(x, y, z, 0, -0.26, 0, 0.72, 0.64, 0.7), elip(x, y, z, 0.12, 0.45, 0, 0.42, 0.42, 0.42), 0.28) + 0.02 * cos(a * 5) }, 1.02, 66), o = grupo(malha(g, casca('#f6d23c', { rel: '-.014 * smoothstep(.2, .1, cel(p * 4.2).x)', cor: 'cor *= .78 + .45 * fbm(p * 3.); cor = mix(cor, vec3(.78,.27,.03), smoothstep(.19, .12, cel(p * 4.2).x) * .85);' })), talo([[0.13, 0.8, 0], [0.15, 0.94, 0]], 0.07))
    for (let i = 0; i < 5; i++) o.add(folha([0.14, 0.9, 0], [0, i * 1.257, 0.55], 0.42, 0.13, '#5cb52f', 0.05)); return deitado(o, -0.2)
  },
  figy() { // pirâmide de gomo com o cabo
    const m = casca('#e87a1c', { rel: '.012 * fbm(p * 8.)', cor: 'cor = mix(vec3(.86,.26,.04), vec3(.99,.72,.18), smoothstep(.47, .56, fbm(p * vec3(3.2, 2., 3.2) + fbm(p * 3.) * .8)));' })
    const g = sup((x, y, z) => { const t = (y + 0.7) / 1.5, R = 0.8 * pow(max(0, 1 - max(0, t)), 0.85) + 0.13, k = smax(smax(x, -x, 0.1), smax(z, -z, 0.1), 0.18); return smax((k - R) * 0.72, abs(y - 0.05) - 0.78, 0.12) }, 1.0, 96)
    return deitado(grupo(malha(g, m), talo([[0, 0.72, 0], [0, 0.94, 0], [0.04, 1.05, 0]], (t) => 0.13 + 0.06 * sin(t * 3)), esf(0.15, verde('#a9c94a'), [0.05, 1.08, 0], [1.1, 0.7, 1.1])), -0.5)
  },
  enigma() { // gota preta com o "?"
    const g = sup((x, y, z) => elip(x, y, z, 0, 0.12, 0, 0.72 * (0.78 + 0.32 * max(-0.6, min(0.7, y))), 0.86, 0.72 * (0.78 + 0.32 * max(-0.6, min(0.7, y)))), 1.05, 66), creme = plastico('#f6eed2', { roughness: 0.25 }), o = grupo(malha(g, casca('#26222a', { roughness: 0.14, clearcoat: 1 })), esf(0.2, creme, [0, -0.78, 0]))
    for (const s of [0, PI]) { const R = (x, y) => { const k = 0.72 * (0.78 + 0.32 * max(-0.6, min(0.7, y))); return k * sqrt(max(0.02, 1 - ((y - 0.12) / 0.86) ** 2 - (x / k) ** 2)) + 0.012 }, P = [[-0.27, 0.36], [-0.2, 0.58], [0.04, 0.68], [0.28, 0.54], [0.28, 0.3], [0.08, 0.12], [0, -0.08], [0, -0.42]].map(([x, y]) => [x, y, R(x, y)]), q = grupo(malha(tubo(P, 0.075, 90, 18), creme), esf(0.075, creme, P[0]), esf(0.075, creme, P[7])); q.rotation.y = s; o.add(q) }
    return deitado(o, -0.62)
  },
  jaboca() { // cacho
    const m = casca('#f0b818', { roughness: 0.18, clearcoat: 1 }), g = grupo(talo([[0, 0.3, 0], [0.02, 0.7, 0], [0.12, 1.06, 0]], (t) => 0.06 + 0.03 * t, lenho()), esf(0.08, plastico('#e9dcae'), [0.125, 1.09, 0], [1, 0.5, 1]))
    for (const [y, n, R, f] of [[0.3, 6, 0.42, 0], [-0.05, 8, 0.6, 0.4], [-0.42, 6, 0.44, 0.2], [-0.72, 3, 0.2, 0]]) for (let i = 0; i < n; i++) { const a = f + (i * 2 * PI) / n; g.add(esf(0.265, m, [R * cos(a), y, R * sin(a)])) } g.add(esf(0.4, m, [0, -0.1, 0])); return g
  },
  rowap() { // cinco gomos com cabinhos
    const m = casca('#1f9ac0', { roughness: 0.2, clearcoat: 1 }), osso = plastico('#efe3bd', { roughness: 0.4 }), preto = plastico('#24303a'), g = grupo(esf(0.4, m))
    const G = [[0, 0.62, 0.1], [0.66, 0.1, 0.05], [-0.66, 0.1, 0.05], [0.28, -0.4, 0.45], [-0.34, -0.42, 0.42], [0.02, -0.35, -0.55], [0.2, 0.2, -0.6]]
    for (const p of G) { const n = v3(...p).normalize(), o = grupo(esf(0.42, m, undefined, [1, 0.86, 1]), cil(0.055, 0.075, 0.2, osso, [0, 0.42, 0]), esf(0.095, osso, [0, 0.53, 0], [1, 0.55, 1]), anel(0.12, 0.03, preto, [0, 0.355, 0], [PI / 2, 0, 0])); o.quaternion.setFromUnitVectors(v3(0, 1, 0), n); o.position.set(...p); g.add(o) }
    g.add(talo([[0.2, 0.75, -0.3], [0.45, 0.98, -0.3], [0.75, 0.95, -0.25]], 0.07, lenho())); return g
  },
  occa() { const f = gomos(5, 0.1); const g = sup((x, y, z) => elip(x, y, z, 0, 0, 0, 0.62, 0.88, 0.62) + 0.1 - f(atan2(z, x)) * (1 - y * y * 0.8), 1, 70); return deitado(grupo(malha(g, casca('#ea5b36', { rel: '.008 * sin(atan(p.z, p.x) * 30. + p.y * 3.) * .4 - .004 * smoothstep(.16, .05, cel(p * 13.).x)' })), talo([[0, 0.72, 0], [0, 0.95, 0], [0.06, 1.08, 0]], (t) => 0.11 - 0.02 * t)), -0.6) },
  passho() { // concha azul e amarela
    const m = casca('#fff', { roughness: 0.18, clearcoat: 1, cor: 'float a = atan(p.z, p.x), z = abs(fract(a * 7. / 6.28318) - .5) * 2.; cor = p.y > -.12 + .42 * z ? vec3(.10,.22,.76) : vec3(.95,.76,.16); cor *= .74 + .5 * fbm(p * 3.);' })
    const g = sup((x, y, z) => { const d = elip(x, y, z, 0, 0, 0, 0.84, 0.66, 0.84); return smax(d, -y - 0.42, 0.14) }, 1, 66), o = grupo(malha(g, m)), am = casca('#f0bf35', { roughness: 0.25 }); for (let i = 0; i < 6; i++) { const a = (i * PI) / 3 + 0.3; o.add(malha(tubo([[0.7 * cos(a), -0.2, 0.7 * sin(a)], [0.96 * cos(a), -0.3, 0.96 * sin(a)], [1.1 * cos(a), -0.12, 1.1 * sin(a)]], (t) => 0.13 * (1 - t) + 0.012, 24, 16), am)) } o.add(esf(0.09, am, [0, 0.65, 0])); return deitado(o, -0.22)
  },
  wacan() { // pimentão amarelo com gola verde
    const am = casca('#f3cc22', { roughness: 0.18, clearcoat: 1 }), vd = casca('#2f9a35', { side: T.DoubleSide }), o = grupo(malha(sup((x, y, z) => smin(elip(x, y, z, 0, -0.5, 0, 0.46, 0.5, 0.46), caps(x, y, z, [0, -0.3, 0], [0, 0.3, 0], 0.3), 0.2), 1.05, 64), am), talo([[0, 0.45, 0], [0.04, 0.8, 0], [0.2, 1.05, 0], [0.42, 1.02, 0]], (t) => 0.13 - 0.03 * t, am), esf(0.13, am, [0.44, 1.01, 0]))
    o.add(malha(sup((x, y, z) => elip(x, y, z, 0, 0.36, 0, 0.44, 0.27, 0.44), 0.7, 60), vd)); for (const [n, y, L, inc] of [[9, 0.24, 0.42, -0.2], [8, 0.42, 0.36, 0.25]]) for (let i = 0; i < n; i++) { const a = (i * 2 * PI) / n + y; const c = malha(new T.ConeGeometry(0.17, L, 5), vd, [0.52 * cos(a), y, 0.52 * sin(a)], undefined, [1, 1, 0.55]); c.rotation.set(0, -a, -PI / 2 + inc, 'YXZ'); o.add(c) } return deitado(o, -0.85)
  },
  rindo() { // vagem com três ervilhas
    const g = superficie((x, y, z) => { let d = elip(x, y, z, 0.18, -0.38, 0, 0.36, 0.34, 0.34); d = smin(d, elip(x, y, z, 0.42, 0.18, 0, 0.34, 0.36, 0.34), 0.13); d = smin(d, elip(x, y, z, -0.42, -0.36, 0, 0.36, 0.33, 0.33), 0.13); return smin(d, caps(x, y, z, [-0.62, -0.2, 0], [-0.98, 0.16, 0], 0.2, 0.02), 0.16) }, [-1.1, -0.85, -0.5], [0.9, 0.7, 0.5], 96)
    return grupo(malha(g, casca('#5cb82c')), talo([[0.46, 0.46, 0], [0.55, 0.72, 0], [0.72, 0.88, 0]], 0.05, verde('#d8d24a')), folha([0.52, 0.68, 0], [0.9, 0.3, -0.25], 0.55, 0.17), folha([0.5, 0.66, 0], [-0.9, 2.9, -0.1], 0.38, 0.13))
  },
  yache() { // casca em placas de gelo
    const m = casca('#fff', { roughness: 0.12, clearcoat: 1, rel: '.05 * smoothstep(0., .10, cel(p * 2.1 + 3.).y)', cor: 'vec3 k = cel(p * 2.1 + 3.); cor = mix(vec3(.01,.22,.34), mix(vec3(.01,.30,.48), vec3(.12,.66,.80), k.z), smoothstep(.02, .10, k.y));', emis: vidro(0.12) }), o = grupo(esf(0.84, m, undefined, [1, 0.96, 1]))
    for (let i = 0; i < 6; i++) o.add(folha([0, 0.74, 0], [0, i * 1.047, 0.8], 0.46, 0.15, '#35ad5c', 0.02)); return deitado(o, -0.45)
  },
  chople() { // sino vermelho com bocal laranja
    const g = sup((x, y, z) => { const a = atan2(z, x), t = min(1, max(0, (0.75 - y) / 1.5)), R = 0.72 * pow(sin(PI * (0.12 + 0.62 * (1 - t) ** 0.8)), 1) * (1 + 0.13 * cos(a * 4) * (1 - t)) ; return smax((hypot(x, z) - R) * 0.75, abs(y) - 0.76, 0.3) }, 1.05, 70), lar = casca('#f0932a', { side: T.DoubleSide })
    return deitado(grupo(malha(g, casca('#e02a2a', { roughness: 0.18, clearcoat: 1 })), torno([[0.0001, -0.68], [0.24, -0.72], [0.28, -0.98], [0.36, -1.0], [0.4, -0.94], [0.34, -0.62], [0.0001, -0.6]], lar)), -0.55)
  },
  kebia() { // casca verde aberta com o miolo de favo
    const g = sup((x, y, z) => smax(smin(elip(x, y, z, 0, -0.04, 0, 0.62, 0.86, 0.62), elip(x, y, z, 0, 0.86, 0, 0.17, 0.18, 0.17), 0.12), -elip(x, y, z, 0, -0.02, 0.66, 0.26, 0.56, 0.22), 0.03), 1.08, 104)
    const m = casca('#fff', { cor: 'float e = length(vec2(p.x / .26, (p.y + .02) / .56)) * step(0., p.z); bool den = p.z > 0. && length(p / vec3(.62,.86,.62) + vec3(0.,.04,0.)) < .965; cor = vec3(.02,.42,.16) * (.72 + .6 * fbm(p * 3.)); if (den) { vec3 k = cel(vec3(p.xy * 6., 1.)); cor = mix(vec3(.16,.09,.04), vec3(.56,.40,.20), smoothstep(.03, .2, k.y)); if (e > .86) cor = vec3(.90,.76,.30); }', rel: '-.004 * smoothstep(.16, .05, cel(p * 13.).x)' }); return deitado(grupo(malha(g, m)), -0.85)
  },
  shuca() { const g = sup((x, y, z) => { const d = elip(x, y, z, -0.12, -0.3, 0, 0.68, 0.64, 0.66); return smin(d, caps(x, y, z, [0.12, 0.3, 0], [0.38, 0.68, 0], 0.32, 0.24), 0.16) }, 1.1, 66); return grupo(malha(g, casca('#fff', { roughness: 0.2, clearcoat: 1, cor: 'cor = mix(mix(vec3(.80,.58,.02), vec3(.98,.84,.06), smoothstep(-.62, -.52, p.y)), vec3(.42,.60,.05), smoothstep(.10, .26, p.y + p.x * .3)); cor *= .74 + .5 * fbm(p * 3.);' })), malha(sup((x, y, z) => elip(x, y, z, 0, 0, 0, 0.3, 0.23, 0.24), 0.36, 40), casca('#6c9a14', { clearcoat: 1 }), [0.3, 0.84, 0.0], [0, 0, 0.3])) },
  coba() { // fuso azul com fendas
    const g = sup((x, y, z) => { const a = atan2(z, x), R = 0.47 * pow(max(0, 1 - y * y), 0.7) + 0.02, s = abs(((a / (2 * PI)) * 6 + 6.5) % 1 - 0.5) * 2; return smax((hypot(x, z) - R * (1 - 0.13 * exp(-((s / 0.3) ** 2)))) * 0.7, abs(y) - 1.02, 0.04) }, 1.1, 120)
    return deitado(grupo(malha(g, casca('#fff', { roughness: 0.12, clearcoat: 1, rel: '0.', cor: 'float s = abs(fract(atan(p.z, p.x) / 6.28318 * 6. + .5) - .5) * 2.; float w = .10 + .24 * (1. - p.y * p.y); cor = mix(vec3(.01,.08,.22), mix(vec3(.02,.62,.93), vec3(.01,.30,.72), smoothstep(.55, .95, s)), smoothstep(w * .5, w, s)); cor *= .8 + .4 * fbm(p * 3.);' }))), -0.85)
  },
  payapa() { const g = sup((x, y, z) => smin(elip(x, y, z, -0.1, -0.32, 0, 0.64, 0.62, 0.62), elip(x, y, z, 0.2, 0.42, 0, 0.35, 0.34, 0.34), 0.14), 1, 66), o = grupo(malha(g, casca('#ea2077', { roughness: 0.18, clearcoat: 1 })), talo([[0.24, 0.7, 0], [0.28, 0.84, 0]], 0.08)); for (let i = 0; i < 4; i++) o.add(folha([0.27, 0.8, 0], [0, i * 1.57 + 0.4, 0.35], 0.5, 0.17, '#7cbb3a', 0.06)); return o },
  tanga() { const f = gomos(6, 0.13), g = sup((x, y, z) => elip(x, y, z, 0, 0, 0, 0.72, 0.7, 0.72) + 0.12 - f(atan2(z, x)), 1, 70), am = verde('#cfc62c'); return grupo(malha(g, casca('#2f9a22')), talo([[0, 0.55, 0], [0.12, 0.86, 0], [0.4, 0.98, 0], [0.54, 0.74, 0], [0.5, 0.5, 0.1]], (t) => 0.09 - 0.05 * t, am), talo([[0, -0.55, 0], [0.25, -0.85, 0.05], [0.6, -0.86, 0.1], [0.74, -0.6, 0.1]], (t) => 0.07 - 0.03 * t, am), esf(0.05, am, [0.74, -0.58, 0.1])) },
  charti() { // rolo em anéis, como um casulo
    const g = sup((x, y, z) => { const t = (y + 0.95) / 1.9, R = 0.2 + 0.46 * pow(sin(PI * min(1, max(0, 0.12 + 0.76 * t))), 1), k = abs(sin(t * PI * 6)); return smax((hypot(x, z) - R * (0.84 + 0.2 * pow(k, 0.55))) * 0.6, abs(y) - 0.93, 0.12) }, 1.08, 78); return deitado(grupo(malha(g, casca('#c8c424', { cor: 'cor = mix(vec3(.50,.50,.02), vec3(.87,.84,.20), pow(abs(sin((p.y + .95) / 1.9 * 18.85)), .7)); cor *= .78 + .45 * fbm(p * 3.);' }))), -0.95)
  },
  kasib() { // tulipa de pétalas fechadas
    const m = casca('#d42c86', { side: T.DoubleSide, rel: '.004 * sin(u.y * 25.)', cor: 'cor *= .66 + .5 * u.x + .25 * fbm(p * 4.);' }), o = grupo(esf(0.36, m, [0, 0.42, 0], [1, 0.95, 1]), talo([[0, 0.65, 0], [0.02, 0.9, 0], [0.14, 1.08, 0]], (t) => 0.08 + 0.03 * t, verde('#a8a838')))
    for (const [n, R, L, f] of [[5, 0.46, 1.5, 0], [5, 0.34, 1.3, 0.63]]) for (let i = 0; i < n; i++) { const a0 = f + (i * 2 * PI) / n; o.add(malha(folhaDe((s, t) => { const w = 0.72 * pow(max(0, sin(PI * min(1, 0.18 + 0.82 * s))), 0.7), a = a0 + (t - 0.5) * 2 * w * 0.8, r = R * pow(sin(PI * min(0.62, 0.08 + s * 0.62)), 0.7) * (1 + 0.16 * cos((t - 0.5) * PI)) + 0.12 * s * s; return [r * cos(a), 0.72 - L * s, r * sin(a)] }, 50, 18), m)) } return deitado(o, -0.6)
  },
  haban() { // vermelha com a boca em estrela
    const o = grupo(malha(sup((x, y, z) => elip(x, y, z, 0, 0, 0, 0.78, 0.76, 0.78), 0.95, 64), casca('#d81a1c', { roughness: 0.16, clearcoat: 1, cor: 'cor *= .72 + .5 * fbm(p * 3.); vec3 q = normalize(p - vec3(0.,-.2,0.)); float a = atan(p.x, p.z), r = length(p.xz); if (p.y < 0. && r < .27) cor = vec3(.20,.05,.26);' })), talo([[0, 0.66, 0], [0.02, 0.9, 0], [-0.16, 1.1, 0], [-0.32, 1.1, 0]], (t) => 0.13 - 0.03 * t, casca('#c81618')))
    const p = casca('#c01416', { side: T.DoubleSide }); for (let i = 0; i < 5; i++) { const a = (i * 2 * PI) / 5; o.add(malha(folhaDe((s, t) => { const w = 0.27 * (1 - s) ** 0.8, y = (t - 0.5) * 2; return [0.3 + 0.42 * s, -0.7 - 0.32 * s + 0.05 * abs(y), y * w] }, 24, 12), p, undefined, [0, a, 0])) } o.rotation.x = -0.75; return deitado(grupo(o), 0.12)
  },
  colbur() { // estrela de espinhos
    const m = casca('#ec5f8c', { roughness: 0.22, flatShading: false }), o = grupo(malha(new T.IcosahedronGeometry(0.62, 12), m)); for (let i = 0; i < 26; i++) { const y = 1 - (2 * (i + 0.5)) / 26, a = i * 2.39996, r = sqrt(1 - y * y), n = v3(r * cos(a), y, r * sin(a)), c = malha(new T.ConeGeometry(0.22, 0.56 + 0.12 * sin(i * 5), 5), m); c.quaternion.setFromUnitVectors(v3(0, 1, 0), n); c.position.copy(n.multiplyScalar(0.76)); o.add(c) } return o
  },
  babiri() { // folhas grossas em volta do talo
    const m = casca('#6cbf2a', { rel: '.006 * fbm(p * 20.)' }), o = grupo(esf(0.45, m, [0, 0, 0]), cil(0.13, 0.16, 0.3, lenho(), [0, 0.7, 0]), cil(0.15, 0.15, 0.04, casca('#c9953a'), [0, 0.86, 0])), g = superficie((x, y, z) => smax(elip(x, y, z, 0, 0, 0, 0.34, 0.6, 0.27), -(z + 0.12), 0.06) + 0.05 * exp(-((x / 0.05) ** 2)), [-0.45, -0.72, -0.3], [0.45, 0.72, 0.4], 56)
    for (const [n, y, inc, f] of [[5, 0.28, -0.35, 0], [6, -0.12, 0.2, 0.5], [4, -0.45, 0.75, 0.2]]) for (let i = 0; i < n; i++) { const a = f + (i * 2 * PI) / n, k = malha(g, m); k.rotation.set(inc, a, 0, 'YXZ'); k.position.set(sin(a) * 0.42, y, cos(a) * 0.42); o.add(k) } return deitado(o, -0.5)
  },
  chilan() { const f = gomos(5, 0.12), g = sup((x, y, z) => elip(x, y, z, 0, 0, 0, 0.78, 0.76, 0.78) + 0.11 - f(atan2(z, x)) - 0.12 * exp(-((hypot(x, z) / 0.16) ** 2)) * (y < 0 ? 1 : 0), 1, 70); return deitado(grupo(malha(g, casca('#f2cf1e', { roughness: 0.2, clearcoat: 1 })), talo([[0, 0.6, 0], [0, 0.84, 0], [-0.1, 1.06, 0]], (t) => 0.09 + 0.03 * t, verde('#5cae34'))), -0.35) },
  roseli() { // botão vermelho com gola de pétalas azuis
    const f = gomos(6, 0.09), g = sup((x, y, z) => { const t = (y + 0.45) / 1.4, R = 0.56 * pow(max(0, sin(PI * min(1, max(0, 0.26 + 0.7 * t)))), 0.8); return smax((hypot(x, z) - R + 0.07 - f(atan2(z, x)) * 0.9) * 0.75, abs(y - 0.25) - 0.72, 0.14) }, 1.1, 70), az = casca('#2c4f9e', { side: T.DoubleSide, rel: '0.' })
    const o = grupo(malha(g, casca('#d3203a', { roughness: 0.2, clearcoat: 1, rel: '-.02 * smoothstep(.22, .12, cel(p * 5.).x)' })), esf(0.2, casca('#e8455c'), [0, -0.72, 0])); for (const [n, L, inc] of [[9, 0.72, 0.1], [8, 0.6, -0.55]]) for (let i = 0; i < n; i++) o.add(malha(folhaDe((s, t) => { const w = 0.12 * pow(max(0, sin(PI * pow(s, 0.8))), 0.7), y = (t - 0.5) * 2; return [0.12 + L * s, L * s * sin(inc) + 0.12 * sin(s * 3), y * w] }, 30, 10), az, [0, -0.52, 0], [0, (i * 2 * PI) / n + inc, 0])); return deitado(o, -0.75)
  },
}

// ---- TMs: CD espelhado com o reflexo na cor do tipo
const CORES_TM = { normal: '#c9c6b0', fighting: '#c4161c', flying: '#6f9ae8', poison: '#9b45c4', ground: '#a8622a', rock: '#a8925a', bug: '#8fae1c', ghost: '#5f4aa8', steel: '#7d93a8', fire: '#ff7a0a', water: '#2a7ce0', grass: '#3fa034', electric: '#ffd800', psychic: '#f5307c', ice: '#4bb8cf', dragon: '#4a42d8', dark: '#3a2c40', fairy: '#f79be0' }
/** CD espelhado: furo, aro transparente e a área gravada, com os feixes de luz que saem do centro na cor do tipo. */
export function tm(tipo) {
  const c = new T.Color(CORES_TM[tipo]), cor = `vec3(${[c.r, c.g, c.b].map((x) => x.toFixed(3)).join()})`
  // As trilhas do disco espalham a luz: cada luz vira um feixe onde a trilha fica de través, e a borda dele se abre em cores.
  const gravado = materia({ color: '#c9ced8', metalness: 1, roughness: 0.3, envMapIntensity: 0.55, clearcoat: 1, clearcoatRoughness: 0.02, side: T.DoubleSide, cor: `cor = mix(cor, ${cor}, ${tipo === 'dark' ? '.92' : '.12'}) * .85;`,
    emis: `float r = length(p.xz); vec3 ra = vec3(p.x, 0., p.z) / r, T1 = normalize(normalMatrix * vec3(-ra.z, 0., ra.x)), R1 = normalize(normalMatrix * ra); vec3 tipo = ${cor}, viva = tipo / max(max(tipo.r, tipo.g), tipo.b);
      vec3 Ls[4]; Ls[0] = vec3(-.55,.75,.45); Ls[1] = vec3(.80,.35,.55); Ls[2] = vec3(.10,-.85,.55); Ls[3] = vec3(-.85,-.30,.5); vec4 fo = vec4(1., .62, .75, .5), la = vec4(26., 60., 40., 90.);
      vec3 s = vec3(0.); for (int i = 0; i < 4; i++) { vec3 Hl = normalize(Ls[i]) + V; float k = dot(T1, normalize(Hl)), lado = smoothstep(-.25, .5, dot(R1, normalize(Ls[i]))); float larga = exp(-k * k * la[i] * .85), fina = exp(-k * k * la[i] * 7.); float o = dot(R1, Hl) * 1.5 + r * .55 + k * 1.6; vec3 arco = .5 + .5 * cos(6.28318 * (o + vec3(0., .33, .67)));
        s += fo[i] * mix(.35, 1., lado) * (larga * mix(viva, arco * (.35 + viva), .38) * .95 + fina * mix(vec3(1.), viva, .25) * .9); }
      luz += s * ${tipo === 'dark' ? '.34' : '1.'} * (.80 + .22 * smoothstep(.36, .9, r)) + viva * .05; luz *= 1. - .16 * smoothstep(.35, .5, abs(fract(r * 9.) - .5)) * step(.94, r);` })
  const claro = () => new T.MeshPhysicalMaterial({ color: '#e8eef6', transparent: true, opacity: 0.34, roughness: 0.04, clearcoat: 1, envMapIntensity: 1.5, side: T.DoubleSide, depthWrite: false })
  const g = grupo(torno([[0.35, -0.014], [0.965, -0.014], [0.965, 0.014], [0.35, 0.014], [0.35, -0.014]], gravado, undefined, undefined, 180), torno([[0.13, -0.02], [0.35, -0.02], [0.35, 0.02], [0.13, 0.02], [0.13, -0.02]], claro(), undefined, undefined, 120), torno([[0.965, -0.018], [0.99, -0.018], [1, 0], [0.99, 0.018], [0.965, 0.018]], claro(), undefined, undefined, 180))
  for (const s of [-1, 1]) g.add(malha(new T.TorusGeometry(0.235, 0.012, 14, 90), claro(), [0, s * 0.02, 0], [PI / 2, 0, 0]), malha(new T.RingGeometry(0.315, 0.372, 120), materia({ color: '#30353f', metalness: 0.9, roughness: 0.25, side: T.DoubleSide }), [0, s * 0.0215, 0], [PI / 2, 0, 0]), malha(new T.TorusGeometry(0.135, 0.009, 14, 80), aco(), [0, s * 0.018, 0], [PI / 2, 0, 0]))
  g.rotation.x = PI / 2; return grupo(g)
}

const bagas = Object.fromEntries(Object.entries(B).map(([id, f]) => [`${id}-berry`, [f, -18, 10]]))
const tms = Object.fromEntries(Object.keys(CORES_TM).map((t) => [`tm-${t}`, [() => tm(t), -24, 14]]))
/** Por sprite do item: [modelo, giro inicial, inclinação] */
export const ITENS = {
  potion: [() => spray('#7d4fc4'), 14, 6], 'super-potion': [() => spray('#e0502c'), 14, 6], 'hyper-potion': [() => spray('#e0408c'), 14, 6], revive: [reviver, -26, 8], 'max-revive': [reviverMax, -22, 8],
  'poke-ball': [() => bola(1), -14, 8], 'great-ball': [great, -14, 8], 'ultra-ball': [ultra, -14, 8], 'master-ball': [master, -14, 8],
  'exp-share': [expShare, -18, 12], leftovers: [restos, -10, 6], 'choice-band': [faixaEscolhida, -14, 16], 'choice-specs': [oculos, -30, 14], 'choice-scarf': [cachecol, -16, 6], 'life-orb': [orbe, 0, 0], 'focus-sash': [faixaFoco, -8, 6], 'assault-vest': [colete, -26, 6],
  ...bagas, ...tms,
}
