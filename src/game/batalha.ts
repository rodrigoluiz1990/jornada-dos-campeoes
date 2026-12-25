import { GOLPE_DESESPERO, PODER_VARIAVEL, type Golpe } from '../data/golpes'
import { adornoInfo } from '../data/adornos'
import { efeitoSegurado, efeitoSeguradoCompleto, itemInfo, megapedraSegurada, type EfeitoSegurar, type ItemId } from '../data/itens'
import { formaMega, type FormaMega } from '../data/megas'
import { efeitoDoGolpe, NOME_STAT, type Condicao, type StatEstagio } from '../data/efeitos'
import { efetividade } from '../data/tipos'
import type { Decisao, EstadoLado, EventoBatalha, LadoBatalha, LinhaBatalha, Pokemon } from './modelo'
import { calcularStats, calcularStatsBase, evolucaoPorNivel, evoluir, ganharXp, golpesDoPokemon } from './pokemon'
import { infoPostura, vigor, type InfoPostura } from './tatica'
import { aleatorio, chance, limitar, sorteio } from './util'

// Batalha simulada: a cada turno os dois lados escolhem o golpe (o de mais dano, ou um de status quando ele vale mais),
// conforme a postura do treinador, e podem trocar de Pokémon por desvantagem de tipo. Condições (queimadura, sono...),
// estágios de stats, itens segurados, megaevolução e cansaço têm efeito.

export interface OpcoesBatalha {
  /** Multiplicador de dano para Pokémon do lado A (ex.: bônus de campo do ginásio). */
  bonusA?: (p: Pokemon) => number
  /**
   * EXP que o Pokémon do lado A ganha ao nocautear este Pokémon do lado B. Entra na hora (narrada logo depois do
   * nocaute): ele pode subir de nível e evoluir no meio da batalha. Quem segura o Exp. Share na equipe da batalha
   * (e ainda está de pé) ganha uma parte, mesmo sem estar em campo.
   */
  xpPorNocaute?: (derrotado: Pokemon) => number
  /** Sem trocas por vantagem: luta na ordem da equipe (contra selvagens, para treinar quem está na frente). */
  semTrocas?: boolean
  /**
   * O jogador decide nos nocautes: a lista tem o que ele já decidiu, na ordem das pausas (depois dela, segue sozinho), e
   * `curas`, os itens que ele tem para usar. O adversário também responde: escolhe o próximo Pokémon pela vantagem.
   */
  decisoes?: { lista: (Decisao | null)[]; curas: ItemId[] }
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
  /** Item da mochila que o jogador usou numa pausa. */
  itemUsado?: ItemId
}

const MAX_TURNOS = 300

const item = (p: Pokemon): EfeitoSegurar | null => efeitoSegurado(p.item)

type Estagios = Partial<Record<StatEstagio, number>>

/** Um Pokémon em campo, com o que muda durante a batalha. */
interface EmCampo {
  p: Pokemon
  hp: number
  cond: Condicao | null
  est: Estagios
  postura: InfoPostura
  /** Quantas vezes já usou golpes de status nesta batalha (não passa o tempo todo neles). */
  apoio: number
  curas: number
}

/** Multiplicador do estágio: +1 = 1,5x, +2 = 2x, −1 = 2/3... (precisão e evasão andam em terços). */
const doEstagio = (n = 0, base = 2) => (n >= 0 ? (base + n) / base : base / (base - n))

function velocidade(c: EmCampo): number {
  return c.p.stats.vel * vigor(c.p) * doEstagio(c.est.vel) * (item(c.p) === 'cachecolEscolhido' ? 1.5 : 1) * (c.cond === 'paralisado' ? 0.5 : 1)
}

