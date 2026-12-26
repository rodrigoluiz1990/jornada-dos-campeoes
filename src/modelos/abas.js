// Os 7 ícones das abas da Loja e da Mochila no Realista: objetos atuais, modelados por inteiro (giram 360 graus).
import { T, materia, malha, grupo, smin, elip, superficie, tubo, folhaDe } from './base.js'
import { aco, bola, caixa, cil, extrudar, ouro, plastico, poligono, torno } from './menu.js'
import { agua, fogo, trovao } from './pedras.js'
import { tm as cd } from './itens.js'
const { sin, cos, PI, max, abs, hypot } = Math

function cura() { // spray de Poção
  const roxo = plastico('#7d3fc4', { roughness: 0.16, clearcoat: 1 }), claro = plastico('#f3f1f8', { roughness: 0.25 }), cinza = plastico('#c9c3dc', { roughness: 0.3 })
  const corpo = torno([[0.0001, -1.05], [0.5, -1.05], [0.6, -0.98], [0.63, -0.85], [0.63, -0.1], [0.58, 0.12], [0.42, 0.3], [0.27, 0.4], [0.24, 0.5], [0.0001, 0.5]], roxo); corpo.scale.z = 0.72
  const faixa = torno([[0.63, -0.86], [0.645, -0.84], [0.645, -0.2], [0.63, -0.18]], claro); faixa.scale.z = 0.72
  const g = grupo(corpo, faixa, torno([[0.0001, 0.42], [0.3, 0.42], [0.31, 0.46], [0.31, 0.6], [0.28, 0.64], [0.0001, 0.64]], materia({ color: '#f3f1f8', roughness: 0.3, rel: '.012 * smoothstep(-.2, .4, sin(atan(p.z, p.x) * 34.))' })))
  // cabeça do spray, bico e gatilho (o bico aponta para a esquerda)
  g.add(extrudar(poligono([[-0.52, 0.86], [-0.5, 1.06], [0.12, 1.14], [0.4, 1.02], [0.46, 0.84], [0.3, 0.72], [0.2, 0.6], [-0.2, 0.6], [-0.24, 0.78]]), 0.36, 0.07, claro), cil(0.085, 0.1, 0.14, roxo, [-0.57, 0.96, 0], [0, 0, PI / 2]), cil(0.03, 0.03, 0.02, plastico('#1b1524'), [-0.645, 0.96, 0], [0, 0, PI / 2]))
  g.add(extrudar(poligono([[-0.42, 0.84], [-0.27, 0.82], [-0.3, 0.6], [-0.4, 0.4], [-0.56, 0.27], [-0.62, 0.33], [-0.5, 0.5], [-0.45, 0.66]]), 0.17, 0.05, cinza))
  // a cruz roxa nos dois lados
  for (const s of [-1, 1]) g.add(caixa(0.4, 0.14, 0.05, 0.02, roxo, [0, -0.52, s * 0.462]), caixa(0.14, 0.4, 0.05, 0.02, roxo, [0, -0.52, s * 0.462]))
  return g
}

function pokebolas() { // Poké, Great e Ultra Ball
  const great = 'cor = abs(p.y) < .072 ? vec3(.018) : p.y < 0. ? vec3(.86,.87,.88) : (abs(abs(p.x) - .60) < .15 && p.y > .22) ? vec3(.74,.022,.022) : vec3(.02,.16,.62);'
  const ultra = 'cor = abs(p.y) < .072 ? vec3(.018) : p.y < 0. ? vec3(.86,.87,.88) : (abs(abs(p.x) - .52) < .13 || (abs(p.x) < .52 && abs(p.z - .12) < .14)) ? vec3(.95,.62,.02) : vec3(.022,.023,.028);'
  return grupo(bola(0.72, [0, -0.2, 0.5], [0.05, 0, 0]), bola(0.6, [-0.7, 0.36, -0.35], [0.25, -0.3, 0.12], great), bola(0.6, [0.7, 0.36, -0.35], [0.25, 0.3, -0.12], ultra))
}

