import { adornoInfo } from '../data/adornos'
import { CHANCE_SHINY, especie, especiesDaRegiao, formaNaRegiao, spriteHdUrl } from '../data/especies'
import { aprendizado, espacosDeGolpe, golpe } from '../data/golpes'
import { ESPECIES_DA_AREA } from '../data/hisui'
import { itemInfo, LIMITE_MOCHILA, mochilaVazia, totalNaMochila, type ItemId } from '../data/itens'
import { PORTE_INFO } from '../data/regioes'
import { decoracaoExiste, peca } from '../data/decoracoes'
import { evoluidoNoNivel, gerarRivais, pontosParaRank } from '../data/treinadores'
import { darXpAoRival, ordemContra, pokemonDoResumo } from './elencoRival'
import { npcsNaSemana, npcsPlanejam } from './npc'
import { simularBatalha } from './batalha'
import { divisaoDoRank, RANK_INICIAL, RANK_LICENCA } from './divisao'
import {
  bonusCampo, custoFundacao, CUSTO_LICENCA, faixaPrestigio, gerarDesafiante, ginasioAtivo, ginasioInicial,
  insigniaOficial, instalacaoInfo, nivelMaximo, podeComprarLicenca, prestigioPorDerrota, prestigioPorVitoria, recuperacaoSemanal,
  semanasRestantesTreino, sortearChegadas, vagasTreino, xpDiarioTreino, type ConfigFundacao,
} from './ginasio'
import type { Batalha, BatalhaDoPokemon, CategoriaFinanceira, EstadoJogo, EventoBatalha, InstalacaoId, LadoBatalha, LinhaBatalha, Planta, Pokemon, TipoEvento } from './modelo'
import { MAX_TITULARES } from './modelo'
import { decoracoesNoMapa, gerarPlanta, posicionarInstalacao, problemasPlanta } from './planta'
import { DITTO, generoDe } from '../data/generos'
import { criarPokemon, deResumo, evolucaoPorNivel, evoluir, ganharXp, golpesAprendidos, raizEvolutiva, recuperarHp } from './pokemon'
import { ginasioDaCidade } from '../data/ligas'
import { abrirMundial, confrontosDoMundial, FASES_MUNDIAL, jogadorNoMundial, marcarPartidaDoMundial, mundialDaSemana, participantesDoMundial, seguirMundial } from './mundial'
import { aplicarPontos, formatoDaRodada, formatoDaSemana, formatoPartida, jogarRodada, numerarRanking, ordenarPorPontos, premioPartida, registrarPartidaRival } from './rodada'
import { formatarData, formatarDinheiro, inteiro, limitar, novoId, somarDias, sortear, sortearPonderado } from './util'

export interface Resultado {
  ok: boolean
  msg: string
}

export const ok = (msg: string): Resultado => ({ ok: true, msg })
export const falha = (msg: string): Resultado => ({ ok: false, msg })

// ---------- Utilitários de estado ----------

export function enviarMensagem(s: EstadoJogo, de: string, titulo: string, corpo: string, conviteIds?: string[]): void {
  s.mensagens.unshift({ id: novoId('msg'), de, titulo, corpo, data: s.data, lida: false, conviteIds })
}

export function movimentar(s: EstadoJogo, valor: number, descricao: string, categoria: CategoriaFinanceira): void {
  s.jogador.dinheiro += valor
  s.financas.unshift({ id: novoId('fin'), data: s.data, semana: s.semana, descricao, valor, categoria })
}

export function registrarEvento(s: EstadoJogo, titulo: string, tipo: TipoEvento, data = s.data): void {
  s.calendario.push({ id: novoId('ev'), data, titulo, tipo })
}

/** Os Pokémon que lutam: os primeiros do elenco que não estão no Centro de Treinamento. */
/** Os Pokémon que lutam: os selecionados fora do treino, na ordem do elenco; sem nenhum, os primeiros fora do treino. */
export function titulares(s: EstadoJogo): Pokemon[] {
  const escolhidos = s.equipe.filter((p) => p.titular && !p.treino)
  return (escolhidos.length > 0 ? escolhidos : s.equipe.filter((p) => !p.treino)).slice(0, MAX_TITULARES)
}

/** Põe um Pokémon novo no elenco; entra como titular se ainda houver vaga. */
export function entrarNoElenco(s: EstadoJogo, p: Pokemon): void {
  if (s.equipe.filter((x) => x.titular && !x.treino).length < MAX_TITULARES) p.titular = true
  s.equipe.push(p)
}

/** Seleciona ou tira um Pokémon dos titulares (até MAX_TITULARES; sempre fica pelo menos um). */
export function alternarTitular(s: EstadoJogo, uid: string): Resultado {
  const p = s.equipe.find((x) => x.uid === uid)
  if (!p) return falha('Pokémon não encontrado.')
  const escolhidos = s.equipe.filter((x) => x.titular && !x.treino)
  if (p.titular) {
    if (escolhidos.length <= 1) return falha('Deixe pelo menos um Pokémon selecionado para lutar.')
    p.titular = false
    return ok(`${p.nome} foi para o banco.`)
  }
  if (p.treino) return falha(`${p.nome} está treinando: retire-o do treino para selecionar.`)
  if (escolhidos.length >= MAX_TITULARES) return falha(`Já há ${MAX_TITULARES} Pokémon selecionados: tire um antes.`)
  p.titular = true
  return ok(`${p.nome} vai lutar nas partidas.`)
}

/**
 * Escala os Pokémon na frente dos titulares, nesta ordem (a sugestão da pré-partida): viram titulares e, passando de
 * MAX_TITULARES, saem os últimos titulares que não estão na lista.
 */
export function escalarNaFrente(s: EstadoJogo, uids: string[]): Resultado {
  const escolhidos = uids.map((u) => s.equipe.find((p) => p.uid === u)).filter((p): p is Pokemon => !!p && !p.treino)
  if (escolhidos.length === 0) return falha('Nenhum Pokémon para escalar.')
  s.equipe = [...escolhidos, ...s.equipe.filter((p) => !escolhidos.includes(p))]
  for (const p of escolhidos) p.titular = true
  for (const p of s.equipe.filter((x) => x.titular && !x.treino).slice(MAX_TITULARES)) p.titular = false
  return ok(`Escalados na frente: ${escolhidos.map((p) => p.nome).join(', ')}.`)
}

// ---------- Novo jogo ----------

export interface ConfigNovoJogo {
  nome: string
  idade: number
  cidadeNatal: string
  regiao: string
  avatar: string
  inicialDex: number
}

