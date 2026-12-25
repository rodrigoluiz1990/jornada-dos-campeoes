import { PORTE_INFO } from '../../data/regioes'
import { decoracaoExiste, peca } from '../../data/decoracoes'
import { simularDoJogador } from '../lance'
import { bonusCampo, custoFundacao, CUSTO_LICENCA, faixaPrestigio, ginasioAtivo, insigniaOficial, instalacaoInfo, nivelMaximo, podeComprarLicenca, prestigioPorDerrota, prestigioPorVitoria, type ConfigFundacao } from '../ginasio'
import type { Batalha, EstadoJogo, InstalacaoId, LadoBatalha, Planta } from '../modelo'
import { posturaDoTreinador } from '../tatica'
import { decoracoesNoMapa, gerarPlanta, posicionarInstalacao, problemasPlanta } from '../planta'
import { deResumo } from '../pokemon'
import { formatarData, formatarDinheiro, inteiro, novoId, somarDias } from '../util'
import { type Resultado, ok, falha, enviarMensagem, movimentar, registrarEvento } from './base'
import { titulares } from './elenco'
import { ladoEscalado, aplicarResultadoEquipe, comResumo, xpPorNivel } from './partida'
import { fimDaSemana, dataAtual } from './semana'

export function processarObra(s: EstadoJogo): void {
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
export function fecharConvite(s: EstadoJogo, desafianteId: string, status: 'aceito' | 'recusado' | 'expirado'): void {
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

/** Defesas agendadas que caem nesta semana: precisam ser jogadas antes de avançar. */
export function defesasDaSemana(s: EstadoJogo) {
  return (s.ginasio.agendados ?? []).filter((d) => d.data <= fimDaSemana(s))
}

/** Defesas cujo dia já chegou (hoje ou antes): são as que dá para jogar agora. */
export function defesasDeHoje(s: EstadoJogo) {
  return (s.ginasio.agendados ?? []).filter((d) => d.data <= dataAtual(s))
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

  const ladoB: LadoBatalha = { nome: d.nome, avatar: d.avatar, detalhe: `Desafiante • ${d.insignias} insígnias`, postura: posturaDoTreinador(s.rivais.find((r) => r.nome === d.nome)?.id ?? d.nome), equipe: d.equipe.map(deResumo) }
  // Formato NxN pelo tamanho da equipe do desafiante: entram os N primeiros titulares com HP.
  const { lado: ladoA, devolver } = ladoEscalado(s, d.equipe.length)
  const sim = simularDoJogador(s, ladoA, ladoB, { bonusA: (p) => bonusCampo(g, p), xpPorNocaute: xpPorNivel(2) })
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
