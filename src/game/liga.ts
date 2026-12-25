import { criarPokemon } from './pokemon'
import { CHANCE_SHINY } from '../data/especies'
import { CIDADES } from '../data/regioes'
import { ESPECIES_COMUNS } from '../data/especies'
import { ginasioDaCidade, ligaDaRegiao, type GinasioOficial, type Liga } from '../data/ligas'
import type { Tipo } from '../data/tipos'
import { NIVEL_MINIMO_LIDER } from '../data/treinadores'
import {
  aplicarResultadoEquipe, entrarNoElenco, historicoDosTitulares, CIDADES_PARA_CHOCAR, comResumo, gerarEncontros, xpPorNivel, enviarMensagem, falha, ladoJogador, movimentar, ok, registrarEvento, titulares, type Resultado,
} from './acoes'
import { simularDoJogador } from './lance'
import { pendenciaDeDomingo } from './mundial'
import { posturaDoTreinador } from './tatica'
import type { Batalha, EstadoJogo, LadoBatalha, PokemonResumo, Rival } from './modelo'
import { darXpAoRival, ordemContra, pokemonDoResumo } from './elencoRival'
import { desafiadoNoDia, emCasa } from './npc'
import { registrarPartidaRival } from './rodada'
import { formatarData, formatarDinheiro, novoId, somarDias, sorteio } from './util'

/** Dias de viagem numa expedição: uma cidade por dia, de segunda a sábado (o domingo é da partida oficial). */
export const DIAS_EXPEDICAO = 6

/** Nome curto de cada dia da semana (0 = domingo). */
export const NOMES_DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

/** Quanto abaixo do nível da Elite 4 a equipe pode estar antes de ela recusar a batalha. */
const TOLERANCIA_NIVEL = 5
/** No ginásio o líder só recusa quando a diferença de força é bem grande (e os treinadores do ranking seguem a mesma regra). */
export const TOLERANCIA_GINASIO = 15

/** Média de nível dos titulares mais fortes; posições vazias contam como zero (equipe pequena é equipe fraca). */
export function forcaDaEquipe(s: EstadoJogo, tamanho: number): number {
  const niveis = titulares(s).map((p) => p.nivel).sort((a, b) => b - a).slice(0, tamanho)
  return Math.round(niveis.reduce((t, n) => t + n, 0) / tamanho)
}

/** Personagem do ranking pelo nome (líderes e Elite 4 estão todos lá). */
function personagem(s: EstadoJogo, nome: string): Rival | undefined {
  return s.rivais.find((r) => r.nome === nome)
}

/**
 * Equipe de um líder ou membro da Elite 4: a dele (a do modal, a mesma das partidas oficiais). Sem o personagem no
 * ranking, Pokémon do tipo dele no nível mínimo de líder.
 */
export function equipeDoTreinador(s: EstadoJogo, nome: string, tipo: Tipo | null = null): PokemonResumo[] {
  const p = personagem(s, nome)
  if (p?.equipe.length) return p.equipe
  const doTipo = ESPECIES_COMUNS.filter((e) => e.tier === 3 && (!tipo || e.tipos.includes(tipo))).slice(0, 6)
  return doTipo.map((e) => ({ dex: e.dex, nivel: NIVEL_MINIMO_LIDER }))
}

/** Nível médio de uma equipe (o que o desafio pede da sua). */
const nivelMedio = (equipe: PokemonResumo[]) => Math.round(equipe.reduce((t, p) => t + p.nivel, 0) / Math.max(1, equipe.length))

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

/** Data do dia da expedição: a semana começa no domingo, e o dia 1 da viagem é a segunda. */
function dataDoDia(s: EstadoJogo): string {
  return somarDias(s.data, s.expedicao?.dia ?? 0)
}

/** Por que a cidade não pode entrar no roteiro da região (null se pode). */
export function motivoDestino(s: EstadoJogo, regiao: string, destino: string): string | null {
  if (!destinosDaRegiao(regiao).includes(destino)) return `${destino} não fica em ${regiao}.`
  const liga = ligaDaRegiao(regiao)
  if (liga?.sede === destino && !eliteLiberada(s, liga)) return `A ${liga.nomeElite} só recebe quem tem as 8 insígnias de ${regiao}.`
  return null
}

