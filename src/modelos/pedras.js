// As 10 pedras de evolução: gemas lapidadas com o símbolo em 3D dentro do vidro, e as três opacas (Folha, Lua e Sol). Giram 360 graus.
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js'
import { T, materia, v3, malha, grupo, sorteador, smin, elip, superficie, semIndice } from './base.js'
const { sin, cos, PI, hypot, max, min, abs } = Math

/** Ruído pronto numa textura 3D: a chama, a fumaça e os veios leem dela em vez de calcular a cada ponto (o giro fica leve). */
const LADO = 32
const ruido = { value: null }
function comRuido() {
  if (!ruido.value) {
    const r = sorteador(5), t = new T.Data3DTexture(Uint8Array.from({ length: LADO ** 3 }, () => r() * 255), LADO, LADO, LADO)
    t.format = T.RedFormat; t.minFilter = t.magFilter = T.LinearFilter; t.wrapS = t.wrapT = t.wrapR = T.RepeatWrapping; t.unpackAlignment = 1; t.needsUpdate = true; ruido.value = t
  }
  return { uRuido: ruido }
}
const RUIDO = `uniform highp sampler3D uRuido;
    float rut(vec3 x){ vec3 i = floor(x), f = x - i; return textureLod(uRuido, (i + f * f * (3. - 2. * f) + .5) / ${LADO}., 0.).r; }
    float fbt(vec3 p){ float a = .5, s = 0.; for (int i = 0; i < 4; i++) { s += a * rut(p); p = p * 2.03 + 7.1; a *= .5; } return s + .031; }`

/** Sólido de facetas planas com os cantos polidos: malha arredondada (k), e os planos para a normal por ponto. */
function polida(pts, k = 0.014, n = 84) {
  const g = semIndice(new ConvexGeometry(pts)), p = g.attributes.position, planos = [], A = v3(), B = v3(), C = v3()
  for (let i = 0; i < p.count; i += 3) { A.fromBufferAttribute(p, i); B.fromBufferAttribute(p, i + 1); C.fromBufferAttribute(p, i + 2); const q = B.clone().sub(A).cross(C.clone().sub(A)).normalize(), d = q.dot(A); if (q.lengthSq() > 0.5 && !planos.some((o) => o[0].dot(q) > 0.9995 && abs(o[1] - d) < 0.004)) planos.push([q, d]) }
  const f = (x, y, z) => { let m = -9; const v = planos.map(([q, d]) => { const e = q.x * x + q.y * y + q.z * z - d; if (e > m) m = e; return e }); let s = 0; for (const e of v) if (e > m - 6 * k) s += Math.exp((e - m) / k); return m + k * Math.log(s) }
  g.computeBoundingBox(); const { min: lo, max: hi } = g.boundingBox, Q = planos.length
  return { g: superficie(f, [lo.x - 0.05, lo.y - 0.05, lo.z - 0.05], [hi.x + 0.05, hi.y + 0.05, hi.z + 0.05], n), Q,
    unif: { PL: { value: planos.map(([q, d]) => new T.Vector4(q.x, q.y, q.z, d)) } },
    glob: `uniform vec4 PL[${Q}];
    vec3 planoP; float quinaP;
    // normal com o canto polido; guarda a faceta do ponto (planoP) e a distância à quina (quinaP)
    vec3 polido(vec3 p, float k){ float m = -9., q = -9.; vec3 s = vec3(0.); for (int i = 0; i < ${Q}; i++) { float e = dot(PL[i].xyz, p) - PL[i].w; if (e > m) { q = m; m = e; planoP = PL[i].xyz; } else q = max(q, e); if (e > -7. * k) s += PL[i].xyz * exp(e / k); } quinaP = m - q; return normalize(s + planoP * 1e-5); }` }
}

/** Cristal em pé, ovalado: uma face grande na frente e outra atrás, e facetas largas e irregulares em volta. */
function cristal({ h = 1.12, w = 0.76, d = 0.5, semente, mesa = 6, cinta = 11 }) {
  const r = sorteador(semente), j = (k) => 1 + (r() - 0.5) * 2 * k, pts = []
  for (const s of [-1, 1]) { const g = r() * 0.5, ix = (r() - 0.5) * 0.14, iy = (r() - 0.5) * 0.1; for (let i = 0; i < mesa; i++) { const a = PI / 2 + g * 0.4 + (i * 2 * PI) / mesa, x = w * 0.56 * j(0.12) * cos(a), y = h * 0.62 * j(0.08) * sin(a); pts.push(v3(x, y, s * d * (1 + ix * x + iy * y))) } }
  for (let i = 0; i < cinta; i++) { const a = PI / 2 + 0.06 + (i * 2 * PI) / cinta + (i ? (r() - 0.5) * 0.2 : 0), c = cos(a); pts.push(v3(w * Math.sign(c) * abs(c) ** 0.92 * j(0.035), h * sin(a) * j(0.03), (r() - 0.5) * d * 0.75)) }
  return pts
}

