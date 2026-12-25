// Insígnias em 3D: frente = relevo com materiais, lado e verso de metal com o pino. Dados: public/modelos/insignias/<id>.json
import { T, materia, malha, grupo } from './base.js'
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer
export const esperas = []
function tex(url, srgb) { const i = new Image(), t = new T.Texture(i); if (srgb) t.colorSpace = T.SRGBColorSpace; t.flipY = false; t.anisotropy = 8; i.src = url; esperas.push(i.decode().then(() => (t.needsUpdate = true)).catch(() => 0)); return t }

export function insignia(d) {
  const G = d.g, A = new Int16Array(bytes(d.alt)), S = new Int8Array(bytes(d.sd)), P = 500 / (G - 1), pos = [], uv = [], tri = [], cont = [], mapa = new Map(), sds = []
  const vert = (ch, x, y, h, s) => { let i = mapa.get(ch); if (i === undefined) { mapa.set(ch, (i = pos.length / 3)); pos.push((x * P - 250) / 250, (250 - y * P) / 250, h / 25000); uv.push(x / (G - 1), y / (G - 1)); sds.push(s / 10) } return i }
  for (let y = 0; y < G - 1; y++) for (let x = 0; x < G - 1; x++) {
    const q = [[x, y], [x, y + 1], [x + 1, y + 1], [x + 1, y]], k = q.map(([a, b]) => b * G + a); if (k.every((i) => S[i] <= 0)) continue
    const poli = [], corte = []
    for (let e = 0; e < 4; e++) { const f = (e + 1) % 4, a = k[e], b = k[f]; if (S[a] > 0) poli.push(vert(a, ...q[e], A[a], S[a]))
      if (S[a] > 0 !== S[b] > 0) { const t = S[a] / (S[a] - S[b]), i = vert(`${Math.min(a, b)}_${Math.max(a, b)}`, q[e][0] + (q[f][0] - q[e][0]) * t, q[e][1] + (q[f][1] - q[e][1]) * t, A[a] + (A[b] - A[a]) * t, 0); poli.push(i); corte.push([i, S[a] > 0]) } }
    for (let i = 2; i < poli.length; i++) tri.push(poli[0], poli[i - 1], poli[i])
    for (let i = 0; i < corte.length; i++) if (corte[i][1]) cont.push([corte[i][0], corte[(i + 1) % corte.length][0]])
  }
  const geo = (p, i, u) => { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(u, 2)); g.setIndex(i); g.computeVertexNormals(); return g }
  // frente
  const uFac = { value: tex(d.fac) }, mt = tex(d.mat), uMat = { value: mt }
  const m = materia({ color: '#fff', metalness: 1, roughness: 1, map: tex(d.cor, 1), normalMap: tex(d.nor), normalMapType: T.ObjectSpaceNormalMap, metalnessMap: mt, roughnessMap: mt, envMapIntensity: 1, rug: 'r = texture2D(uMat, u).g;', cor: 'if (texture2D(uMat, u).r > .75) cor *= .55;',
    emis: `vec3 mt = texture2D(uMat, u).rgb; float tp = mt.r; luz += cor * mt.b * .20 * nv; mat3 inv = transpose(normalMatrix);
      if (tp > .75) { vec3 R = refract(-V, N, 1. / 1.6); vec3 Ro = inv * R; vec2 uo = u + vec2(Ro.x, -Ro.y) * .035; vec3 f = texture2D(uFac, uo).rgb; if (f.b < .6) f = texture2D(uFac, u).rgb; vec2 q = f.xy * 2. - 1.; vec3 nb = normalize(normalMatrix * vec3(q, sqrt(max(1. - dot(q, q), .05)))); vec3 L = est(normalize(reflect(R, nb)), .12); luz += cor * (L * 1.15 + .05); }
      else if (tp > .3) { vec3 R = refract(-V, N, 1. / 1.4); vec3 L = est(normalize(vec3(R.x, -R.y, -R.z)), .4); luz += cor * (L * .10 + pow(clamp(dot(N, normalize(vec3(.5, -.75, .25))), 0., 1.), 1.5) * .35); }` })
  const ant = m.onBeforeCompile; m.onBeforeCompile = (s) => { ant(s); s.uniforms.uFac = uFac; s.uniforms.uMat = uMat; s.fragmentShader = s.fragmentShader.replace('uniform float tempo; uniform mat3 normalMatrix;', 'uniform float tempo;').replace('varying vec2 vU;', 'varying vec2 vU; uniform sampler2D uFac, uMat;') }; m.customProgramCacheKey = () => 'insignia'; m.userData.texturas = [uFac.value]
  // verso: chapa com a borda arredondada; lado liga os dois
  const E = 0.034, C = 9, pv = []; for (let i = 0; i < sds.length; i++) { const t = Math.min(1, Math.max(0, sds[i] / C)); pv.push(pos[i * 3], pos[i * 3 + 1], -E - 0.03 * Math.sqrt(1 - (1 - t) ** 2)) }
  const tv = []; for (let i = 0; i < tri.length; i += 3) tv.push(tri[i], tri[i + 2], tri[i + 1])
  const pl = [], ul = [], tl = [], ml = new Map(), lado = (i) => { let k = ml.get(i); if (k === undefined) { ml.set(i, (k = pl.length / 3)); const [x, y, z] = pos.slice(i * 3, i * 3 + 3); pl.push(x, y, z, x, y, -E); ul.push(0, 0, 0, 1) } return k }
  for (const [a, b] of cont) { const i = lado(a), j = lado(b); tl.push(i, i + 1, j, j, i + 1, j + 1) }
  const met = materia({ color: d.fundo, metalness: 1, roughness: 0.3, side: T.DoubleSide, rel: '.0011 * fbm(vec3(p.x * 3., p.y * 160., 1.)) + .002 * fbm(p * 9.)', rug: 'r += .12 * (fbm(p * 6.) - .5);' }), aco = new T.MeshPhysicalMaterial({ color: '#c9ccd2', metalness: 1, roughness: 0.22 })
  const [cx, cy, cr] = d.pino, X = (cx - 250) / 250, Y = (250 - cy) / 250, L = Math.min(0.42, (cr / 250) * 0.55), z = -E - 0.03, cil = (r, h) => new T.CylinderGeometry(r, r, h, 24)
  const caixa = (x) => malha(new T.BoxGeometry(0.07, 0.11, 0.06), aco, [X + x, Y, z - 0.03])
  return grupo(malha(geo(pos, tri, uv), m), malha(geo(pv, tv, uv), met), malha(geo(pl, tl, ul), met), caixa(-L), caixa(L), malha(cil(0.014, 2 * L), aco, [X, Y, z - 0.062], [0, 0, Math.PI / 2]), malha(cil(0.032, 0.1), aco, [X + L, Y, z - 0.062], [0, 0, Math.PI / 2]))
}
