import { CHANCE_SHINY, especie, especiesDaRegiao, formaNaRegiao, spriteHdUrl } from '../../data/especies'
import { ESPECIES_DA_AREA } from '../../data/hisui'
import { itemInfo, type ItemId } from '../../data/itens'
import { evoluidoNoNivel } from '../../data/treinadores'
import { simularBatalha } from '../batalha'
import { divisaoDoRank } from '../divisao'
import type { Batalha, EstadoJogo, LadoBatalha } from '../modelo'
import { criarPokemon, raizEvolutiva } from '../pokemon'
import { ginasioDaCidade } from '../../data/ligas'
import { inteiro, limitar, novoId, somarDias, sortearPonderado } from '../util'
import { type Resultado, ok, falha, enviarMensagem, registrarEvento } from './base'
import { titulares, entrarNoElenco } from './elenco'
import { ladoEscalado, aplicarResultadoEquipe, comResumo, xpPorNivel } from './partida'
import { defesasDaSemana } from './ginasio'

/** Quantos Pokémon selvagens aparecem numa expedição. */
export const ENCONTROS_POR_EXPEDICAO = 6

export function cancelarExpedicao(s: EstadoJogo): Resultado {
  const regiao = s.expedicaoAgendada
  if (!regiao) return falha('Nenhuma expedição marcada.')
  s.expedicaoAgendada = null
  s.trajetoAgendado = undefined
  s.calendario = s.calendario.filter((e) => !(e.tipo === 'expedicao' && e.titulo === `Expedição em ${regiao}` && e.data > s.data))
  return ok(`Expedição em ${regiao} cancelada.`)
}

/** Começa a expedição marcada (na virada da semana). Defesas do ginásio desta semana passam para a seguinte. */
export function comecarExpedicao(s: EstadoJogo, regiao: string): void {
  for (const d of defesasDaSemana(s)) {
    s.calendario = s.calendario.filter((e) => !(e.tipo === 'ginasio' && e.data === d.data && e.titulo === `Defesa vs ${d.nome}`))
    d.data = somarDias(d.data, 7)
    registrarEvento(s, `Defesa vs ${d.nome}`, 'ginasio', d.data)
  }
  const trajeto = s.trajetoAgendado ?? []
  s.expedicao = { regiao, semana: s.semana, encontros: [], dia: 0, cidade: null, batalhou: false, elite: null, trajeto, capturas: [], visitadas: [] }
  s.expedicaoAgendada = null
  s.trajetoAgendado = undefined
  enviarMensagem(
    s,
    'Diário de Viagem',
    `Expedição em ${regiao}`,
    `A expedição começou. Depois da partida oficial de domingo, parta pelo botão do alto (Partir para a região) e siga viagem: uma cidade por dia, de segunda a sábado${trajeto.length ? ` (roteiro: ${trajeto.join(', ')})` : ''}. Cada cidade tem os seus Pokémon selvagens.`,
  )
}

/** Quantas espécies vivem em cada cidade (sorteadas entre as nativas da região, sempre as mesmas para a cidade). */
const ESPECIES_POR_CIDADE = 10

/** Nas cidades com ginásio, quantas das espécies são do tipo dele (Cerulean, ginásio de Água: Pokémon de Água). */
const DO_TIPO_DO_GINASIO = 7

/**
 * Pokémon que vivem na cidade: um grupo fixo de espécies nativas da região (no primeiro estágio; evoluem pelo nível no
 * encontro), escolhido pelo nome da cidade. Nas cidades com ginásio, a maioria é do tipo do ginásio. As áreas de Hisui têm
 * as espécies delas no Legends: Arceus, todas.
 */
export function especiesDaCidade(regiao: string, cidade: string) {
  const raizesDe = (dex: number[]) => [...new Set(dex.map(raizEvolutiva))].map((d) => especie(d)).filter((e) => !e.lendario)
  if (regiao === 'Hisui' && ESPECIES_DA_AREA[cidade]) return raizesDe(ESPECIES_DA_AREA[cidade])
  const raizes = raizesDe(especiesDaRegiao(regiao).map((e) => e.dex))
  let h = 2166136261
  for (const c of `${regiao}/${cidade}`) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0
  const ordem = raizes.map((e, i) => ({ e, chave: (Math.imul(h ^ (i + 1), 2654435761) >>> 0) / 4294967296 })).sort((a, b) => a.chave - b.chave).map((x) => x.e)
  const tipo = ginasioDaCidade(regiao, cidade)?.insignia.tipo
  // Para o tipo, vale a espécie que é do tipo em algum estágio (Magikarp conta como Água; Gastly, como Fantasma).
  const doTipo = tipo ? ordem.filter((e) => e.tipos.includes(tipo) || evoluidoNoNivel(e.dex, 100) !== e.dex && especie(evoluidoNoNivel(e.dex, 100)).tipos.includes(tipo)) : []
  const escolhidas = doTipo.slice(0, DO_TIPO_DO_GINASIO)
  return [...escolhidas, ...ordem.filter((e) => !escolhidas.includes(e))].slice(0, ESPECIES_POR_CIDADE)
}