/** Ataque do atacante dividido pela defesa do defensor, conforme a categoria do golpe. */
function razaoStats(g: Golpe, atk: EmCampo, def: EmCampo): number {
  if (g.categoria === 'fisico')
    return (atk.p.stats.atk * doEstagio(atk.est.atk) * (atk.cond === 'queimado' ? 0.5 : 1)) / (def.p.stats.def * doEstagio(def.est.def))
  const defEsp = def.p.stats.defEsp * doEstagio(def.est.defEsp) * (item(def.p) === 'coleteDeAssalto' ? 1.5 : 1)
  return (atk.p.stats.atkEsp * doEstagio(atk.est.atkEsp)) / defEsp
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
const acerto = (g: Golpe, atk?: EmCampo, def?: EmCampo) =>
  g.precisao ? Math.min(1, (g.precisao / 100) * doEstagio(atk?.est.precisao, 3) * doEstagio(-(def?.est.evasao ?? 0), 3)) : 1

/** Dano do golpe sem o sorteio e o crítico. */
function danoBase(g: Golpe, mult: number, atk: EmCampo, def: EmCampo): number {
  if (mult === 0) return 0
  const fatorNivel = (2 * atk.p.nivel) / 5 + 2
  const base = (fatorNivel * poder(g) * razaoStats(g, atk, def)) / 50 + 2
  return (base * multiplicadorGolpe(g, atk.p) * mult * atk.postura.causa * def.postura.sofre * vigor(atk.p)) / vigor(def.p)
}

/** Se a condição pega no Pokémon: um de cada vez, e alguns tipos são imunes. */
function condicaoPega(c: Condicao, alvo: EmCampo): boolean {
  if (alvo.cond) return false
  const t = alvo.p.tipos
  if (c === 'queimado') return !t.includes('Fogo')
  if (c === 'paralisado') return !t.includes('Elétrico')
  if (c === 'congelado') return !t.includes('Gelo')
  if (c === 'envenenado' || c === 'intoxicado') return !t.includes('Veneno') && !t.includes('Aço')
  return true
}

/** Golpes de status por Pokémon na batalha, e curas entre eles. */
const MAX_APOIO = 4
const MAX_CURAS = 2

interface Escolha {
  golpe: Golpe
  mult: number
}

/** O golpe de mais dano (contando a precisão) e quanto do HP atual do alvo ele deve tirar. */
function melhorAtaque(atk: EmCampo, def: EmCampo): Escolha & { dano: number } {
  let melhor: (Escolha & { dano: number }) | null = null
  for (const golpe of golpesDoPokemon(atk.p)) {
    if (golpe.categoria === 'status') continue
    const mult = efetividade(golpe.tipo, def.p.tipos)
    const dano = danoBase(golpe, mult, atk, def) * acerto(golpe, atk, def) * 0.925
    if (!melhor || dano > melhor.dano) melhor = { golpe, mult, dano }
  }
  if (melhor) return melhor
  const mult = efetividade(GOLPE_DESESPERO.tipo, def.p.tipos)
  return { golpe: GOLPE_DESESPERO, mult, dano: danoBase(GOLPE_DESESPERO, mult, atk, def) * 0.925 }
}

/** Quanto vale o golpe de status agora, em fração do HP do alvo (para comparar com o dano); 0 = não adianta usar. */
function valorDeStatus(g: Golpe, atk: EmCampo, def: EmCampo, danoSofrido: number, danoCausado: number): number {
  const e = efeitoDoGolpe(g.id)
  if (!e) return 0
  const vida = atk.hp / atk.p.stats.hp
  if (e.cura) return atk.curas < MAX_CURAS && vida < 0.45 && danoSofrido < atk.p.stats.hp * e.cura * 0.9 ? 0.6 : 0
  // Quantos turnos ainda deve ficar em campo: sem tempo, não compensa preparar.
  const turnos = Math.min(atk.hp / Math.max(1, danoSofrido), def.hp / Math.max(1, danoCausado))
  if (turnos < 1.5) return 0
  let v = 0
  if (e.condicao && condicaoPega(e.condicao.qual, def) && !(g.categoria === 'status' && g.tipo === 'Elétrico' && def.p.tipos.includes('Terra'))) {
    const fisico = def.p.stats.atk >= def.p.stats.atkEsp
    const peso = { dormindo: 0.55, congelado: 0.55, paralisado: velocidade(def) > velocidade(atk) ? 0.42 : 0.25, queimado: fisico ? 0.42 : 0.2, intoxicado: 0.38, envenenado: 0.25 }
    v += peso[e.condicao.qual] * e.condicao.chance
  }
  for (const x of e.stats) {
    const quem = x.proprio ? atk : def
    const bom = x.proprio ? x.estagios : -x.estagios
    const atual = quem.est[x.stat] ?? 0
    // Já preparado o bastante (ou o alvo já fraco nesse stat): não insiste.
    if (bom > 0 && (x.proprio ? atual >= 2 : atual <= -2)) continue
    const deQuem = quem.p.stats
    const util =
      x.stat === 'atk' ? (deQuem.atk >= deQuem.atkEsp ? 1 : 0.1)
      : x.stat === 'atkEsp' ? (deQuem.atkEsp > deQuem.atk ? 1 : 0.1)
      : x.stat === 'vel' ? (velocidade(atk) < velocidade(def) ? 0.7 : 0.1)
      : x.stat === 'precisao' || x.stat === 'evasao' ? 0.5
      : 0.6
    v += 0.15 * bom * util * x.chance * Math.min(1, vida + 0.2)
  }
  return v * acerto(g, atk, def)
}

function escolherGolpe(atk: EmCampo, def: EmCampo): Escolha {
  const ataque = melhorAtaque(atk, def)
  // Se já derruba, ataca.
  if (ataque.dano >= def.hp || atk.apoio >= MAX_APOIO) return ataque
  const status = golpesDoPokemon(atk.p).filter((g) => g.categoria === 'status' && efeitoDoGolpe(g.id))
  if (status.length === 0) return ataque
  const sofrido = melhorAtaque(def, atk).dano
  let melhor: Escolha = ataque
  let nota = ataque.dano / def.p.stats.hp
  for (const golpe of status) {
    const v = valorDeStatus(golpe, atk, def, sofrido, ataque.dano) * atk.postura.status
    if (v > nota) {
      melhor = { golpe, mult: 1 }
      nota = v
    }
  }
  return melhor
}

function calcularDano(atk: EmCampo, def: EmCampo, golpe: Golpe, mult: number, bonus: number) {
  const critico = chance(1 / 16)
  const dano = danoBase(golpe, mult, atk, def) * bonus * (critico ? 1.5 : 1) * aleatorio(0.85, 1)
  return { dano: mult === 0 ? 0 : Math.max(1, Math.floor(dano)), critico }
}

/** Vantagem de tipo de um Pokémon contra outro: positiva quando os golpes do tipo dele rendem mais do que ele sofre. */
export function vantagem(p: { tipos: Pokemon['tipos'] }, outro: { tipos: Pokemon['tipos'] }): number {
  const melhor = (a: typeof p, d: typeof p) => Math.log2(Math.max(0.25, ...a.tipos.map((t) => efetividade(t, d.tipos))))
  return melhor(p, outro) - melhor(outro, p)
}

const PEGOU: Record<Condicao, string> = {
  queimado: 'foi queimado!', paralisado: 'ficou paralisado! Pode não conseguir atacar.', dormindo: 'adormeceu!', congelado: 'foi congelado!', envenenado: 'foi envenenado!', intoxicado: 'foi gravemente envenenado!',
}

/** Golpe de status que só mexe em quem usa (cura, preparo): não erra. */
function soEmQuemUsa(g: Golpe): boolean {
  const e = efeitoDoGolpe(g.id)
  return !!e && !e.condicao && e.stats.every((x) => x.proprio)
}

export function simularBatalha(ladoA: LadoBatalha, ladoB: LadoBatalha, opcoes: OpcoesBatalha = {}): ResultadoSimulacao {
  const novoLado = (l: LadoBatalha) => {
    const postura = infoPostura(l.postura)
    return {
      usouItem: l.equipe.map(() => false),
      cond: l.equipe.map((): Condicao | null => null),
      /** Turnos de sono que faltam ou, no veneno grave, quantos já passaram. */
      conta: l.equipe.map(() => 0),
      apoio: l.equipe.map(() => 0),
      curas: l.equipe.map(() => 0),
      est: {} as Estagios,
      recuou: false,
      postura,
      trocas: opcoes.semTrocas || l.equipe.length < 2 || postura.trocas === 0 ? 0 : postura.trocas + (l.equipe.length > 3 ? 1 : 0),
    }
  }
  const lados = {
    a: { info: ladoA, hp: ladoA.equipe.map((p) => p.hpAtual), ativo: -1, ...novoLado(ladoA) },
    b: { info: ladoB, hp: ladoB.equipe.map((p) => p.hpAtual), ativo: -1, ...novoLado(ladoB) },
  }
  lados.a.ativo = lados.a.hp.findIndex((h) => h > 0)
  lados.b.ativo = lados.b.hp.findIndex((h) => h > 0)
  const participantesA = new Set<number>()
  const eventosA: EventoBatalha[][] = ladoA.equipe.map(() => [])
  const nocautesA = ladoA.equipe.map(() => 0)
  const xpB = ladoB.equipe.map(() => 0)
  const linhas: LinhaBatalha[] = []

  const condicoes = (id: 'a' | 'b') => (lados[id].cond.some(Boolean) ? { cond: [...lados[id].cond] } : {})
  const estado = (): { a: EstadoLado; b: EstadoLado } => ({
    a: {
      ativo: Math.max(0, lados.a.ativo),
      hp: [...lados.a.hp],
      ...(opcoes.xpPorNocaute && { nivel: ladoA.equipe.map((p) => p.nivel), xp: ladoA.equipe.map((p) => p.xp), hpMax: ladoA.equipe.map((p) => p.stats.hp) }),
      ...condicoes('a'),
    },
    b: { ativo: Math.max(0, lados.b.ativo), hp: [...lados.b.hp], ...condicoes('b') },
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

  narrar(`${ladoA.nome} escolhe ${ladoA.equipe[lados.a.ativo].nome}!`, 'info')
  narrar(`${ladoB.nome} escolhe ${ladoB.equipe[lados.b.ativo].nome}!`, 'info')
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

  let pausas = 0
  let itemUsado: ItemId | undefined
  /**
   * Para na última linha narrada para o jogador decidir, e já aplica a postura e o item do que ele decidiu. Retorna o
   * Pokémon que ele escolheu, se escolheu um que pode lutar.
   */
  const pausar = (caiu: boolean): number | null => {
    if (!opcoes.decisoes) return null
    const { lista, curas } = opcoes.decisoes
    linhas[linhas.length - 1].pausa = { caiu, item: !itemUsado && curas.length > 0 }
    const d = lista[pausas++]
    if (!d) return null
    if (d.postura && infoPostura(d.postura) !== lados.a.postura) {
      lados.a.postura = infoPostura(d.postura)
      narrar(`${ladoA.nome} muda a postura para ${lados.a.postura.nome}!`, 'info')
    }
    const alvo = d.item && ladoA.equipe[d.item.em]
    const efeito = d.item && itemInfo(d.item.id).efeito
    if (d.item && alvo && efeito && !itemUsado && curas.includes(d.item.id) && (efeito.tipo === 'cura' || efeito.tipo === 'reviver')) {
      const antes = lados.a.hp[d.item.em]
      if (efeito.tipo === 'cura' ? antes > 0 && antes < alvo.stats.hp : antes === 0) {
        lados.a.hp[d.item.em] = Math.min(alvo.stats.hp, antes + Math.max(1, Math.round(alvo.stats.hp * efeito.fracao)))
        itemUsado = d.item.id
        narrar(`${ladoA.nome} dá ${itemInfo(itemUsado).nome} a ${alvo.nome}: +${lados.a.hp[d.item.em] - antes} HP!`, 'info')
      }
    }
    if (d.ativo === undefined || !(lados.a.hp[d.ativo] > 0)) return null
    // Quem escolhe quem luta não quer que a equipe troque sozinha.
    lados.a.trocas = 0
    return d.ativo
  }

  /** O próximo do adversário numa partida com decisões: o que leva mais vantagem sobre quem está em campo. */
  const melhorResposta = (): number => {
    const contra = ladoA.equipe[lados.a.ativo]
    const l = lados.b
    let melhor = -1
    let nota = -Infinity
    ladoB.equipe.forEach((p, i) => {
      if (l.hp[i] <= 0) return
      const n = vantagem(p, contra) + l.hp[i] / p.stats.hp
      if (n > nota) [melhor, nota] = [i, n]
    })
    return melhor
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
    l.cond[l.ativo] = null
    l.est = {}
    if (!l.hp.some((h) => h > 0)) {
      l.ativo = -1
      return false
    }
    const escolhido = id === 'a' ? pausar(true) : opcoes.decisoes ? melhorResposta() : null
    l.ativo = escolhido ?? l.hp.findIndex((h) => h > 0)
    if (id === 'a') participantesA.add(l.ativo)
    narrar(`${l.info.nome} escolhe ${l.info.equipe[l.ativo].nome}!`, 'info')
    entrar(id)
    // Sabendo quem o adversário mandou, o jogador pode trocar o dele sem gastar a vez.
    if (id === 'b' && lados.a.hp[lados.a.ativo] > 0) {
      const novo = pausar(false)
      if (novo !== null && novo !== lados.a.ativo) {
        const sai = ladoA.equipe[lados.a.ativo].nome
        lados.a.est = {}
        lados.a.ativo = novo
        participantesA.add(novo)
        narrar(`${ladoA.nome} troca ${sai} por ${ladoA.equipe[novo].nome}!`, 'info')
        entrar('a')
      }
    }
    return true
  }

  const emCampo = (id: 'a' | 'b'): EmCampo => {
    const l = lados[id]
    const i = l.ativo
    return { p: l.info.equipe[i], hp: l.hp[i], cond: l.cond[i], est: l.est, postura: l.postura, apoio: l.apoio[i], curas: l.curas[i] }
  }

  /** Em desvantagem de tipo, chama quem tem vantagem (até o limite da postura); a troca gasta a vez. */
  const trocar = (id: 'a' | 'b'): boolean => {
    const l = lados[id]
    if (l.trocas <= 0) return false
    const outro = lados[id === 'a' ? 'b' : 'a']
    const contra = outro.info.equipe[outro.ativo]
    const atual = l.info.equipe[l.ativo]
    const nota = vantagem(atual, contra)
    if (nota > -1 || l.hp[l.ativo] < atual.stats.hp * 0.3) return false
    let melhor = -1
    let melhorNota = nota + 1.5
    l.info.equipe.forEach((p, i) => {
      if (i === l.ativo || l.hp[i] < p.stats.hp * 0.4 || p.nivel < atual.nivel * 0.8) return
      const v = vantagem(p, contra)
      if (v > melhorNota) [melhor, melhorNota] = [i, v]
    })
    if (melhor < 0) return false
    l.trocas -= 1
    l.est = {}
    l.ativo = melhor
    if (id === 'a') participantesA.add(melhor)
    narrar(`${l.info.nome} troca ${atual.nome} por ${l.info.equipe[melhor].nome}!`, 'info')
    entrar(id)
    return true
  }

  /** Põe a condição no Pokémon em campo, se ela pega nele. */
  const aplicarCondicao = (id: 'a' | 'b', c: Condicao): boolean => {
    const l = lados[id]
    if (l.hp[l.ativo] <= 0 || !condicaoPega(c, emCampo(id))) return false
    l.cond[l.ativo] = c
    l.conta[l.ativo] = c === 'dormindo' ? 1 + Math.floor(sorteio() * 2) : 0
    narrar(`${l.info.equipe[l.ativo].nome} ${PEGOU[c]}`, 'info')
    return true
  }

  const mudarStat = (id: 'a' | 'b', stat: StatEstagio, estagios: number): boolean => {
    const l = lados[id]
    if (l.hp[l.ativo] <= 0) return false
    const antes = l.est[stat] ?? 0
    const depois = limitar(antes + estagios, -6, 6)
    if (depois === antes) return false
    l.est[stat] = depois
    const muito = Math.abs(depois - antes) > 1 ? ' muito' : ''
    narrar(`${NOME_STAT[stat]} de ${l.info.equipe[l.ativo].nome} ${depois > antes ? 'subiu' : 'caiu'}${muito}!`, 'info')
    return true
  }

  /** O que o golpe faz além do dano (nos de dano, os efeitos no alvo dependem da chance). Retorna se algo aconteceu. */
  const aplicarEfeitos = (g: Golpe, id: 'a' | 'b'): boolean => {
    const e = efeitoDoGolpe(g.id)
    if (!e) return false
    const alvo = id === 'a' ? 'b' : 'a'
    let fez = false
    if (e.condicao && chance(e.condicao.chance)) fez = aplicarCondicao(alvo, e.condicao.qual) || fez
    for (const x of e.stats) if (chance(x.chance)) fez = mudarStat(x.proprio ? id : alvo, x.stat, x.estagios) || fez
    if (e.recuar && chance(e.recuar)) lados[alvo].recuou = true
    return fez
  }

  /** Se o Pokémon perde a vez (recuou, dorme, está congelado ou paralisado). */
  const perdeAVez = (id: 'a' | 'b'): boolean => {
    const l = lados[id]
    const i = l.ativo
    const nome = l.info.equipe[i].nome
    if (l.recuou) {
      narrar(`${nome} recuou e não conseguiu atacar!`)
      return true
    }
    if (l.cond[i] === 'dormindo') {
      if (l.conta[i] > 0) {
        l.conta[i] -= 1
        narrar(`${nome} está dormindo.`)
        return true
      }
      l.cond[i] = null
      narrar(`${nome} acordou!`, 'info')
    } else if (l.cond[i] === 'congelado') {
      if (!chance(0.3)) {
        narrar(`${nome} está congelado.`)
        return true
      }
      l.cond[i] = null
      narrar(`${nome} descongelou!`, 'info')
    } else if (l.cond[i] === 'paralisado' && chance(0.25)) {
      narrar(`${nome} está paralisado e não conseguiu atacar!`)
      return true
    }
    return false
  }

  for (let turno = 0; turno < MAX_TURNOS && lados.a.ativo >= 0 && lados.b.ativo >= 0; turno++) {
    lados.a.recuou = lados.b.recuou = false
    // Só um lado troca por turno: o que tem a pior situação responde ao que está em campo.
    const trocou = trocar('a') ? 'a' : trocar('b') ? 'b' : null
    const ca = emCampo('a')
    const cb = emCampo('b')
    const escolhas = { a: escolherGolpe(ca, cb), b: escolherGolpe(cb, ca) }
    // Golpes de prioridade vão antes; no empate, o mais rápido.
    const prioridade = escolhas.a.golpe.prioridade - escolhas.b.golpe.prioridade
    const rapidez = velocidade(ca) - velocidade(cb)
    const primeiroA = prioridade !== 0 ? prioridade > 0 : rapidez === 0 ? chance(0.5) : rapidez > 0
    const ordem: ('a' | 'b')[] = primeiroA ? ['a', 'b'] : ['b', 'a']
    let alguemCaiu = false

    for (const id of ordem) {
      if (id === trocou) continue
      const alvo = id === 'a' ? 'b' : 'a'
      const atk = lados[id]
      const def = lados[alvo]
      const atacante = atk.info.equipe[atk.ativo]
      const defensor = def.info.equipe[def.ativo]
      if (perdeAVez(id)) continue

      const { golpe, mult } = escolhas[id]
      if (golpe.categoria === 'status') atk.apoio[atk.ativo] += 1
      const noAlvo = golpe.categoria !== 'status' || !soEmQuemUsa(golpe)
      if (noAlvo && !chance(acerto(golpe, emCampo(id), emCampo(alvo)))) {
        narrar(`${atacante.nome} usou ${golpe.nome}, mas errou!`)
        continue
      }

      if (golpe.categoria === 'status') {
        narrar(`${atacante.nome} usou ${golpe.nome}!`)
        const e = efeitoDoGolpe(golpe.id)
        if (e?.cura) {
          atk.curas[atk.ativo] += 1
          const antes = atk.hp[atk.ativo]
          atk.hp[atk.ativo] = Math.min(atacante.stats.hp, antes + Math.floor(atacante.stats.hp * e.cura))
          narrar(`${atacante.nome} recuperou ${atk.hp[atk.ativo] - antes} de HP!`, 'info')
          if (e.dormeAoCurar) {
            atk.cond[atk.ativo] = null
            aplicarCondicao(id, 'dormindo')
          }
        } else if (!aplicarEfeitos(golpe, id)) narrar('Mas não teve efeito...')
        continue
      }

      const bonus = id === 'a' ? (opcoes.bonusA?.(atacante) ?? 1) : 1
      let { dano, critico } = calcularDano(emCampo(id), emCampo(alvo), golpe, mult, bonus)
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

      if (mult > 0) {
        aplicarEfeitos(golpe, id)
        // Um golpe de Fogo descongela o alvo.
        if (golpe.tipo === 'Fogo' && def.cond[def.ativo] === 'congelado') def.cond[def.ativo] = null
        const dreno = efeitoDoGolpe(golpe.id)?.dreno ?? 0
        const tirou = hpAntes - def.hp[def.ativo]
        if (dreno > 0 && atk.hp[atk.ativo] > 0 && atk.hp[atk.ativo] < atacante.stats.hp && tirou > 0) {
          atk.hp[atk.ativo] = Math.min(atacante.stats.hp, atk.hp[atk.ativo] + Math.max(1, Math.floor(tirou * dreno)))
          narrar(`${atacante.nome} drenou a energia de ${defensor.nome}!`, 'info')
        } else if (dreno < 0 && tirou > 0) {
          atk.hp[atk.ativo] = Math.max(0, atk.hp[atk.ativo] - Math.max(1, Math.floor(tirou * -dreno)))
          narrar(`${atacante.nome} se feriu com o recuo do golpe!`)
        }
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

    // Fim do turno: os Restos recuperam e a queimadura e o veneno tiram HP de quem continua em campo.
    if (!alguemCaiu) {
      for (const id of ['a', 'b'] as const) {
        const l = lados[id]
        const p = l.info.equipe[l.ativo]
        if (item(p) === 'restos' && l.hp[l.ativo] > 0 && l.hp[l.ativo] < p.stats.hp) {
          l.hp[l.ativo] = Math.min(p.stats.hp, l.hp[l.ativo] + Math.max(1, Math.floor(p.stats.hp / 16)))
          narrar(`${p.nome} recuperou um pouco de HP com os Restos.`)
        }
        const cond = l.cond[l.ativo]
        if (l.hp[l.ativo] <= 0 || (cond !== 'queimado' && cond !== 'envenenado' && cond !== 'intoxicado')) continue
        // O veneno grave aumenta a cada turno.
        if (cond === 'intoxicado') l.conta[l.ativo] += 1
        const fracao = cond === 'queimado' ? 1 / 16 : cond === 'envenenado' ? 1 / 8 : Math.min(8, l.conta[l.ativo]) / 16
        l.hp[l.ativo] = Math.max(0, l.hp[l.ativo] - Math.max(1, Math.floor(p.stats.hp * fracao)))
        narrar(`${p.nome} perdeu HP com ${cond === 'queimado' ? 'a queimadura' : 'o veneno'}.`)
        // Quem cai aqui sai antes de o outro lado perder HP: assim nunca caem os dois ao mesmo tempo.
        if (l.hp[l.ativo] === 0) {
          substituir(id)
          break
        }
      }
    }
  }

  // Se estourar o limite de turnos, vence quem tiver mais HP somado.
  const total = (hp: number[]) => hp.reduce((s, h) => s + h, 0)
  const vencedor: 'a' | 'b' =
    lados.b.ativo < 0 ? 'a' : lados.a.ativo < 0 ? 'b' : total(lados.a.hp) >= total(lados.b.hp) ? 'a' : 'b'
  narrar(`${vencedor === 'a' ? ladoA.nome : ladoB.nome} vence a batalha!`, 'fim')

  return { vencedor, linhas, hpFinalA: lados.a.hp, participantesA: [...participantesA], eventosA, nocautesA, xpB, itemUsado }
}