/** Pontos da pedra em disco: contorno de `lados` pontas (a × b, na diagonal), com mesa e facetas na frente e atrás. */
function lapidada({ lados, a, b, z = 0.44, semente = 1, var: vr = 0.05, gira = PI / 4 }) {
  const r = sorteador(semente), borda = Array.from({ length: lados }, (_, i) => { const t = ((i + 0.5) / lados) * 2 * PI, k = 1 + (r() - 0.5) * 2 * vr, x = a * k * cos(t), y = b * k * sin(t); return [x * cos(gira) - y * sin(gira), x * sin(gira) + y * cos(gira)] })
  return [[1, 0.16], [0.86, 0.7], [0.66, 1]].flatMap(([k, h]) => [-1, 1].flatMap((s) => borda.map(([x, y]) => v3(x * k, y * k, s * h * z))))
}

/**
 * Vidro da gema, calculado por ponto, com a profundidade das mega pedras: a luz entra em cima à esquerda, atravessa, junta-se embaixo à direita
 * e o meio fica fundo; o elemento faz sombra e se reflete na parede de trás.
 * sdf: distância ao elemento sólido; pinta: cor dele em p (normal n); material: 'cristal' ou 'bolha'; vol: elemento de luz ou fumaça, vec4(cor, densidade) em p; arcos: segmentos de um relâmpago; tinta: cor do vidro.
 */
