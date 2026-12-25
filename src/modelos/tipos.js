// Os 18 tipos como objetos reais, modelados por inteiro (giram 360 graus).
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js'
import { T, materia, vidro, v3, malha, grupo, sorteador, smin, smax, elip, caps, superficie, tubo, folhaDe, semIndice } from './base.js'
const { sin, cos, PI, hypot, max, min, abs, pow, atan2 } = Math
const esf = (r, a = 64, b = 48) => new T.SphereGeometry(r, a, b)

function normal() { // anel de mármore polido
  return malha(new T.TorusGeometry(0.72, 0.27, 64, 160), materia({ color: '#e9e4da', roughness: 0.2, clearcoat: 0.8, clearcoatRoughness: 0.08,
    cor: 'float a = fbm(p * 2.2); float w = abs(fbm(p * 2.6 + a * 1.6) - .5); cor = mix(vec3(.80,.77,.71), vec3(.93,.91,.87), a); cor = mix(cor, vec3(.36,.32,.28), .75 * exp(-w * w * 5000.)); w = abs(fbm(p * 5. + 9.) - .5); cor = mix(cor, vec3(.62,.50,.36), .4 * exp(-w * w * 3500.));' }))
}

function fighting() { // luva de boxe
  const corpo = (x, y, z) => {
    let d = elip(x, y, z, 0, 0.3, -0.02, 0.6, 0.62, 0.46); d = smin(d, elip(x, y, z, 0.02, 0.2, 0.26, 0.53, 0.44, 0.34), 0.22); d = smin(d, elip(x, y, z, 0, -0.3, -0.02, 0.42, 0.42, 0.36), 0.25)
    d = smax(d, -(caps(x, y, z, [-0.5, -0.06, 0.66], [0.55, -0.06, 0.66], 0.17)), 0.12)
    const pol = smin(caps(x, y, z, [-0.36, -0.3, 0.16], [-0.6, 0.12, 0.3], 0.2, 0.19), caps(x, y, z, [-0.6, 0.12, 0.3], [-0.36, 0.42, 0.46], 0.19, 0.16), 0.1)
    return min(smin(d, pol, 0.05), 9)
  }
  const couro = { rel: '.004 * smoothstep(0., .2, cel(p * 46.).y) + .035 * fbm(p * 4.)', roughness: 0.34, clearcoat: 0.35, clearcoatRoughness: 0.35 }
  const v = materia({ ...couro, color: '#c3150f', cor: 'cor *= .72 + .5 * fbm(p * 4.); cor *= .86 + .14 * smoothstep(0., .14, cel(p * 46.).y);' }), b = materia({ ...couro, color: '#efe9df', cor: 'cor *= .85 + .2 * fbm(p * 6.);' })
  const punho = superficie((x, y, z) => { const r = hypot(x, z * 1.12); return smax(r - (0.37 + 0.05 * pow(max(0, -0.6 - y) / 0.4, 1.4)), abs(y + 0.78) - 0.24, 0.07) }, [-0.6, -1.1, -0.6], [0.6, -0.4, 0.6], 60)
  const vivo = (y, r) => malha(new T.TorusGeometry(r, 0.028, 16, 80), v, [0, y, 0], [PI / 2, 0, 0], [1, 0.9, 1])
  const cadarco = [0, 1, 2].map((i) => malha(tubo([[-0.13, -0.62 - i * 0.12, -0.35], [0, -0.66 - i * 0.12, -0.41], [0.13, -0.7 - i * 0.12, -0.35]], 0.02, 20, 10), v))
  return grupo(malha(superficie(corpo, [-1, -0.8, -0.7], [0.8, 1.1, 0.85], 100), v), malha(punho, b), vivo(-0.57, 0.375), vivo(-1.0, 0.4), cadarco)
}

function flying() { // asa com penas
  const g = grupo(), pena = (L, l) => folhaDe((s, t) => { const q = t * 2 - 1, w = l * pow(sin(PI * min(1, 0.06 + s * 0.94 + 0)), 0.42) * (0.75 + 0.25 * s) * (s > 0.86 ? pow(max(0, 1 - (s - 0.86) / 0.14), 0.55) : 1); return [q * w, s * L, -0.35 * l * q * q - 0.2 * L * s * s + 0.012] }, 44, 12)
  const mat = (escuro) => materia({ side: T.DoubleSide, roughness: 0.62, sheen: 0.6, sheenColor: '#cfe6ff', sheenRoughness: 0.4, color: '#ffffff', rel: '.0016 * sin((u.x * 95. - abs(u.y - .5) * 34.)) + .014 * exp(-pow((u.y - .5) * 34., 2.)) + .010 * fbm(vec3(u * vec2(6., 3.), 1.))',
    cor: `float q = abs(u.y - .5) * 2.; vec3 a = vec3(.96,.985,1.), b = ${escuro}; cor = mix(a, b, smoothstep(.25, 1., u.x + .12 * q)); cor *= .86 + .14 * sin(u.x * 95. - q * 17.); cor = mix(cor, vec3(.98), exp(-pow((u.y - .5) * 40., 2.)) * .7); cor *= .72 + .28 * smoothstep(0., .22, u.x);` })
  const m1 = mat('vec3(.10,.32,.74)'), m2 = mat('vec3(.32,.60,.93)'), m3 = mat('vec3(.70,.86,.99)')
  const osso = new T.CatmullRomCurve3([v3(-0.85, -0.55, -0.22), v3(-0.62, -0.02, 0.02), v3(-0.25, 0.42, 0.18), v3(0.2, 0.62, 0.14), v3(0.55, 0.72, -0.12)])
  const fila = (n, L, l, a0, a1, m, z, t0 = 0, t1 = 1) => { for (let i = 0; i < n; i++) { const k = i / (n - 1), p = osso.getPointAt(t0 + (t1 - t0) * k), ang = a0 + (a1 - a0) * pow(k, 0.9); for (const s of z ? [1, -1] : [1]) { const o = malha(pena(L(k), l * (0.9 + 0.15 * sin(i * 2.1))), m, [p.x, p.y, p.z + s * (z + 0.004 * i)], [0, 0, 0]); o.rotation.set(0, 0, ang, 'ZYX'); o.rotateY(s < 0 ? PI : 0); o.rotateX(-0.16 * (1 - 1.6 * k)); g.add(o) } } }
  fila(13, (k) => 0.95 + 0.5 * pow(k, 1.2), 0.15, -2.2, -0.85, m1, 0.012); fila(12, (k) => 0.64 + 0.26 * k, 0.14, -2.15, -0.92, m2, 0.05); fila(12, (k) => 0.38 + 0.14 * k, 0.115, -2.1, -1.0, m3, 0.085); fila(16, () => 0.19, 0.07, -2.0, -1.1, m3, 0.115)
  const pts = osso.getPoints(12).map((p) => [p.x, p.y, p.z]); g.add(malha(tubo(pts, (t) => 0.115 * pow(sin(PI * min(0.98, 0.18 + t * 0.8)), 0.6), 60, 24), materia({ color: '#f4f9ff', roughness: 0.75, rel: '.02 * abs(sin(u.x * 60. + 3. * sin(u.y * 25.)))', cor: 'cor *= .82 + .18 * abs(sin(u.x * 60. + 3. * sin(u.y * 25.)));' })))
  return g
}