export function criarNovoJogo(c: ConfigNovoJogo): EstadoJogo {
  const inicial = criarPokemon(c.inicialDex, 5)
  if (Math.random() < CHANCE_SHINY) inicial.shiny = true
  const s: EstadoJogo = {
    versao: 10,
    // O jogador começa no fundo: a posição provisória fica abaixo de todos os rivais até numerar o ranking.
    idJogo: novoId('jogo'),
    jogador: { nome: c.nome, idade: c.idade, cidadeNatal: c.cidadeNatal, regiao: c.regiao, avatar: c.avatar, rank: Infinity, pontos: 100, dinheiro: 0 },
    semana: 1,
    data: '2026-03-01',
    equipe: [{ ...inicial, titular: true }],
    mochila: mochilaVazia(),
    rivais: gerarRivais(),
    convites: [],
    adversarioSemanaId: null,
    expedicao: null,
    insignias: [],
    hallDaFama: [],
    historicoOficial: [],
    calendario: [],
    mensagens: [],
    financas: [],
    ginasio: ginasioInicial(),
    ultimaBatalha: null,
  }
  numerarRanking(s, true)
  // Pontos de todos pela posição final (os rivais nascem com posições provisórias); o jogador fica com os da última.
  for (const r of s.rivais) r.pontos = pontosParaRank(r.rank)
  s.jogador.pontos = Math.min(pontosParaRank(s.jogador.rank), s.rivais.at(-1)?.pontos ?? Infinity)
  enviarMensagem(
    s,
    'Organização WCS',
    `Bem-vindo à Série Mundial, ${c.nome}!`,
    `Você começa na Classe Normal (rank #${RANK_INICIAL}) ao lado de ${inicial.nome}, sem dinheiro: os prêmios vêm das partidas. ` +
      `Toda semana a Liga marca uma partida oficial contra um treinador de rank próximo; ela é obrigatória e vale pontos: o ranking é a ordem dos pontos, e vencer quem está bem à frente rende mais. ` +
      `Ao chegar à Classe Grande (rank #${RANK_LICENCA}), você poderá comprar a Licença de Líder e fundar o seu próprio ginásio.`,
  )
  marcarPartidaSemanal(s)
  return s
}

// ---------- Partida oficial ----------

/** Toda semana a Liga marca a partida oficial (obrigatória) contra um treinador de rank próximo. */
export function marcarPartidaSemanal(s: EstadoJogo): void {
  // Na última semana do ano, os 8 melhores jogam o Torneio dos Mestres Oito no lugar da partida da semana.
  abrirMundial(s)
  if (marcarPartidaDoMundial(s)) return
  const noMundial = participantesDoMundial(s)
  const minha = divisaoDoRank(s.jogador.rank).id
  const mesmos = s.rivais.filter((r) => divisaoDoRank(r.rank).id === minha && !noMundial.includes(r.id))
  // Prefere adversários próximos no ranking dentro da mesma divisão.
  const perto = [...mesmos].sort((a, b) => Math.abs(a.rank - s.jogador.rank) - Math.abs(b.rank - s.jogador.rank)).slice(0, 8)
  const rival = sortear(perto.length > 0 ? perto : s.rivais.filter((r) => !noMundial.includes(r.id)))
  s.adversarioSemanaId = rival.id
  s.formatoSemana = formatoPartida(s.jogador.rank, rival.rank, formatoDaRodada(s))
  registrarEvento(s, `WCS vs ${rival.nome}`, 'oficial')
  enviarMensagem(
    s,
    'Organização WCS',
    `Partida oficial da semana: ${rival.nome}`,
    `Sua partida oficial desta semana é contra ${rival.nome} (${rival.titulo}, rank #${rival.rank}), no formato ${s.formatoSemana}x${s.formatoSemana}: entram os ${s.formatoSemana === 1 ? 'seu primeiro titular' : `seus ${s.formatoSemana} primeiros titulares`} com HP. Ela é obrigatória: monte a equipe e jogue antes de avançar a semana.`,
  )
}

export function adversarioDaSemana(s: EstadoJogo) {
  return s.rivais.find((r) => r.id === s.adversarioSemanaId) ?? null
}

/** Índices (entre os titulares) dos N primeiros com HP: quem entra em campo numa partida NxN. */
export function escalados(s: EstadoJogo, n: number): number[] {
  const todos = titulares(s)
  return todos.map((_, i) => i).filter((i) => todos[i].hpAtual > 0).slice(0, n)
}

/** Lado do jogador só com os escalados, e como devolver HP e EXP da simulação para a equipe toda. */
function ladoEscalado(s: EstadoJogo, n: number) {
  const todos = titulares(s)
  const indices = escalados(s, n)
  const lado = { ...ladoJogador(s), equipe: indices.map((i) => structuredClone(todos[i])) }
  const devolver = (hp: number[], eventos: EventoBatalha[][], sim?: { vencedor: 'a' | 'b'; participantesA: number[]; nocautesA: number[] }, info?: Pick<HistoricoDaBatalha, 'data' | 'adversario' | 'contexto'>) => {
    const hpFinal = todos.map((p) => p.hpAtual)
    const eventosFinal: EventoBatalha[][] = todos.map(() => [])
    const nocautes = todos.map(() => 0)
    indices.forEach((t, i) => {
      hpFinal[t] = hp[i]
      eventosFinal[t] = eventos[i]
      nocautes[t] = sim?.nocautesA[i] ?? 0
    })
    const historico: HistoricoDaBatalha | undefined =
      sim && info ? { ...info, venceu: sim.vencedor === 'a', participantes: sim.participantesA.map((i) => indices[i]), nocautes } : undefined
    return { hpFinal, eventosFinal, historico }
  }
  return { lado, devolver }
}

export function ladoJogador(s: EstadoJogo): LadoBatalha {
  return { nome: s.jogador.nome, avatar: s.jogador.avatar, rank: s.jogador.rank, equipe: structuredClone(titulares(s)) }
}

/** O que vai para o histórico de cada Pokémon que lutou (índices entre os titulares). */
export interface HistoricoDaBatalha {
  data: string
  adversario: string
  contexto: BatalhaDoPokemon['contexto']
  venceu: boolean
  participantes: number[]
  nocautes: number[]
}

/** Histórico de uma batalha em que a equipe do lado A é a dos titulares, na mesma ordem (ginásios da liga, Elite 4). */
export function historicoDosTitulares(sim: { vencedor: 'a' | 'b'; participantesA: number[]; nocautesA: number[] }, data: string, adversario: string, contexto: BatalhaDoPokemon['contexto']): HistoricoDaBatalha {
  return { data, adversario, contexto, venceu: sim.vencedor === 'a', participantes: sim.participantesA, nocautes: sim.nocautesA }
}

/**
 * Aplica a batalha à equipe real do jogador: repete, na ordem, a EXP e as evoluções de cada Pokémon (as do Exp. Share
 * já vêm da simulação) e põe o HP final. Quem chegou ao nível de evoluir sem evoluir na batalha entra na fila de evolução.
 */
