import { GOLPE_DESESPERO, PODER_VARIAVEL, type Golpe } from '../data/golpes'
import { efeitoSegurado, itemInfo, megapedraSegurada, type EfeitoSegurar } from '../data/itens'
import { formaMega } from '../data/megas'
import { efetividade } from '../data/tipos'
import type { EstadoLado, LadoBatalha, LinhaBatalha, Pokemon } from './modelo'
import { calcularStatsBase, golpesDoPokemon } from './pokemon'
import { aleatorio, chance } from './util'

// Batalha simulada provisória: 1x1 em sequência; cada Pokémon usa, entre os golpes equipados,
// o que causaria mais dano (tipo, poder, precisão, STAB e se é físico ou especial). Golpes de
// status ainda não têm efeito e não são usados. Itens segurados têm efeito. Será substituída
// pelo sistema com tática e trocas.

export interface OpcoesBatalha {
  /** Multiplicador de dano para Pokémon do lado A (ex.: bônus de campo do ginásio). */
  bonusA?: (p: Pokemon) => number
  /** EXP que o Pokémon do lado A ganha ao nocautear este Pokémon do lado B (narrada na hora). */
  xpPorNocaute?: (derrotado: Pokemon) => number
}

export interface ResultadoSimulacao {
  vencedor: 'a' | 'b'
  linhas: LinhaBatalha[]
  /** HP final de cada Pokémon do lado A, na mesma ordem da equipe. */
  hpFinalA: number[]
  /** Índices dos Pokémon do lado A que chegaram a lutar. */
  participantesA: number[]
  /** EXP ganha por cada Pokémon do lado A (na ordem da equipe), somando os nocautes que ele fez. */
  xpA: number[]
  /** Quantos Pokémon do lado B cada Pokémon do lado A nocauteou. */
  nocautesA: number[]
}

const MAX_TURNOS = 300

const item = (p: Pokemon): EfeitoSegurar | null => efeitoSegurado(p.item)

function velocidade(p: Pokemon): number {
  return p.stats.vel * (item(p) === 'cachecolEscolhido' ? 1.5 : 1)
}

/** Ataque do atacante dividido pela defesa do defensor, conforme a categoria do golpe. */
function razaoStats(g: Golpe, atacante: Pokemon, defensor: Pokemon): number {
  if (g.categoria === 'fisico') return atacante.stats.atk / defensor.stats.def
  const defEsp = defensor.stats.defEsp * (item(defensor) === 'coleteDeAssalto' ? 1.5 : 1)
  return atacante.stats.atkEsp / defEsp
}

/** Multiplicador fixo do golpe: mesmo tipo do Pokémon (STAB) e itens que aumentam dano. */
function multiplicadorGolpe(g: Golpe, atacante: Pokemon): number {
  let m = atacante.tipos.includes(g.tipo) ? 1.5 : 1
  const it = item(atacante)
  if (it === 'faixaEscolhida' && g.categoria === 'fisico') m *= 1.5
  if (it === 'oculosEscolhidos' && g.categoria === 'especial') m *= 1.5
  if (it === 'orbeDaVida') m *= 1.3
  return m
}

const poder = (g: Golpe) => g.poder || PODER_VARIAVEL
const acerto = (g: Golpe) => (g.precisao ? g.precisao / 100 : 1)

function escolherGolpe(atacante: Pokemon, defensor: Pokemon): { golpe: Golpe; mult: number } {
  const valor = (g: Golpe, mult: number) => poder(g) * acerto(g) * mult * multiplicadorGolpe(g, atacante) * razaoStats(g, atacante, defensor)
  const dano = golpesDoPokemon(atacante).filter((g) => g.categoria !== 'status')
  return (dano.length ? dano : [GOLPE_DESESPERO])
    .map((golpe) => ({ golpe, mult: efetividade(golpe.tipo, defensor.tipos) }))
    .reduce((melhor, g) => (valor(g.golpe, g.mult) > valor(melhor.golpe, melhor.mult) ? g : melhor))
}

function calcularDano(atacante: Pokemon, defensor: Pokemon, golpe: Golpe, mult: number, bonus: number) {
  const fatorNivel = (2 * atacante.nivel) / 5 + 2
  const critico = chance(1 / 16)
  const base = (fatorNivel * poder(golpe) * razaoStats(golpe, atacante, defensor)) / 50 + 2
  const dano = base * multiplicadorGolpe(golpe, atacante) * mult * bonus * (critico ? 1.5 : 1) * aleatorio(0.85, 1)
  return { dano: mult === 0 ? 0 : Math.max(1, Math.floor(dano)), critico }
}