function poison() { // caveira de gosma tóxica
  const c = (X, y, z) => {
    const x = abs(X); let d = elip(x, y, z, 0, 0.26, -0.08, 0.7, 0.62, 0.74); d = smin(d, elip(x, y, z, 0.2, -0.24, 0.3, 0.32, 0.32, 0.32), 0.2); d = smin(d, elip(x, y, z, 0, -0.56, 0.26, 0.34, 0.24, 0.3), 0.14)
    d = smin(d, elip(x, y, z, 0.25, 0.2, 0.53, 0.25, 0.08, 0.12), 0.12); d = smax(d, -elip(x, y, z, 0.26, 0.02, 0.66, 0.19, 0.17, 0.26), 0.06); d = smax(d, -elip(x, y, z, 0.05, -0.24, 0.66, 0.06, 0.11, 0.18), 0.05); d = smax(d, -elip(x, y, z, 0.62, -0.28, 0.1, 0.16, 0.2, 0.26), 0.12)
    for (const i of [0, 1, 2]) d = smax(d, -caps(x, y, z, [i * 0.115 + 0.0001, -0.46, 0.6 - i * i * 0.03], [i * 0.115, -0.68, 0.58 - i * i * 0.03], 0.02), 0.035)
    d = smax(d, -caps(x, y, z, [0, -0.565, 0.62], [0.3, -0.555, 0.46], 0.012), 0.03)
    for (const [a, b, e, l, r] of [[-0.45, 0.35, 0.3, 0.75, 0.09], [0.52, 0.2, -0.2, 0.85, 0.1], [-0.4, 0.1, -0.5, 0.7, 0.1], [0.12, 0.0, -0.72, 0.75, 0.09]]) { d = smin(d, caps(X, y, z, [a, b, e], [a * 1.02, b - l, e * 0.98], 0.05, r), 0.14) }
    return d
  }
  const m = materia({ color: '#7a1fb0', roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.03, rel: '.03 * fbm(p * 3.5) ', cor: 'float o = smoothstep(.86, .45, p.z) ; cor = mix(vec3(.16,.02,.30), vec3(.40,.07,.64), fbm(p * 3.)); vec3 b = cel(p * 7.); cor += vec3(.45,.15,.6) * .35 * exp(-pow((b.x - .28) * 22., 2.)) * step(.7, b.z); float ox = length(vec3(abs(p.x) - .26, p.y - .02, (p.z - .58) * .55)); cor *= .06 + .94 * smoothstep(.10, .235, ox); cor *= .15 + .85 * smoothstep(.05, .13, length(vec3(abs(p.x) - .04, (p.y + .25) * .8, (p.z - .62) * .4)));', emis: vidro(0.95) + 'luz += vec3(.55,.12,.95) * pow(1. - nv, 2.5) * .5;' })
  const g = grupo(malha(superficie(c, [-0.95, -1.05, -1], [0.95, 1, 1], 110), m))
  for (const [x, y, z, R] of [[0.62, 0.72, 0.1, 0.1], [0.78, 0.98, 0.0, 0.055], [-0.55, 0.88, 0.15, 0.07], [-0.4, 1.05, -0.1, 0.04]]) g.add(malha(esf(R, 32, 24), m, [x, y, z]))
  return g
}

const jn = (() => { const h = (x, y, z) => { const s = sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s) }; const f = (t) => t * t * (3 - 2 * t); return (x, y, z) => { const i = Math.floor(x), j = Math.floor(y), k = Math.floor(z), a = f(x - i), b = f(y - j), c = f(z - k), l = (p, q, t) => p + (q - p) * t; return l(l(l(h(i, j, k), h(i + 1, j, k), a), l(h(i, j + 1, k), h(i + 1, j + 1, k), a), b), l(l(h(i, j, k + 1), h(i + 1, j, k + 1), a), l(h(i, j + 1, k + 1), h(i + 1, j + 1, k + 1), a), b), c) } })()