export function aplicarResultadoEquipe(s: EstadoJogo, hpFinal: number[], eventos: EventoBatalha[][], historico?: HistoricoDaBatalha): string[] {
  const resumo: string[] = []
  // Cada titular que lutou ganha a batalha no histórico dele.
  if (historico) {
    titulares(s).forEach((p, i) => {
      if (!historico.participantes.includes(i)) return
      const registro = { data: historico.data, adversario: historico.adversario, contexto: historico.contexto, venceu: historico.venceu, nocautes: historico.nocautes[i] ?? 0, caiu: hpFinal[i] === 0 }
      p.batalhas = [registro, ...(p.batalhas ?? [])].slice(0, 30)
    })
  }
  titulares(s).forEach((p, i) => {
    const nivelAntes = p.nivel
    const nomeAntes = p.nome
    for (const e of eventos[i] ?? []) {
      if ('xp' in e) ganharXp(p, e.xp)
      else {
        evoluir(p, e.evolui)
        if (p.adorno && adornoInfo(p.adorno)?.dex !== p.dex) p.adorno = undefined
      }
    }
    p.hpAtual = hpFinal[i]
    if (p.nome !== nomeAntes) resumo.push(`${nomeAntes} evoluiu para ${p.nome} e subiu para o nível ${p.nivel}!`)
    else if (p.nivel > nivelAntes) {
      resumo.push(`${p.nome} subiu para o nível ${p.nivel}!`)
      agendarEvolucao(s, p)
    }
  })
  return resumo
}

/** Fecha a narração com o resumo da partida (dinheiro ganho, pontos, prestígio, níveis), no estado final do placar. */
export function comResumo(linhas: LinhaBatalha[], resumo: string[]): LinhaBatalha[] {
  const ultima = linhas[linhas.length - 1]
  if (!ultima) return linhas
  return [...linhas, ...resumo.map((texto): LinhaBatalha => ({ texto, destaque: 'resumo', a: ultima.a, b: ultima.b }))]
}

/** EXP por nocaute em cada tipo de batalha: o nível do Pokémon derrotado vezes o fator. */
export const xpPorNivel = (fator: number) => (derrotado: Pokemon) => derrotado.nivel * fator

export function jogarPartidaOficial(s: EstadoJogo): Batalha | Resultado {
  const rival = adversarioDaSemana(s)
  if (!rival) return falha('A partida oficial desta semana já foi jogada.')
  if (!titulares(s).some((p) => p.hpAtual > 0)) return perderPorWO(s, rival.id, rival.nome)
  const mundial = jogadorNoMundial(s) ? mundialDaSemana(s) : null

  // Formato da semana: entram os N primeiros titulares com HP (e os N primeiros da equipe do rival).
  const n = formatoDaSemana(s, rival.rank)
  const { lado: ladoA, devolver } = ladoEscalado(s, n)
  // O rival escolhe a ordem contra quem você coloca na frente.
  const lutamRival = ordemContra(rival.equipe, ladoA.equipe[0]).slice(0, n)
  const ladoB: LadoBatalha = { nome: rival.nome, avatar: rival.avatar, rank: rival.rank, equipe: lutamRival.map(pokemonDoResumo) }
  const sim = simularBatalha(ladoA, ladoB, { xpPorNocaute: xpPorNivel(9) })
  const { hpFinal, eventosFinal, historico } = devolver(sim.hpFinalA, sim.eventosA, sim, { data: s.data, adversario: rival.nome, contexto: 'oficial' })
  const venceu = sim.vencedor === 'a'

  const resumo: string[] = []
  const rankAntes = s.jogador.rank
  let ganho = 150
  // O vencedor tira pontos do perdedor (mais quando vence quem tem bem mais pontos).
  const pontos = venceu ? aplicarPontos(s.jogador, rival) : aplicarPontos(rival, s.jogador)
  rival.dinheiro += premioPartida(!venceu, s.jogador.rank)
  if (venceu) {
    const premio = premioPartida(true, rival.rank)
    ganho = premio
    movimentar(s, premio, `Vitória oficial vs ${rival.nome}`, 'treinador')
    resumo.push(`💰 Prêmio: +${formatarDinheiro(premio)}`)
  } else {
    movimentar(s, 150, `Cachê de participação vs ${rival.nome}`, 'treinador')
    resumo.push(`💰 Cachê de participação: +${formatarDinheiro(150)}`)
  }
  // O resto da classe joga a rodada da semana ao mesmo tempo, e o ranking é reordenado com os pontos de todos.
  const rankRivalAntes = rival.rank
  const outras = jogarRodada(s, [rival.id])
  const xpRival = darXpAoRival(rival, lutamRival, sim.xpB)
  registrarPartidaRival(rival, { data: s.data, semana: s.semana, adversarioId: 'jogador', venceu: !venceu, rankAntes: rankRivalAntes, rank: rival.rank, xp: xpRival })
  resumo.push(`📈 Pontos: ${venceu ? '+' : '−'}${pontos} (${s.jogador.pontos}) • Rank: #${rankAntes} → #${s.jogador.rank}`)
  ladoA.rankDepois = s.jogador.rank
  ladoB.rankDepois = rival.rank
  resumo.push(...aplicarResultadoEquipe(s, hpFinal, eventosFinal, historico))

  if (rankAntes > RANK_LICENCA && s.jogador.rank <= RANK_LICENCA) {
    enviarMensagem(
      s,
      'Liga Pokémon',
      'Licença de Líder de Ginásio disponível!',
      `Parabéns por chegar à Classe Grande! Você já pode comprar a Licença de Líder (${formatarDinheiro(CUSTO_LICENCA)}) no menu Ginásio.`,
    )
  }

  const batalha: Batalha = {
    id: novoId('bat'),
    contexto: 'oficial',
    titulo: mundial
      ? `Torneio dos Mestres Oito ${mundial.ano} — ${FASES_MUNDIAL[mundial.fase]} • 6x6`
      : `Partida Oficial WCS — Semana ${s.semana} • ${n}x${n}${n === 6 ? ' (final do mundial)' : ''}`,
    data: s.data,
    a: ladoA,
    b: ladoB,
    linhas: comResumo(sim.linhas, resumo),
    vencedor: sim.vencedor,
    resumo,
    outras,
    rodada: s.semana,
    destaque: `+${formatarDinheiro(ganho)}`,
  }
  registrarEvento(s, `${venceu ? 'Vitória' : 'Derrota'} vs ${rival.nome}`, 'oficial')
  s.historicoOficial.push({ data: s.data, rivalId: rival.id, venceu, wo: false, semana: s.semana, rankAntes, rank: s.jogador.rank })
  s.calendario = s.calendario.filter((e) => !(e.tipo === 'oficial' && e.data === s.data && e.titulo.startsWith('WCS vs')))
  s.adversarioSemanaId = null
  s.formatoSemana = undefined
  s.ultimaBatalha = batalha
  // No torneio, os outros confrontos da fase acontecem e, se você venceu, a próxima partida já fica marcada. Fora da
  // chave, o torneio inteiro é jogado no domingo, junto com a sua partida. A tela mostra os confrontos.
  const torneio = mundialDaSemana(s)
  if (torneio && !torneio.campeao) {
    const desde = mundial ? mundial.fase : 0
    seguirMundial(s, mundial ? { venceu } : undefined)
    batalha.mundial = confrontosDoMundial(torneio, desde)
  }
  return batalha
}

