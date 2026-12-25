import { especie, spriteHdUrl } from '../data/especies'
import { ITENS, itemInfo } from '../data/itens'
import { LIGAS, ginasioDaCidade, ligaDaRegiao, type GinasioOficial, type Liga } from '../data/ligas'
import { REGIOES } from '../data/regioes'
import { forcaNoElenco } from '../data/treinadores'
import { chanceDeCaptura, gerarEncontros } from './acoes'
import { simularBatalha } from './batalha'
import { posturaDoTreinador } from './tatica'
import { darXpAoRival, elencoDe, ordemContra, pokemonDoResumo, refazerEquipe, rivalCaptura, xpDosEventos } from './elencoRival'
import { insigniasDoRival } from './estadoRival'
import { DIAS_EXPEDICAO, destinosDaRegiao, TOLERANCIA_GINASIO } from './liga'
import type { EstadoJogo, LadoBatalha, PartidaRival, PokemonResumo, Rival } from './modelo'
import { calcularStats, criarPokemon } from './pokemon'
import { registrarPartidaRival } from './rodada'
import { embaralhar, somarDias } from './util'

// Os treinadores do ranking vivem como você: jogam a partida oficial de domingo, compram itens, decidem se vão para
// uma expedição e, nela, viajam uma cidade por dia (segunda a sábado), enfrentam e capturam selvagens, desafiam os
// líderes (outros treinadores, que só recebem quem chega se estiverem em casa) e, com as 8 insígnias, a Elite 4.
// Os Pokémon só sobem de nível pela EXP das batalhas e do Exp. Share.

/** EXP por nocaute em cada tipo de batalha (a mesma das suas). */
const XP_SELVAGEM = 3
const XP_LIDER = 8
const XP_ELITE = 10

/** Quantos Pokémon um treinador guarda no elenco (depois disso, não captura mais). */
const MAX_ELENCO = 12

/** Chance de um treinador sair em expedição numa semana em que tem motivo (insígnia a buscar ou espaço para capturar). */
const CHANCE_EXPEDICAO = 0.4

/** Regiões sem ginásios (Alola, Hisui): só para explorar e capturar. */
const REGIOES_SEM_LIGA = REGIOES.filter((r) => !ligaDaRegiao(r))

/**
 * Chance de a viagem ser a uma região sem ginásios, para capturar: maior para quem não tem ginásio a buscar. Quem é de lá
 * e não tem ginásio a buscar sempre volta para casa.
 */
const CHANCE_SEM_LIGA = { semObjetivo: 0.5, comObjetivo: 0.12 }

const POKEBOLAS = ['ultraBall', 'greatBall', 'pokebola'] as const

/** O treinador está em casa nesta semana (não marcou expedição para ela). */
export function emCasa(s: EstadoJogo, r: Rival): boolean {
  return r.expedicao?.semana !== s.semana
}

/**
 * O líder ou membro da Elite 4 já recebeu um desafio nesse dia: ginásio e Elite 4 aceitam um por dia (quem chega
 * depois encontra o ginásio ocupado e tenta em outro dia).
 */
export function desafiadoNoDia(r: Rival, data: string): boolean {
  return (r.partidas ?? []).some((p) => p.data === data && (p.contexto === 'ginasio' || p.contexto === 'elite'))
}

/** Personagem do ranking pelo nome. */
const personagem = (s: EstadoJogo, nome: string) => s.rivais.find((r) => r.nome === nome)

const nivelMedio = (lista: PokemonResumo[]) => Math.round(lista.reduce((t, p) => t + p.nivel, 0) / Math.max(1, lista.length))

const temInsignia = (s: EstadoJogo, r: Rival, id: string) => insigniasDoRival(s, r).some((i) => i.id === id)

const bolasDe = (r: Rival) => POKEBOLAS.reduce((t, b) => t + (r.mochila?.[b] ?? 0), 0)

/** Os mais fortes do elenco (os próprios objetos do elenco, não cópias), até o tamanho da equipe dele. */
function timeDe(r: Rival): PokemonResumo[] {
  const tamanho = Math.max(1, r.equipe.length)
  return [...elencoDe(r)].sort((a, b) => forcaNoElenco(b) - forcaNoElenco(a)).slice(0, tamanho)
}

// ---------- Começo da semana: compras e a decisão da expedição ----------