function ground() { // mesas de terra em camadas
  const mesa = (x, y, z, cx, cz, r, h, base) => { x -= cx; z -= cz; const t = (y - base) / h, a = atan2(z, x), n = jn(cos(a) * 1.6 + cx * 9, t * 1.2, sin(a) * 1.6) - 0.5, f = jn(cos(a) * 6 + 5, t * 3, sin(a) * 6) - 0.5; const deg = 0.05 * sin(t * 26 + n * 5) * 0.55; const R = r * (1.0 - 0.38 * min(1, max(0, t))) + n * 0.2 * r * 1.6 + f * 0.07 + deg * r; return smax((hypot(x, z) - R) * 0.8, abs(y - base - h / 2) - h / 2, 0.05) }
  const f = (x, y, z) => { let d = mesa(x, y, z, 0.2, -0.05, 0.62, 1.15, -0.55); d = min(d, mesa(x, y, z, -0.62, 0.22, 0.34, 0.75, -0.55)); d = min(d, mesa(x, y, z, 0.55, 0.52, 0.22, 0.36, -0.55)); const b = elip(x, y, z, 0, -0.62, 0.05, 1.12, 0.2, 0.85) + (jn(x * 4, y * 4, z * 4) - 0.5) * 0.09; return smin(d, b, 0.1) }
  return malha(superficie(f, [-1.25, -0.95, -1], [1.25, 0.75, 1.1], 120), materia({ roughness: 0.95, color: '#b9763a', rel: '.05 * fbm(p * 9.) + .035 * smoothstep(0., .12, cel(p * vec3(5., 6.5, 5.) + fbm(p * 5.)).y)',
    cor: 'float y = p.y + .05 * fbm(p * 4.); float k = .5 + .5 * sin(y * 27.); float g = fbm(p * 7.); cor = mix(vec3(.40,.13,.04), vec3(.72,.33,.11), k); cor = mix(cor, vec3(.88,.58,.28), smoothstep(.55, .95, .5 + .5 * sin(y * 11. + 1.))); cor *= .55 + .9 * g; cor *= .45 + .55 * smoothstep(0., .08, cel(p * vec3(5., 6.5, 5.) + fbm(p * 5.)).y);' }))
}

function rock() { // rochas lascadas
  const m = materia({ roughness: 0.9, color: '#9a8253', rel: '.06 * fbm(p * 6.) + .02 * fbm(p * 24.) + .02 * smoothstep(0., .05, cel(p * 2.6 + fbm(p * 4.) * .6).y)',
    cor: 'float g = fbm(p * 3.5); cor = mix(vec3(.24,.18,.10), vec3(.66,.54,.34), smoothstep(.2, .8, g)); cor = mix(cor, vec3(.78,.70,.52), smoothstep(.62, .8, fbm(p * 11.)) * .6); cor *= .5 + .5 * smoothstep(0., .035, cel(p * 2.6 + fbm(p * 4.) * .6).y);' })
  const pedra = (s, n, a, b, c) => { const r = sorteador(s), P = []; for (let i = 0; i < n; i++) { const z = 1 - (2 * (i + 0.5)) / n, t = i * 2.39996 + r() * 0.7, q = Math.sqrt(1 - z * z), k = 0.84 + r() * 0.26; P.push(v3(q * cos(t) * a * k, z * b * k, q * sin(t) * c * k)) } return semIndice(new ConvexGeometry(P)) }
  return grupo(malha(pedra(3, 26, 0.78, 0.72, 0.62), m, [-0.18, 0.08, -0.05], [0.2, 0.4, 0.15]), malha(pedra(8, 20, 0.4, 0.5, 0.36), m, [0.68, -0.18, 0.16], [0.1, 0.8, -0.35]), malha(pedra(11, 18, 0.42, 0.28, 0.33), m, [0.12, -0.5, 0.6], [0.1, 0.3, 0.1]), malha(pedra(15, 14, 0.17, 0.14, 0.15), m, [-0.62, -0.58, 0.5]))
}

function bug() { // besouro
  const casco = materia({ color: '#5f9a10', metalness: 0.55, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.06, iridescence: 0.7, iridescenceIOR: 1.7, rel: '-.02 * pow(abs(sin(p.x * 21.)), 8.) - .006 * smoothstep(.25, .1, cel(p * 26.).x)', cor: 'float k = fbm(p * 2.); cor = mix(vec3(.10,.42,.05), vec3(.62,.80,.06), smoothstep(.2, .8, k + p.y * .25));', emis: 'luz += cor * .10;' })
  const preto = materia({ color: '#1d2410', roughness: 0.3, clearcoat: 0.8, metalness: 0.3 }), olho = materia({ color: '#120a05', roughness: 0.05, clearcoat: 1 })
  const g = grupo(malha(esf(0.46), preto, [0, -0.2, -0.02], null, [0.95, 1.3, 0.55]))
  for (const s of [-1, 1]) {
    const e = superficie((x, y, z) => smax(elip(x, y, z, 0, 0, 0, 0.5, 0.78, 0.44), smax(-(x * s) - 0.0, -z - 0.02, 0.03), 0.04), [-0.6, -0.9, -0.2], [0.6, 0.9, 0.6], 80)
    const o = malha(e, casco, [s * 0.035, 0.44, 0.02]); o.geometry = e.clone().translate(0, -0.62, 0); o.rotation.z = s * 0.035; g.add(o)
    g.add(malha(esf(0.085, 32, 24), olho, [s * 0.2, 0.86, 0.16]))
    g.add(malha(tubo([[s * 0.09, 0.95, 0.14], [s * 0.2, 1.15, 0.24], [s * 0.42, 1.24, 0.28], [s * 0.56, 1.16, 0.26]], (t) => 0.026 + (t > 0.82 ? 0.03 * sin(((t - 0.82) / 0.18) * PI) : 0), 50, 12), preto))
    for (const [y, a, l] of [[0.32, 0.35, 0.5], [-0.05, -0.05, 0.55], [-0.4, -0.55, 0.6]]) g.add(malha(tubo([[s * 0.3, y, -0.08], [s * 0.6, y + a * 0.25, 0.08], [s * 0.78, y + a * 0.6, -0.12], [s * 0.86, y + a * l * 1.7, -0.3]], (t) => 0.05 * (1 - t * 0.72), 40, 12), preto))
  }
  g.add(malha(esf(0.36), casco, [0, 0.55, 0.02], null, [1.08, 0.62, 0.85]), malha(esf(0.2), preto, [0, 0.84, 0.06], null, [1.15, 0.8, 0.9])); g.rotation.x = -0.15
  return grupo(g)
}