function perderPorWO(s: EstadoJogo, rivalId: string, rival: string): Resultado {
  const rankAntes = s.jogador.rank
  // W.O. conta como derrota para o adversário da semana.
  const adversario = s.rivais.find((r) => r.id === rivalId)
  const rankAdversario = adversario?.rank ?? 0
  if (adversario) aplicarPontos(adversario, s.jogador)
  ordenarPorPontos(s)
  if (adversario) registrarPartidaRival(adversario, { data: s.data, semana: s.semana, adversarioId: 'jogador', venceu: true, rankAntes: rankAdversario, rank: adversario.rank })
  s.historicoOficial.push({ data: s.data, rivalId, venceu: false, wo: true, semana: s.semana, rankAntes, rank: s.jogador.rank })
  s.calendario = s.calendario.filter((e) => !(e.tipo === 'oficial' && e.data === s.data && e.titulo.startsWith('WCS vs')))
  registrarEvento(s, `Derrota por W.O. vs ${rival}`, 'oficial')
  const noMundial = jogadorNoMundial(s)
  s.adversarioSemanaId = null
  if (noMundial) seguirMundial(s, { venceu: false })
  return falha(`Sem Pokémon em condições de lutar: derrota por W.O. para ${rival}.`)
}

// ---------- Avançar semana ----------

export function avancarSemana(s: EstadoJogo): Resultado {
  if (s.adversarioSemanaId) return falha('Jogue a partida oficial da semana antes de avançar.')
  const defesa = defesasDaSemana(s)[0]
  if (defesa) return falha(`Defenda o ginásio contra ${defesa.nome} (${formatarData(defesa.data)}) antes de avançar.`)
  // O Torneio dos Mestres Oito termina (sem o jogador na chave, ele é jogado agora).
  seguirMundial(s)
  // Se o jogador não jogou nesta semana, a rodada dos rivais acontece agora.
  jogarRodada(s)
  // Os outros treinadores vivem a semana deles (expedições de segunda a sábado).
  npcsNaSemana(s)

  s.historicoSemanal = [...(s.historicoSemanal ?? []), { semana: s.semana, rank: s.jogador.rank, pontos: s.jogador.pontos }].slice(-52)
  s.semana += 1
  s.data = somarDias(s.data, 7)
  s.diaSemana = 0
  // Semana nova: os treinadores compram itens e decidem se vão para uma expedição.
  npcsPlanejam(s)
  const g = s.ginasio

  const recuperacao = recuperacaoSemanal(g)
  s.equipe.forEach((p) => recuperarHp(p, recuperacao))

  processarTreino(s)

  processarObra(s)

  // Com o treinador fora, a fila do ginásio fica parada e não chegam desafiantes novos.
  const fora = s.expedicao !== null
  if (fora) voltarDaExpedicao(s)
  // Expedição marcada para esta semana: começa agora.
  if (s.expedicaoAgendada) comecarExpedicao(s, s.expedicaoAgendada)

  // Com o ginásio em obra (fundação ou melhoria), também não chegam desafiantes e a fila fica parada.
  if (ginasioAtivo(g) && !fora && !g.obra) {
    g.desafiantes.forEach((d) => (d.semanasRestantes -= 1))
    const foram = g.desafiantes.filter((d) => d.semanasRestantes <= 0)
    g.desafiantes = g.desafiantes.filter((d) => d.semanasRestantes > 0)
    for (const d of foram) {
      fecharConvite(s, d.id, 'expirado')
      enviarMensagem(s, 'Recepção do Ginásio', `${d.nome} desistiu de esperar`, `${d.nome} não recebeu resposta e seguiu viagem.`)
    }

    const chegadas = sortearChegadas(g)
    for (let i = 0; i < chegadas; i++) {
      const d = gerarDesafiante(s)
      g.desafiantes.push(d)
      const convite = { id: novoId('conv'), desafianteId: d.id, nome: d.nome, avatar: d.avatar, semana: s.semana, status: 'pendente' as const }
      s.convites.push(convite)
      enviarMensagem(
        s,
        'Recepção do Ginásio',
        `Desafio de ginásio: ${d.nome} (${d.insignias} insígnias)`,
        `${d.nome} quer disputar a sua ${g.insigniaNome}. Taxa do desafio: ${formatarDinheiro(d.taxa)}. Responda em até ${d.semanasRestantes} semanas.`,
        [convite.id],
      )
    }
  }

  marcarPartidaSemanal(s)
  return ok(`Semana ${s.semana} iniciada.`)
}

// ---------- Centro de Treinamento ----------

/** Chance por dia de o casal no treino deixar um ovo. */
export const CHANCE_OVO_DIA = 0.01
/** Cidades a visitar (nas expedições) para o ovo chocar. */
export const CIDADES_PARA_CHOCAR = 5

/**
 * Espécie do ovo que dois Pokémon geram juntos no treino, ou null: mesma espécie com gêneros diferentes, ou um Ditto
 * com qualquer outro (que não seja Ditto). Nasce o primeiro estágio da cadeia evolutiva.
 */
export function especieDoOvo(a: Pokemon, b: Pokemon): number | null {
  if (a.dex === DITTO && b.dex === DITTO) return null
  if (a.dex === DITTO || b.dex === DITTO) return raizEvolutiva(a.dex === DITTO ? b.dex : a.dex)
  const ga = generoDe(a)
  const gb = generoDe(b)
  if (a.dex !== b.dex || ga === null || gb === null || ga === gb) return null
  return raizEvolutiva(a.dex)
}