function gema(corte, { tinta, sdf = '9.', pre = '', pinta = 'vec3(1.)', material = 'cristal', vol = '', arcos = null, passos = 24, mais = {} }) {
  const { g, glob: planos, Q, unif } = polida(corte.pts ?? cristal(corte), 0.022, 100), solido = sdf !== '9.', bolha = material === 'bolha'
  const glob = `${RUIDO} ${pre} ${planos}
    float forma(vec3 p){ return ${sdf}; }
    vec3 pinta(vec3 p, vec3 n){ return ${pinta}; }
    float sai(vec3 P, vec3 D, out vec3 n){ float t = 9.; n = -D; for (int i = 0; i < ${Q}; i++) { float k = dot(PL[i].xyz, D); if (k > 1e-4) { float h = (PL[i].w - dot(PL[i].xyz, P)) / k; if (h < t) { t = h; n = PL[i].xyz; } } } return max(t, 0.); }
    float marcha(vec3 P, vec3 D, float ini, float fim, int n){ float t = ini; for (int i = 0; i < n; i++) { float d = forma(P + D * t); if (d < .003) return t; t += max(d * .85, .004); if (t > fim) break; } return -1.; }
    vec3 normalS(vec3 p){ vec2 e = vec2(.006, -.006); return normalize(e.xyy * forma(p + e.xyy) + e.yyx * forma(p + e.yyx) + e.yxy * forma(p + e.yxy) + e.xxx * forma(p + e.xxx) + 1e-9); }
    vec3 solida(vec3 q, vec3 D, vec3 L0){ vec3 ns = normalS(q), nv2 = normalize(normalMatrix * ns), Dv = normalize(normalMatrix * D), co = pinta(q, ns); vec3 L = est(normalize(reflect(Dv, nv2)), .08); float dif = clamp(dot(ns, L0), 0., 1.), borda = 1. - clamp(-dot(ns, D), 0., 1.), f = .05 + .7 * pow(borda, 4.);
      vec3 T1 = est(normalize(refract(Dv, nv2, .72)), .16); return co * (T1 * .50 + .30 + .62 * dif) + L * (f + .16) + co * pow(borda, 2.) * .4; }
    ${vol ? `vec4 vol(vec3 p){ ${vol} }` : ''}
    ${arcos ? `uniform vec4 AA[${arcos.length}]; uniform vec3 AB[${arcos.length}];
    vec3 treme(vec3 p){ return p + (h3(p * 7. + floor(tempo * 11.)) - .5) * .035; }
    // a menor distância entre o raio de luz e cada segmento: centro branco, halo amarelo
    vec3 descarga(vec3 P, vec3 D){ float nu = 0., ha = 0., am = 0.; for (int i = 0; i < ${arcos.length}; i++) { float w = AA[i].w; if (w < .9 && h1(vec3(float(i / 4), floor(tempo * 7.), 4.)) < .28 * step(.01, tempo)) continue; vec3 a = treme(AA[i].xyz), u = treme(AB[i]) - a, q = P - a; float uu = dot(u, u), ud = dot(u, D), s = clamp((dot(u, q) - ud * dot(D, q)) / max(uu - ud * ud, 1e-5), 0., 1.); vec3 k = q - u * s; float d = length(k - D * dot(k, D)); nu = max(nu, exp(-pow(d / (.017 * w), 2.))); ha = max(ha, w * exp(-d / (.030 * (.4 + .6 * w)))); am = max(am, w * exp(-d * 6.5)); }
      return vec3(1.,.97,.80) * nu * 1.5 + vec3(1.,.74,.03) * ha * 1.05 + vec3(.55,.60,.02) * am * .42; }` : ''}`
  const m = materia({ color: '#020202', roughness: 0.04, clearcoat: 1, clearcoatRoughness: 0.012, envMapIntensity: 0.72, glob, norm: 'polido(p, .007)', unif: { ...comRuido(), ...unif, ...mais, ...(arcos && { AA: { value: arcos.map(([p, , w]) => new T.Vector4(p.x, p.y, p.z, w)) }, AB: { value: arcos.map(([, p]) => p) } }) }, emis: `
    vec3 tin = vec3(${tinta}), funda = tin * tin / max(max(tin.r, tin.g), tin.b), L0 = normalize(normalize(vec3(-.45, .62, .64)) * normalMatrix), Vl = normalize(V * normalMatrix), D = refract(-Vl, planoP, 1. / 1.5), n1, n2;
    float fim = sai(p + D * .002, D, n1); vec3 B = p + D * fim, Rl = reflect(D, n1); vec2 v = normalize(normalMatrix * p).xy * min(length(p.xy) * 1.02, 1.); float nl = dot(normalize(vec3(p.xy, p.z * 1.6)), L0);
    // facetas do fundo e o volume do vidro
    vec3 F1 = est(normalize(normalMatrix * Rl), .05), P2 = B - n1 * .004, tr = refract(D, -n1, 1.5); sai(P2, Rl, n2); vec3 F2 = est(normalize(normalMatrix * reflect(Rl, n2)), .06) * 1.15, Ft = dot(tr, tr) > .1 ? est(normalize(normalMatrix * tr), .10) : vec3(0.);
    F1 *= .45 + .28 * F1; F2 *= .45 + .28 * F2;
    float bola = smoothstep(-.55, .95, nl), nu = fbt(mix(p, B, .5) * 1.7 + 4.), ca = max(dot(normalize(B * vec3(1., .8, 1.6)), -L0), 0.); vec3 clara = mix(tin, vec3(1.), .16);
    vec3 c = funda * .05 + tin * F1 * mix(.14, .40, bola) + tin * clara * F2 * .26 + tin * Ft * .20 + mix(funda, tin, .6) * pow(ca, 1.6) * .42; c *= .72 + .50 * smoothstep(.30, .66, nu);
    c += clara * (smoothstep(1.9, 3.0, F1.g) * .34 + smoothstep(1.9, 3.0, F2.g) * .30);   // cintilação nas facetas de trás
    float so = 1.; ${solido ? 'for (int i = 0; i < 6; i++) { float h = .06 + .13 * float(i); so = min(so, forma(B + L0 * h) / (.05 + .16 * h)); }' : bolha ? 'so = sombraB(B, L0);' : 'so = (length(B) - .22) * 2.;'} float som = .24 + .76 * smoothstep(-.05, .6, so); c *= som;
    vec2 cv = v - vec2(.40, -.46); float lua = .7 * exp(-pow(length(vec2(dot(cv, vec2(.707, -.707)) / .20, dot(cv, vec2(.707, .707)) / .46)), 2.)); c += (tin * 1.05 + .10) * lua * .62 * mix(.4, 1., som) * (.55 + .5 * F1.g);
    ${solido ? `{ vec3 D3 = reflect(D, n1); float f3 = sai(P2, D3, n2), s3 = marcha(P2, D3, .02, f3, 18); if (s3 > 0.) c = mix(c, pinta(P2 + D3 * s3, -D3) * mix(vec3(1.), tin, .55) * .5, .30); }` : ''}
    ${vol ? `{ vec4 S = vec4(0.); float dt = fim / ${passos}.; for (int i = 0; i < ${passos}; i++) { vec4 q = vol(p + D * dt * (float(i) + h1(vec3(gl_FragCoord.xy, 2.)))); float a = 1. - exp(-q.a * dt); S.rgb += (1. - S.a) * a * q.rgb; S.a += (1. - S.a) * a; if (S.a > .985) break; } c = c * (1. - S.a) + S.rgb; }` : ''}
    ${arcos ? 'c = c * .82 + descarga(p, D) + descarga(P2, reflect(D, n1)) * tin * .55;' : ''}
    ${bolha ? 'vec4 bb = bolhas(p, D, fim); c = c * bb.a + bb.rgb;' : ''}
    ${!solido ? ''
      : `float s = marcha(p, D, .01, fim, 40); if (s > 0.) { vec3 q = p + D * s; float prof = clamp(.05 + .5 * (.25 - q.z * sign(p.z)), 0., .30); c = mix(solida(q, D, L0) * mix(vec3(1.), tin, .22), c, prof); }`}
    float bo = 1. - smoothstep(.0, .028, quinaP); c = c * (1. - .25 * bo) + (tin * .55 + .10) * bo * (.06 + .7 * smoothstep(.1, .95, dot(normalize(v + 1e-4), normalize(vec2(.72, -.70)))));
    luz += c * 1.34;` })
  if (mais.uFloco) m.userData.texturas = [mais.uFloco.value]
  return malha(g, m)
}