function ghost() { // fantasma
  const f = (x, y, z) => { const a = atan2(z, x), k = max(0, (0.1 - y) / 1.0), R = 0.7 + 0.07 * k + 0.075 * k * sin(a * 7 + 1); let d = elip(x, y, z, 0, 0.28, 0, 0.7, 0.68, 0.64); const saia = smax((hypot(x, z * 1.08) - R) * 0.85, max(y - 0.3, -(y + 0.72 + 0.1 * sin(a * 7 + 1))), 0.08); d = smin(d, saia, 0.12); d = smax(d, -elip(x, y, z, 0, -0.85, 0, 0.56, 0.5, 0.5), 0.08)
    for (const s of [-1, 1]) { d = smin(d, caps(x, y, z, [s * 0.6, 0.02, 0.18], [s * 0.92, 0.2, 0.4], 0.15, 0.09), 0.15); const c = cos(-0.5 * s), n = sin(-0.5 * s), X = x - s * 0.25, Y = y - 0.34, u = X * c + Y * n * -1, w = X * n + Y * c; d = smax(d, -max(elip(u, w, z, 0, 0, 0.6, 0.15, 0.17, 0.25), w - 0.045), 0.035) }
    return d }
  const olho = materia({ color: '#f6eaff', emissive: '#d9b3ff', emissiveIntensity: 1.6, roughness: 0.4 })
  return grupo(malha(superficie(f, [-1.15, -1, -0.95], [1.15, 1.1, 0.95], 104), materia({ color: '#5b35b0', roughness: 0.2, clearcoat: 0.7, clearcoatRoughness: 0.12, cor: 'float k = fbm(p * 1.8 + vec3(0., -t * .15, t * .05)); cor = mix(vec3(.10,.04,.30), vec3(.36,.20,.74), smoothstep(.2, .8, k)); cor = mix(cor, vec3(.62,.48,.95), smoothstep(-.35, -.95, p.y) * .6);', emis: vidro(0.7) + 'luz += vec3(.50,.30,1.) * pow(1. - nv, 2.2) * .9;' })), [-1, 1].map((s) => malha(esf(0.075, 24, 16), olho, [s * 0.235, 0.3, 0.46], null, [1, 0.8, 0.6])))
}

function steel() { // porca sextavada com rosca
  const f = (x, y, z) => { const a = atan2(y, x), r = hypot(x, y), s = ((a + PI / 6 + 2 * PI) % (PI / 3)) - PI / 6; let d = r * cos(s) - 0.86; d = smax(d, abs(z) - 0.36, 0.02); d = smax(d, (r + abs(z) * 0.85 - 1.2) * 0.76, 0.015); const q = (z * 9 + a / (2 * PI) + 40) % 1, tri = abs(q - 0.5) * 2; const furo = 0.485 + 0.055 * tri + 0.1 * max(0, abs(z) - 0.27); return smax(d, (furo - r) * 0.85, 0.012) }
  return malha(superficie(f, [-1.12, -1.12, -0.5], [1.12, 1.12, 0.5], 190), materia({ color: '#c3d0da', metalness: 1, roughness: 0.3, envMapIntensity: 1.5, rel: '.0009 * ru(vec3(p.x * 4., p.y * 150., p.z * 60.)) + .006 * fbm(p * 6.)', rug: 'r += .08 * smoothstep(.4, .75, fbm(p * 5.));', cor: 'cor *= .82 + .3 * fbm(p * 6.);' }))
}

const fire = 'fogo' // chama volumétrica: calculada por ponto em reais_pagina.js

const agua = () => materia({ color: '#1f86e8', roughness: 0.03, clearcoat: 1, clearcoatRoughness: 0.01, rel: '.02 * sin(p.y * 5. + p.x * 3. + tempo) * ru(p * 1.6)', cor: 'cor = mix(vec3(.01,.14,.60), vec3(.08,.50,.95), .35 + .5 * fbm(p * 1.6));', emis: vidro(1.35, 1.33) + 'vec3 R = refract(-V, N, .75); float r = 1. - abs(2. * fbm(R * 2.6 + vec3(0., t * .12, 0.)) - 1.); luz += vec3(.45,.85,1.) * pow(r, 9.) * smoothstep(.3, -.8, p.y) * .8; luz += vec3(.30,.65,1.) * pow(1. - nv, 3.) * .55;' })
function water() { // gota d'água com respingos
  const p = []; for (let i = 0; i <= 90; i++) { const a = (i / 90) * PI; p.push(new T.Vector2(max(1e-4, 0.94 * sin(a) * pow(sin(a / 2), 1.55)), 1.08 * cos(a) + 0.02)) }
  const g = new T.LatheGeometry(p.reverse(), 120), m = agua()
  return grupo(malha(g, m), malha(esf(0.13, 40, 28), m, [0.74, 0.52, 0.2]), malha(esf(0.075, 32, 24), m, [-0.62, 0.72, -0.1]), malha(esf(0.05, 24, 16), m, [0.6, 0.86, -0.15]))
}