export function simularBatalha(ladoA: LadoBatalha, ladoB: LadoBatalha, opcoes: OpcoesBatalha = {}): ResultadoSimulacao {
  const lados = {
    a: { info: ladoA, hp: ladoA.equipe.map((p) => p.hpAtual), ativo: -1, usouItem: ladoA.equipe.map(() => false) },
    b: { info: ladoB, hp: ladoB.equipe.map((p) => p.hpAtual), ativo: -1, usouItem: ladoB.equipe.map(() => false) },
  }
  lados.a.ativo = lados.a.hp.findIndex((h) => h > 0)
  lados.b.ativo = lados.b.hp.findIndex((h) => h > 0)
  const participantesA = new Set<number>()
  const xpA = ladoA.equipe.map(() => 0)
  const nocautesA = ladoA.equipe.map(() => 0)
  const linhas: LinhaBatalha[] = []

  const estado = (): { a: EstadoLado; b: EstadoLado } => ({
    a: { ativo: Math.max(0, lados.a.ativo), hp: [...lados.a.hp] },
    b: { ativo: Math.max(0, lados.b.ativo), hp: [...lados.b.hp] },
  })
  const narrar = (texto: string, destaque?: LinhaBatalha['destaque']) => linhas.push({ texto, destaque, ...estado() })

  // Megaevolução: o primeiro Pokémon de cada lado que entra em campo segurando a megapedra dele megaevolui (uma por lado).
  const megaUsada = { a: false, b: false }
  const entrar = (id: 'a' | 'b') => {
    const l = lados[id]
    const p = l.info.equipe[l.ativo]
    const pedra = megapedraSegurada(p.item)
    if (megaUsada[id] || !pedra || pedra.dex !== p.dex) return
    const forma = formaMega(p.dex, pedra.forma)
    if (!forma) return
    megaUsada[id] = true
    const antes = p.nome
    // O HP máximo não muda; os outros stats e os tipos passam a ser os da forma Mega.
    const novos = calcularStatsBase(forma.base, p.nivel)
    p.stats = { ...novos, hp: p.stats.hp }
    p.tipos = [...forma.tipos]
    p.nome = forma.nome
    p.mega = { id: forma.id, nome: forma.nome, linha: linhas.length }
    narrar(`${antes} megaevoluiu para ${forma.nome}!`, 'info')
  }
  const nomeItem = (p: Pokemon) => (p.item ? itemInfo(p.item).nome : '')

  if (lados.a.ativo < 0) {
    narrar(`${ladoA.nome} não tem Pokémon em condições de lutar!`, 'fim')
    return { vencedor: 'b', linhas, hpFinalA: lados.a.hp, participantesA: [], xpA, nocautesA }
  }

  narrar(`${ladoA.nome} chama ${ladoA.equipe[lados.a.ativo].nome}! ${ladoB.nome} manda ${ladoB.equipe[lados.b.ativo].nome}!`, 'info')
  participantesA.add(lados.a.ativo)
  entrar('a')
  entrar('b')

  /**
   * Troca o Pokémon nocauteado pelo próximo. Retorna false se o lado ficou sem Pokémon. Se quem caiu foi do lado B e
   * houver EXP por nocaute, o Pokémon em campo do lado A ganha a EXP (narrada logo depois do nocaute).
   */
  const substituir = (id: 'a' | 'b'): boolean => {
    const l = lados[id]
    const caido = l.info.equipe[l.ativo]
    narrar(`${caido.nome} foi nocauteado!`, 'ko')
    if (id === 'b' && lados.a.hp[lados.a.ativo] > 0) nocautesA[lados.a.ativo] += 1
    const xp = id === 'b' && lados.a.hp[lados.a.ativo] > 0 ? (opcoes.xpPorNocaute?.(caido) ?? 0) : 0
    if (xp > 0) {
      xpA[lados.a.ativo] += xp
      narrar(`${ladoA.equipe[lados.a.ativo].nome} ganhou ${xp} de EXP!`, 'xp')
    }
    l.ativo = l.hp.findIndex((h) => h > 0)
    if (l.ativo < 0) return false
    if (id === 'a') participantesA.add(l.ativo)
    narrar(`${l.info.nome} ${id === 'a' ? 'chama' : 'manda'} ${l.info.equipe[l.ativo].nome}!`, 'info')
    entrar(id)
    return true
  }

  for (let turno = 0; turno < MAX_TURNOS && lados.a.ativo >= 0 && lados.b.ativo >= 0; turno++) {
    const pa = ladoA.equipe[lados.a.ativo]
    const pb = ladoB.equipe[lados.b.ativo]
    const va = velocidade(pa)
    const vb = velocidade(pb)
    const ordem: ('a' | 'b')[] = (va === vb ? chance(0.5) : va > vb) ? ['a', 'b'] : ['b', 'a']
    let alguemCaiu = false

    for (const id of ordem) {
      const alvo = id === 'a' ? 'b' : 'a'
      const atk = lados[id]
      const def = lados[alvo]
      const atacante = atk.info.equipe[atk.ativo]
      const defensor = def.info.equipe[def.ativo]

      const { golpe, mult } = escolherGolpe(atacante, defensor)
      if (!chance(acerto(golpe))) {
        narrar(`${atacante.nome} usou ${golpe.nome}, mas errou!`)
        continue
      }

      const bonus = id === 'a' ? (opcoes.bonusA?.(atacante) ?? 1) : 1
      const { dano, critico } = calcularDano(atacante, defensor, golpe, mult, bonus)
      const hpAntes = def.hp[def.ativo]
      def.hp[def.ativo] = Math.max(0, hpAntes - dano)

      let texto = `${atacante.nome} usou ${golpe.nome}!`
      let destaque: LinhaBatalha['destaque']
      if (mult === 0) {
        texto += ` Não afeta ${defensor.nome}...`
        destaque = 'fraco'
      } else {
        if (critico) texto += ' Acerto crítico!'
        if (mult > 1) {
          texto += ' É super efetivo!'
          destaque = 'efetivo'
        } else if (mult < 1) {
          texto += ' Não é muito efetivo...'
          destaque = 'fraco'
        }
        texto += ` (−${hpAntes - def.hp[def.ativo]} HP)`
      }
      narrar(texto, destaque)

      // Itens do defensor que reagem ao golpe.
      const itDef = item(defensor)
      if (def.hp[def.ativo] === 0 && itDef === 'faixaDeFoco' && hpAntes === defensor.stats.hp && !def.usouItem[def.ativo]) {
        def.hp[def.ativo] = 1
        def.usouItem[def.ativo] = true
        narrar(`${defensor.nome} aguentou firme com a Faixa de Foco!`, 'info')
      }
      if (def.hp[def.ativo] > 0 && itDef === 'frutaSitrus' && def.hp[def.ativo] < defensor.stats.hp / 2 && !def.usouItem[def.ativo]) {
        def.hp[def.ativo] = Math.min(defensor.stats.hp, def.hp[def.ativo] + Math.floor(defensor.stats.hp / 4))
        def.usouItem[def.ativo] = true
        narrar(`${defensor.nome} comeu a Fruta Sitrus e recuperou HP!`, 'info')
      }

      // Orbe da Vida cobra HP de quem atacou.
      if (item(atacante) === 'orbeDaVida' && mult > 0) {
        atk.hp[atk.ativo] = Math.max(0, atk.hp[atk.ativo] - Math.floor(atacante.stats.hp / 10))
        narrar(`${atacante.nome} perdeu HP por causa do ${nomeItem(atacante)}.`)
      }

      const defCaiu = def.hp[def.ativo] === 0
      const atkCaiu = atk.hp[atk.ativo] === 0
      if (defCaiu && !substituir(alvo)) {
        alguemCaiu = true
        break
      }
      if (atkCaiu && !substituir(id)) {
        alguemCaiu = true
        break
      }
      if (defCaiu || atkCaiu) {
        alguemCaiu = true
        break // o turno acaba quando alguém é nocauteado
      }
    }

    // Restos: recupera no fim do turno quem continua em campo.
    if (!alguemCaiu) {
      for (const id of ['a', 'b'] as const) {
        const l = lados[id]
        const p = l.info.equipe[l.ativo]
        if (item(p) === 'restos' && l.hp[l.ativo] > 0 && l.hp[l.ativo] < p.stats.hp) {
          l.hp[l.ativo] = Math.min(p.stats.hp, l.hp[l.ativo] + Math.max(1, Math.floor(p.stats.hp / 16)))
          narrar(`${p.nome} recuperou um pouco de HP com os Restos.`)
        }
      }
    }
  }

  // Se estourar o limite de turnos, vence quem tiver mais HP somado.
  const total = (hp: number[]) => hp.reduce((s, h) => s + h, 0)
  const vencedor: 'a' | 'b' =
    lados.b.ativo < 0 ? 'a' : lados.a.ativo < 0 ? 'b' : total(lados.a.hp) >= total(lados.b.hp) ? 'a' : 'b'
  narrar(`${vencedor === 'a' ? ladoA.nome : ladoB.nome} vence a batalha!`, 'fim')

  return { vencedor, linhas, hpFinalA: lados.a.hp, participantesA: [...participantesA], xpA, nocautesA }
}