/** Relâmpago: o canal principal em zigue-zague de cima a baixo e os ramos, em segmentos [ponta a, ponta b, largura]. */
function relampago() {
  const r = sorteador(27), seg = [], noVidro = (u, v, z) => v3(0.03 - v, u, z)
  const quebra = (a, b, w, n) => { if (!n) { seg.push([a, b, w]); return } const L = a.distanceTo(b), m = a.clone().lerp(b, 0.42 + r() * 0.16).add(v3((r() - 0.5) * L * 0.34, (r() - 0.5) * L * 0.34, (r() - 0.5) * L * 0.3)); quebra(a, m, w, n - 1); quebra(m, b, w, n - 1) }
  const p = [noVidro(0.8, 0.12, 0), noVidro(-0.04, 0.2, 0.05), noVidro(0.12, -0.14, -0.03), noVidro(-0.8, -0.1, 0)]
  for (let i = 0; i < 3; i++) quebra(p[i], p[i + 1], 1, i === 1 ? 1 : 2)
  for (const [i, u, v, z] of [[1, 0.28, 0.44, 0.1], [3, -0.34, 0.4, -0.08], [4, 0.42, -0.36, 0.08], [6, -0.2, -0.46, 0.1], [8, -0.62, 0.2, 0.05]]) quebra(seg[i][0], noVidro(u, v, z), 0.42, 2)
  return seg
}

const fogo = () => gema({ semente: 7 }, { tinta: '1.,.60,.015', passos: 40,
  // chama volumétrica: corpo em gota com línguas que sobem e torcem
  pre: 'float f3(vec3 p){ return .55 * rut(p) + .28 * rut(p * 2.1 + 3.) + .17 * rut(p * 4.3 + 9.); }',
  vol: `p = (p - vec3(.0, .02, 0.)) / vec3(.64, .76, .52); float h = (p.y + .98) / 2.; if (h < 0. || h > 1.06) return vec4(0.); float t = tempo * 1.1 + 2.3, a = h * 1.6 + sin(t * .7) * .2;
    if (dot(p.xz, p.xz) > 1.1) return vec4(0.); vec3 e1 = vec3(p.x * 1.6, p.y * 1.4 - t, p.z * 1.6), e2 = vec3(p.z * 1.6 + 7., p.y * 1.4 - t, p.x * 1.6); vec3 w = vec3(rut(e1) * .6 + rut(e1 * 2.2 + 3.) * .4, 0., rut(e2) * .6 + rut(e2 * 2.2 + 3.) * .4) - .5; p.xz += w.xz * (.14 + 1.05 * h); p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
    float R = .66 * pow(clamp(h * 3.4, 0., 1.), .55) * pow(clamp(1.04 - h, 0., 1.), .62), an = atan(p.z, p.x), l = .5 + .5 * sin(an * 4. + h * 3. - t * .8), r = length(p.xz) / max(R, .001), n = f3(vec3(p.x * 3.4, p.y * 1.9 - t * 1.9, p.z * 3.4));
    float d = clamp((1. - r * (.74 + .55 * l * smoothstep(.10, .5, h)) - (n - .34) * (.75 + 1.9 * h)) * 2.3, 0., 1.), k = d * (1.14 - .50 * h); vec3 c = mix(vec3(.55,.02,.0), vec3(1.,.13,.0), smoothstep(.04, .28, k)); c = mix(c, vec3(1.,.36,.01), smoothstep(.26, .70, k)); c = mix(c, vec3(1.,.62,.06), smoothstep(.70, .98, k)); c = mix(c, vec3(1.,.90,.45), smoothstep(.96, 1.14, k));
    return vec4(c * 1.25, d * d * 13. + d * 1.5);` })