/** Semana nova: cada treinador compra o que precisa, ajusta o Exp. Share e decide se sai em expedição. */
export function npcsPlanejam(s: EstadoJogo): void {
  for (const r of s.rivais) {
    comprar(r)
    ajustarExpShare(r)
    equiparItens(r)
    r.expedicao = decidirExpedicao(s, r)
  }
}

/**
 * Pokébolas quando acabam: 10, com até um décimo do dinheiro, as melhores primeiro (até 5 Ultra Balls e 5 Great Balls)
 * e o resto em Pokébolas. E o Exp. Share.
 */
function comprar(r: Rival): void {
  r.mochila = r.mochila ?? {}
  if (bolasDe(r) < 3 && elencoDe(r).length < MAX_ELENCO) {
    let verba = r.dinheiro * 0.1
    let faltam = 10
    for (const bola of POKEBOLAS) {
      const preco = itemInfo(bola).preco
      const n = Math.min(faltam, bola === 'pokebola' ? faltam : 5, Math.floor(verba / preco))
      if (n <= 0) continue
      r.mochila[bola] = (r.mochila[bola] ?? 0) + n
      r.dinheiro -= n * preco
      verba -= n * preco
      faltam -= n
    }
  }
  const temShare = (r.mochila.expShare ?? 0) > 0 || elencoDe(r).some((p) => p.item === 'expShare')
  const preco = itemInfo('expShare').preco
  if (!temShare && r.dinheiro >= preco * 5) {
    r.mochila.expShare = 1
    r.dinheiro -= preco
  }
}

/** O Exp. Share fica com o mais fraco da equipe, para ele acompanhar os outros. */
function ajustarExpShare(r: Rival): void {
  const elenco = elencoDe(r)
  const dono = elenco.find((p) => p.item === 'expShare')
  if (!dono && !(r.mochila?.expShare ?? 0)) return
  const time = timeDe(r)
  if (time.length < 2) return
  const fraco = time[time.length - 1]
  if (dono === fraco) return
  if (dono) dono.item = null
  else r.mochila!.expShare -= 1
  // O item que o mais fraco segurava volta para a mochila.
  if (fraco.item) r.mochila![fraco.item] = (r.mochila![fraco.item] ?? 0) + 1
  fraco.item = 'expShare'
  refazerEquipe(r)
}

/** Quanto do dinheiro o treinador aceita gastar num item para a equipe segurar (um por semana); na megapedra, mais. */
const FRACAO_ITEM = 0.15
const FRACAO_MEGAPEDRA = 0.3

const megapedraDe = (dex: number) => ITENS.find((i) => i.efeito.tipo === 'mega' && i.efeito.dex === dex)?.id ?? null

/**
 * Item que o Pokémon segura na equipe do treinador (só os que não se gastam na batalha): a megapedra dele (uma por
 * equipe, como na batalha), Restos para quem defende mais do que ataca e, nos outros, Faixa Escolhida ou Óculos
 * Escolhidos pelo ataque maior.
 */
function itemIdeal(p: PokemonResumo, podeMega: boolean): string {
  const mega = podeMega ? megapedraDe(p.dex) : null
  if (mega) return mega
  const b = especie(p.dex).base
  if (Math.max(b.atk, b.atkEsp) < (b.def + b.defEsp) / 2) return 'restos'
  return b.atk >= b.atkEsp ? 'faixaEscolhida' : 'oculosEscolhidos'
}

/**
 * Itens da equipe: quem saiu da equipe devolve o item para a mochila; quem está nela sem item pega o ideal da mochila
 * ou, se não tiver, compra (um item por semana, com até 15% do dinheiro; a megapedra, 30%). O Exp. Share fica como o
 * ajuste deixou.
 */
function equiparItens(r: Rival): void {
  const mochila = (r.mochila = r.mochila ?? {})
  const time = timeDe(r)
  for (const p of elencoDe(r)) {
    if (!p.item || p.item === 'expShare' || time.includes(p)) continue
    mochila[p.item] = (mochila[p.item] ?? 0) + 1
    p.item = null
  }
  const ehMega = (id: string | null | undefined) => !!id && itemInfo(id).efeito.tipo === 'mega'
  let temMega = time.some((p) => ehMega(p.item))
  let comprou = false
  // O mais forte primeiro: é ele quem fica com a megapedra.
  for (const p of time) {
    if (p.item) continue
    const id = itemIdeal(p, !temMega)
    const preco = itemInfo(id).preco
    if ((mochila[id] ?? 0) > 0) mochila[id] -= 1
    else if (!comprou && preco <= r.dinheiro * (ehMega(id) ? FRACAO_MEGAPEDRA : FRACAO_ITEM)) {
      r.dinheiro -= preco
      comprou = true
    } else continue
    p.item = id
    if (ehMega(id)) temMega = true
  }
  refazerEquipe(r)
}