function batalha() { // escudo com duas espadas cruzadas
  const forma = (k) => { const f = new T.Shape(); f.moveTo(0, 0.86 * k); f.quadraticCurveTo(0.36 * k, 0.72 * k, 0.72 * k, 0.7 * k); f.bezierCurveTo(0.76 * k, 0.02 * k, 0.56 * k, -0.6 * k, 0, -0.96 * k); f.bezierCurveTo(-0.56 * k, -0.6 * k, -0.76 * k, 0.02 * k, -0.72 * k, 0.7 * k); f.quadraticCurveTo(-0.36 * k, 0.72 * k, 0, 0.86 * k); return f }
  const verm = materia({ color: '#fff', roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08, cor: 'cor = vec3(.62,.018,.028); if (abs(p.x) < .1) cor = vec3(.88);' })
  const g = grupo(), escudo = grupo(extrudar(forma(1), 0.2, 0.06, aco({ roughness: 0.24 })), extrudar(forma(0.84), 0.27, 0.04, verm), bola(0.25, [0, 0.03, 0.12]), virarBola(bola(0.25, [0, 0.03, -0.12])))
  escudo.scale.setScalar(0.86); g.add(escudo)
  for (const s of [-1, 1]) {
    const e = grupo(extrudar(poligono([[-0.105, -0.55], [0.105, -0.55], [0.095, 1.12], [0, 1.4], [-0.095, 1.12]]), 0.09, 0.043, aco({ color: '#e6ebf2', roughness: 0.12 })), caixa(0.62, 0.11, 0.16, 0.05, ouro(), [0, -0.6, 0]), cil(0.062, 0.062, 0.42, materia({ color: '#23272e', roughness: 0.6, rel: '.012 * sin(p.y * 90. + atan(p.z, p.x))' }), [0, -0.84, 0]), malha(new T.SphereGeometry(0.105, 32, 20), ouro(), [0, -1.1, 0]))
    e.scale.set(1.25, 1.12, 1.1); e.rotation.z = s * 0.86; e.position.set(s * 0.12, -0.02, s > 0 ? -0.24 : -0.36); g.add(e)
  }
  return g
}
const virarBola = (b) => { b.rotation.y = PI; return b }

/** Folha com nervuras, curvada para baixo; nasce em `pos` e aponta para +x antes de girar. */
function folha(pos, rot, L = 0.6, w = 0.2) {
  const m = materia({ color: '#4aa234', roughness: 0.42, clearcoat: 0.3, side: T.DoubleSide, rel: '.012 * smoothstep(.75, 1., abs(sin((u.x * 9. - abs(u.y - .5) * 5.) * 3.1416))) - .02 * smoothstep(.06, .0, abs(u.y - .5))', cor: 'cor *= .75 + .5 * fbm(p * 7.); cor = mix(cor, vec3(.42,.66,.22), smoothstep(.05, .0, abs(u.y - .5)) * .7);' })
  return malha(folhaDe((s, t) => { const k = w * Math.pow(max(sin(PI * Math.pow(s, 0.8)), 0), 0.8), y = (t - 0.5) * 2; return [s * L, 0.16 * sin(s * 2.6) + 0.07 * abs(y) * k * 4, y * k] }, 50, 16), m, pos, rot)
}

function bagas() { // Oran, Sitrus e Pecha
  const poros = (c, o) => materia({ color: c, roughness: 0.3, clearcoat: 0.7, clearcoatRoughness: 0.15, rel: '-.006 * smoothstep(.16, .05, cel(p * 11.).x)', cor: 'cor *= .74 + .5 * fbm(p * 3.); cor = mix(cor, cor * 1.5 + .05, smoothstep(.14, .05, cel(p * 11.).x) * .45);', ...o })
  const oran = superficie((x, y, z) => { const a = Math.atan2(z, x), r = hypot(x, z); return elip(x, y, z, 0, 0, 0, 0.56, 0.53, 0.56) + 0.14 * Math.exp(-((r / 0.17) ** 2)) * (y > 0 ? 1 : 0) - 0.045 * Math.exp(-(((r - 0.2) / 0.07) ** 2)) * (0.6 + 0.4 * cos(a * 5)) * (y > 0 ? 1 : 0) }, [-0.66, -0.62, -0.66], [0.66, 0.68, 0.66], 72)
  const sitrus = superficie((x, y, z) => { const a = Math.atan2(z, x); return smin(elip(x, y, z, 0, -0.16, 0, 0.5, 0.48, 0.5), elip(x, y, z, 0, 0.34, 0, 0.25, 0.36, 0.25), 0.4) - 0.022 * cos(a * 5) * max(0, 1 - abs(y + 0.1)) }, [-0.62, -0.75, -0.62], [0.62, 0.82, 0.62], 72)
  const pecha = superficie((x, y, z) => { const sulco = 0.09 * Math.exp(-((x / 0.09) ** 2)) * (z > 0 ? 1 : 0.6); return smin(elip(x, y, z, 0, 0.02, 0, 0.45, 0.42, 0.43), elip(x, y, z, 0, -0.34, 0, 0.1, 0.17, 0.1), 0.3) + sulco * max(0, 0.9 - abs(y)) }, [-0.56, -0.62, -0.56], [0.56, 0.56, 0.56], 68)
  const cabo = materia({ color: '#6d4a24', roughness: 0.8, rel: '.01 * fbm(p * 40.)' }), g = grupo()
  g.add(malha(sitrus, poros('#f5c21a'), [0.46, 0.34, -0.22], [0, 0.3, -0.16]), malha(tubo([[0.57, 1.0, -0.22], [0.6, 1.16, -0.2], [0.7, 1.27, -0.16]], 0.035, 30, 12), cabo), folha([0.6, 1.1, -0.2], [0, 0.5, 0.05], 0.55, 0.17))
  g.add(malha(oran, poros('#2458c9'), [-0.5, -0.1, 0.12], [0.42, 0, 0.16]), folha([-0.62, 0.36, -0.02], [0, 2.7, 0.1], 0.6, 0.19), folha([-0.5, 0.42, -0.1], [0, 1.2, 0.5], 0.5, 0.16))
  g.add(malha(pecha, poros('#f17fa6', { rel: '.004 * fbm(p * 40.)', cor: 'cor = mix(vec3(.86,.07,.22), vec3(.96,.33,.40), smoothstep(-.45, .4, p.y + .3 * fbm(p * 3.)));', roughness: 0.5, clearcoat: 0.2 }), [0.34, -0.42, 0.56], [0.1, -0.25, -0.1]), malha(tubo([[0.37, -0.06, 0.56], [0.4, 0.06, 0.58], [0.46, 0.12, 0.62]], 0.028, 24, 10), cabo), folha([0.38, 0.02, 0.58], [0, -0.4, 0.05], 0.44, 0.14))
  return g
}

