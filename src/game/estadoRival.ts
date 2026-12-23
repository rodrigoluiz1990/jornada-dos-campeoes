import { especie } from '../data/especies'
import { LIGAS, type Liga } from '../data/ligas'
import { ginasioInicial } from './ginasio'
import type { EstadoJogo, InsigniaConquistada, PartidaRival, RegistroHallDaFama, Rival } from './modelo'
import { deResumo } from './pokemon'
import { somarDias } from './util'

/** Ligas na ordem em que o rival as percorreu: a da região dele primeiro, depois as outras. */
function ligasDoRival(r: Rival): Liga[] {
  return [...LIGAS].sort((a, b) => Number(b.regiao === r.regiao) - Number(a.regiao === r.regiao))
}

/**
 * Insígnias do treinador: as que ele conquistou vencendo os líderes e, para completar o número do perfil (as de antes do
 * começo do jogo), as estimadas, estojo por estojo (a região dele primeiro).
 */
export function insigniasDoRival(s: EstadoJogo, r: Rival): InsigniaConquistada[] {
  const inicio = somarDias(s.data, -7 * (s.semana - 1))
  const reais = r.conquistas ?? []
  const vagas = ligasDoRival(r).flatMap((l) => l.ginasios.map((g) => ({ l, g }))).filter(({ g }) => !reais.some((i) => i.id === g.insignia.id))
  const n = Math.min(Math.max(0, r.insignias - reais.length), vagas.length)
  const estimadas = vagas.slice(0, n).map(({ l, g }, k) => ({ id: g.insignia.id, regiao: l.regiao, cidade: g.cidade, lider: g.lider, data: somarDias(inicio, -(n - k) * 21) }))
  return [...estimadas, ...reais]
}

/**
 * O jogo visto por um rival, para as telas da ficha dele (Insígnias, Hall da Fama, Carreira e Conquistas).
 * As insígnias saem das ligas oficiais, estojo por estojo (a região dele primeiro), até o número que ele tem; cada
 * liga vencida vira um registro no Hall da Fama com a equipe atual. As datas são estimadas, antes do início do jogo.
 * As partidas são as que ele guarda (contra outros rivais ou contra você, com o id 'jogador').
 */
export function estadoDoRival(s: EstadoJogo, r: Rival, historico: PartidaRival[] = r.partidas ?? []): EstadoJogo {
  const inicio = somarDias(s.data, -7 * (s.semana - 1))
  const insignias = insigniasDoRival(s, r)
  const completas = ligasDoRival(r).filter((l) => l.ginasios.every((g) => insignias.some((i) => i.id === g.insignia.id)))
  const hallDaFama: RegistroHallDaFama[] = completas.slice(0, r.ligas).map((l) => ({
    id: `hall_${r.id}_${l.regiao}`,
    regiao: l.regiao,
    titulo: l.nomeElite,
    data: somarDias(insignias.filter((i) => i.regiao === l.regiao).at(-1)!.data, 14),
    semana: 0,
    treinador: { nome: r.nome, avatar: r.avatar, rank: r.rank },
    equipe: r.equipe.map((p) => ({ dex: p.dex, nome: especie(p.dex).nome, nivel: p.nivel })),
  }))
  // Só as partidas oficiais (as outras batalhas aparecem no histórico do modal, com o tipo).
  const partidas = historico.filter((p) => !p.contexto || p.contexto === 'oficial')
  // Você aparece como adversário nas partidas dele: entra na lista de rivais com o id 'jogador'.
  const voce = { ...s.jogador, id: 'jogador', titulo: 'Treinador', equipe: [], especies: [] } as unknown as Rival
  const lider = LIGAS.some((l) => l.ginasios.some((g) => g.lider === r.nome))
  const ginasio = ginasioInicial()

  return {
    ...s,
    jogador: { nome: r.nome, idade: r.idade, cidadeNatal: r.cidadeNatal, regiao: r.regiao, avatar: r.avatar, rank: r.rank, pontos: r.pontos, dinheiro: r.dinheiro },
    equipe: r.equipe.map(deResumo),
    insignias,
    hallDaFama,
    historicoOficial: partidas.map((p) => ({ data: p.data, rivalId: p.adversarioId, venceu: p.venceu, wo: false, semana: p.semana, rankAntes: p.rankAntes, rank: p.rank })),
    rivais: [...s.rivais.filter((x) => x.id !== r.id), voce],
    calendario: partidas.filter((p) => p.venceu).map((p, i) => ({ id: `ev_${r.id}_${i}`, data: p.data, titulo: 'Vitória', tipo: 'oficial' as const })),
    financas: [{ id: `fin_${r.id}`, data: inicio, semana: 1, descricao: 'Prêmios da carreira', valor: r.dinheiro, categoria: 'treinador' }],
    // Líderes dos ginásios oficiais têm ginásio; os demais, não.
    ginasio: lider ? { ...ginasio, licenca: true, fundado: true } : ginasio,
    expedicao: null,
    adversarioSemanaId: null,
  }
}