function processarTreino(s: EstadoJogo): void {
  const g = s.ginasio
  // Um casal no treino: 1% de chance por dia de deixar um ovo.
  const casal = s.equipe.filter((p) => p.treino)
  const ovo = casal.length === 2 ? especieDoOvo(casal[0], casal[1]) : null
  if (ovo !== null) {
    for (let dia = 0; dia < 7; dia++) {
      if (Math.random() >= CHANCE_OVO_DIA) continue
      s.ovos = [...(s.ovos ?? []), { id: novoId('ovo'), dex: ovo, cidades: CIDADES_PARA_CHOCAR, data: somarDias(s.data, dia) }]
      enviarMensagem(
        s,
        'Centro de Treinamento',
        'Apareceu um ovo!',
        `${casal[0].nome} e ${casal[1].nome} deixaram um ovo no treino. Ele choca depois de visitar ${CIDADES_PARA_CHOCAR} cidades nas expedições.`,
      )
    }
  }
  for (const p of s.equipe) {
    if (!p.treino) continue
    const xp = xpDiarioTreino(g, p) * 7
    p.treino.xp += xp
    const subiu = ganharXp(p, xp)
    if (subiu > 0) {
      agendarEvolucao(s, p)
      enviarMensagem(
        s,
        'Centro de Treinamento',
        `${p.nome} subiu para o nível ${p.nivel}`,
        `O treino rendeu ${xp} XP nesta semana. Próximo nível em cerca de ${semanasRestantesTreino(g, p)} semana(s). Ele continua treinando até você retirá-lo.`,
      )
    }
  }
}

export function colocarEmTreino(s: EstadoJogo, uid: string): Resultado {
  const p = s.equipe.find((x) => x.uid === uid)
  if (!p) return falha('Pokémon não encontrado.')
  if (p.treino) return falha(`${p.nome} já está treinando.`)
  const vagas = vagasTreino(s.ginasio)
  if (s.equipe.filter((x) => x.treino).length >= vagas) return falha(`O treino tem ${vagas} vagas, e as duas estão ocupadas.`)
  if (s.equipe.filter((x) => !x.treino).length <= 1) return falha('Deixe pelo menos um Pokémon fora do treino para lutar.')
  p.treino = { xp: 0 }
  p.titular = false
  return ok(`${p.nome} começou a treinar. Ele não luta enquanto estiver no treino.`)
}

export function retirarDoTreino(s: EstadoJogo, uid: string): Resultado {
  const p = s.equipe.find((x) => x.uid === uid)
  if (!p?.treino) return falha('Esse Pokémon não está treinando.')
  const xp = p.treino.xp
  delete p.treino
  return ok(`${p.nome} saiu do treino com +${xp} XP e voltou a lutar.`)
}

function processarObra(s: EstadoJogo): void {
  const g = s.ginasio
  if (!g.obra) return
  g.obra.semanasRestantes -= 1
  if (g.obra.semanasRestantes > 0) return

  const obra = g.obra
  g.obra = null
  if (obra.alvo === 'fundacao') {
    enviarMensagem(
      s,
      'Construtora',
      `${g.nome} inaugurado!`,
      `Seu ginásio em ${g.cidade} está pronto. Os primeiros desafiantes devem aparecer nas próximas semanas.`,
    )
    registrarEvento(s, `Inauguração: ${g.nome}`, 'ginasio')
  } else {
    g.instalacoes[obra.alvo] = obra.nivelAlvo
    if (g.planta) posicionarInstalacao(g.planta, obra.alvo)
    const info = instalacaoInfo(obra.alvo)
    enviarMensagem(s, 'Construtora', `${info.nome} concluída`, `${info.nome} agora está no nível ${obra.nivelAlvo}: ${info.niveis[obra.nivelAlvo].efeito}.`)
    registrarEvento(s, `Obra concluída: ${info.nome}`, 'obra')
  }
}

// ---------- Ginásio ----------

export function comprarLicenca(s: EstadoJogo): Resultado {
  const p = podeComprarLicenca(s)
  if (!p.ok) return falha(p.motivo!)
  movimentar(s, -CUSTO_LICENCA, 'Licença de Líder de Ginásio', 'ginasio')
  s.ginasio.licenca = true
  enviarMensagem(s, 'Liga Pokémon', 'Licença emitida', 'Sua licença foi aprovada. Escolha a cidade e o estilo do seu ginásio para iniciar a obra.')
  return ok('Licença de Líder adquirida!')
}

export function fundarGinasio(s: EstadoJogo, c: ConfigFundacao): Resultado {
  const g = s.ginasio
  if (!g.licenca) return falha('Você precisa da Licença de Líder.')
  if (g.fundado) return falha('Você já fundou um ginásio.')
  const custo = custoFundacao(c.cidade)
  if (s.jogador.dinheiro < custo) return falha(`Você precisa de ${formatarDinheiro(custo)}.`)
  if (!c.nome.trim() || !c.insigniaNome.trim()) return falha('Dê um nome ao ginásio e à insígnia.')

  movimentar(s, -custo, `Construção do ginásio em ${c.cidade.nome}`, 'ginasio')
  Object.assign(g, {
    fundado: true,
    nome: c.nome.trim(),
    cidade: c.cidade.nome,
    regiao: c.cidade.regiao,
    porte: c.cidade.porte,
    tipo: c.tipo,
    campo: c.campo,
    insigniaNome: c.insigniaNome.trim(),
    insignia: c.insignia,
    insigniaCor: insigniaOficial(c.insignia)?.cor ?? '#f59e0b',
  })
  const semanas = PORTE_INFO[c.cidade.porte].semanas
  g.obra = { alvo: 'fundacao', nivelAlvo: 1, semanasTotais: semanas, semanasRestantes: semanas }
  g.planta = gerarPlanta(g)
  registrarEvento(s, `Inauguração prevista: ${g.nome}`, 'obra', somarDias(s.data, semanas * 7))
  return ok(`Obra iniciada! Inauguração em ${semanas} semanas.`)
}

export function melhorarInstalacao(s: EstadoJogo, id: InstalacaoId): Resultado {
  const g = s.ginasio
  if (!ginasioAtivo(g)) return falha('O ginásio ainda não está funcionando.')
  if (g.obra) return falha('Já existe uma obra em andamento.')
  const atual = g.instalacoes[id]
  if (atual >= nivelMaximo(id)) return falha('Essa instalação já está no nível máximo.')
  const info = instalacaoInfo(id)
  const prox = info.niveis[atual + 1]
  if (s.jogador.dinheiro < prox.custo) return falha(`Você precisa de ${formatarDinheiro(prox.custo)}.`)

  movimentar(s, -prox.custo, `Obra: ${info.nome} nível ${atual + 1}`, 'ginasio')
  g.obra = { alvo: id, nivelAlvo: atual + 1, semanasTotais: prox.semanas, semanasRestantes: prox.semanas }
  // Uma instalação nova já aparece no mapa, em obra.
  if (g.planta) posicionarInstalacao(g.planta, id)
  registrarEvento(s, `Conclusão prevista: ${info.nome}`, 'obra', somarDias(s.data, prox.semanas * 7))
  return ok(`Obra de ${info.nome} iniciada (${prox.semanas} semanas).`)
}

// ---------- Planta do ginásio ----------

