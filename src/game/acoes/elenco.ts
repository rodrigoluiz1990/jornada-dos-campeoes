import type { EstadoJogo, Pokemon } from '../modelo'
import { MAX_TITULARES } from '../modelo'
import { type Resultado, ok, falha } from './base'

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

export function moverNaEquipe(s: EstadoJogo, uid: string, direcao: -1 | 1): void {
  const lista = titulares(s)
  const k = lista.findIndex((p) => p.uid === uid)
  const vizinho = lista[k + direcao]
  if (k < 0 || !vizinho) return
  const i = s.equipe.indexOf(lista[k])
  const j = s.equipe.indexOf(vizinho)
  ;[s.equipe[i], s.equipe[j]] = [s.equipe[j], s.equipe[i]]
}

/** Troca o avatar do jogador (galeria de treinadores). */
export function trocarAvatar(s: EstadoJogo, avatar: string): Resultado {
  s.jogador.avatar = avatar
  return ok('Avatar trocado.')
}
