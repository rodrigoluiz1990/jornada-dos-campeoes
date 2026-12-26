// Base dos modelos realistas: material físico com relevo/cor por ponto (GLSL), malha a partir de distância (surface nets), tubos afinados.
import * as T from 'three'
export { T }
export const tempo = { value: 0 }

/** Ruído, células e o estúdio de luz (só caixas de luz, sem paisagem), usados pelos materiais e pela mega pedra. */
export const GLSL = `
float h1(vec3 p){ p=fract(p*.3183099+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
vec3 h3(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453); }
float ru(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*ru(p); p=p*2.03+7.1; a*=.5; } return s; }
vec3 cel(vec3 x){ vec3 i=floor(x),f=fract(x); float a=9.,b=9.,id=0.; for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int l=-1;l<=1;l++){ vec3 g=vec3(l,j,k),o=h3(i+g); float d=length(g+o-f); if(d<a){b=a;a=d;id=o.x;}else if(d<b)b=d; } return vec3(a,b-a,id); }
float faixa(float v,float a,float b,float s){ return smoothstep(a-s,a+s,v)*(1.-smoothstep(b-s,b+s,v)); }
vec3 est(vec3 d,float s){ float l=.10+.42*smoothstep(-.7,1.,d.y);
  float j=faixa(d.x,-.78,-.12,s)*faixa(d.y,.28,.86,s)*step(-.2,d.z+.6); float f=faixa(d.x,.62,.80,s)*faixa(d.y,-.35,.62,s); float b=faixa(d.x,-.45,.5,s*2.)*faixa(d.y,-.98,-.74,s*2.);
  return vec3(l)+vec3(1.,.985,.96)*j*3.2+vec3(.86,.93,1.)*f*1.9+vec3(.9,.95,1.)*b*.7; }
`

/** Material físico. rel: altura (vec3 p, vec2 u); cor: muda `cor`; emis: soma em `luz` (tem p, n, N, V, nv, u, t); glob: funções GLSL usadas neles; unif: os uniforms delas; norm: a normal por ponto, no lugar da normal da malha. */
export function materia({ rel = '0.', forca = 1, cor = '', emis = '', rug = '', glob = '', norm = '', unif = {}, ...fis }) {
  const m = new T.MeshPhysicalMaterial({ envMapIntensity: .72, ...fis })
  const usaRel = rel !== '0.' || norm, normal = norm ? 'normalLocal' : 'normalize(vNo)'
  m.onBeforeCompile = (s) => {
    s.uniforms.tempo = tempo; Object.assign(s.uniforms, unif)
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vP; varying vec3 vNo; varying vec2 vU;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vNo = normal; vU = uv;')
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vP; varying vec3 vNo; varying vec2 vU; uniform float tempo; uniform mat3 normalMatrix; vec3 normalLocal; ${GLSL}
      ${glob}
      float rel(vec3 p, vec2 u){ return ${rel}; }`)
      .replace('#include <color_fragment>', `#include <color_fragment>
      { vec3 p = vP; vec2 u = vU; float t = tempo; vec3 cor = diffuseColor.rgb; float alt = rel(p, u); ${cor} diffuseColor.rgb = max(cor, 0.); }`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor = roughness; { vec3 p = vP; vec2 u = vU; float r = roughnessFactor; ${rug} roughnessFactor = clamp(r, .03, 1.); }`)
      .replace('#include <normal_fragment_maps>', usaRel ? `{ vec3 p = vP; vec2 u = vU; ${norm ? `normalLocal = ${norm};` : ''} vec3 no = ${normal}; float a0 = rel(p, u);
        vec3 dx = dFdx(p), dy = dFdy(p); float ax = rel(p + dx, u + dFdx(u)) - a0, ay = rel(p + dy, u + dFdy(u)) - a0;
        vec3 r1 = cross(dy, no), r2 = cross(no, dx); float det = dot(dx, r1); vec3 g = (abs(det) > 1e-12) ? sign(det) * (ax * r1 + ay * r2) / max(abs(det), 1e-9) : vec3(0.);
        g *= min(1., 2.5 / max(length(g) * ${forca.toFixed(3)}, 1e-5)); vec3 q = normalize(no - ${forca.toFixed(3)} * g);
        normal = normalize(normalMatrix * q) * faceDirection; }` : '')
      .replace('#include <clearcoat_normal_fragment_begin>', norm ? 'vec3 clearcoatNormal = normal;' : '#include <clearcoat_normal_fragment_begin>')
      .replace('#include <emissivemap_fragment>', `{ vec3 p = vP; vec2 u = vU; float t = tempo; vec3 n = ${normal}; vec3 N = normal; vec3 V = normalize(vViewPosition); float nv = clamp(dot(N, V), 0., 1.); vec3 cor = diffuseColor.rgb; vec3 luz = vec3(0.); ${emis} totalEmissiveRadiance += luz; }`)
  }
  m.customProgramCacheKey = () => rel + forca + cor + emis + rug + glob + norm
  return m
}