/** Compra uma decoração: ela fica guardada até ser colocada no mapa. */
export function comprarDecoracao(s: EstadoJogo, ref: string, quantidade = 1): Resultado {
  const g = s.ginasio
  if (!g.fundado) return falha('Funde o ginásio antes de decorá-lo.')
  if (!decoracaoExiste(ref)) return falha('Decoração desconhecida.')
  const info = peca(ref)
  const total = info.preco * quantidade
  if (s.jogador.dinheiro < total) return falha(`Você precisa de ${formatarDinheiro(total)}.`)
  movimentar(s, -total, `Decoração: ${quantidade}× ${info.nome}`, 'ginasio')
  g.decoracoes[ref] = (g.decoracoes[ref] ?? 0) + quantidade
  return ok(`${quantidade}× ${info.nome} comprado${quantidade > 1 ? 's' : ''}.`)
}

/**
 * Salva a planta editada. As decorações que saíram do mapa voltam para o depósito e as que entraram saem dele;
 * só instalações construídas podem estar no mapa, cada uma uma vez.
 */
export function salvarPlanta(s: EstadoJogo, nova: Planta): Resultado {
  const g = s.ginasio
  if (!g.planta) return falha('O ginásio ainda não tem planta.')
  if (nova.largura !== g.planta.largura || nova.altura !== g.planta.altura) return falha('O tamanho da planta não pode mudar.')
  const problemas = problemasPlanta(nova)
  if (problemas.length) return falha(problemas[0])
  for (const [id, nivel] of Object.entries(g.instalacoes)) {
    const n = nova.objetos.filter((o) => o.ref === `inst:${id}`).length
    if (n > 1 || (n === 1 && nivel === 0 && g.obra?.alvo !== id)) return falha('Instalação repetida ou não construída no mapa.')
  }
  const antes = decoracoesNoMapa(g.planta)
  const depois = decoracoesNoMapa(nova)
  const deposito: Record<string, number> = {}
  for (const ref of new Set([...Object.keys(g.decoracoes), ...Object.keys(antes), ...Object.keys(depois)])) {
    const sobra = (g.decoracoes[ref] ?? 0) + (antes[ref] ?? 0) - (depois[ref] ?? 0)
    if (sobra < 0) return falha(`Você não tem ${peca(ref).nome} suficientes.`)
    if (sobra > 0) deposito[ref] = sobra
  }
  g.planta = nova
  g.decoracoes = deposito
  return ok('Planta do ginásio salva.')
}

/** Marca o convite do desafiante como respondido (ou expirado). */
function fecharConvite(s: EstadoJogo, desafianteId: string, status: 'aceito' | 'recusado' | 'expirado'): void {
  const c = s.convites.find((x) => x.desafianteId === desafianteId && x.status === 'pendente')
  if (c) c.status = status
}

export function recusarDesafiante(s: EstadoJogo, id: string): Resultado {
  const d = s.ginasio.desafiantes.find((x) => x.id === id)
  if (!d) return falha('Desafiante não encontrado.')
  s.ginasio.desafiantes = s.ginasio.desafiantes.filter((x) => x.id !== id)
  fecharConvite(s, id, 'recusado')
  return ok(`Você recusou o desafio de ${d.nome}.`)
}

/** Último dia da semana atual (a semana começa em s.data). */
const fimDaSemana = (s: EstadoJogo) => somarDias(s.data, 6)

/** Hoje: o dia da semana em que o jogador está (a semana começa em s.data, o dia da partida oficial). */
export function dataAtual(s: EstadoJogo): string {
  return somarDias(s.data, s.diaSemana ?? 0)
}

/** Defesas agendadas que caem nesta semana: precisam ser jogadas antes de avançar. */
export function defesasDaSemana(s: EstadoJogo) {
  return (s.ginasio.agendados ?? []).filter((d) => d.data <= fimDaSemana(s))
}

/** Defesas cujo dia já chegou (hoje ou antes): são as que dá para jogar agora. */
export function defesasDeHoje(s: EstadoJogo) {
  return (s.ginasio.agendados ?? []).filter((d) => d.data <= dataAtual(s))
}

/** Avança os dias da semana até a próxima defesa agendada (depois da partida oficial). */
export function avancarAteDefesa(s: EstadoJogo): Resultado {
  if (s.adversarioSemanaId) return falha('Jogue a partida oficial da semana antes.')
  const proxima = defesasDaSemana(s)[0]
  if (!proxima) return falha('Nenhuma defesa marcada nesta semana.')
  const dias = Math.round((Date.parse(proxima.data) - Date.parse(s.data)) / 86400000)
  s.diaSemana = Math.max(s.diaSemana ?? 0, Math.min(6, dias))
  return ok(`Hoje é ${formatarData(dataAtual(s))}: dia da defesa contra ${proxima.nome}.`)
}

/**
 * Aceita o desafio e marca a batalha para um dia livre desta semana (ou da seguinte, se esta estiver cheia). A taxa
 * entra no dia da batalha.
 */
export function aceitarDesafiante(s: EstadoJogo, id: string): Resultado {
  const g = s.ginasio
  const d = g.desafiantes.find((x) => x.id === id)
  if (!d) return falha('Desafiante não encontrado.')
  if (g.obra) return falha('O ginásio está em obra: os desafios voltam quando a obra terminar.')
  const ocupados = new Set((g.agendados ?? []).map((a) => a.data))
  // Só dias depois de hoje: nesta semana, a partir de amanhã; sem dia livre, na semana seguinte.
  const hoje = s.diaSemana ?? 0
  const livres = (inicio: number) =>
    [1, 2, 3, 4, 5, 6]
      .filter((n) => inicio > 0 || n > hoje)
      .map((n) => somarDias(s.data, inicio + n))
      .filter((dia) => !ocupados.has(dia))
  const dias = livres(0).length > 0 ? livres(0) : livres(7)
  const data = dias.length > 0 ? dias[0] : somarDias(s.data, 7 + inteiro(1, 6))
  g.desafiantes = g.desafiantes.filter((x) => x.id !== id)
  g.agendados = [...(g.agendados ?? []), { ...d, data }].sort((a, b) => a.data.localeCompare(b.data))
  fecharConvite(s, id, 'aceito')
  registrarEvento(s, `Defesa vs ${d.nome}`, 'ginasio', data)
  return ok(`Desafio de ${d.nome} marcado para ${formatarData(data)}.`)
}