const BOLHAS = (() => { // cachos de bolhas: [x, y, z, raio]
  const r = sorteador(6), l = []
  for (const [x, y, z, n, R] of [[0.02, 0.0, 0.04, 14, 0.27], [-0.26, 0.42, 0.08, 5, 0.13], [0.24, 0.46, -0.06, 4, 0.11], [0.04, -0.56, 0.05, 6, 0.16], [0.36, -0.22, 0.1, 3, 0.09]])
    for (let i = 0; i < n; i++) { const a = r() * 2 * PI, q = R * Math.sqrt((i + 0.3) / n); l.push([x + q * cos(a), y + q * 0.85 * sin(a), z + (r() - 0.5) * R, (0.115 - 0.06 * (i / n)) * (R > 0.2 ? 1 : 0.72) * (0.8 + 0.4 * r())]) }
  return l
})()
const agua = () => gema({ semente: 12, w: 0.74 }, { tinta: '.12,.27,.92', material: 'bolha', mais: { BO: { value: BOLHAS.map((b) => new T.Vector4(...b)) } },
  // bolhas num laço único (laços dentro de laços deixam a placa de vídeo vários segundos otimizando o programa)
  pre: `uniform vec4 BO[${BOLHAS.length}];
    float sombraB(vec3 B, vec3 L){ float m = 1.; for (int i = 0; i < ${BOLHAS.length}; i++) { vec3 o = BO[i].xyz - B; float h = max(dot(o, L), 0.); m = min(m, (length(o - L * h) - BO[i].w) / (.05 + .16 * h)); } return m; }
    vec4 bolhas(vec3 P, vec3 D, float fim){ vec4 s = vec4(0., 0., 0., 1.); for (int i = 0; i < ${BOLHAS.length}; i++) { vec3 o = P - BO[i].xyz; float b = dot(o, D), k = b * b - dot(o, o) + BO[i].w * BO[i].w; if (k > 0. && -b < fim && -b > 0.) { float cs = sqrt(k) / BO[i].w; vec3 n = normalize(normalMatrix * (o - D * (b + sqrt(k)))), Dv = normalize(normalMatrix * D); float f = pow(1. - cs, 2.2);
      vec3 a = vec3(.50,.80,1.) * (.05 + .62 * f) + est(reflect(Dv, n), .06) * (.05 + .30 * f) + pow(clamp(dot(n, normalize(vec3(.4, -.6, .5))), 0., 1.), 6.) * vec3(.22,.34,.42); s.rgb = s.rgb * (1. - .55 * f) + a; s.a *= 1. - .45 * f; } } return s; }`,
  // correnteza: fios de luz torcidos dentro da água
  vol: 'vec2 q = vec2(p.x + p.y, p.y - p.x) * .7071; float t = tempo * .25, a = length(q) * 2.6 - t; q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q; float f = 1. - abs(2. * fbt(vec3(q * 2.1, p.z * 1.8 + t)) - 1.); f = pow(f, 9.) * smoothstep(1.0, .3, length(p)); return vec4(vec3(.16,.62,1.), f * 2.4);' })

const trovao = () => gema({ semente: 22, w: 0.74 }, { tinta: '.01,.56,.30', arcos: relampago() })