/** Vidro/gel colorido: a luz do estúdio atravessa a peça (refratada) e sai tingida; junta-se embaixo, do lado oposto à luz. */
export const vidro = (k = 1, ior = 1.35) => `{ vec3 R = refract(-V, N, 1. / ${ior.toFixed(2)}); vec3 S = vec3(R.x, -R.y, R.z); vec3 L = est(normalize(S + vec3(0., 0., .25)), .35); float contra = pow(clamp(dot(N, normalize(vec3(.5, -.75, .25))), 0., 1.), 1.5); luz += cor * (L * .34 + contra * 1.25 + .10) * ${k.toFixed(2)}; }`

export const v3 = (x, y, z) => new T.Vector3(x, y, z)
export const malha = (g, m, pos, rot, esc) => { const o = new T.Mesh(g, m); if (pos) o.position.set(...pos); if (rot) o.rotation.set(...rot); if (esc) o.scale.set(...(typeof esc === 'number' ? [esc, esc, esc] : esc)); return o }
export const grupo = (...f) => { const g = new T.Group(); if (f.length) g.add(...f.flat()); return g }
export function sorteador(s) { return () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }

// distâncias
const { hypot, min, max, abs } = Math
export const smin = (a, b, k) => { const h = max(k - abs(a - b), 0) / k; return min(a, b) - h * h * k * 0.25 }
export const smax = (a, b, k) => -smin(-a, -b, k)
export const elip = (x, y, z, cx, cy, cz, a, b, c) => { x -= cx; y -= cy; z -= cz; const k0 = hypot(x / a, y / b, z / c), k1 = hypot(x / a / a, y / b / b, z / c / c); return k1 < 1e-9 ? -min(a, b, c) : (k0 * (k0 - 1)) / k1 }
export const caps = (x, y, z, a, b, r1, r2 = r1) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2]; const h = min(1, max(0, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))); return hypot(px - bx * h, py - by * h, pz - bz * h) - (r1 + (r2 - r1) * h) }