// ---------- Roteiro da expedição ----------

/**
 * Marca a expedição para a semana seguinte, com o roteiro: uma cidade por dia a partir de segunda (até sábado); a mesma
 * cidade pode aparecer em dias diferentes. Ela começa quando a semana virar.
 */
export function agendarExpedicao(s: EstadoJogo, regiao: string, roteiro: string[]): Resultado {
  if (destinosDaRegiao(regiao).length === 0) return falha('Região desconhecida.')
  if (s.expedicao) return falha(`Você já está em expedição em ${s.expedicao.regiao}.`)
  if (roteiro.length === 0) return falha('Escolha a cidade de pelo menos um dia.')
  if (roteiro.length > DIAS_EXPEDICAO) return falha(`A expedição tem ${DIAS_EXPEDICAO} dias, de segunda a sábado.`)
  for (const c of roteiro) {
    const motivo = motivoDestino(s, regiao, c)
    if (motivo) return falha(motivo)
  }
  s.expedicaoAgendada = regiao
  s.trajetoAgendado = [...roteiro]
  const dias = roteiro.length === 1 ? '1 dia (segunda)' : `${roteiro.length} dias, de segunda a ${NOMES_DIAS[roteiro.length].toLowerCase()}`
  return ok(`Expedição em ${regiao} marcada para a semana ${s.semana + 1}: ${dias}.`)
}

/** Põe uma cidade no fim do trajeto da expedição em andamento (pode repetir; um dia por cidade, até sábado). */
export function escolherCidade(s: EstadoJogo, cidade: string): Resultado {
  const exp = s.expedicao
  if (!exp) return falha('Você não está em expedição.')
  const trajeto = exp.trajeto ?? []
  if (exp.dia + trajeto.length >= DIAS_EXPEDICAO) return falha('O trajeto já ocupa todos os dias até sábado.')
  const motivo = motivoDestino(s, exp.regiao, cidade)
  if (motivo) return falha(motivo)
  exp.trajeto = [...trajeto, cidade]
  const dia = exp.dia + exp.trajeto.length
  return ok(`${cidade} entrou no trajeto (${NOMES_DIAS[dia]}, ${formatarData(somarDias(s.data, dia))}).`)
}

/** Tira do trajeto a parada na posição `indice`. */
export function tirarDoTrajeto(s: EstadoJogo, indice: number): Resultado {
  const exp = s.expedicao
  if (!exp) return falha('Você não está em expedição.')
  const cidade = (exp.trajeto ?? [])[indice]
  if (cidade === undefined) return falha('Essa parada não está no trajeto.')
  exp.trajeto = (exp.trajeto ?? []).filter((_, i) => i !== indice)
  return ok(`${cidade} saiu do trajeto.`)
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
  const p = personagem(s, g.lider)
  const equipe = equipeDoTreinador(s, g.lider, g.insignia.tipo)
  const nivel = nivelMedio(equipe)
  const tamanho = equipe.length
  const forca = forcaDaEquipe(s, tamanho)
  return {
    nome: g.lider,
    avatar: p?.avatar ?? '',
    titulo: `Líder de ${g.cidade}`,
    nivel,
    tamanho,
    recusa: p && !emCasa(s, p)
      ? `${g.lider} está fora do ginásio nesta semana: o ginásio de ${g.cidade} está fechado.`
      : p && desafiadoNoDia(p, dataDoDia(s))
        ? `${g.lider} já recebeu um desafiante hoje. Volte em outro dia.`
      : forca < nivel - TOLERANCIA_GINASIO
        ? `${g.lider}: "Sua equipe ainda não está pronta para a ${g.insignia.nome}. Volte com ${tamanho} Pokémon perto do nível ${nivel}."`
        : null,
  }
}

