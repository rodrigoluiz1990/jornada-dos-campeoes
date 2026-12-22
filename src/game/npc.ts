import { especie, spriteHdUrl } from '../data/especies'
import { itemInfo } from '../data/itens'
import { LIGAS, ginasioDaCidade, ligaDaRegiao, type GinasioOficial, type Liga } from '../data/ligas'
import { forcaNoElenco } from '../data/treinadores'
import { chanceDeCaptura, gerarEncontros } from './acoes'
import { simularBatalha } from './batalha'
import { darXpAoRival, elencoDe, ordemContra, pokemonDoResumo, refazerEquipe, rivalCaptura, xpDosEventos } from './elencoRival'
import { insigniasDoRival } from './estadoRival'
import { DIAS_EXPEDICAO, destinosDaRegiao } from './liga'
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

/** Quanto abaixo do nível médio do líder a equipe pode estar para o treinador arriscar o desafio. */
const TOLERANCIA = 5

/** Chance de um treinador sair em expedição numa semana em que tem motivo (insígnia a buscar ou espaço para capturar). */
const CHANCE_EXPEDICAO = 0.4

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
    r.expedicao = decidirExpedicao(s, r)
  }
}

/** Pokébolas quando acabam (a melhor que o dinheiro permite sem gastar mais de um décimo dele) e o Exp. Share. */
function comprar(r: Rival): void {
  r.mochila = r.mochila ?? {}
  if (bolasDe(r) < 3 && elencoDe(r).length < MAX_ELENCO) {
    const bola = POKEBOLAS.find((b) => itemInfo(b).preco * 10 <= r.dinheiro * 0.1)
    if (bola) {
      r.mochila[bola] = (r.mochila[bola] ?? 0) + 10
      r.dinheiro -= itemInfo(bola).preco * 10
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
  fraco.item = 'expShare'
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
 * os dias com outras cidades (que podem repetir).
 */
function decidirExpedicao(s: EstadoJogo, r: Rival): Rival['expedicao'] {
  const liga = ligaComInsigniaFaltando(s, r)
  const regiao = liga?.regiao ?? (ligaDaRegiao(r.regiao) ? r.regiao : LIGAS[0].regiao)
  const forca = nivelMedio(timeDe(r))
  const ginasios = liga ? liga.ginasios.filter((g) => !temInsignia(s, r, g.insignia.id) && g.lider !== r.nome && forca >= nivelDoLider(s, g) - TOLERANCIA) : []
  const elite = liga && liga.ginasios.every((g) => temInsignia(s, r, g.insignia.id)) && !temEliteNaLiga(r, liga)
  const capturar = bolasDe(r) > 0 && elencoDe(r).length < MAX_ELENCO
  if (!ginasios.length && !elite && !capturar) return null
  if (Math.random() >= CHANCE_EXPEDICAO) return null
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
 * quer treinar na frente, nos selvagens). Os Pokémon dele ganham a EXP dos nocautes e a batalha vai para o histórico.
 */
function lutar(
  s: EstadoJogo, r: Rival, ordem: PokemonResumo[], ladoB: LadoBatalha, fator: number, hp: Hp, data: string,
  historico: Pick<PartidaRival, 'contexto' | 'adversarioId' | 'adversario'>,
) {
  const vivos = ordem.filter((p) => (hp.get(p) ?? 0) > 0).slice(0, 6)
  const equipe = vivos.map((p) => {
    const x = pokemonDoResumo(p)
    x.hpAtual = Math.min(hp.get(p) ?? 0, x.stats.hp)
    return x
  })
  const sim = simularBatalha({ nome: r.nome, avatar: r.avatar, equipe }, ladoB, { xpPorNocaute: (d) => d.nivel * fator })
  vivos.forEach((p, i) => hp.set(p, sim.hpFinalA[i]))
  const xp = darXpAoRival(r, vivos, xpDosEventos(sim.eventosA))
  // Quem subiu de nível ganha o HP a mais, como os seus.
  for (const p of vivos) if ((hp.get(p) ?? 0) > 0) hp.set(p, Math.min(hpMaximo(p), hp.get(p)!))
  registrarPartidaRival(r, { data, semana: s.semana, venceu: sim.vencedor === 'a', rankAntes: r.rank, rank: r.rank, xp, ...historico })
  return sim
}

/** Desafia o líder da cidade, se ainda não tem a insígnia, o líder está em casa e a equipe aguenta. */
function desafiarGinasio(s: EstadoJogo, r: Rival, g: GinasioOficial, regiao: string, time: PokemonResumo[], hp: Hp, data: string): void {
  const lider = personagem(s, g.lider)
  if (!lider || lider === r || temInsignia(s, r, g.insignia.id) || !emCasa(s, lider) || desafiadoNoDia(lider, data)) return
  if (nivelMedio(time) < nivelMedio(lider.equipe) - TOLERANCIA) return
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
    for (const bola of POKEBOLAS) {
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
  const nome = `${especie(e.dex).nome} selvagem`
  const avatar = spriteHdUrl(e.dex, e.shiny)
  lutar(s, r, ordem, { nome, avatar, equipe: [selvagem] }, XP_SELVAGEM, hp, data, { contexto: 'selvagem', adversarioId: '', adversario: { nome, avatar } })
}
