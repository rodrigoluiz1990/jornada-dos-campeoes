import { GOLPE_DESESPERO, PODER_VARIAVEL, type Golpe } from '../data/golpes'
import { adornoInfo } from '../data/adornos'
import { efeitoSegurado, efeitoSeguradoCompleto, itemInfo, megapedraSegurada, type EfeitoSegurar } from '../data/itens'
import { formaMega, type FormaMega } from '../data/megas'
import { efetividade } from '../data/tipos'
import type { EstadoLado, EventoBatalha, LadoBatalha, LinhaBatalha, Pokemon } from './modelo'
import { calcularStats, calcularStatsBase, evolucaoPorNivel, evoluir, ganharXp, golpesDoPokemon } from './pokemon'
import { aleatorio, chance } from './util'

// Batalha simulada provisória: 1x1 em sequência; cada Pokémon usa, entre os golpes equipados,
// o que causaria mais dano (tipo, poder, precisão, STAB e se é físico ou especial). Golpes de
// status ainda não têm efeito e não são usados. Itens segurados têm efeito. Será substituída
// pelo sistema com tática e trocas.

export interface OpcoesBatalha {
  /** Multiplicador de dano para Pokémon do lado A (ex.: bônus de campo do ginásio). */
  bonusA?: (p: Pokemon) => number
  /**
   * EXP que o Pokémon do lado A ganha ao nocautear este Pokémon do lado B. Entra na hora (narrada logo depois do
   * nocaute): ele pode subir de nível e evoluir no meio da batalha. Quem segura o Exp. Share na equipe da batalha
   * (e ainda está de pé) ganha uma parte, mesmo sem estar em campo.
   */
  xpPorNocaute?: (derrotado: Pokemon) => number
}

/** Parte da EXP de cada nocaute que vai para quem segura o Exp. Share. */
const FRACAO_EXP_SHARE = 0.3

export interface ResultadoSimulacao {
  vencedor: 'a' | 'b'
  linhas: LinhaBatalha[]
  /** HP final de cada Pokémon do lado A, na mesma ordem da equipe. */
  hpFinalA: number[]
  /** Índices dos Pokémon do lado A que chegaram a lutar. */
  participantesA: number[]
  /** EXP ganha e evoluções de cada Pokémon do lado A (na ordem da equipe), na ordem em que aconteceram. */
  eventosA: EventoBatalha[][]
  /** Quantos Pokémon do lado B cada Pokémon do lado A nocauteou. */
  nocautesA: number[]
  /** EXP de cada Pokémon do lado B pelos nocautes que fez (com `xpPorNocaute`; aplicada depois, sem evoluir na batalha). */
  xpB: number[]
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
  const eventosA: EventoBatalha[][] = ladoA.equipe.map(() => [])
  const nocautesA = ladoA.equipe.map(() => 0)
  const xpB = ladoB.equipe.map(() => 0)
  const linhas: LinhaBatalha[] = []

  const estado = (): { a: EstadoLado; b: EstadoLado } => ({
    a: {
      ativo: Math.max(0, lados.a.ativo),
      hp: [...lados.a.hp],
      ...(opcoes.xpPorNocaute && { nivel: ladoA.equipe.map((p) => p.nivel), xp: ladoA.equipe.map((p) => p.xp), hpMax: ladoA.equipe.map((p) => p.stats.hp) }),
    },
    b: { ativo: Math.max(0, lados.b.ativo), hp: [...lados.b.hp] },
  })
  const narrar = (texto: string, destaque?: LinhaBatalha['destaque']) => linhas.push({ texto, destaque, ...estado() })