function grass() { // folhas com nervuras e orvalho
  const forma = (L, W, arco, dobra) => (s, t) => { const q = t * 2 - 1, w = W * pow(sin(PI * pow(s, 0.78)), 0.8) * (1 + 0.025 * sin(s * 70)), y = s * L; return [q * w * cos(dobra * 0.9), y - 0.04 * abs(q) * w, dobra * abs(q) * w + arco * sin(s * PI * 0.62) + 0.035 * sin(s * 13 + q * 2) * abs(q)] }
  const m = materia({ side: T.DoubleSide, color: '#2f8f22', roughness: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.3, sheen: 0.3, sheenColor: '#d9ff9a',
    rel: '.045 * exp(-pow((u.y - .5) * 46., 2.)) + .028 * pow(1. - abs(fract(u.x * 9. - abs(u.y - .5) * 5.2) - .5) * 2., 0.) * exp(-pow((fract(u.x * 9. - abs(u.y - .5) * 5.2) - .5) * 13., 2.)) - .008 * smoothstep(.12, 0., cel(vec3(u.x * 60., u.y * 34., 1.)).y)',
    cor: 'float q = abs(u.y - .5) * 2.; float v = exp(-pow((fract(u.x * 9. - q * 2.6) - .5) * 15., 2.)); float c = exp(-pow((u.y - .5) * 44., 2.)); cor = mix(vec3(.03,.20,.03), vec3(.16,.50,.06), fbm(vec3(u * vec2(5., 4.), 2.)) + .15); cor = mix(cor, vec3(.42,.70,.16), v * .55); cor = mix(cor, vec3(.66,.86,.36), c * .9); cor = mix(cor, vec3(.34,.52,.05), smoothstep(.9, 1., q) * .6); cor *= .8 + .2 * smoothstep(0., .12, cel(vec3(u.x * 60., u.y * 34., 1.)).y);', emis: 'luz += cor * vec3(1.1,1.3,.4) * .22;' })
  const g = grupo(), talo = materia({ color: '#6da52a', roughness: 0.5 })
  const f1 = forma(1.85, 0.62, 0.26, 0.42), folha = (f, pos, rot, e = 1) => { const o = grupo(malha(folhaDe(f, 110, 44), m)); o.position.set(...pos); o.rotation.set(...rot); o.scale.setScalar(e); return o }
  const a = folha(f1, [0, -0.62, 0], [0.12, 0.25, -0.42]); const go = agua(); for (const [s, t, r] of [[0.42, 0.72, 0.055], [0.6, 0.34, 0.07], [0.3, 0.3, 0.035], [0.74, 0.6, 0.03]]) { const p = f1(s, t); a.add(malha(esf(r, 28, 20), go, [p[0], p[1], p[2] + r * 0.35], null, [1, 1, 0.6])) }
  g.add(a, folha(f1, [0, -0.68, -0.02], [-0.1, PI - 0.5, 0.0], 0.62), folha(f1, [-0.02, -0.72, 0], [0.35, -0.9, 0.95], 0.6))
  g.add(malha(tubo([[0.12, -1.25, 0.05], [0.03, -1.0, 0.02], [0, -0.72, 0], [0.1, -0.45, 0.06]], (t) => 0.05 - 0.02 * t, 40, 16), talo)); return g
}

function electric() { // raio de cristal com descargas
  const P = [[0.28, 1.12], [-0.52, 0.02], [-0.06, 0.06], [-0.3, -1.12], [0.56, 0.2], [0.08, 0.18]]
  const sd = (x, y) => { let d = 9, s = 1; for (let i = 0, j = 5; i < 6; j = i++) { const [ax, ay] = P[i], [bx, by] = P[j], ex = bx - ax, ey = by - ay, wx = x - ax, wy = y - ay, h = min(1, max(0, (wx * ex + wy * ey) / (ex * ex + ey * ey))); d = min(d, hypot(wx - ex * h, wy - ey * h)); const a = y >= ay, b = y < by, c = ex * wy > ey * wx; if ((a && b && c) || (!a && !b && !c)) s = -s } return s * d }
  const g = superficie((x, y, z) => { const d = sd(x, y); return smax((d + abs(z) * 0.82) * 0.76, abs(z) - 0.3, 0.02) }, [-0.75, -1.25, -0.4], [0.75, 1.25, 0.4], 150)
  const gr = grupo(malha(g, materia({ color: '#ffb800', roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, cor: 'cor = mix(vec3(1.,.42,.0), vec3(1.,.78,.05), smoothstep(-.9, .9, p.y + fbm(p * 2.) - .5));', emis: vidro(0.75, 1.5) + 'float a = pow(1. - abs(2. * fbm(p * 2.4 + vec3(0., t * .5, t * .3)) - 1.), 14.); luz += vec3(1.,.93,.55) * a * 1.3 + cor * .22;' })))
  const arco = materia({ color: '#000', emissive: '#fff0a0', emissiveIntensity: 2.4 }), r = sorteador(5)
  for (let k = 0; k < 4; k++) { const pts = [], a0 = r() * 6.28, y0 = -0.9 + r() * 0.5, h = 0.7 + r() * 0.6; for (let i = 0; i < 9; i++) { const t = i / 8, a = a0 + t * 2.6, R = 0.52 + 0.2 * sin(t * PI) + (r() - 0.5) * 0.16; pts.push([cos(a) * R, y0 + h * t + (r() - 0.5) * 0.12, sin(a) * R]) } gr.add(malha(tubo(pts, (t) => 0.0085 * pow(sin(PI * t), 0.5) + 0.001, 70, 8), arco)) }
  return gr
}

function psychic() { // espiral perolada
  const p = []; for (let i = 0; i <= 60; i++) { const u = i / 60, a = u * 2 * PI * 2.45 + 0.6, r = 0.08 + 0.88 * u; p.push([cos(a) * r, sin(a) * r, 0.55 * pow(1 - u, 1.3) - 0.18]) }
  const m = materia({ color: '#e8347c', roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, iridescence: 1, iridescenceIOR: 1.8, iridescenceThicknessRange: [200, 500], cor: 'float k = .5 + .5 * sin(u.x * 26. + fbm(p * 3.) * 6.); cor = mix(vec3(.72,.03,.24), vec3(.98,.26,.50), k); cor = mix(cor, vec3(.62,.18,.85), .45 * smoothstep(.55, .9, fbm(p * 2.5 + 4.)));', emis: vidro(0.6) + 'luz += vec3(1.,.35,.65) * pow(1. - nv, 2.5) * .45;' })
  const r = (t) => 0.17 * pow(min(1, (1 - t) / 0.55 + 0.02), 0.7) * (t < 0.03 ? pow(t / 0.03, 0.5) : 1) + 0.002
  return grupo(malha(tubo(p, r, 320, 32), m), malha(esf(0.14), m, [0, 0, 0.62]))
}

