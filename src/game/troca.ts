import { especie, totalBase } from '../data/especies'
import { enviarMensagem, falha, ok, registrarEvento, type Resultado } from './acoes/base'
import { elencoDe, refazerEquipe } from './elencoRival'
import type { EstadoJogo, Pokemon, PokemonResumo, PropostaTroca, Rival } from './modelo'
import { criarPokemon } from './pokemon'
import { chance, novoId, sortear } from './util'

// Troca de Pokémon: de vez em quando (é raro), um treinador de rank próximo oferece um Pokémon dele por um seu. A proposta
// chega pelo Rotom Phone e vale por duas semanas. Os dois ganham uma espécie que não têm, de força parecida.

/** Chance por semana de chegar uma proposta e o mínimo de semanas entre uma e outra: uma ou duas por ano. */
export const CHANCE_TROCA = 0.04
export const SEMANAS_ENTRE_TROCAS = 10
/** Semanas que o treinador espera a resposta. */
const PRAZO = 2
/** Diferença máxima de nível (fração do maior) e de soma dos stats base entre os dois. */
const DIFERENCA_NIVEL = 0.12
const DIFERENCA_STATS = 60
/** Quantos treinadores acima e abaixo no ranking podem propor. */
const RANKS_PROXIMOS = 80

const parecidos = (meu: Pokemon, dele: PokemonResumo) =>
  Math.abs(meu.nivel - dele.nivel) <= Math.max(2, Math.max(meu.nivel, dele.nivel) * DIFERENCA_NIVEL) &&
  Math.abs(totalBase(especie(meu.dex).base) - totalBase(especie(dele.dex).base)) <= DIFERENCA_STATS

/** Pares (seu, dele) que o treinador trocaria. O parceiro dele, os lendários e os seus shinies ficam de fora. */
export function paresParaTroca(s: EstadoJogo, r: Rival): { meu: Pokemon; dele: PokemonResumo }[] {
  const elenco = elencoDe(r)
  if (elenco.length < 2 || s.equipe.length < 2) return []
  const meus = s.equipe.filter((p) => !p.treino && !p.shiny && !especie(p.dex).lendario && !elenco.some((x) => x.dex === p.dex))
  const deles = elenco.filter((x) => x.dex !== r.especies[0] && !especie(x.dex).lendario && !s.equipe.some((p) => p.dex === x.dex))
  return meus.flatMap((meu) => deles.filter((dele) => parecidos(meu, dele)).map((dele) => ({ meu, dele })))
}

/** O que ainda dá para trocar numa proposta: os dois Pokémon como estão agora (null = um deles não está mais disponível). */
export function ladosDaTroca(s: EstadoJogo, t: PropostaTroca): { rival: Rival; meu: Pokemon; dele: PokemonResumo } | null {
  const rival = s.rivais.find((r) => r.id === t.rivalId)
  const meu = s.equipe.find((p) => p.uid === t.uid)
  const dele = rival && elencoDe(rival).find((x) => x.dex === t.dele.dex)
  return rival && meu && dele ? { rival, meu, dele } : null
}

/** Virada da semana: as propostas vencidas saem e, raramente, chega uma nova. */
export function semanaDeTrocas(s: EstadoJogo): void {
  for (const t of s.trocas ?? []) if (t.status === 'pendente' && (s.semana >= t.ateSemana || !ladosDaTroca(s, t))) t.status = 'expirada'
  const ultima = s.trocas?.at(-1)
  if (ultima && s.semana - ultima.semana < SEMANAS_ENTRE_TROCAS) return
  if (!chance(CHANCE_TROCA)) return
  proporTroca(s)
}

/** Um treinador de rank próximo faz a proposta. Retorna false se nenhum tem o que trocar. */
export function proporTroca(s: EstadoJogo): boolean {
  const perto = s.rivais.filter((r) => Math.abs(r.rank - s.jogador.rank) <= RANKS_PROXIMOS && r.id !== s.adversarioSemanaId)
  const opcoes = perto.map((r) => ({ r, pares: paresParaTroca(s, r) })).filter((x) => x.pares.length > 0)
  if (opcoes.length === 0) return false
  const { r, pares } = sortear(opcoes)
  const { meu, dele } = sortear(pares)
  const t: PropostaTroca = {
    id: novoId('troca'),
    rivalId: r.id,
    uid: meu.uid,
    meu: { dex: meu.dex, nivel: meu.nivel },
    dele: { dex: dele.dex, nivel: dele.nivel },
    semana: s.semana,
    ateSemana: s.semana + PRAZO,
    status: 'pendente',
  }
  s.trocas = [...(s.trocas ?? []), t].slice(-20)
  enviarMensagem(s, r.nome, `Proposta de troca: ${especie(dele.dex).nome} por ${meu.nome}`, `${r.nome} (rank #${r.rank}) oferece ${especie(dele.dex).nome} Lv. ${dele.nivel} em troca do seu ${meu.nome} Lv. ${meu.nivel}.`)
  s.mensagens[0].trocaId = t.id
  return true
}

/** Por que a troca não pode ser feita agora (null = pode). */
export function motivoSemTroca(s: EstadoJogo, t: PropostaTroca): string | null {
  if (t.status !== 'pendente') return 'Essa proposta já foi respondida.'
  const lados = ladosDaTroca(s, t)
  if (!lados) return 'Um dos Pokémon não está mais disponível.'
  if (lados.meu.treino) return `${lados.meu.nome} está treinando: retire-o do treino para trocar.`
  return null
}

/** Aceita: o seu vai para o elenco dele e o dele entra no lugar do seu, com o nível e a EXP que tinha. */
export function aceitarTroca(s: EstadoJogo, id: string): Resultado {
  const t = s.trocas?.find((x) => x.id === id)
  if (!t) return falha('Proposta não encontrada.')
  const motivo = motivoSemTroca(s, t)
  if (motivo) return falha(motivo)
  const { rival, meu, dele } = ladosDaTroca(s, t)!

  const novo = criarPokemon(dele.dex, dele.nivel)
  novo.xp = dele.xp ?? 0
  novo.titular = meu.titular
  novo.trocadoCom = { nome: rival.nome, data: s.data }
  s.equipe[s.equipe.indexOf(meu)] = novo
  s.evolucoes = s.evolucoes?.filter((e) => e.uid !== meu.uid)
  // Cada um fica com os itens que os Pokémon seguravam.
  if (meu.item) s.mochila[meu.item] = (s.mochila[meu.item] ?? 0) + 1
  if (dele.item) rival.mochila = { ...rival.mochila, [dele.item]: (rival.mochila?.[dele.item] ?? 0) + 1 }

  rival.elenco = [...elencoDe(rival).filter((x) => x !== dele), { dex: meu.dex, nivel: meu.nivel, xp: meu.xp }]
  rival.especies = [...rival.especies.filter((d) => d !== dele.dex || rival.elenco!.some((x) => x.dex === d)), meu.dex]
  refazerEquipe(rival)

  t.status = 'aceita'
  t.meu = { dex: meu.dex, nivel: meu.nivel }
  t.dele = { dex: dele.dex, nivel: dele.nivel }
  registrarEvento(s, `Troca com ${rival.nome}: ${meu.nome} por ${novo.nome}`, 'oficial')
  return ok(`${novo.nome} agora é seu! ${meu.nome} foi com ${rival.nome}.`)
}

export function recusarTroca(s: EstadoJogo, id: string): Resultado {
  const t = s.trocas?.find((x) => x.id === id && x.status === 'pendente')
  if (!t) return falha('Proposta não encontrada.')
  t.status = 'recusada'
  return ok('Proposta recusada.')
}