export function infoElite(s: EstadoJogo, liga: Liga, i: number): InfoDesafio {
  const nome = liga.elite[i]
  const p = personagem(s, nome)
  const equipe = equipeDoTreinador(s, nome)
  const nivel = nivelMedio(equipe)
  const tamanho = equipe.length
  const forca = forcaDaEquipe(s, tamanho)
  return {
    nome,
    avatar: p?.avatar ?? '',
    titulo: p?.titulo ?? liga.nomeElite,
    nivel,
    tamanho,
    recusa: p && !emCasa(s, p) ? `${nome} está viajando nesta semana.` : i === 0 && liga.elite.some((n) => { const m = personagem(s, n); return m && desafiadoNoDia(m, dataDoDia(s)) }) ? `A ${liga.nomeElite} já recebeu um desafiante hoje. Volte em outro dia.` : forca < nivel - TOLERANCIA_NIVEL ? `${nome}: "Volte quando a sua equipe tiver ${tamanho} Pokémon perto do nível ${nivel}."` : null,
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
    if (sorteio() < CHANCE_SHINY) p.shiny = true
    entrarNoElenco(s, p)
    nasceram.push(`${p.shiny ? '✨ ' : ''}${p.nome}`)
    enviarMensagem(s, 'Centro de Treinamento', `O ovo chocou: ${p.nome}!`, `Depois de ${CIDADES_PARA_CHOCAR} cidades, nasceu um ${p.nome}${p.shiny ? ' shiny' : ''}. Ele já está no seu elenco.`)
  }
  s.ovos = (s.ovos ?? []).filter((o) => o.cidades > 0)
  return nasceram
}

/**
 * Sai de casa depois da partida de domingo (até lá o treinador fica em casa, com o menu normal): vai à primeira cidade
 * do roteiro, na segunda; sem roteiro, a tela da viagem abre para escolher a cidade.
 */
export function partirExpedicao(s: EstadoJogo): Resultado {
  const exp = s.expedicao
  if (!exp) return falha('Você não está em expedição.')
  const pendencia = pendenciaDeDomingo(s)
  if (pendencia) return falha(pendencia)
  exp.partiu = true
  if (exp.trajeto?.length) return viajarPara(s, exp.trajeto[0])
  return ok(`Você partiu para ${exp.regiao}: escolha a primeira cidade.`)
}

/** Viaja para outra cidade da região (ou para a sede da liga). Gasta um dia da expedição. */
export function viajarPara(s: EstadoJogo, destino: string): Resultado {
  const exp = s.expedicao
  if (!exp) return falha('Você não está em expedição.')
  const pendencia = pendenciaDeDomingo(s)
  if (pendencia) return falha(pendencia)
  if (exp.dia >= DIAS_EXPEDICAO) return falha('Os dias da expedição acabaram (ela vai até sábado). Use CONTINUAR para voltar para casa.')
  const motivo = motivoDestino(s, exp.regiao, destino)
  if (motivo) return falha(motivo)
  // Ficar na mesma cidade também gasta o dia: novos selvagens, nova batalha e o Centro Pokémon de novo.
  const sede = ligaDaRegiao(exp.regiao)?.sede === destino
  exp.dia += 1
  exp.cidade = destino
  exp.batalhou = false
  exp.diaEncerrado = false
  exp.elite = sede ? 0 : null
  const trajeto = exp.trajeto ?? []
  const parada = trajeto.indexOf(destino)
  exp.trajeto = parada >= 0 ? trajeto.filter((_, i) => i !== parada) : trajeto
  exp.visitadas = [...(exp.visitadas ?? []), { dia: exp.dia, cidade: destino }]
  exp.encontros = gerarEncontros(s, exp.regiao, destino)
  const chocados = avancarOvos(s)
  return ok(`${NOMES_DIAS[exp.dia]}, ${formatarData(somarDias(s.data, exp.dia))}: você chegou a ${destino}.${chocados.length ? ` 🥚 Chocou: ${chocados.join(', ')}!` : ''}`)
}

/**
 * Centro Pokémon da cidade: recupera o HP (e metade do cansaço) de toda a equipe, de graça, uma vez por dia; depois dele o dia acaba (sem
 * batalhas nem capturas até a próxima viagem). Na liga, só antes do primeiro duelo.
 */