/** Selvagens que aparecem ao chegar na cidade: 2 a 3 das espécies dela, com níveis variados (os altos são raros). */
export function gerarEncontros(s: EstadoJogo, regiao: string, cidade: string, quem?: { nivelMedio: number; rank: number }) {
  const daCidade = especiesDaCidade(regiao, cidade)
  if (daCidade.length === 0) return []
  const nivelMedio = quem?.nivelMedio ?? Math.round(titulares(s).reduce((t, p) => t + p.nivel, 0) / Math.max(1, titulares(s).length))
  // Quanto mais alta a classe, mais chance de achar Pokémon evoluídos.
  const classe = divisaoDoRank(quem?.rank ?? s.jogador.rank).id
  const pesoTier = { 1: 10, 2: classe === 'normal' ? 1 : classe === 'grande' ? 4 : 6, 3: classe === 'normal' ? 0 : classe === 'grande' ? 0.5 : 2 }
  return Array.from({ length: inteiro(2, 3) }, () => {
    const e = sortearPonderado(daCidade, (x) => pesoTier[x.tier] || 0.2)
    // Nível entre 45% e 120% da média da equipe, com o sorteio puxado para baixo (r²): os níveis altos são raros.
    const r = Math.random()
    const nivel = limitar(Math.round(nivelMedio * (0.45 + 0.75 * r * r)) + (e.tier - 1) * 2, 2, 100)
    // Quem evolui na região vira a forma de lá (Quilava em Hisui: Typhlosion de Hisui).
    return { dex: formaNaRegiao(evoluidoNoNivel(e.dex, nivel), regiao), nivel, status: 'livre' as const, shiny: Math.random() < CHANCE_SHINY }
  })
}

/** Volta para casa antes do fim da expedição (o resto da semana fica em casa). */
export function encerrarExpedicao(s: EstadoJogo): Resultado {
  if (!s.expedicao) return falha('Você não está em expedição.')
  const regiao = s.expedicao.regiao
  voltarDaExpedicao(s)
  return ok(`Você voltou de ${regiao}.`)
}

/**
 * Eventos da expedição para o calendário, dia a dia: a semana da expedição marcada e, na expedição em andamento, a cidade
 * de cada dia (as já visitadas e as do trajeto planejado).
 */
export function eventosDaExpedicao(s: EstadoJogo): { data: string; titulo: string }[] {
  const eventos: { data: string; titulo: string }[] = []
  // A semana começa no domingo (dia da partida oficial); as cidades vão de segunda (dia 1) a sábado (dia 6).
  if (s.expedicaoAgendada) {
    const roteiro = s.trajetoAgendado ?? []
    for (let d = 0; d < 7; d++) {
      const cidade = d > 0 ? roteiro[d - 1] : undefined
      eventos.push({ data: somarDias(s.data, 7 + d), titulo: d === 0 ? `🧭 Expedição em ${s.expedicaoAgendada}` : cidade ? `🗺️ ${cidade}` : '🧭 Expedição' })
    }
  }
  const exp = s.expedicao
  if (exp) {
    const planejadas = exp.trajeto ?? []
    for (let d = 0; d < 7; d++) {
      const visitada = exp.visitadas?.find((v) => v.dia === d)?.cidade
      const planejada = d > exp.dia ? planejadas[d - exp.dia - 1] : undefined
      eventos.push({ data: somarDias(s.data, d), titulo: visitada ? `📍 ${visitada}` : planejada ? `🗺️ ${planejada}` : d === 0 ? `🧭 Expedição em ${exp.regiao}` : '🧭 Expedição' })
    }
  }
  return eventos
}