/** Joga a defesa agendada (só a partir da semana dela). */
export function jogarDefesa(s: EstadoJogo, id: string): Batalha | Resultado {
  const g = s.ginasio
  const d = (g.agendados ?? []).find((x) => x.id === id)
  if (!d) return falha('Defesa não encontrada.')
  if (d.data > dataAtual(s)) return falha(`A defesa contra ${d.nome} é em ${formatarData(d.data)}. Use CONTINUAR para chegar ao dia dela.`)
  if (s.expedicao) return falha(`Você está em expedição em ${s.expedicao.regiao}.`)
  if (!titulares(s).some((p) => p.hpAtual > 0)) return falha('Nenhum Pokémon titular em condições de lutar.')

  g.agendados = (g.agendados ?? []).filter((x) => x.id !== id)
  s.calendario = s.calendario.filter((e) => !(e.tipo === 'ginasio' && e.data === d.data && e.titulo === `Defesa vs ${d.nome}`))
  movimentar(s, d.taxa, `Taxa de desafio: ${d.nome}`, 'ginasio')

  const ladoB: LadoBatalha = { nome: d.nome, avatar: d.avatar, detalhe: `Desafiante • ${d.insignias} insígnias`, equipe: d.equipe.map(deResumo) }
  // Formato NxN pelo tamanho da equipe do desafiante: entram os N primeiros titulares com HP.
  const { lado: ladoA, devolver } = ladoEscalado(s, d.equipe.length)
  const sim = simularBatalha(ladoA, ladoB, { bonusA: (p) => bonusCampo(g, p), xpPorNocaute: xpPorNivel(2) })
  const { hpFinal, eventosFinal, historico } = devolver(sim.hpFinalA, sim.eventosA, sim, { data: d.data, adversario: d.nome, contexto: 'ginasio' })
  const venceu = sim.vencedor === 'a'

  const faixaAntes = faixaPrestigio(g.prestigio).nome
  const delta = venceu ? prestigioPorVitoria(d.insignias) : prestigioPorDerrota(d.insignias)
  g.prestigio = Math.max(0, g.prestigio + delta)
  if (venceu) g.defesasVencidas += 1
  else g.defesasPerdidas += 1
  g.historico.unshift({ data: s.data, desafiante: d.nome, insignias: d.insignias, venceu, prestigioDelta: delta })

  const resumo = [
    `💰 Taxa recebida: +${formatarDinheiro(d.taxa)}`,
    venceu ? `Defesa bem-sucedida! Prestígio +${delta}` : `${d.nome} conquistou a ${g.insigniaNome}. Prestígio ${delta}`,
    `Prestígio do ginásio: ${g.prestigio}`,
  ]
  const faixaDepois = faixaPrestigio(g.prestigio).nome
  if (faixaDepois !== faixaAntes) resumo.push(`O ginásio agora é ${faixaDepois}!`)
  resumo.push(...aplicarResultadoEquipe(s, hpFinal, eventosFinal, historico))

  registrarEvento(s, `Defesa ${venceu ? 'vencida' : 'perdida'} vs ${d.nome}`, 'ginasio', d.data)
  const batalha: Batalha = {
    id: novoId('bat'),
    contexto: 'ginasio',
    titulo: `Defesa do ${g.nome} — ${d.insignias} insígnias • ${d.equipe.length}x${d.equipe.length}`,
    data: d.data,
    a: ladoA,
    b: ladoB,
    linhas: comResumo(sim.linhas, resumo),
    vencedor: sim.vencedor,
    resumo,
    destaque: `+${formatarDinheiro(d.taxa)} • Prestígio ${delta >= 0 ? '+' : ''}${delta}`,
  }
  s.ultimaBatalha = batalha
  return batalha
}

// ---------- Elenco e itens ----------

export function moverNaEquipe(s: EstadoJogo, uid: string, direcao: -1 | 1): void {
  const lista = titulares(s)
  const k = lista.findIndex((p) => p.uid === uid)
  const vizinho = lista[k + direcao]
  if (k < 0 || !vizinho) return
  const i = s.equipe.indexOf(lista[k])
  const j = s.equipe.indexOf(vizinho)
  ;[s.equipe[i], s.equipe[j]] = [s.equipe[j], s.equipe[i]]
}

export function comprarItem(s: EstadoJogo, id: ItemId, quantidade = 1): Resultado {
  const item = itemInfo(id)
  const total = item.preco * quantidade
  if (s.jogador.dinheiro < total) return falha('Dinheiro insuficiente.')
  if (totalNaMochila(s.mochila) + quantidade > LIMITE_MOCHILA) {
    return falha(`A mochila leva até ${LIMITE_MOCHILA} itens (você tem ${totalNaMochila(s.mochila)}).`)
  }
  movimentar(s, -total, `Loja: ${quantidade}× ${item.nome}`, 'treinador')
  s.mochila[id] = (s.mochila[id] ?? 0) + quantidade
  return ok(`Você comprou ${quantidade}× ${item.nome}.`)
}

/** Troca o avatar do jogador (galeria de treinadores). */
export function trocarAvatar(s: EstadoJogo, avatar: string): Resultado {
  s.jogador.avatar = avatar
  return ok('Avatar trocado.')
}

// ---------- Adornos ----------

export function comprarAdorno(s: EstadoJogo, id: string): Resultado {
  const a = adornoInfo(id)
  if (!a) return falha('Adorno desconhecido.')
  if (s.adornos?.includes(id)) return falha('Você já tem esse adorno.')
  if (s.jogador.dinheiro < a.preco) return falha('Dinheiro insuficiente.')
  movimentar(s, -a.preco, `Adorno: ${especie(a.dex).nome} — ${a.nome}`, 'treinador')
  s.adornos = [...(s.adornos ?? []), id]
  return ok(`Você comprou o adorno ${a.nome} para ${especie(a.dex).nome}.`)
}

/** Põe (ou tira, com null) um adorno comprado num Pokémon da mesma espécie. */
export function equiparAdorno(s: EstadoJogo, uid: string, id: string | null): Resultado {
  const p = s.equipe.find((x) => x.uid === uid)
  if (!p) return falha('Pokémon não encontrado.')
  if (id === null) {
    p.adorno = undefined
    return ok(`${p.nome} está sem adorno.`)
  }
  const a = adornoInfo(id)
  if (!a || !s.adornos?.includes(id)) return falha('Você não tem esse adorno.')
  if (a.dex !== p.dex) return falha(`Esse adorno é de ${especie(a.dex).nome}.`)
  p.adorno = id
  return ok(`${p.nome} agora usa ${a.nome}.`)
}

/** Itens que precisam de um Pokémon como alvo (todos menos as Pokébolas). */
export function itemPrecisaDeAlvo(id: ItemId): boolean {
  return itemInfo(id).efeito.tipo !== 'captura'
}