export function usarCentroPokemon(s: EstadoJogo): Resultado {
  const exp = s.expedicao
  if (!exp?.cidade) return falha('Viaje até uma cidade para usar o Centro Pokémon.')
  if (exp.diaEncerrado) return falha('O Centro Pokémon já foi usado hoje: siga viagem amanhã.')
  if (exp.elite !== null && exp.elite > 0) return falha('No meio do desafio da liga não há como voltar ao Centro Pokémon.')
  for (const p of s.equipe) {
    p.hpAtual = p.stats.hp
    // A noite de descanso tira metade do cansaço.
    p.cansaco = Math.round((p.cansaco ?? 0) / 2) || undefined
  }
  exp.diaEncerrado = true
  return ok('Enfermeira Joy: "Seus Pokémon estão totalmente recuperados!" A equipe descansa e o dia acaba.')
}

function podeBatalhar(s: EstadoJogo): Resultado | null {
  const exp = s.expedicao
  if (!exp?.cidade) return falha('Viaje até uma cidade primeiro.')
  if (exp.diaEncerrado) return falha('O dia acabou depois do Centro Pokémon: siga viagem para continuar.')
  if (exp.batalhou) return falha('Você já batalhou hoje. Viaje e volte em outro dia (pode ser a mesma cidade amanhã).')
  if (!titulares(s).some((p) => p.hpAtual > 0)) return falha('Nenhum titular com HP. Passe no Centro Pokémon.')
  return null
}

/** Lado do líder ou da Elite 4: ele escolhe a ordem contra quem você coloca na frente. `lutam` volta para dar a EXP. */
function ladoDaLiga(s: EstadoJogo, nome: string, detalhe: string, tipo: Tipo | null, seuPrimeiro?: { dex: number }): { lado: LadoBatalha; lutam: PokemonResumo[] } {
  const p = personagem(s, nome)
  const lutam = ordemContra(equipeDoTreinador(s, nome, tipo), seuPrimeiro)
  return { lado: { nome, avatar: p?.avatar ?? '', detalhe, postura: posturaDoTreinador(p?.id ?? nome), equipe: lutam.map(pokemonDoResumo) }, lutam }
}

/** O líder ou membro da Elite 4 ganha a EXP dos nocautes que fez em você, e a batalha vai para o histórico dele. */
function registrarNoTreinador(s: EstadoJogo, nome: string, lutam: PokemonResumo[], xpB: number[], venceuEle: boolean, contexto: 'ginasio' | 'elite', data: string): void {
  const p = personagem(s, nome)
  if (!p) return
  const xp = darXpAoRival(p, lutam, xpB)
  registrarPartidaRival(p, { data, semana: s.semana, adversarioId: 'jogador', venceu: venceuEle, rankAntes: p.rank, rank: p.rank, xp, contexto })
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
  const { lado: ladoB, lutam } = ladoDaLiga(s, g.lider, `${info.titulo} • ${g.insignia.nome}`, g.insignia.tipo, ladoA.equipe.find((p) => p.hpAtual > 0))
  const sim = simularDoJogador(s, ladoA, ladoB, { xpPorNocaute: xpPorNivel(8) })
  registrarNoTreinador(s, g.lider, lutam, sim.xpB, sim.vencedor === 'b', 'ginasio', data)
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
  resumo.push(...aplicarResultadoEquipe(s, sim.hpFinalA, sim.eventosA, historicoDosTitulares(sim, data, g.lider, 'liga')))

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
  const { lado: ladoB, lutam } = ladoDaLiga(s, info.nome, info.titulo, null, ladoA.equipe.find((p) => p.hpAtual > 0))
  const sim = simularDoJogador(s, ladoA, ladoB, { xpPorNocaute: xpPorNivel(10) })
  registrarNoTreinador(s, info.nome, lutam, sim.xpB, sim.vencedor === 'b', 'elite', data)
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
      resumo.push(...aplicarResultadoEquipe(s, sim.hpFinalA, sim.eventosA, historicoDosTitulares(sim, data, info.nome, 'liga')))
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
  if (!campeao) resumo.push(...aplicarResultadoEquipe(s, sim.hpFinalA, sim.eventosA, historicoDosTitulares(sim, data, info.nome, 'liga')))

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
