import { CHANCE_SHINY } from '../../data/especies'
import { mochilaVazia } from '../../data/itens'
import { gerarRivais, pontosParaRank } from '../../data/treinadores'
import { RANK_INICIAL, RANK_LICENCA } from '../divisao'
import { ginasioInicial } from '../ginasio'
import type { EstadoJogo } from '../modelo'
import { criarPokemon } from '../pokemon'
import { numerarRanking } from '../rodada'
import { novoId } from '../util'
import { enviarMensagem } from './base'
import { marcarPartidaSemanal } from './partida'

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