  // Megaevolução: o primeiro Pokémon de cada lado que entra em campo segurando a megapedra dele megaevolui (uma por lado).
  const megaUsada = { a: false, b: false }
  const formasMega = new Map<Pokemon, FormaMega>()
  // O HP máximo não muda; os outros stats e os tipos passam a ser os da forma Mega.
  const statsMega = (p: Pokemon, forma: FormaMega) => {
    p.stats = { ...calcularStatsBase(forma.base, p.nivel), hp: calcularStats(p.dex, p.nivel).hp }
  }
  const entrar = (id: 'a' | 'b') => {
    const l = lados[id]
    const p = l.info.equipe[l.ativo]
    const pedra = megapedraSegurada(p.item)
    if (megaUsada[id] || !pedra || pedra.dex !== p.dex) return
    const forma = formaMega(p.dex, pedra.forma)
    if (!forma) return
    megaUsada[id] = true
    formasMega.set(p, forma)
    const antes = p.nome
    statsMega(p, forma)
    p.tipos = [...forma.tipos]
    p.nome = forma.nome
    p.mega = { id: forma.id, nome: forma.nome, linha: linhas.length }
    narrar(`${antes} megaevoluiu para ${forma.nome}!`, 'info')
  }
  const nomeItem = (p: Pokemon) => (p.item ? itemInfo(p.item).nome : '')

  if (lados.a.ativo < 0) {
    narrar(`${ladoA.nome} não tem Pokémon em condições de lutar!`, 'fim')
    return { vencedor: 'b', linhas, hpFinalA: lados.a.hp, participantesA: [], eventosA, nocautesA, xpB }
  }

  narrar(`${ladoA.nome} chama ${ladoA.equipe[lados.a.ativo].nome}! ${ladoB.nome} manda ${ladoB.equipe[lados.b.ativo].nome}!`, 'info')
  participantesA.add(lados.a.ativo)
  entrar('a')
  entrar('b')

  /**
   * EXP para o Pokémon `i` do lado A, na hora: sobe de nível (o HP sobe junto) e, no nível de evoluir, evolui ali mesmo
   * (uma vez por batalha; a forma Mega não evolui). A linha da evolução avisa a tela para parar e mostrar a animação.
   */
  const darXp = (i: number, xp: number, texto: string) => {
    const p = ladoA.equipe[i]
    eventosA[i].push({ xp })
    const hpMaxAntes = p.stats.hp
    const nivelAntes = p.nivel
    ganharXp(p, xp)
    const forma = formasMega.get(p)
    if (forma) statsMega(p, forma)
    if (lados.a.hp[i] > 0) lados.a.hp[i] = Math.min(p.stats.hp, lados.a.hp[i] + p.stats.hp - hpMaxAntes)
    narrar(texto, 'xp')
    if (p.nivel === nivelAntes) return
    narrar(`${p.nome} subiu para o nível ${p.nivel}!`, 'xp')
    const para = forma || p.evoluiuNaBatalha ? null : evolucaoPorNivel(p)
    if (para === null) return
    const antes = { dexAntes: p.dex, nomeAntes: p.nome, tiposAntes: [...p.tipos], adornoAntes: p.adorno }
    linhas.push({ texto: `O quê? ${p.nome} está evoluindo!`, destaque: 'info', evolucao: { i, de: p.dex, para, nome: p.nome, shiny: p.shiny }, ...estado() })
    const fracao = p.stats.hp ? lados.a.hp[i] / p.stats.hp : 1
    evoluir(p, para)
    if (p.adorno && adornoInfo(p.adorno)?.dex !== p.dex) p.adorno = undefined
    if (lados.a.hp[i] > 0) lados.a.hp[i] = Math.max(1, Math.round(p.stats.hp * fracao))
    eventosA[i].push({ evolui: para })
    p.evoluiuNaBatalha = { linha: linhas.length, ...antes }
    narrar(`${antes.nomeAntes} evoluiu para ${p.nome}!`, 'info')
  }