function ice() { // cristal de neve em prismas
  const m = materia({ color: '#7fd6ee', roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.02, flatShading: true, cor: 'float k = fbm(p * 5.); cor = mix(vec3(.10,.46,.66), vec3(.52,.86,.95), k);', emis: vidro(1.05, 1.31) + 'float a = abs(fbm(p * 6. + 3.) - .5); luz += vec3(.9,1.,1.) * exp(-a * a * 2600.) * .45 + vec3(.6,.9,1.) * pow(1. - nv, 3.) * .5;' })
  const cr = (L, r) => { const g = new T.LatheGeometry([[0.0001, 0], [r * 0.62, L * 0.1], [r, L * 0.62], [0.0001, L]].map((q) => new T.Vector2(...q)), 6); return semIndice(g) }
  const g = grupo(), por = (L, r, pos, ang, inc = 0) => { const o = malha(cr(L, r), m, pos); o.rotation.set(inc, 0, ang, 'ZXY'); g.add(o) }
  for (let i = 0; i < 6; i++) { const a = (i * PI) / 3; por(1.12, 0.135, [0, 0, 0], a); const d = [-sin(a), cos(a)]; for (const s of [-1, 1]) { por(0.4, 0.075, [d[0] * 0.5, d[1] * 0.5, 0], a + s * 0.95); por(0.24, 0.05, [d[0] * 0.78, d[1] * 0.78, 0], a + s * 0.9) } por(0.5, 0.09, [0, 0, 0], a + PI / 6, 0.55); por(0.5, 0.09, [0, 0, 0], a + PI / 6, -0.55) }
  for (const s of [1, -1]) { const o = malha(cr(0.55, 0.13), m); o.rotation.x = (s * PI) / 2; g.add(o) } return g
}

