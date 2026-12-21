import { criarPokemon } from './pokemon'
import { CHANCE_SHINY } from '../data/especies'
import { CIDADES } from '../data/regioes'
import { ESPECIES_COMUNS, especie, especiesDaRegiao } from '../data/especies'
import { ginasioDaCidade, ligaDaRegiao, type GinasioOficial, type Liga } from '../data/ligas'
import type { Tipo } from '../data/tipos'
import { montarEquipe } from '../data/treinadores'
import {
  aplicarResultadoEquipe, historicoDosTitulares, CIDADES_PARA_CHOCAR, comResumo, gerarEncontros, xpPorNivel, enviarMensagem, falha, ladoJogador, movimentar, ok, registrarEvento, titulares, type Resultado,
} from './acoes'
import { simularBatalha } from './batalha'
import type { Batalha, EstadoJogo, LadoBatalha, PokemonResumo, Rival } from './modelo'
import { deResumo } from './pokemon'
import { formatarDinheiro, inteiro, limitar, novoId, somarDias, sortear } from './util'

/** Dias de viagem numa expedição: uma cidade por dia. */
export const DIAS_EXPEDICAO = 7

/** Quanto abaixo do nível do líder a equipe pode estar antes de ele recusar a batalha. */
const TOLERANCIA_NIVEL = 5

// ---------- Força dos líderes ----------

/**
 * Nível dos Pokémon dos líderes: sobe com o total de insígnias do jogador (de todas as regiões), como no anime,
 * em que o líder escolhe a equipe conforme as insígnias do desafiante. A primeira é nível 10; perto de 95 no fim.
 */
export function nivelDoLider(totalInsignias: number): number {
  return Math.round(10 + 85 * (1 - Math.exp(-totalInsignias / 14)))
}

export function tamanhoEquipeLider(totalInsignias: number): number {
  return limitar(2 + Math.floor(totalInsignias / 2), 2, 6)
}

/** Nível do membro `i` (0 a 3) da Elite 4: um pouco acima do último ginásio, crescendo a cada membro. */
export function nivelDaElite(totalInsignias: number, i: number): number {
  return limitar(nivelDoLider(totalInsignias) + 3 + i * 2, 10, 100)
}

/** Média de nível dos titulares mais fortes; posições vazias contam como zero (equipe pequena é equipe fraca). */
export function forcaDaEquipe(s: EstadoJogo, tamanho: number): number {
  const niveis = titulares(s).map((p) => p.nivel).sort((a, b) => b - a).slice(0, tamanho)
  return Math.round(niveis.reduce((t, n) => t + n, 0) / tamanho)
}

/** Personagem do ranking pelo nome (líderes e Elite 4 estão todos lá). */
function personagem(s: EstadoJogo, nome: string): Rival | undefined {
  return s.rivais.find((r) => r.nome === nome)
}