const brilho = () => gema({ semente: 31, w: 0.80, h: 1.06 }, { tinta: '.90,.84,.10',
  // núcleo de luz com a superfície fervendo e feixes para fora
  vol: 'float r = length(p); vec3 u = p / max(r, .001); float g = fbt(u * 5. + tempo * .12), nuc = smoothstep(.31, .25, r + (g - .5) * .05), a = atan(p.y, p.x), k = 6.28318 / 10.; float b = abs(mod(a + k * .5, k) - k * .5) * r, fe = exp(-pow(b / (.016 + .022 * r), 2.) - pow(p.z / .09, 2.)) * smoothstep(.27, .34, r) * smoothstep(.72, .40, r); float ha = exp(-r * 6.5) * 2.2; vec3 c = mix(vec3(1.,.30,.0), vec3(1.,.74,.10), smoothstep(.28, .72, g)) * (.55 + .75 * smoothstep(.0, .9, dot(u, vec3(-.35, .45, sign(p.z) * .8)))); c = mix(vec3(1.,.90,.52), c * 1.15, nuc); return vec4(c * 1.15, nuc * 30. + fe * 9. + ha);' })

const crepusculo = () => gema({ semente: 44, w: 0.78 }, { tinta: '.38,.045,.62',
  // fumaça escura em redemoinho
  vol: 'vec2 q = vec2(p.y, -p.x); float r = length(vec3(q / vec2(.76, .50), p.z / .30)), a = r * 3.4 - tempo * .3; q = mat2(cos(a), -sin(a), sin(a), cos(a)) * q; float f = fbt(vec3(q * 2.8, p.z * 2.4) + fbt(vec3(q * 3.6, p.z * 3. + tempo * .1)) * 1.3), d = smoothstep(1.05, .35, r + (f - .5) * 1.5); vec3 c = mix(vec3(.010,.002,.022), vec3(.42,.07,.72), smoothstep(.50, .72, f) * .75); return vec4(c, d * 15.);' })

const alvorada = () => gema({ semente: 53, w: 0.88, h: 1.02, mesa: 7, cinta: 13 }, { tinta: '.0,.48,.44', material: 'cristal',
  pre: 'float astro(vec3 p){ if (abs(p.z) > .24) return abs(p.z) - .14; float a = atan(p.y, p.x), r = length(p.xy), k = 6.28318 / 8.; float i = floor(a / k + .5); a = abs(a - i * k); float R = mod(abs(i), 2.) < .5 ? .64 : .42; vec2 q = vec2(cos(a), sin(a)) * r; float h = 1. - clamp(q.x / R, 0., 1.); return max((q.y + abs(p.z) * .9) * .74 - .098 * h, q.x - R) * .75; }',
  sdf: 'astro(p) - .004', pinta: 'mix(vec3(.45,.95,.88), vec3(1.), exp(-length(p) * 5.))',
  vol: 'float r = length(p), x = exp(-length(p.yz) * 26.) + exp(-length(p.xz) * 26.); float e = exp(-r * 7.) * 3.4 + x * 3. * smoothstep(.85, .1, r); return vec4(vec3(.72,1.,.94) * 1.15, e);' })

/** Distância ao desenho do floco (seis braços com ramos e o anel do meio), pronta numa textura: calculada por ponto, a placa de vídeo demora a prepará-la. */
function texturaFloco() {
  const N = 256, d = new Uint16Array(N * N), seg = (x, y, ax, ay, bx, by) => { const ux = bx - ax, uy = by - ay, k = max(0, min(1, ((x - ax) * ux + (y - ay) * uy) / (ux * ux + uy * uy))); return hypot(x - ax - ux * k, y - ay - uy * k) }
  const RAMOS = [[0, 0, 0.58, 0], [0.2, 0, 0.3, 0.11], [0.32, 0, 0.45, 0.14], [0.45, 0, 0.54, 0.09]], k = PI / 3
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const x = ((i + 0.5) / N) * 2.4 - 1.2, y = ((j + 0.5) / N) * 2.4 - 1.2, r = hypot(x, y), t = Math.atan2(y, x) + 0.3 + k / 2, a = abs(t - Math.floor(t / k) * k - k / 2), u = r * cos(a), v = r * sin(a)
    d[j * N + i] = T.DataUtils.toHalfFloat(min(abs(u - 0.13), ...RAMOS.map((q) => seg(u, v, ...q))))
  }
  const tex = new T.DataTexture(d, N, N, T.RedFormat, T.HalfFloatType); tex.minFilter = tex.magFilter = T.LinearFilter; tex.needsUpdate = true; return tex
}