/** Liga em que o treinador ainda tem insígnias a buscar (a da região dele primeiro), ou null. */
function ligaComInsigniaFaltando(s: EstadoJogo, r: Rival): Liga | null {
  const ordem = [...LIGAS].sort((a, b) => Number(b.regiao === r.regiao) - Number(a.regiao === r.regiao))
  return ordem.find((l) => l.ginasios.some((g) => !temInsignia(s, r, g.insignia.id)) || !temEliteNaLiga(r, l)) ?? null
}

/** Já venceu a Elite 4 dessa liga (conta pelas ligas que ele tem, na mesma ordem das insígnias). */
function temEliteNaLiga(r: Rival, l: Liga): boolean {
  const ordem = [...LIGAS].sort((a, b) => Number(b.regiao === r.regiao) - Number(a.regiao === r.regiao))
  return ordem.indexOf(l) < r.ligas
}

/**
 * Decide a semana: sai em expedição quando tem motivo (insígnia ou Elite 4 a buscar com a equipe pronta, ou Pokébolas e
 * espaço no elenco), nem sempre. O roteiro vai atrás dos ginásios que faltam, da Elite 4 com as 8 insígnias e completa
 * os dias com outras cidades (que podem repetir). Às vezes a viagem é a Alola ou Hisui, que não têm ginásios, para
 * capturar (mais para quem não tem ginásio a buscar; quem é de lá volta para casa).
 */
function decidirExpedicao(s: EstadoJogo, r: Rival): Rival['expedicao'] {
  const liga = ligaComInsigniaFaltando(s, r)
  const regiao = liga?.regiao ?? (ligaDaRegiao(r.regiao) ? r.regiao : LIGAS[0].regiao)
  const forca = nivelMedio(timeDe(r))
  const ginasios = liga ? liga.ginasios.filter((g) => !temInsignia(s, r, g.insignia.id) && g.lider !== r.nome && forca >= nivelDoLider(s, g) - TOLERANCIA_GINASIO) : []
  const elite = liga && liga.ginasios.every((g) => temInsignia(s, r, g.insignia.id)) && !temEliteNaLiga(r, liga)
  const capturar = bolasDe(r) > 0 && elencoDe(r).length < MAX_ELENCO
  if (!ginasios.length && !elite && !capturar) return null
  if (Math.random() >= CHANCE_EXPEDICAO) return null
  const objetivo = ginasios.length > 0 || elite
  if (capturar) {
    const deLa = REGIOES_SEM_LIGA.includes(r.regiao)
    const chance = objetivo ? CHANCE_SEM_LIGA.comObjetivo : deLa ? 1 : CHANCE_SEM_LIGA.semObjetivo
    const regiaoCaptura = Math.random() < chance ? (deLa ? r.regiao : embaralhar(REGIOES_SEM_LIGA)[0]) : null
    if (regiaoCaptura) {
      const lugares = embaralhar(destinosDaRegiao(regiaoCaptura))
      return { semana: s.semana, regiao: regiaoCaptura, roteiro: Array.from({ length: DIAS_EXPEDICAO }, (_, k) => lugares[k % lugares.length]) }
    }
  }
  const destinos = destinosDaRegiao(regiao).filter((c) => c !== liga?.sede || elite)
  const roteiro = [...ginasios.map((g) => g.cidade), ...(elite && liga ? [liga.sede] : [])].slice(0, DIAS_EXPEDICAO)
  const outras = embaralhar(destinos.filter((c) => c !== liga?.sede))
  for (let k = 0; roteiro.length < DIAS_EXPEDICAO && outras.length; k++) roteiro.push(outras[k % outras.length])
  return { semana: s.semana, regiao, roteiro: embaralhar(roteiro) }
}

const nivelDoLider = (s: EstadoJogo, g: GinasioOficial) => nivelMedio(personagem(s, g.lider)?.equipe ?? [])

// ---------- Fim da semana: as expedições acontecem ----------