function tm() { // dois CDs de TM
  const disco = (tipo, pos, rot) => { const g = cd(tipo); g.position.set(...pos); g.rotation.set(...rot); return g }
  return grupo(disco('fire', [-0.3, -0.2, 0.22], [0, 0, 0]), disco('water', [0.4, 0.3, -0.22], [0, 0, 0]))
}

function evolucao() { // pedras da Água, do Fogo e do Trovão
  const pedra = (m, k, pos, rot) => { m.scale.setScalar(k); m.position.set(...pos); m.rotation.set(...rot); return m }
  return grupo(pedra(fogo(), 0.84, [0.05, -0.42, 0.45], [0, 0, -0.72]), pedra(agua(), 0.8, [-0.66, 0.42, -0.25], [0, 0.15, -0.72]), pedra(trovao(), 0.8, [0.78, 0.46, -0.25], [0, -0.15, -0.72]))
}

function adornos() { // laço de cetim
  const cetim = (o) => materia({ color: '#e0245e', roughness: 0.34, sheen: 1, sheenColor: '#ff9dbd', sheenRoughness: 0.35, side: T.DoubleSide, rel: '.012 * fbm(vec3(u.x * 5., u.y * 26., 1.))', cor: 'float b = abs(u.y - .5); cor *= .8 + .3 * fbm(p * 3.); if (b > .405 && b < .455) cor = vec3(.98,.72,.28);', ...o })
  const alca = (s) => folhaDe((a, t) => { const k = (1 - cos(2 * PI * a)) / 2, y = t - 0.5, X = 1.12 * Math.pow(k, 0.72); return [s * X, y * (0.34 + 0.86 * Math.pow(k, 0.7)) + 0.12 * k + 0.1 * y * y * k, 0.34 * sin(2 * PI * a) * (1 - 0.45 * abs(y) * 2 * k) + 0.05 * sin(y * 20) * (1 - k) * (sin(2 * PI * a) >= 0 ? 1 : -1)] }, 110, 44)
  const ponta = (s) => folhaDe((a, t) => { const y = t - 0.5, L = a * (1.2 - 0.2 * (1 - 2 * abs(y))); return [s * (0.06 + 0.52 * L) + y * (0.26 + 0.3 * a), -0.05 - 1.02 * L + s * y * 0.26, -0.08 + 0.1 * sin(L * 5 + s) + 0.03 * sin(y * 16) * (1 - a)] }, 70, 30)
  const g = grupo(); for (const s of [-1, 1]) g.add(malha(alca(s), cetim()), malha(ponta(s), cetim()))
  g.add(malha(superficie((x, y, z) => elip(x, y, z, 0, 0, 0, 0.24, 0.29, 0.25) + 0.012 * sin(x * 42), [-0.32, -0.36, -0.32], [0.32, 0.36, 0.32], 50), cetim({ cor: '', rel: '0.' })), bola(0.2, [0, 0, 0.18])); return g
}

/** [modelo, giro inicial, inclinação] */
export const ABAS = { cura: [cura, -28, 8], pokebolas: [pokebolas, -10, 10], batalha: [batalha, -22, 6], bagas: [bagas, -14, 16], tm: [tm, -30, 8], evolucao: [evolucao, -12, 8], adornos: [adornos, -20, 8] }