const gelo = () => gema({ semente: 64, w: 0.82, h: 1.08 }, { tinta: '.16,.50,.80', material: 'cristal', mais: { uFloco: { value: texturaFloco() } },
  pre: 'uniform sampler2D uFloco; float floco(vec3 p){ return (textureLod(uFloco, p.xy / 2.4 + .5, 0.).r + abs(p.z) * .7) * .80 - .030 * (1. - .45 * length(p.xy)); }',
  sdf: 'floco(p * 1.16) / 1.16', pinta: 'vec3(.84,.96,1.) * (.9 + .4 * fbt(p * 22.))',
  // geada presa no gelo
  vol: 'float f = fbt(p * 3.4 + rut(p * 7.) * .6), v = pow(1. - abs(2. * rut(p * 3.1 + 5.) - 1.), 14.); return vec4(vec3(.72,.92,1.), smoothstep(.56, .76, f) * 1.3 + v * 1.1);' })

// ---- opacas: pedra polida, com o relevo calculado por ponto
function folha() { // jade com a folha gravada
  const k = polida(lapidada({ lados: 12, a: 1.06, b: 0.84, z: 0.3, semente: 77, var: 0.06, gira: PI / 2 - 0.12 }), 0.018, 76)
  const glob = `${RUIDO} ${k.glob}
    vec2 eixo(vec3 p){ return vec2(p.y * .9928 + p.x * .1197, (p.y * .1197 - p.x * .9928) * sign(p.z)); }
    float limbo(vec2 q){ float t = clamp((q.x + .56) / 1.14, 0., 1.); return .38 * pow(sin(3.14159 * pow(t, .74)), .86); }
    float alto(vec3 p){ if (abs(p.z) < .2) return 0.; vec2 q = eixo(p); float face = smoothstep(.0, .05, .70 - length(q / vec2(1.10, .92))), t = (q.x + .56) / 1.14, w = limbo(q), d = w - abs(q.y);
      float h = -.075 * face; if (t < 0. || t > 1.) return h + .05 * smoothstep(.035, .018, abs(q.y)) * smoothstep(-.16, -.02, t) * step(t, .5) * face;
      float v = q.x - abs(q.y) * .85 + .30 * q.y * q.y, c = abs(fract(v * 4.2) - .5) * 2.; h += face * smoothstep(.0, .05, d) * (.055 + .030 * (1. - c * c * c) * smoothstep(.0, .12, d)); h -= face * smoothstep(.026, .010, abs(q.y)) * .035 * step(0., d); return h; }`
  const m = materia({ color: '#fff', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.06, glob, unif: { ...comRuido(), ...k.unif }, norm: 'polido(p, .020)', rel: 'alto(p) + .0025 * fbt(p * 22.) * step(alto(p), .0001) * step(-.001, alto(p))',
    cor: `vec2 q = eixo(p); float face = abs(p.z) < .2 ? 0. : smoothstep(.0, .03, .70 - length(q / vec2(1.10, .92))); float f = fbt(p * 3.2 + fbt(p * 5.) * 1.4), ve = 1. - smoothstep(.0, .05, abs(fbt(p * 2.6 + 4.) - .5));
      vec3 borda = mix(vec3(.10,.17,.05), vec3(.34,.42,.17), f) + ve * .07; float lim = face * step(0., limbo(q) - abs(q.y)) * step(abs(q.x - .01), .57); vec3 fundo = mix(vec3(.010,.075,.025), vec3(.03,.17,.06), f), fol = mix(vec3(.05,.30,.07), vec3(.17,.50,.13), f) + ve * .05;
      cor = mix(borda, mix(fundo, fol, lim), face); cor *= .72 + .28 * smoothstep(-.075, .0, alt);`, emis: 'luz += cor * (.10 + .30 * pow(1. - nv, 2.));' })
  return grupo(malha(k.g, m))
}

