// Cenas dos modelos do Realista num renderizador: objetos (tipos e insígnias), a mega pedra e a chama do Fogo.
import { T, tempo, estudio, GLSL } from './base.js'
import { TIPOS } from './tipos.js'
import { MENU } from './menu.js'
import { ABAS } from './abas.js'
import { PEDRAS } from './pedras.js'
import { ITENS } from './itens.js'
import { SIMBOLOS } from './simbolos.js'
import { PREDIOS } from './predios.js'
import { insignia } from './insignia.js'
import CORES from './cores_megas.json'
const rad = (a) => (a * Math.PI) / 180
export { tempo, TIPOS, MENU, ABAS, PEDRAS, ITENS, SIMBOLOS, PREDIOS, CORES }

export function criarCenas(r) {
  r.setPixelRatio(1); r.setClearColor(0, 0); r.toneMapping = T.NeutralToneMapping; r.toneMappingExposure = .86
  const env = estudio(r)
  function cenaObjeto(f, giro, inc) {
    const c = new T.Scene(), o = f(), pivo = new T.Group(); c.environment = env
    o.updateMatrixWorld(true); const cx = new T.Box3().setFromObject(o), m = cx.getCenter(new T.Vector3()); let R = 0; const v = new T.Vector3()
    o.traverse((k) => { if (!k.isMesh) return; const p = k.geometry.attributes.position; for (let i = 0, k1 = p.count < 3000 ? 1 : 3; i < p.count; i += k1) R = Math.max(R, v.fromBufferAttribute(p, i).applyMatrix4(k.matrixWorld).distanceTo(m)) })
    o.position.sub(m); pivo.add(o); c.add(pivo); const cam = new T.PerspectiveCamera(20, 1, 0.1, 100); cam.position.z = (R * 1.02) / Math.sin(rad(10))
    const k = new T.DirectionalLight('#fff4e4', 1.9), b = new T.DirectionalLight('#9fc4ff', 1.1); k.position.set(-3, 4, 4); b.position.set(4, -1, -3); c.add(k, b, new T.HemisphereLight('#dfeaff', '#4a4038', 0.35))
    return { giro, inc, preparar: () => r.compileAsync(c, cam), soltar: () => o.traverse((k) => { k.geometry?.dispose(); for (const v of Object.values(k.material ?? {})) if (v?.isTexture) v.dispose(); k.material?.userData.texturas?.forEach((x) => x.dispose()); k.material?.dispose() }), pintar: (gy, gx) => { pivo.rotation.set(rad(gx), rad(gy), 0); r.render(c, cam) } }
  }

  // ---- mega pedra: esfera de vidro calculada por ponto, com a fita 3D dentro
  const camO = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), cenaM = new T.Scene()
  const uni = { corpo: { value: new T.Vector3() }, larga: { value: new T.Vector3() }, listra: { value: new T.Vector3() }, giro: { value: new T.Matrix3() }, px: { value: 0.01 } }
  cenaM.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: uni, transparent: true, blending: T.NoBlending, depthTest: false, vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
varying vec2 q; uniform vec3 corpo, larga, listra; uniform mat3 giro; uniform float px; ${GLSL}
const float ESC = .66, IOR = 1.45;
vec2 fita(vec3 P){ vec3 p = giro * P / ESC; float y = -p.y, t = clamp((y + .8) / 1.6, 0., 1.); float th = 3.14159 * (1.04 - 1.10 * pow(t, 1.05)); float s0 = max(sin(3.14159 * t), 0.);
    float w = .40 * pow(s0, .75) * (.82 + .3 * t) + .004; float x = p.x + .15 * sin(6.28318 * (t - .02)); float c = cos(th), s = sin(th); float a = x * c + p.z * s, b = -x * s + p.z * c + .16 * min(a * a, w * w) / (w + .05);
    float e = .085 * sqrt(s0) + .004; float k0 = length(vec2(a / w, b / e)), k1 = length(vec2(a / (w * w), b / (e * e))) + 1e-6; return vec2(max(k0 * (k0 - 1.) / k1 * .7, abs(y) - .82) * ESC, a / w); }