/** Batalha contra o selvagem: até 6x1 (os titulares com HP contra ele), com um pouco de EXP pelo nocaute. */
export function batalharSelvagem(s: EstadoJogo, indice: number): Batalha | Resultado {
  const exp = s.expedicao
  const alvo = exp?.encontros[indice]
  if (!exp || !alvo || alvo.status !== 'livre') return falha('Esse Pokémon não está mais por perto.')
  if (exp.diaEncerrado) return falha('O dia acabou depois do Centro Pokémon: siga viagem para continuar.')
  if (!titulares(s).some((p) => p.hpAtual > 0)) return falha('Nenhum Pokémon titular em condições de lutar.')
  const selvagem = criarPokemon(alvo.dex, alvo.nivel)
  if (alvo.shiny) selvagem.shiny = true
  const { lado: ladoA, devolver } = ladoEscalado(s, 6)
  const ladoB: LadoBatalha = { nome: `${selvagem.nome} selvagem`, avatar: spriteHdUrl(alvo.dex, alvo.shiny), detalhe: `Lv. ${alvo.nivel}`, equipe: [selvagem] }
  const sim = simularBatalha(ladoA, ladoB, { xpPorNocaute: xpPorNivel(3), semTrocas: true })
  const venceu = sim.vencedor === 'a'
  alvo.status = venceu ? 'derrotado' : 'fugiu'
  const { hpFinal, eventosFinal, historico } = devolver(sim.hpFinalA, sim.eventosA, sim, { data: somarDias(s.data, exp.dia), adversario: `${selvagem.nome} selvagem`, contexto: 'selvagem' })
  const resumo = [venceu ? `${selvagem.nome} foi derrotado.` : `${selvagem.nome} venceu e fugiu.`, ...aplicarResultadoEquipe(s, hpFinal, eventosFinal, historico)]
  const batalha: Batalha = {
    id: novoId('bat'),
    contexto: 'selvagem',
    titulo: `${selvagem.nome} selvagem — ${exp.cidade ?? exp.regiao}`,
    data: somarDias(s.data, exp.dia),
    a: ladoA,
    b: ladoB,
    linhas: comResumo(sim.linhas, resumo),
    vencedor: sim.vencedor,
    resumo,
  }
  s.ultimaBatalha = batalha
  return batalha
}

/**
 * Chance de captura: a da Pokébola, menor quanto maior o nível do Pokémon (cheia até o Lv. 10, metade perto do Lv. 50,
 * no mínimo 10% dela).
 */
export function chanceDeCaptura(chanceBola: number, nivel: number): number {
  const fator = limitar(1.12 - nivel * 0.0125, 0.1, 1)
  return Math.min(1, chanceBola * fator)
}

/** Joga uma Pokébola no Pokémon encontrado. Se escapar, ele pode fugir. */
export function lancarPokebola(s: EstadoJogo, indice: number, bola: ItemId): Resultado {
  const exp = s.expedicao
  const alvo = exp?.encontros[indice]
  if (!exp || !alvo || alvo.status !== 'livre') return falha('Esse Pokémon não está mais por perto.')
  if (exp.diaEncerrado) return falha('O dia acabou depois do Centro Pokémon: siga viagem para continuar.')
  const efeito = itemInfo(bola).efeito
  if (efeito.tipo !== 'captura') return falha('Escolha uma Pokébola.')
  if ((s.mochila[bola] ?? 0) <= 0) return falha(`Você não tem ${itemInfo(bola).nome}.`)
  s.mochila[bola] -= 1
  const nome = especie(alvo.dex).nome
  // A Master Ball (chance 1) nunca falha, em qualquer nível.
  if (efeito.chance >= 1 || Math.random() < chanceDeCaptura(efeito.chance, alvo.nivel)) {
    alvo.status = 'capturado'
    const p = criarPokemon(alvo.dex, alvo.nivel)
    if (alvo.shiny) p.shiny = true
    // A data é a do dia da viagem em que ele foi capturado.
    p.captura = { data: somarDias(s.data, exp.dia), bola }
    entrarNoElenco(s, p)
    exp.capturas = [...(exp.capturas ?? []), p.nome]
    return ok(`Você capturou ${alvo.shiny ? '✨ ' : ''}${p.nome}${alvo.shiny ? ' shiny' : ''} (Lv. ${p.nivel}) com a ${itemInfo(bola).nome}!`)
  }
  if (Math.random() < 0.5) {
    alvo.status = 'fugiu'
    return falha(`${nome} escapou da ${itemInfo(bola).nome} e fugiu!`)
  }
  return falha(`${nome} escapou da ${itemInfo(bola).nome}, mas continua por perto.`)
}

export function voltarDaExpedicao(s: EstadoJogo): void {
  const exp = s.expedicao!
  const capturados = exp.capturas ?? exp.encontros.filter((e) => e.status === 'capturado').map((e) => especie(e.dex).nome)
  enviarMensagem(
    s,
    'Diário de Viagem',
    `De volta de ${exp.regiao}`,
    capturados.length > 0
      ? `A expedição rendeu ${capturados.length} captura(s): ${capturados.join(', ')}. Eles já estão no seu elenco.`
      : 'Nenhum Pokémon capturado desta vez. Leve mais Pokébolas na próxima expedição.',
  )
  s.expedicao = null
}