/** Tipo que mais aparece no elenco (para completar a equipe de quem não é de um tipo só). */
function tipoPredominante(especies: number[]): Tipo {
  const conta = new Map<Tipo, number>()
  for (const dex of especies) for (const t of especie(dex).tipos) conta.set(t, (conta.get(t) ?? 0) + 1)
  return [...conta.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? 'Normal'
}

/**
 * Equipe de um líder ou membro da Elite 4: o parceiro e outros do próprio elenco; se o elenco for menor que a
 * equipe, completa com Pokémon do tipo dele, nativos da região quando possível (mais evoluídos quanto maior o nível).
 */
function equipeDaLiga(especies: number[], tipo: Tipo, regiao: string, nivel: number, tamanho: number): PokemonResumo[] {
  const dexes = montarEquipe(especies, tamanho)
  const tier = nivel < 22 ? 1 : nivel < 42 ? 2 : 3
  const doTipo = (lista: typeof ESPECIES_COMUNS) => lista.filter((e) => e.tipos.includes(tipo) && !dexes.includes(e.dex))
  while (dexes.length < tamanho) {
    const nativos = doTipo(especiesDaRegiao(regiao))
    const todos = doTipo(ESPECIES_COMUNS)
    // Prefere o estágio que combina com o nível; se faltar, qualquer um abaixo dele.
    const opcoes = [nativos.filter((e) => e.tier === tier), todos.filter((e) => e.tier === tier), nativos.filter((e) => e.tier <= tier), todos.filter((e) => e.tier <= tier)]
    const pool = opcoes.find((o) => o.length > 0)
    if (!pool) break
    dexes.push(sortear(pool).dex)
  }
  // O parceiro (o primeiro) vem um pouco mais forte.
  return dexes.map((dex, i) => ({ dex, nivel: limitar(nivel + (i === 0 ? 2 : inteiro(-2, 0)), 3, 100) }))
}

// ---------- Consultas ----------

export function temInsignia(s: EstadoJogo, id: string): boolean {
  return s.insignias.some((i) => i.id === id)
}

export function insigniasNaRegiao(s: EstadoJogo, regiao: string): number {
  return s.insignias.filter((i) => i.regiao === regiao).length
}

/** A Elite 4 só recebe quem tem as 8 insígnias da região. */
export function eliteLiberada(s: EstadoJogo, liga: Liga): boolean {
  return liga.ginasios.every((g) => temInsignia(s, g.insignia.id))
}

/** Destinos de viagem da região: as cidades e, se houver liga, a sede da Elite 4. */
export function destinosDaRegiao(regiao: string): string[] {
  const cidades = CIDADES.filter((c) => c.regiao === regiao).map((c) => c.nome)
  const liga = ligaDaRegiao(regiao)
  return liga ? [...cidades, liga.sede] : cidades
}

/** Data do dia da expedição (o dia 1 é o primeiro dia da semana). */
function dataDoDia(s: EstadoJogo): string {
  return somarDias(s.data, Math.max(0, (s.expedicao?.dia ?? 1) - 1))
}

export interface InfoDesafio {
  nome: string
  avatar: string
  titulo: string
  nivel: number
  tamanho: number
  /** Motivo de o líder recusar a batalha agora (equipe fraca). */
  recusa: string | null
}

/** O que o jogador sabe do líder antes de pedir a batalha. */
export function infoLider(s: EstadoJogo, g: GinasioOficial): InfoDesafio {
  const total = s.insignias.length
  const nivel = nivelDoLider(total)
  const tamanho = tamanhoEquipeLider(total)
  const p = personagem(s, g.lider)
  const forca = forcaDaEquipe(s, tamanho)
  return {
    nome: g.lider,
    avatar: p?.avatar ?? '',
    titulo: `Líder de ${g.cidade}`,
    nivel,
    tamanho,
    recusa:
      forca < nivel - TOLERANCIA_NIVEL
        ? `${g.lider}: "Sua equipe ainda não está pronta para a ${g.insignia.nome}. Volte com ${tamanho} Pokémon perto do nível ${nivel}."`
        : null,
  }
}

export function infoElite(s: EstadoJogo, liga: Liga, i: number): InfoDesafio {
  const nome = liga.elite[i]
  const p = personagem(s, nome)
  const nivel = nivelDaElite(s.insignias.length, i)
  const forca = forcaDaEquipe(s, 6)
  return {
    nome,
    avatar: p?.avatar ?? '',
    titulo: p?.titulo ?? liga.nomeElite,
    nivel,
    tamanho: 6,
    recusa: forca < nivel - TOLERANCIA_NIVEL ? `${nome}: "Volte quando a sua equipe tiver 6 Pokémon perto do nível ${nivel}."` : null,
  }
}

// ---------- Ações ----------

/** Um passo para cada ovo (uma cidade visitada); os que completam chocam e entram no elenco. Devolve quem nasceu. */
export function avancarOvos(s: EstadoJogo): string[] {
  const nasceram: string[] = []
  for (const o of s.ovos ?? []) {
    o.cidades -= 1
    if (o.cidades > 0) continue
    const p = criarPokemon(o.dex, 1)
    if (Math.random() < CHANCE_SHINY) p.shiny = true
    s.equipe.push(p)
    nasceram.push(`${p.shiny ? '✨ ' : ''}${p.nome}`)
    enviarMensagem(s, 'Centro de Treinamento', `O ovo chocou: ${p.nome}!`, `Depois de ${CIDADES_PARA_CHOCAR} cidades, nasceu um ${p.nome}${p.shiny ? ' shiny' : ''}. Ele já está no seu elenco.`)
  }
  s.ovos = (s.ovos ?? []).filter((o) => o.cidades > 0)
  return nasceram
}

/** Viaja para outra cidade da região (ou para a sede da liga). Gasta um dia da expedição. */
export function viajarPara(s: EstadoJogo, destino: string): Resultado {
  const exp = s.expedicao
  if (!exp) return falha('Você não está em expedição.')
  if (s.adversarioSemanaId) return falha('Jogue a partida oficial da semana antes de viajar.')
  if (exp.dia >= DIAS_EXPEDICAO) return falha('Os dias da expedição acabaram. Use CONTINUAR para voltar para casa.')
  if (destino === exp.cidade) return falha(`Você já está em ${destino}.`)
  if (!destinosDaRegiao(exp.regiao).includes(destino)) return falha('Destino fora da região.')
  const liga = ligaDaRegiao(exp.regiao)
  const sede = liga?.sede === destino
  if (sede && !eliteLiberada(s, liga!)) return falha(`A ${liga!.nomeElite} só recebe quem tem as 8 insígnias de ${exp.regiao}.`)
  exp.dia += 1
  exp.cidade = destino
  exp.batalhou = false
  exp.elite = sede ? 0 : null
  exp.trajeto = (exp.trajeto ?? []).filter((c) => c !== destino)
  exp.visitadas = [...(exp.visitadas ?? []), { dia: exp.dia, cidade: destino }]
  exp.encontros = gerarEncontros(s, exp.regiao, destino)
  const chocados = avancarOvos(s)
  return ok(`Dia ${exp.dia}: você chegou a ${destino}.${chocados.length ? ` 🥚 Chocou: ${chocados.join(', ')}!` : ''}`)
}

/** Centro Pokémon da cidade: recupera o HP de toda a equipe, de graça. Na liga, só antes do primeiro duelo. */
export function usarCentroPokemon(s: EstadoJogo): Resultado {
  const exp = s.expedicao
  if (!exp?.cidade) return falha('Viaje até uma cidade para usar o Centro Pokémon.')
  if (exp.elite !== null && exp.elite > 0) return falha('No meio do desafio da liga não há como voltar ao Centro Pokémon.')
  s.equipe.forEach((p) => (p.hpAtual = p.stats.hp))
  return ok('Enfermeira Joy: "Seus Pokémon estão totalmente recuperados!"')
}

function podeBatalhar(s: EstadoJogo): Resultado | null {
  const exp = s.expedicao
  if (!exp?.cidade) return falha('Viaje até uma cidade primeiro.')
  if (exp.batalhou) return falha('Você já batalhou hoje. Viaje para outra cidade e volte em outro dia.')
  if (!titulares(s).some((p) => p.hpAtual > 0)) return falha('Nenhum titular com HP. Passe no Centro Pokémon.')
  return null
}

function ladoDaLiga(s: EstadoJogo, nome: string, detalhe: string, nivel: number, tamanho: number, tipo: Tipo | null): LadoBatalha {
  const regiao = s.expedicao!.regiao
  const p = personagem(s, nome)
  const especies = p?.especies ?? []
  const equipe = equipeDaLiga(especies, tipo ?? (especies.length ? tipoPredominante(especies) : 'Normal'), regiao, nivel, tamanho)
  return { nome, avatar: p?.avatar ?? '', detalhe, equipe: equipe.map(deResumo) }
}

/** Pede a batalha ao líder do ginásio da cidade. Ele recusa se a equipe for fraca demais. */
export function desafiarLider(s: EstadoJogo): Batalha | Resultado {
  const bloqueio = podeBatalhar(s)
  if (bloqueio) return bloqueio
  const exp = s.expedicao!
  const g = ginasioDaCidade(exp.regiao, exp.cidade!)
  if (!g) return falha(`${exp.cidade} não tem ginásio oficial.`)
  if (temInsignia(s, g.insignia.id)) return falha(`Você já tem a ${g.insignia.nome}.`)
  const info = infoLider(s, g)
  if (info.recusa) return falha(info.recusa)

  exp.batalhou = true
  const data = dataDoDia(s)
  const ladoA = ladoJogador(s)
  const ladoB = ladoDaLiga(s, g.lider, `${info.titulo} • ${g.insignia.nome}`, info.nivel, info.tamanho, g.insignia.tipo)
  const sim = simularBatalha(ladoA, ladoB, { xpPorNocaute: xpPorNivel(8) })
  const venceu = sim.vencedor === 'a'
  const resumo: string[] = []
  let destaque = 'Sem insígnia'

  if (venceu) {
    s.insignias.push({ id: g.insignia.id, regiao: exp.regiao, cidade: g.cidade, lider: g.lider, data })
    const premio = 300 + info.nivel * 20
    movimentar(s, premio, `Vitória no ginásio de ${g.cidade}`, 'treinador')
    resumo.push(`Você conquistou a ${g.insignia.nome}!`, `💰 Prêmio: +${formatarDinheiro(premio)}`)
    destaque = `🎖️ ${g.insignia.nome}`
    registrarEvento(s, `${g.insignia.nome} (${g.lider})`, 'liga', data)
    const liga = ligaDaRegiao(exp.regiao)!
    const tem = insigniasNaRegiao(s, exp.regiao)
    resumo.push(`Insígnias de ${exp.regiao}: ${tem}/8`)
    if (eliteLiberada(s, liga)) {
      resumo.push(`A ${liga.nomeElite} de ${exp.regiao} aceita o seu desafio em ${liga.sede}!`)
      enviarMensagem(
        s,
        `Liga Pokémon de ${exp.regiao}`,
        `${liga.nomeElite} liberada`,
        `Com as 8 insígnias de ${exp.regiao}, você pode desafiar a ${liga.nomeElite} em ${liga.sede}. Vença os quatro em sequência para entrar no Hall da Fama.`,
      )
    }
  } else {
    resumo.push(`${g.lider} venceu. Recupere a equipe e tente de novo em outro dia.`)
  }
  resumo.push(...aplicarResultadoEquipe(s, sim.hpFinalA, sim.xpA, historicoDosTitulares(sim, data, g.lider, 'liga')))

  const batalha: Batalha = {
    id: novoId('bat'),
    contexto: 'liga',
    titulo: `Ginásio de ${g.cidade} — ${g.insignia.nome}`,
    data,
    a: ladoA,
    b: ladoB,
    linhas: comResumo(sim.linhas, resumo),
    vencedor: sim.vencedor,
    resumo,
    destaque,
  }
  s.ultimaBatalha = batalha
  return batalha
}

/** Enfrenta o próximo membro da Elite 4. Os quatro são seguidos, sem Centro Pokémon entre eles; perder encerra o desafio. */
export function desafiarElite(s: EstadoJogo): Batalha | Resultado {
  const bloqueio = podeBatalhar(s)
  if (bloqueio) return bloqueio
  const exp = s.expedicao!
  const liga = ligaDaRegiao(exp.regiao)
  if (!liga || exp.cidade !== liga.sede || exp.elite === null) return falha('A Elite 4 fica na sede da liga.')
  const i = exp.elite
  const info = infoElite(s, liga, i)
  if (info.recusa) return falha(info.recusa)

  const data = dataDoDia(s)
  const ladoA = ladoJogador(s)
  const ladoB = ladoDaLiga(s, info.nome, info.titulo, info.nivel, 6, null)
  const sim = simularBatalha(ladoA, ladoB, { xpPorNocaute: xpPorNivel(10) })
  const venceu = sim.vencedor === 'a'
  const resumo: string[] = []
  let destaque = `${liga.nomeElite} ${i + 1}/4`
  let campeao = false

  if (venceu) {
    const premio = 500 + info.nivel * 25
    movimentar(s, premio, `Vitória sobre ${info.nome} (${liga.nomeElite} de ${exp.regiao})`, 'treinador')
    resumo.push(`💰 Prêmio: +${formatarDinheiro(premio)}`)
    exp.elite = i + 1
    if (exp.elite < liga.elite.length) {
      resumo.push(`Próximo adversário: ${liga.elite[exp.elite]}. Use itens da Mochila se precisar: aqui não há Centro Pokémon.`)
    } else {
      exp.elite = null
      exp.batalhou = true
      campeao = true
      const bonus = 5000
      movimentar(s, bonus, `Troféu da ${liga.nomeElite} de ${exp.regiao}`, 'treinador')
      // A foto do Hall da Fama mostra a equipe depois da batalha final (com os níveis ganhos nela).
      resumo.push(...aplicarResultadoEquipe(s, sim.hpFinalA, sim.xpA, historicoDosTitulares(sim, data, info.nome, 'liga')))
      s.hallDaFama.unshift({
        id: novoId('hall'),
        regiao: exp.regiao,
        titulo: liga.nomeElite,
        data,
        semana: s.semana,
        treinador: { nome: s.jogador.nome, avatar: s.jogador.avatar, rank: s.jogador.rank },
        equipe: titulares(s).map((p) => ({ dex: p.dex, nome: p.nome, nivel: p.nivel, shiny: p.shiny })),
      })
      resumo.unshift(`🏆 Você venceu a ${liga.nomeElite} de ${exp.regiao}! Bônus do troféu: ${formatarDinheiro(bonus)}`, 'A sua equipe entrou para o Hall da Fama.')
      destaque = `🏆 Campeão de ${exp.regiao}`
      registrarEvento(s, `Troféu: ${liga.nomeElite} de ${exp.regiao}`, 'liga', data)
      enviarMensagem(
        s,
        `Liga Pokémon de ${exp.regiao}`,
        `Hall da Fama: campeão de ${exp.regiao}!`,
        `Parabéns! Você venceu a ${liga.nomeElite} de ${exp.regiao} e a foto da sua equipe já está no Hall da Fama.`,
      )
    }
  } else {
    exp.elite = null
    exp.batalhou = true
    resumo.push(`${info.nome} venceu: o desafio da ${liga.nomeElite} acabou. Para tentar de novo, volte à ${liga.sede} em outro dia.`)
  }
  if (!campeao) resumo.push(...aplicarResultadoEquipe(s, sim.hpFinalA, sim.xpA, historicoDosTitulares(sim, data, info.nome, 'liga')))

  const batalha: Batalha = {
    id: novoId('bat'),
    contexto: 'liga',
    titulo: `${liga.nomeElite} de ${exp.regiao} — ${i + 1}/4`,
    data,
    a: ladoA,
    b: ladoB,
    linhas: comResumo(sim.linhas, resumo),
    vencedor: sim.vencedor,
    resumo,
    destaque,
  }
  s.ultimaBatalha = batalha
  return batalha
}