function lua() { // pedra da lua: cinza perolado em facetas, com o reflexo azulado que anda ao girar
  const r = sorteador(19), G = PI / 2 - 0.2, pts = Array.from({ length: 34 }, (_, i) => { const z = 1 - (2 * (i + 0.5)) / 34, a = i * 2.39996 + r() * 0.5, s = Math.sqrt(1 - z * z), u = 1.1 * s * cos(a), v = 0.74 * s * sin(a) * (1 - 0.25 * abs(u)); return v3(u * cos(G) - v * sin(G), u * sin(G) + v * cos(G), 0.46 * z) })
  const k = polida(pts, 0.014, 80)
  const m = materia({ color: '#fff', roughness: 0.17, clearcoat: 1, clearcoatRoughness: 0.04, unif: { ...comRuido(), ...k.unif }, norm: 'polido(p, .012)', rel: '.006 * fbt(p * 9.)',
    glob: `${RUIDO} ${k.glob} vec2 faceta(vec3 p){ float m = -9., q = -9., id = 0.; for (int i = 0; i < ${k.Q}; i++) { float e = dot(PL[i].xyz, p) - PL[i].w; if (e > m) { q = m; m = e; id = float(i); } else q = max(q, e); } return vec2(m - q, fract(sin(id * 12.99) * 437.58)); }`,
    cor: 'vec2 fa = faceta(p); float f = fbt(p * 2.2 + fbt(p * 4.) * 1.8); cor = mix(vec3(.075,.085,.095), vec3(.40,.43,.44), smoothstep(.25, .75, f)) * (.55 + .85 * fa.y); cor = mix(cor, vec3(.56,.60,.62), smoothstep(.60, .72, fbt(p * 5. + 9.)) * .5); cor *= 1. - .4 * smoothstep(.62, .67, fbt(p * 26.)); cor = mix(cor, vec3(.62,.66,.68), smoothstep(.006, .0, fa.x) * .30);',
    emis: 'float b = pow(clamp(dot(N, normalize(vec3(.30, .10, .9))), 0., 1.), 5.) * smoothstep(.35, .75, fbt(p * 2.6 + N * .9)); luz += mix(vec3(.10,.26,.55), vec3(.45,.55,.62), b) * b * .55;' })
  return grupo(malha(k.g, m))
}

function sol() { // cornalina polida: cúpula com a espiral e pontas lapidadas
  const n = 7, dir = Array.from({ length: n }, (_, i) => { const a = PI / 2 - 0.12 + (i * 2 * PI) / n; return [cos(a), sin(a)] })
  const f = (x, y, z) => { let d = 9; for (const [a, b] of dir) { const u = x * a + y * b, v = abs(-x * b + y * a), h = 1 - (u - 0.45) / 0.66; d = min(d, max((Math.sqrt(v * v * 0.61 + 0.0012) + Math.sqrt(z * z * 0.9 + 0.0012)) * 0.8 - 0.225 * h, 0.3 - u) * 0.85) } return smin(elip(x, y, z, 0, 0, 0, 0.62, 0.62, 0.5), d - 0.03, 0.06) }
  const m = materia({ color: '#fff', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.04,
    unif: comRuido(), glob: RUIDO + ' float espiral(vec3 p){ float r = length(p.xy); float e = abs(fract(r / .19 - atan(p.y, p.x * sign(p.z)) / 6.28318) - .5) * .19; return smoothstep(.052, .088, e) * smoothstep(.55, .50, r) * smoothstep(.02, .06, r); }',
    rel: '-.035 * espiral(p) + .002 * fbt(p * 16.)', cor: 'float f = fbt(p * 2.6 + fbt(p * 4.) * 1.8), ve = 1. - smoothstep(.0, .04, abs(fbt(p * 3. + 2.) - .5)); cor = mix(vec3(.50,.045,.004), vec3(.98,.25,.02), f * 1.15); cor = mix(cor, vec3(1.,.55,.18), ve * .38); cor = mix(cor, vec3(1.,.42,.06), smoothstep(.60, 1.05, length(p.xy)) * .45); cor *= 1. - .62 * espiral(p);',
    emis: 'vec3 R = refract(-V, N, .7); vec3 L = est(normalize(vec3(R.x, -R.y, -R.z)), .4); luz += cor * (L * .10 + pow(clamp(dot(N, normalize(vec3(.5, -.75, .25))), 0., 1.), 1.5) * .55 + .05);' })
  return grupo(malha(superficie(f, [-1.16, -1.16, -0.56], [1.16, 1.16, 0.56], 120), m))
}

/** A pedra deitada na diagonal, com a ponta de cima para a direita, como nos jogos. */
const inclinada = (f) => () => { const g = grupo(f()); g.rotation.z = -0.72; return grupo(g) }

/** [modelo, giro inicial, inclinação], pelo nome do sprite do item. */
export const PEDRAS = { 'fire-stone': [inclinada(fogo), -18, 6], 'water-stone': [inclinada(agua), -18, 6], 'thunder-stone': [inclinada(trovao), -18, 6], 'leaf-stone': [inclinada(folha), -24, 8], 'moon-stone': [inclinada(lua), -20, 8], 'sun-stone': [sol, -22, 8], 'shiny-stone': [inclinada(brilho), -18, 6], 'dusk-stone': [inclinada(crepusculo), -18, 6], 'dawn-stone': [inclinada(alvorada), -18, 6], 'ice-stone': [inclinada(gelo), -18, 6] }
export { agua, fogo, gema, trovao }