/** Os treinadores em expedição nesta semana fazem a viagem (segunda a sábado), dia por dia. */
export function npcsNaSemana(s: EstadoJogo): void {
  for (const r of s.rivais) {
    if (r.expedicao?.semana === s.semana) viagem(s, r)
  }
}

/** HP de cada Pokémon do elenco durante a viagem (começa cheio; o Centro Pokémon recupera e encerra o dia). */
type Hp = Map<PokemonResumo, number>
const hpMaximo = (p: PokemonResumo) => calcularStats(p.dex, p.nivel).hp

function viagem(s: EstadoJogo, r: Rival): void {
  const exp = r.expedicao!
  const hp: Hp = new Map(elencoDe(r).map((p) => [p, hpMaximo(p)]))
  exp.roteiro.forEach((cidade, k) => {
    const data = somarDias(s.data, k + 1)
    const time = timeDe(r)
    const vida = time.reduce((t, p) => t + (hp.get(p) ?? 0), 0) / Math.max(1, time.reduce((t, p) => t + hpMaximo(p), 0))
    // Equipe cansada: passa no Centro Pokémon, e o dia acaba.
    if (vida < 0.5) {
      for (const p of elencoDe(r)) hp.set(p, hpMaximo(p))
      return
    }
    const g = ginasioDaCidade(exp.regiao, cidade)
    if (g) desafiarGinasio(s, r, g, exp.regiao, time, hp, data)
    const liga = ligaDaRegiao(exp.regiao)
    if (liga && cidade === liga.sede && liga.ginasios.every((x) => temInsignia(s, r, x.insignia.id)) && !temEliteNaLiga(r, liga)) desafiarElite(s, r, liga, hp, data)
    for (const e of gerarEncontros(s, exp.regiao, cidade, { nivelMedio: nivelMedio(timeDe(r)), rank: r.rank })) encontro(s, r, e, hp, data)
  })
  r.expedicao = null
  refazerEquipe(r)
}

/**
 * Batalha do treinador (lado A) com o HP da viagem: ele escolhe a ordem contra quem abre do outro lado (ou leva os que
 * quer treinar na frente, nos selvagens). Os Pokémon dele ganham a EXP dos nocautes; a batalha vai para o histórico só
 * quando é contra outro treinador (sem `historico`, nos selvagens, não fica registrada).
 */
function lutar(
  s: EstadoJogo, r: Rival, ordem: PokemonResumo[], ladoB: LadoBatalha, fator: number, hp: Hp, data: string,
  historico?: Pick<PartidaRival, 'contexto' | 'adversarioId'>,
) {
  const vivos = ordem.filter((p) => (hp.get(p) ?? 0) > 0).slice(0, 6)
  const equipe = vivos.map((p) => {
    const x = pokemonDoResumo(p)
    x.hpAtual = Math.min(hp.get(p) ?? 0, x.stats.hp)
    return x
  })
  const sim = simularBatalha({ nome: r.nome, avatar: r.avatar, postura: posturaDoTreinador(r.id), equipe }, ladoB, { xpPorNocaute: (d) => d.nivel * fator, semTrocas: !historico })
  vivos.forEach((p, i) => hp.set(p, sim.hpFinalA[i]))
  const xp = darXpAoRival(r, vivos, xpDosEventos(sim.eventosA))
  // Quem subiu de nível ganha o HP a mais, como os seus.
  for (const p of vivos) if ((hp.get(p) ?? 0) > 0) hp.set(p, Math.min(hpMaximo(p), hp.get(p)!))
  if (historico) registrarPartidaRival(r, { data, semana: s.semana, venceu: sim.vencedor === 'a', rankAntes: r.rank, rank: r.rank, xp, ...historico })
  return sim
}