/** Por que o item não pode ser usado nesse Pokémon agora (null = pode). */
export function motivoNaoPodeUsar(id: ItemId, p: Pokemon): string | null {
  const efeito = itemInfo(id).efeito
  switch (efeito.tipo) {
    case 'cura':
      if (p.hpAtual === 0) return 'Nocauteado: use um Reviver.'
      return p.hpAtual >= p.stats.hp ? 'HP cheio.' : null
    case 'reviver':
      return p.hpAtual > 0 ? 'Não está nocauteado.' : null
    case 'segurar':
      if (p.item === id) return 'Já está segurando.'
      return null
    case 'tm':
      if (golpesAprendidos(p).includes(efeito.golpe)) return 'Já conhece esse golpe.'
      return aprendizado(p.dex).tms.includes(efeito.golpe) ? null : 'Não aprende esse TM.'
    case 'evolucao':
      return efeito.evolucoes.some(([de]) => de === p.dex) ? null : 'Não evolui com essa pedra.'
    case 'mega':
      if (p.dex !== efeito.dex) return `Só ${especie(efeito.dex).nome} megaevolui com ela.`
      return p.item === id ? 'Já está segurando.' : null
    case 'captura':
      return null
  }
}

/** Usa um item da mochila: cura, captura, equipa item de batalha ou ensina TM. */
export function usarItem(s: EstadoJogo, id: ItemId, uid?: string): Resultado {
  if ((s.mochila[id] ?? 0) <= 0) return falha('Você não tem esse item.')
  const item = itemInfo(id)
  const efeito = item.efeito

  if (efeito.tipo === 'captura') return falha('As Pokébolas são usadas nas expedições: escolha uma região na tela Expedições.')

  const p = s.equipe.find((x) => x.uid === uid)
  if (!p) return falha('Escolha um Pokémon.')
  const motivo = motivoNaoPodeUsar(id, p)
  if (motivo) return falha(`${p.nome}: ${motivo}`)

  s.mochila[id] -= 1
  switch (efeito.tipo) {
    case 'cura':
    case 'reviver':
      recuperarHp(p, efeito.fracao)
      return ok(`${item.nome} usada em ${p.nome}.`)
    case 'segurar':
    case 'mega':
      if (efeito.tipo === 'segurar' && efeito.efeito === 'expShare' && s.equipe.some((x) => x.uid !== p.uid && x.item === id)) {
        s.mochila[id] += 1
        return falha('Só um Exp. Share por equipe: tire o que outro Pokémon está segurando antes.')
      }
      // O item que ele segurava volta para a mochila (a megapedra também é segurada).
      if (p.item) s.mochila[p.item] = (s.mochila[p.item] ?? 0) + 1
      p.item = id
      return ok(`${p.nome} agora segura ${item.nome}.`)
    case 'tm': {
      p.tms.push(efeito.golpe)
      const livre = p.golpes.length < espacosDeGolpe(p.nivel)
      if (livre) p.golpes.push(efeito.golpe)
      const nome = golpe(efeito.golpe).nome
      return ok(livre ? `${p.nome} aprendeu ${nome}!` : `${p.nome} aprendeu ${nome}. Os espaços estão cheios: troque um golpe na ficha para usá-lo.`)
    }
    case 'evolucao': {
      // A evolução acontece na tela de evolução; se o jogador cancelar, a pedra volta.
      s.evolucoes = [...(s.evolucoes ?? []).filter((e) => e.uid !== p.uid), { uid: p.uid, para: efeito.evolucoes.find(([de]) => de === p.dex)![1], pedra: id }]
      return ok(`${p.nome} está evoluindo!`)
    }
  }
}

// ---------- Evolução ----------

/** Ao subir de nível: se chegou ao nível de evoluir, a evolução entra na fila para o jogador assistir. */
function agendarEvolucao(s: EstadoJogo, p: Pokemon): void {
  const para = evolucaoPorNivel(p)
  if (para === null || (s.evolucoes ?? []).some((e) => e.uid === p.uid)) return
  s.evolucoes = [...(s.evolucoes ?? []), { uid: p.uid, para }]
}

export function confirmarEvolucao(s: EstadoJogo, uid: string): Resultado {
  const pendente = s.evolucoes?.find((e) => e.uid === uid)
  s.evolucoes = (s.evolucoes ?? []).filter((e) => e.uid !== uid)
  const p = s.equipe.find((x) => x.uid === uid)
  if (!pendente || !p) return falha('Nenhuma evolução pendente.')
  const antes = p.nome
  evoluir(p, pendente.para)
  if (p.adorno && adornoInfo(p.adorno)?.dex !== p.dex) p.adorno = undefined
  return ok(`${antes} evoluiu para ${p.nome}!`)
}

/** Cancela a evolução: por nível, ele tenta de novo no próximo nível; com pedra, a pedra volta para a mochila. */
export function cancelarEvolucao(s: EstadoJogo, uid: string): Resultado {
  const pendente = s.evolucoes?.find((e) => e.uid === uid)
  s.evolucoes = (s.evolucoes ?? []).filter((e) => e.uid !== uid)
  const p = s.equipe.find((x) => x.uid === uid)
  if (pendente?.pedra) s.mochila[pendente.pedra] = (s.mochila[pendente.pedra] ?? 0) + 1
  return ok(`${p?.nome ?? 'O Pokémon'} não evoluiu.`)
}

export function removerItemSegurado(s: EstadoJogo, uid: string): Resultado {
  const p = s.equipe.find((x) => x.uid === uid)
  if (!p?.item) return falha('Esse Pokémon não está segurando nada.')
  const nome = itemInfo(p.item).nome
  s.mochila[p.item] = (s.mochila[p.item] ?? 0) + 1
  p.item = null
  return ok(`${nome} voltou para a mochila.`)
}

/** Coloca um golpe aprendido num espaço livre. */
export function equiparGolpe(s: EstadoJogo, uid: string, id: string): Resultado {
  const p = s.equipe.find((x) => x.uid === uid)
  if (!p) return falha('Pokémon não encontrado.')
  if (!golpesAprendidos(p).includes(id)) return falha(`${p.nome} não aprendeu esse golpe.`)
  if (p.golpes.includes(id)) return falha('Esse golpe já está equipado.')
  if (p.golpes.length >= espacosDeGolpe(p.nivel)) return falha('Todos os espaços estão ocupados: remova um golpe antes.')
  p.golpes.push(id)
  return ok(`${p.nome} vai usar ${golpe(id).nome}.`)
}

/** Tira um golpe do espaço; ele continua aprendido e pode voltar depois. */
export function removerGolpe(s: EstadoJogo, uid: string, id: string): Resultado {
  const p = s.equipe.find((x) => x.uid === uid)
  if (!p || !p.golpes.includes(id)) return falha('Golpe não encontrado.')
  if (p.golpes.length <= 1) return falha('O Pokémon precisa de pelo menos um golpe.')
  p.golpes = p.golpes.filter((g) => g !== id)
  return ok(`${golpe(id).nome} saiu dos golpes de ${p.nome}.`)
}

// ---------- Expedições ----------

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
function comecarExpedicao(s: EstadoJogo, regiao: string): void {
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
  const sim = simularBatalha(ladoA, ladoB, { xpPorNocaute: xpPorNivel(3) })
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

function voltarDaExpedicao(s: EstadoJogo): void {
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