float fres(float c){ float r0 = .0337; return r0 + (1. - r0) * pow(1. - clamp(c, 0., 1.), 5.); }
void main(){
    vec2 v = q / .985; float rr = length(v); if (rr > 1.02) { gl_FragColor = vec4(0.); return; }
    float C = 4.5, k = 1. / sqrt(C * C - 1.); vec2 w = v * min(1., .9995 / max(rr, 1e-6)); vec3 V = normalize(vec3(w * k, -1.)), O = vec3(0., 0., C); float b = dot(O, V); vec3 P = O + (-b - sqrt(max(b * b - (C * C - 1.), 0.))) * V, N = normalize(P);
    vec3 D = refract(V, N, 1. / IOR); float fim = -2. * dot(P, D); vec3 B = P + fim * D, S = refract(D, -B, IOR); if (dot(S, S) < .1) S = D; vec3 R = reflect(V, N); float F1 = fres(-dot(V, N));
    vec3 L = normalize(vec3(-.45, .62, .64)); float t = 0.; vec2 f; bool saiu = true;
    for (int i = 0; i < 110; i++) { f = fita(P + t * D); if (abs(f.x) < .0012) { saiu = false; break; } t += f.x > 0. ? max(f.x, .0014) * .6 : f.x * .6; if (t > fim) break; }
    float cob = (saiu || t > fim - .001) ? (t > fim - .001 ? 0. : 1. - smoothstep(.004, .02, f.x)) : 1.;
    // vidro com volume: a luz entra em cima à esquerda, atravessa e se junta na parede de trás, embaixo à direita; o meio fica fundo e escuro
    float g = max(max(corpo.r, corpo.g), corpo.b), med = dot(corpo, vec3(.3333)); vec3 tinta = clamp(med + (corpo - med) * 1.55, .010, 1.), funda = tinta * tinta / max(g, .05);
    float so = 1.; for (int i = 0; i < 16; i++) { float h = .06 + .095 * float(i); so = min(so, fita(B + L * h).x / (.05 + .13 * h)); } float som = .22 + .78 * smoothstep(-.05, .55, so);
    float ca = max(dot(normalize(B), -L), 0.), nl = dot(N, L); vec3 fundo = funda * .16 + mix(funda, tinta, .5) * pow(ca, 1.4) * .50;
    float nu = 0.; for (int i = 0; i < 7; i++) nu += fbm(giro * (P + D * fim * (float(i) + .5) / 7.) * 1.7 + 4.); fundo *= .62 + .80 * smoothstep(.36, .62, nu / 7.);          // a cor do vidro varia por dentro e gira junto
    fundo *= som; float bola = smoothstep(-.42, .98, nl); fundo = fundo * mix(.16, .85, bola) + mix(funda, tinta, .35 + .65 * bola) * .56 * pow(bola, 2.3); fundo *= 1. - .62 * smoothstep(.62, .97, rr);
    vec2 cv2 = v - vec2(.40, -.44); float lua = exp(-pow(length(vec2(dot(cv2, vec2(.707, -.707)) / .17, dot(cv2, vec2(.707, .707)) / .40)), 2.)); fundo += (tinta * 1.15 + .14 * g) * lua * .72 * mix(.35, 1., som);
    vec3 D3 = reflect(D, -B); float t2 = .02, ac = 0.; vec2 f2; float fim2 = -2. * dot(B, D3); for (int i = 0; i < 44; i++) { f2 = fita(B + D3 * t2); if (f2.x < .003) { ac = 1.; break; } t2 += max(f2.x, .004) * .75; if (t2 > fim2) break; }
    fundo = mix(fundo, mix(larga, listra, smoothstep(.31, .35, f2.y)) * .55 + fundo * .3, ac * .34);                                     // a fita refletida na parede de trás
    vec3 cor = fundo;
    if (cob > 0.) { vec3 p = P + t * D; vec2 e = vec2(.004, 0.); vec3 n = normalize(vec3(fita(p + e.xyy).x - fita(p - e.xyy).x, fita(p + e.yxy).x - fita(p - e.yxy).x, fita(p + e.yyx).x - fita(p - e.yyx).x)); float kf = smoothstep(.31, .35, f.y); vec3 c = pow(mix(larga, listra, kf), vec3(1.15)) + .008; float ld = clamp(dot(n, L), 0., 1.); vec3 H = normalize(L - D), rf = reflect(D, n);
      c = c * (.20 + 1.25 * ld + .16 * clamp(.5 + .5 * n.y, 0., 1.)) + pow(clamp(dot(n, H), 0., 1.), 80.) * .55 + vec3(.5) * fres(-dot(n, D)) * .3; float prof = clamp(.04 + .34 * (.40 - p.z), 0., .38); c *= mix(.50, 1.16, smoothstep(-.4, .9, nl)); cor = mix(cor, mix(c, fundo, prof), cob); }
    vec3 D2 = reflect(D, -B); cor += tinta * .05 * smoothstep(-.2, 1., -D2.y);               // brilho fraco na face de trás
    cor = cor * (1. - F1) + vec3(.5) * F1 * smoothstep(-.35, .9, dot(N, normalize(vec3(-.5, .8, .1))));
    vec2 bh = vec2((v.x + .40) * .86 + (v.y - .60) * .5, (v.y - .60) * .86 - (v.x + .40) * .5); float br = exp(-pow(length(bh / vec2(.20, .085)), 4.)); cor += vec3(1.) * br * mix(.45, .95, smoothstep(-.16, .16, bh.x + bh.y * 2.)) + vec3(1.) * exp(-pow(length((v - vec2(-.70, .30)) / vec2(.035, .055)), 2.)) * .7;
    float arco = exp(-pow((rr - .86) / .035, 2.)) * smoothstep(.55, .95, dot(normalize(v), normalize(vec2(.72, -.70)))); cor += (tinta * .6 + .4) * arco * .55;              // caixas de luz na face da frente
    float bo = exp(-pow((rr - .972) / .02, 2.)); cor += (tinta * .7 + .22) * bo * (.02 + .95 * smoothstep(.1, .95, dot(normalize(v), normalize(vec2(.72, -.70)))) + .45 * smoothstep(.5, 1., dot(normalize(v), normalize(vec2(-.6, .8))))); cor *= 1.04;
    cor = clamp((cor * (2.51 * cor + .03)) / (cor * (2.43 * cor + .59) + .14), 0., 1.); cor = pow(cor, vec3(1. / 2.2)); float al = 1. - smoothstep(1. - px * 1.5, 1. + px * .5, rr); gl_FragColor = vec4(cor * al, al); }` })))
  function cenaMega(id) {
    const [a, b, c] = CORES[id]
    return { giro: 0, inc: 0, pintar: (gy, gx) => { uni.corpo.value.set(...a); uni.larga.value.set(...b); uni.listra.value.set(...c); girar(gy, gx); uni.px.value = 2 / r.domElement.width; const tm = r.toneMapping; r.toneMapping = T.NoToneMapping; r.render(cenaM, camO); r.toneMapping = tm } }
  }

  // ---- fogo: chama volumétrica
  const cenaF = new T.Scene(), uniF = { giro: uni.giro, tempo }
  cenaF.add(new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: uniF, transparent: true, blending: T.NoBlending, depthTest: false, vertexShader: 'varying vec2 q; void main(){ q = position.xy; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `
varying vec2 q; uniform mat3 giro; uniform float tempo; ${GLSL}
float f3(vec3 p){ return .55 * ru(p) + .28 * ru(p * 2.1 + 3.) + .17 * ru(p * 4.3 + 9.); }
  // densidade: corpo em gota com línguas que sobem, torcem e se soltam
float dens(vec3 p, out float h){ h = (p.y + .98) / 2.; if (h < 0. || h > 1.06) return 0.; float t = tempo * 1.15; float s = h * h;
    vec3 w = vec3(f3(vec3(p.x * 1.5, p.y * 1.2 - t, p.z * 1.5)), 0., f3(vec3(p.z * 1.5 + 7., p.y * 1.2 - t, p.x * 1.5))) - .5; p.xz += w.xz * (.12 + .80 * h); float a = h * 1.9 + sin(t * .7) * .2; p.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.xz;
    float R = .60 * pow(clamp(h * 3.4, 0., 1.), .55) * pow(clamp(1.04 - h, 0., 1.), .62); float an = atan(p.z, p.x); float l = .5 + .5 * sin(an * 4. + h * 3. - t * .8 + 2. * ru(vec3(p.y * 1.4 - t, 2., 1.))); float r = length(p.xz) / max(R, .001);
    float n = f3(vec3(p.x * 3.4, p.y * 1.9 - t * 1.9, p.z * 3.4)); float lin = 1. - abs(2. * f3(vec3(p.x * 4.6, p.y * 1.5 - t * 1.6, p.z * 4.6)) - 1.);
    return clamp((1. - r * (.80 + .42 * l * smoothstep(.12, .6, h)) - (n - .32) * (.55 + 1.35 * h)) * 2.3 + (lin - .72) * .8 * smoothstep(.1, .5, h), 0., 1.); }