/** Malha da superfície f=0 dentro da caixa (surface nets), com a normal pelo gradiente. */
export function superficie(f, lo, hi, n = 84) {
  const L = max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]) / n, N = [0, 1, 2].map((i) => Math.ceil((hi[i] - lo[i]) / L) + 1), [A, B, C] = N
  const v = new Float32Array(A * B * C), at = (i, j, k) => i + A * (j + B * k)
  for (let k = 0; k < C; k++) for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) v[at(i, j, k)] = f(lo[0] + i * L, lo[1] + j * L, lo[2] + k * L)
  const idv = new Int32Array(A * B * C).fill(-1), P = [], I = []
  for (let k = 0; k < C - 1; k++) for (let j = 0; j < B - 1; j++) for (let i = 0; i < A - 1; i++) {
    let s = [0, 0, 0], q = 0
    for (let e = 0; e < 12; e++) {
      const ax = e >> 2, a = (e >> 1) & 1, b = e & 1, o = [0, 0, 0]; o[(ax + 1) % 3] = a; o[(ax + 2) % 3] = b; const p = [...o]; p[ax] = 1
      const v0 = v[at(i + o[0], j + o[1], k + o[2])], v1 = v[at(i + p[0], j + p[1], k + p[2])]
      if (v0 < 0 !== v1 < 0) { const t = v0 / (v0 - v1); o[ax] = t; s[0] += o[0]; s[1] += o[1]; s[2] += o[2]; q++ }
    }
    if (q) { idv[at(i, j, k)] = P.length / 3; P.push(lo[0] + (i + s[0] / q) * L, lo[1] + (j + s[1] / q) * L, lo[2] + (k + s[2] / q) * L) }
  }
  for (let k = 1; k < C - 1; k++) for (let j = 1; j < B - 1; j++) for (let i = 1; i < A - 1; i++) {
    const v0 = v[at(i, j, k)]
    for (let ax = 0; ax < 3; ax++) {
      const d = [0, 0, 0]; d[ax] = 1; const v1 = v[at(i + d[0], j + d[1], k + d[2])]
      if (v0 < 0 === v1 < 0) continue
      const u = [0, 0, 0], w = [0, 0, 0]; u[(ax + 1) % 3] = 1; w[(ax + 2) % 3] = 1
      const a = idv[at(i, j, k)], b = idv[at(i - u[0], j - u[1], k - u[2])], c = idv[at(i - u[0] - w[0], j - u[1] - w[1], k - u[2] - w[2])], e = idv[at(i - w[0], j - w[1], k - w[2])]
      if (min(a, b, c, e) < 0) continue
      I.push(...(v0 < 0 ? [a, b, c, a, c, e] : [a, c, b, a, e, c]))
    }
  }
  const g = new T.BufferGeometry(), Nn = new Float32Array(P.length), h = L * 0.6
  for (let i = 0; i < P.length; i += 3) {
    let [x, y, z] = [P[i], P[i + 1], P[i + 2]], gx, gy, gz, l
    for (let r = 0; r < 2; r++) { gx = f(x + h, y, z) - f(x - h, y, z); gy = f(x, y + h, z) - f(x, y - h, z); gz = f(x, y, z + h) - f(x, y, z - h); l = hypot(gx, gy, gz) || 1; const d = max(-L, min(L, (f(x, y, z) * 2 * h) / l)); x -= (gx / l) * d; y -= (gy / l) * d; z -= (gz / l) * d }
    P[i] = x; P[i + 1] = y; P[i + 2] = z; Nn[i] = gx / l; Nn[i + 1] = gy / l; Nn[i + 2] = gz / l
  }
  g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(Nn, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I)
  return g
}

/** Tubo ao longo dos pontos, com raio r(t) e achatamento opcional; uv = (comprimento, volta). */
export function tubo(pts, r, seg = 120, lados = 20) {
  const c = new T.CatmullRomCurve3(pts.map((p) => v3(...p))), F = c.computeFrenetFrames(seg, false), P = [], N = [], U = [], I = []
  for (let i = 0; i <= seg; i++) {
    const t = i / seg, o = c.getPointAt(t), R = typeof r === 'function' ? r(t) : r
    for (let j = 0; j <= lados; j++) { const a = (j / lados) * Math.PI * 2, n = F.normals[i].clone().multiplyScalar(-Math.cos(a)).addScaledVector(F.binormals[i], Math.sin(a)); P.push(o.x + n.x * R, o.y + n.y * R, o.z + n.z * R); N.push(n.x, n.y, n.z); U.push(t, j / lados) }
  }
  for (let i = 0; i < seg; i++) for (let j = 0; j < lados; j++) { const a = i * (lados + 1) + j, b = a + lados + 1; I.push(a, b, a + 1, b, b + 1, a + 1) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.curva = c; g.quadros = F
  return g
}

/** Superfície por função (s, t) → [x, y, z], com uv = (s, t). */
export function folhaDe(f, a = 60, b = 30) {
  const P = [], U = [], I = []
  for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) { P.push(...f(i / a, j / b)); U.push(i / a, j / b) }
  for (let i = 0; i < a; i++) for (let j = 0; j < b; j++) { const q = i * (b + 1) + j; I.push(q, q + b + 1, q + 1, q + b + 1, q + b + 2, q + 1) }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g
}
export function semIndice(g) { const n = g.toNonIndexed(); n.computeVertexNormals(); if (!n.attributes.uv) n.setAttribute('uv', new T.Float32BufferAttribute(new Float32Array((n.attributes.position.count) * 2), 2)); return n }

/** Ambiente de estúdio: caixas de luz sobre fundo cinza, sem objetos. */
export function estudio(renderer) {
  const c = new T.Scene(), p = new T.PMREMGenerator(renderer)
  c.add(new T.Mesh(new T.SphereGeometry(20, 32, 16), new T.ShaderMaterial({ side: T.BackSide, vertexShader: 'varying vec3 d; void main(){ d = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }', fragmentShader: `varying vec3 d; ${GLSL} void main(){ gl_FragColor = vec4(est(normalize(d), .06) * 1.15, 1.); }` })))
  return p.fromScene(c, 0.01).texture
}