  /**
   * Troca o Pokémon nocauteado pelo próximo. Retorna false se o lado ficou sem Pokémon. Se quem caiu foi do lado B e
   * houver EXP por nocaute, o Pokémon em campo do lado A ganha a EXP (e quem segura o Exp. Share, uma parte).
   */
  const substituir = (id: 'a' | 'b'): boolean => {
    const l = lados[id]
    const caido = l.info.equipe[l.ativo]
    narrar(`${caido.nome} foi nocauteado!`, 'ko')
    if (id === 'b' && lados.a.hp[lados.a.ativo] > 0) nocautesA[lados.a.ativo] += 1
    if (id === 'a' && lados.b.hp[lados.b.ativo] > 0) {
      const ganho = opcoes.xpPorNocaute?.(caido) ?? 0
      xpB[lados.b.ativo] += ganho
      // Exp. Share do lado B: quem segura (de pé, na equipe da batalha) ganha a parte dele.
      const share = ladoB.equipe.findIndex((p, i) => efeitoSegurado(p.item) === 'expShare' && lados.b.hp[i] > 0)
      if (share >= 0) xpB[share] += Math.round(ganho * FRACAO_EXP_SHARE)
    }
    const xp = id === 'b' && lados.a.hp[lados.a.ativo] > 0 ? (opcoes.xpPorNocaute?.(caido) ?? 0) : 0
    if (xp > 0) {
      darXp(lados.a.ativo, xp, `${ladoA.equipe[lados.a.ativo].nome} ganhou ${xp} de EXP!`)
      const share = ladoA.equipe.findIndex((p, i) => efeitoSegurado(p.item) === 'expShare' && lados.a.hp[i] > 0)
      const extra = Math.round(xp * FRACAO_EXP_SHARE)
      if (share >= 0 && extra > 0) darXp(share, extra, `${ladoA.equipe[share].nome} ganhou ${extra} de EXP com o Exp. Share!`)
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
      let { dano, critico } = calcularDano(atacante, defensor, golpe, mult, bonus)
      // Baga de resistência: metade do dano do golpe super efetivo do tipo dela (a Chilan, de qualquer golpe Normal).
      const bagaDef = efeitoSeguradoCompleto(defensor.item)
      let bagaReduziu = false
      if (
        bagaDef?.efeito === 'bagaResistencia' && bagaDef.tipoGolpe === golpe.tipo && mult > 0 &&
        (mult > 1 || golpe.tipo === 'Normal') && !def.usouItem[def.ativo]
      ) {
        dano = Math.floor(dano / 2)
        def.usouItem[def.ativo] = true
        bagaReduziu = true
      }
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
      if (bagaReduziu) narrar(`A ${nomeItem(defensor)} diminuiu o dano em ${defensor.nome}!`, 'info')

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
        narrar(`${defensor.nome} comeu a ${nomeItem(defensor)} e recuperou HP!`, 'info')
      }
      const curaBaga = (fracao: number, fixo = 0) => {
        def.hp[def.ativo] = Math.min(defensor.stats.hp, def.hp[def.ativo] + (fixo || Math.floor(defensor.stats.hp * fracao)))
        def.usouItem[def.ativo] = true
        narrar(`${defensor.nome} comeu a ${nomeItem(defensor)} e recuperou HP!`, 'info')
      }
      if (def.hp[def.ativo] > 0 && !def.usouItem[def.ativo]) {
        if (itDef === 'bagaOran' && def.hp[def.ativo] < defensor.stats.hp / 2) curaBaga(0, 10)
        else if (itDef === 'bagaFigy' && def.hp[def.ativo] <= defensor.stats.hp / 4) curaBaga(1 / 3)
        else if (itDef === 'bagaEnigma' && mult > 1) curaBaga(0.25)
      }
      // Jaboca (golpe físico) e Rowap (especial): quem atacou perde 1/8 do HP, mesmo se o defensor caiu.
      if (
        mult > 0 && !def.usouItem[def.ativo] &&
        ((itDef === 'bagaJaboca' && golpe.categoria === 'fisico') || (itDef === 'bagaRowap' && golpe.categoria === 'especial'))
      ) {
        def.usouItem[def.ativo] = true
        atk.hp[atk.ativo] = Math.max(0, atk.hp[atk.ativo] - Math.max(1, Math.floor(atacante.stats.hp / 8)))
        narrar(`A ${nomeItem(defensor)} de ${defensor.nome} feriu ${atacante.nome}!`, 'info')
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

  return { vencedor, linhas, hpFinalA: lados.a.hp, participantesA: [...participantesA], eventosA, nocautesA, xpB }
}