/** Desafia o líder da cidade, se ainda não tem a insígnia, o líder está em casa e a equipe aguenta. */
function desafiarGinasio(s: EstadoJogo, r: Rival, g: GinasioOficial, regiao: string, time: PokemonResumo[], hp: Hp, data: string): void {
  const lider = personagem(s, g.lider)
  if (!lider || lider === r || temInsignia(s, r, g.insignia.id) || !emCasa(s, lider) || desafiadoNoDia(lider, data)) return
  // O líder só recusa com a diferença de força bem grande (a mesma regra do seu desafio).
  if (nivelMedio(time) < nivelMedio(lider.equipe) - TOLERANCIA_GINASIO) return
  const meus = ordemContra(time, ordemContra(lider.equipe)[0])
  const deles = ordemContra(lider.equipe, meus[0])
  const ladoB: LadoBatalha = { nome: lider.nome, avatar: lider.avatar, equipe: deles.map(pokemonDoResumo) }
  const sim = lutar(s, r, meus, ladoB, XP_LIDER, hp, data, { contexto: 'ginasio', adversarioId: lider.id })
  const xpLider = darXpAoRival(lider, deles, sim.xpB)
  registrarPartidaRival(lider, { data, semana: s.semana, adversarioId: r.id, venceu: sim.vencedor === 'b', rankAntes: lider.rank, rank: lider.rank, xp: xpLider, contexto: 'ginasio' })
  if (sim.vencedor === 'a') {
    r.conquistas = [...(r.conquistas ?? []), { id: g.insignia.id, regiao, cidade: g.cidade, lider: g.lider, data }]
    r.insignias += 1
  }
}

/** Os quatro da Elite 4 em sequência, sem curar entre eles; vencendo todos, conta mais uma liga. Todos precisam estar em casa. */
function desafiarElite(s: EstadoJogo, r: Rival, liga: Liga, hp: Hp, data: string): void {
  const membros = liga.elite.map((n) => personagem(s, n))
  if (membros.some((m) => !m || !emCasa(s, m) || desafiadoNoDia(m, data))) return
  for (const m of membros as Rival[]) {
    const meus = ordemContra(timeDe(r), ordemContra(m.equipe)[0])
    const deles = ordemContra(m.equipe, meus[0])
    const ladoB: LadoBatalha = { nome: m.nome, avatar: m.avatar, equipe: deles.map(pokemonDoResumo) }
    const sim = lutar(s, r, meus, ladoB, XP_ELITE, hp, data, { contexto: 'elite', adversarioId: m.id })
    const xp = darXpAoRival(m, deles, sim.xpB)
    registrarPartidaRival(m, { data, semana: s.semana, adversarioId: r.id, venceu: sim.vencedor === 'b', rankAntes: m.rank, rank: m.rank, xp, contexto: 'elite' })
    if (sim.vencedor !== 'a') return
  }
  r.ligas += 1
}

/**
 * Um selvagem: captura se tem Pokébola, espaço no elenco e ainda não tem a espécie (ou é shiny); senão, batalha por EXP,
 * levando na frente os mais fracos do elenco (ele escolhe treinar quem ficou para trás).
 */
function encontro(s: EstadoJogo, r: Rival, e: { dex: number; nivel: number; shiny?: boolean }, hp: Hp, data: string): void {
  const elenco = elencoDe(r)
  // Só vale a Pokébola o que ainda não tem e que não fica muito atrás da equipe (ou um shiny).
  const novo = (!elenco.some((p) => p.dex === e.dex) && e.nivel >= nivelMedio(timeDe(r)) - 15) || e.shiny
  if (novo && elenco.length < MAX_ELENCO && bolasDe(r) > 0) {
    // Nos de nível baixo, a Pokébola comum basta; as melhores ficam para os fortes.
    for (const bola of e.nivel <= 25 ? [...POKEBOLAS].reverse() : POKEBOLAS) {
      while ((r.mochila?.[bola] ?? 0) > 0) {
        r.mochila![bola] -= 1
        const efeito = itemInfo(bola).efeito
        if (efeito.tipo === 'captura' && Math.random() < chanceDeCaptura(efeito.chance, e.nivel)) {
          rivalCaptura(r, e.dex, e.nivel)
          hp.set(elencoDe(r).at(-1)!, hpMaximo(elencoDe(r).at(-1)!))
          return
        }
        if (Math.random() < 0.5) return // escapou e fugiu
      }
    }
    return
  }
  const time = timeDe(r)
  const banco = [...elenco].filter((p) => !time.includes(p)).sort((a, b) => forcaNoElenco(a) - forcaNoElenco(b))
  const ordem = [...banco.slice(0, 2), ...[...time].reverse()]
  if (!ordem.some((p) => (hp.get(p) ?? 0) > 0)) return
  const selvagem = criarPokemon(e.dex, e.nivel)
  if (e.shiny) selvagem.shiny = true
  lutar(s, r, ordem, { nome: `${especie(e.dex).nome} selvagem`, avatar: spriteHdUrl(e.dex, e.shiny), equipe: [selvagem] }, XP_SELVAGEM, hp, data)
}