function dragon() { // cabeça e pescoço de dragão
  const C = [[0.16, 0.36, 0, 0.27], [0.42, 0.3, 0, 0.27], [0.62, 0.06, 0, 0.29], [0.64, -0.26, 0, 0.32], [0.52, -0.6, 0, 0.37], [0.36, -0.95, 0, 0.43]], P = Array.from({ length: 21 }, (_, i) => { const u = (i / 20) * 5, k = min(4, Math.floor(u)), f = u - k, a = C[max(0, k - 1)], b = C[k], c = C[k + 1], d = C[min(5, k + 2)]; return [0, 1, 2, 3].map((q) => 0.5 * (2 * b[q] + (c[q] - a[q]) * f + (2 * a[q] - 5 * b[q] + 4 * c[q] - d[q]) * f * f + (3 * b[q] - a[q] - 3 * c[q] + d[q]) * f ** 3)) })
  const pescoco = (x, y, z) => { let d = 9; for (let i = 0; i < 20; i++) { const a = P[i], b = P[i + 1], e = caps(x, y, z * 1.12, a, b, a[3], b[3]); if (e < d) d = e } return smax(d, -(y + 0.98), 0.05) }
  const f = (x, y, Z) => {
    const z = abs(Z); let d = pescoco(x, y, z)
    let h = elip(x, y, z, 0.08, 0.42, 0, 0.36, 0.25, 0.27); h = smin(h, caps(x, y, z * 0.92, [-0.08, 0.38, 0], [-0.66, 0.24, 0], 0.205, 0.125), 0.14)
    h = smin(h, elip(x, y, z, -0.72, 0.27, 0.07, 0.1, 0.075, 0.065), 0.06); h = smin(h, caps(x, y, z, [-0.62, 0.36, 0], [-0.2, 0.52, 0], 0.045, 0.06), 0.08)
    h = smin(h, caps(x, y, z, [-0.34, 0.47, 0.13], [0.1, 0.6, 0.23], 0.05, 0.085), 0.06); h = smin(h, elip(x, y, z, 0.06, 0.26, 0.2, 0.22, 0.17, 0.1), 0.08)
    h = smin(h, caps(x, y, z, [-0.1, 0.24, 0.17], [-0.66, 0.15, 0.09], 0.05, 0.035), 0.04)
    h = smax(h, -elip(x, y, z, -0.17, 0.43, 0.27, 0.11, 0.07, 0.09), 0.035); h = smax(h, -elip(x, y, z, -0.8, 0.31, 0.085, 0.04, 0.025, 0.03), 0.02)
    let m = caps(x, y, z, [0.14, 0.12, 0.15], [-0.22, -0.1, 0.12], 0.1, 0.07); m = smin(m, caps(x, y, z, [-0.22, -0.1, 0.12], [-0.6, -0.2, 0.045], 0.07, 0.06), 0.06); m = smin(m, elip(x, y, z, -0.6, -0.22, 0, 0.09, 0.06, 0.08), 0.05); m = smin(m, elip(x, y, z, -0.3, -0.16, 0, 0.32, 0.035, 0.12), 0.05)
    h = smax(h, -elip(x, y, z, -0.36, 0.06, 0, 0.44, 0.085, 0.13), 0.04)
    return smin(smin(d, h, 0.12), m, 0.05)
  }
  const g = superficie(f, [-0.95, -1.05, -0.6], [1.2, 0.85, 0.6], 150), pos = g.attributes.position, U = g.attributes.uv
  for (let i = 0; i < pos.count; i++) { const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i); let b = 9, k = 0; for (let j = 0; j <= 20; j++) { const d = hypot(x - P[j][0], y - P[j][1]); if (d < b) { b = d; k = j } } const a = P[max(0, k - 1)], c = P[min(20, k + 1)], l = hypot(c[0] - a[0], c[1] - a[1]), tx = (c[0] - a[0]) / l, ty = (c[1] - a[1]) / l, s = (x - P[k][0]) * tx + (y - P[k][1]) * ty, fr = (x - P[k][0]) * ty - (y - P[k][1]) * tx; U.setXY(i, k / 20 + s * 0.45, fr / hypot(fr, z * 1.2, 0.01)) }
  const barriga = 'float b = smoothstep(.70, .80, u.y) * smoothstep(.20, .26, u.x); '
  const m = materia({ color: '#1f49cf', metalness: 0.25, roughness: 0.34, clearcoat: 0.55, clearcoatRoughness: 0.18,
    rel: '(u.y > .75 && u.x > .23 ? .05 * smoothstep(0., .3, fract(u.x * 17.)) * smoothstep(1., .8, fract(u.x * 17.)) : .032 * smoothstep(0., .34, cel(p * mix(17., 9., smoothstep(-.1, .55, p.x))).y)) + .006 * fbm(p * 30.)',
    cor: barriga + 'vec3 c = cel(p * mix(17., 9., smoothstep(-.1, .55, p.x))); cor = mix(vec3(.004,.012,.09), vec3(.03,.13,.62), smoothstep(0., .30, c.y)); cor = mix(cor, vec3(.10,.36,.95), smoothstep(.18, .5, c.y) * (.25 + .5 * c.z)); cor = mix(cor, vec3(.02,.05,.28), smoothstep(-.2, -.95, u.y) * .6); float pl = fract(u.x * 17.); cor = mix(cor, mix(vec3(.28,.13,.03), vec3(.86,.58,.22), smoothstep(0., .3, pl)) * (.8 + .4 * fbm(p * 14.)), b); float bo = smoothstep(.10, .02, length(vec2(p.y - .10 - .0 * p.x, 0.)) ) * step(p.x, -.02) * step(abs(p.z), .115); cor = mix(cor, vec3(.35,.02,.03), bo);' })
  const gr = grupo(malha(g, m)), chifre = materia({ color: '#d9c9a4', roughness: 0.42, clearcoat: 0.3, rel: '.02 * abs(sin(u.x * 46.)) * (1. - u.x) + .004 * fbm(vec3(u.y * 40., u.x * 6., 1.))', cor: 'cor = mix(vec3(.20,.12,.07), vec3(.86,.76,.55), smoothstep(.0, .75, u.x)); cor *= .7 + .3 * abs(sin(u.x * 46.));' }), dente = materia({ color: '#fff4dc', roughness: 0.22, clearcoat: 0.6 })
  const garra = (pts, r, mm = chifre) => malha(tubo(pts, (t) => r * pow(1 - t, 0.75) + 0.002, 48, 18), mm)
  const iris = materia({ color: '#ffa800', roughness: 0.04, clearcoat: 1, cor: 'float r = length(p.xy) / .075; cor = mix(vec3(1.,.72,.05), vec3(.75,.10,.0), smoothstep(.2, 1., r)); cor *= smoothstep(.10, .20, abs(p.x) / .075 + .10 * abs(p.y) / .075);', emis: 'luz += cor * .75;' })
  const membrana = materia({ side: T.DoubleSide, color: '#4a1f86', roughness: 0.5, rel: '.012 * fbm(vec3(u * vec2(14., 5.), 1.))', cor: 'cor = mix(vec3(.30,.06,.36), vec3(.08,.10,.50), u.x) * (.7 + .5 * fbm(vec3(u * vec2(9., 4.), 3.)));', emis: 'luz += cor * .25;' })
  for (const s of [-1, 1]) {
    gr.add(garra([[0.1, 0.58, s * 0.2], [0.36, 0.76, s * 0.27], [0.68, 0.82, s * 0.33], [0.96, 1.02, s * 0.3]], 0.1), garra([[0.24, 0.42, s * 0.24], [0.46, 0.48, s * 0.37], [0.68, 0.44, s * 0.42]], 0.06), garra([[0.2, 0.14, s * 0.22], [0.36, 0.06, s * 0.34], [0.5, 0.08, s * 0.4]], 0.05), garra([[-0.24, 0.5, s * 0.15], [-0.16, 0.6, s * 0.18], [-0.04, 0.68, s * 0.2]], 0.04))
    const A = [[0.24, 0.42, s * 0.24], [0.46, 0.48, s * 0.37], [0.68, 0.44, s * 0.42]], B = [[0.2, 0.14, s * 0.22], [0.36, 0.06, s * 0.34], [0.5, 0.08, s * 0.4]], cv = (q) => new T.CatmullRomCurve3(q.map((p) => v3(...p))), ca = cv(A), cb = cv(B)
    gr.add(malha(folhaDe((a, b) => { const k = a * 0.92, p = ca.getPoint(k), q = cb.getPoint(k), o = p.lerp(q, b), e = sin(b * PI) * 0.09 * a; return [o.x - e * 1.3, o.y, o.z - s * e * 0.3] }, 24, 16), membrana))
    gr.add(malha(esf(0.078, 40, 28), iris, [-0.165, 0.425, s * 0.178], [0, s > 0 ? 0 : PI, 0]))
    ;[[-0.7, 0.075, 0.13], [-0.61, 0.095, 0.075], [-0.52, 0.11, 0.1], [-0.43, 0.125, 0.065], [-0.34, 0.13, 0.075], [-0.25, 0.14, 0.05]].forEach(([x, z, h]) => gr.add(garra([[x, 0.15, s * z], [x - 0.005, 0.15 - h * 0.6, s * (z + 0.008)], [x + 0.02, 0.15 - h, s * z]], 0.024, dente)))
    ;[[-0.63, 0.05, 0.12], [-0.54, 0.068, 0.07], [-0.45, 0.085, 0.085], [-0.36, 0.1, 0.06], [-0.27, 0.112, 0.06]].forEach(([x, z, h]) => { const y = -0.165 + (x + 0.63) * 0.26; gr.add(garra([[x, y, s * z], [x - 0.008, y + h * 0.6, s * (z + 0.006)], [x + 0.012, y + h, s * z]], 0.022, dente)) })
  }
  gr.add(malha(tubo([[0.0, -0.01, 0], [-0.25, -0.05, 0], [-0.45, -0.07, 0], [-0.62, -0.03, 0]], (t) => 0.05 * (1 - t * 0.75), 40, 16), materia({ color: '#c02a3a', roughness: 0.25, clearcoat: 0.8 }), null, null, [1, 1, 1.5]))
  for (let i = 1; i < 20; i++) { const a = P[i - 1], c = P[min(20, i + 1)], l = hypot(c[0] - a[0], c[1] - a[1]), nx = -(c[1] - a[1]) / l, ny = (c[0] - a[0]) / l, [x, y, , r] = P[i], h = 0.13 + 0.1 * sin((i / 20) * PI); gr.add(garra([[x + nx * (r - 0.05), y + ny * (r - 0.05), 0], [x + nx * (r + h * 0.6) + 0.02, y + ny * (r + h * 0.6) + 0.02, 0], [x + nx * (r + h) + 0.05 + ny * 0.02, y + ny * (r + h) + 0.07, 0]], 0.05)) }
  gr.add(garra([[-0.66, 0.36, 0], [-0.7, 0.46, 0], [-0.66, 0.55, 0]], 0.045)); return gr
}