void main(){
    vec3 O = vec3(q * 1.09, 2.), D = vec3(0., 0., -1.); O.y += .02; vec4 s = vec4(0.); float j = h1(vec3(gl_FragCoord.xy, 1.)) * .018;
    for (int i = 0; i < 64; i++) { vec3 p = giro * (O + D * (1.0 + j + float(i) * .0325)); float h, d = dens(p, h); if (d < .004) continue; float k = d * (1.12 - .55 * h);
      vec3 c = mix(vec3(.42,.015,.0), vec3(.98,.12,.0), smoothstep(.04, .30, k)); c = mix(c, vec3(1.,.33,.01), smoothstep(.26, .60, k)); c = mix(c, vec3(1.,.66,.08), smoothstep(.56, .86, k)); c = mix(c, vec3(1.,.92,.50), smoothstep(.84, 1.08, k)); c = mix(c, vec3(.10,.22,.95), smoothstep(.10, .0, h) * .55 * (1. - smoothstep(.3, .8, k)));
      float a = 1. - exp(-(d * d * 7.5 + d * .7) * .115); s.rgb += (1. - s.a) * a * c * 1.18; s.a += (1. - s.a) * a; if (s.a > .985) break; }
    for (int i = 0; i < 12; i++) { vec3 r = h3(vec3(float(i), 3., 7.)); float v = fract(r.x + tempo * (.16 + .12 * r.y)); vec3 e = vec3((r.y - .5) * (.7 + v), -.2 + v * 1.25, (r.z - .5) * (.7 + v)); e.x += .08 * sin(tempo * 2. + r.z * 20.); e = e * giro; float b = exp(-pow(length(q * 1.09 - e.xy) / (.006 + .008 * r.z), 2.)) * sin(3.14 * v); s.rgb += vec3(1.,.55,.12) * b * (1. - s.a * .6); s.a = max(s.a, b); }
    vec3 c = s.rgb / max(s.a, 1e-4); c = pow(clamp(c, 0., 1.), vec3(1. / 2.2)); gl_FragColor = vec4(c * s.a, s.a); }` })))
  const girar = (gy, gx) => uni.giro.value.setFromMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(rad(gx), rad(gy), 0)).transpose())
  function cenaFogo() { return { giro: 0, inc: 0, pintar: (gy, gx) => { girar(gy, gx); const tm = r.toneMapping; r.toneMapping = T.NoToneMapping; r.render(cenaF, camO); r.toneMapping = tm } } }

  /** `dados`: o relevo da insígnia. pintar(giro, inclinação) desenha no renderizador; soltar libera a memória. */
  const nada = () => undefined
  return (tipo, id, dados) => {
    if (tipo === 'mega') return { soltar: nada, ...cenaMega(id) }
    if (tipo === 'menu') return cenaObjeto(...MENU[id])
    if (tipo === 'pedra') return cenaObjeto(...PEDRAS[id])
    if (tipo === 'predio') return cenaObjeto(...PREDIOS[id])
    if (tipo === 'simbolo') return cenaObjeto(...SIMBOLOS[id])
    if (tipo === 'item') return cenaObjeto(...ITENS[id])
    if (tipo === 'aba') return cenaObjeto(...ABAS[id])
    if (tipo === 'insignia') return cenaObjeto(() => insignia(dados), -24, 8)
    return id === 'fire' ? { soltar: nada, ...cenaFogo() } : cenaObjeto(...TIPOS[id])
  }
}