function dark() { // lua com crateras
  const cr = (e, r) => `cra(p * ${e} + ${r}, `, rel = `(${cr('2.1', '3.')}.40) * .075 + ${cr('4.6', '11.')}.36) * .034 + ${cr('10.', '5.')}.34) * .013 + .030 * fbm(p * 3.) + .010 * fbm(p * 16.))`
  const m = materia({ color: '#8e8c96', roughness: 0.92, envMapIntensity: 0.28, rel,
    cor: 'float mar = smoothstep(.46, .60, fbm(p * 1.35 + 2.)); cor = mix(vec3(.275,.265,.305), vec3(.070,.066,.084), mar * .9); cor *= .70 + .55 * fbm(p * 9.); cor *= 1. + 9. * clamp(alt - .03, -.05, .05); cor += vec3(.23,.225,.25) * smoothstep(.055, .085, alt);',
    emis: 'float ld = dot(N, normalize(vec3(-.55, .55, .62))); luz -= cor * .0; luz += vec3(.30,.28,.40) * pow(1. - nv, 3.2) * (.25 + .75 * smoothstep(.2, -.6, ld)) * .9;' })
  const ant = m.onBeforeCompile
  m.onBeforeCompile = (s) => { ant(s); s.fragmentShader = s.fragmentShader.replace('float rel(vec3 p, vec2 u)', 'float cra(vec3 x, float R){ vec3 i = floor(x), f = fract(x); float s = 0.; for (int a = -1; a <= 1; a++) for (int b = -1; b <= 1; b++) for (int c = -1; c <= 1; c++) { vec3 g = vec3(a, b, c), o = h3(i + g); float r = length(g + o - f) / (R * (.55 + .75 * o.y)); if (o.z < .45 || r > 1.5) continue; s += smoothstep(.60, 1., r) * (1. - smoothstep(1., 1.5, r)) * .75 - (1. - smoothstep(.45, 1., r)) * .9 + .30 * smoothstep(.24, .04, r); } return s; }\n float rel(vec3 p, vec2 u)')
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', '{ float ld = dot(normalize(normal), normalize(vec3(-.55, .55, .62))); outgoingLight *= mix(.07, 1.15, smoothstep(-.40, .70, ld)); outgoingLight += vec3(.17,.155,.25) * pow(1. - clamp(dot(normalize(normal), normalize(vViewPosition)), 0., 1.), 3.); }\n#include <opaque_fragment>') }
  m.customProgramCacheKey = () => 'lua' + rel
  return grupo(malha(esf(0.88, 128, 96), m), malha(new T.PlaneGeometry(0, 0), m, [1, 0, 0]), malha(new T.PlaneGeometry(0, 0), m, [-1, 0, 0]))
}

function fairy() { // estrela lapidada
  const m = materia({ color: '#f07fd8', roughness: 0.05, clearcoat: 1, clearcoatRoughness: 0.02, iridescence: 1, iridescenceIOR: 1.6, flatShading: true, cor: 'cor = mix(vec3(.85,.16,.62), vec3(1.,.56,.88), fbm(p * 2.4)); cor = mix(cor, vec3(.62,.42,1.), .5 * smoothstep(.5, .8, fbm(p * 2. + 5.)));', emis: vidro(0.62, 1.5) + 'vec3 c = cel(p * 22.); luz += vec3(1.,.85,1.) * smoothstep(.16, .04, c.x) * step(.72, c.z) * (.5 + .5 * sin(t * 3. + c.z * 60.)) * 1.2;' })
  const g = grupo(), ponta = (d, L, r) => { const z = v3(...d).normalize(), a = v3(0, 0, 1).cross(z).length() > 0.1 ? v3(0, 0, 1).cross(z).normalize() : v3(1, 0, 0), b = z.clone().cross(a), P = [z.clone().multiplyScalar(L), v3(0, 0, 0)]; for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) P.push(z.clone().multiplyScalar(r * 0.75).addScaledVector(a, i * r).addScaledVector(b, j * r)); g.add(malha(semIndice(new ConvexGeometry(P)), m)) }
  for (const d of [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0]]) ponta(d, 1.12, 0.25); for (const d of [[1, 1, 0], [-1, 1, 0], [1, -1, 0], [-1, -1, 0]]) ponta(d, 0.72, 0.2); ponta([0, 0, 1], 0.72, 0.26); ponta([0, 0, -1], 0.72, 0.26)
  for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) ponta([x * 0.6, y * 0.6, z], 0.5, 0.15)
  const r = sorteador(3); for (let i = 0; i < 7; i++) { const a = r() * 6.28, h = (r() - 0.5) * 1.5; g.add(malha(semIndice(new T.OctahedronGeometry(0.03 + r() * 0.035)), m, [cos(a) * 0.95, h, sin(a) * 0.95])) } return g
}

/** [modelo, giro inicial, inclinação] */
export const TIPOS = { normal: [normal, -30, 12], fighting: [fighting, 28, 8], flying: [flying, -20, 6], poison: [poison, -24, 6], ground: [ground, -20, 18], rock: [rock, -15, 16], bug: [bug, -28, 14], ghost: [ghost, -24, 4], steel: [steel, -34, 18], fire: [fire, 0, 0], water: [water, 0, 4], grass: [grass, -15, 8], electric: [electric, -28, 6], psychic: [psychic, -30, 10], ice: [ice, -26, 12], dragon: [dragon, 28, 6], dark: [dark, 60, 8], fairy: [fairy, -22, 12] }
